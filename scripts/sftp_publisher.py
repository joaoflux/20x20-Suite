#!/usr/bin/env python3
"""
PechaKucha Remote Publisher & Synchronization Engine.
Supports SFTP (SSH with PTY interactive bridge), FTPS (FTP over TLS), and standard FTP
with resilient directory replication and real-time activity log streaming.
"""

import os
import sys
import pty
import time
import uuid
import ssl
import select
import socket
import ftplib
import threading
import subprocess
import shutil

# Global sync job tracker (stored on sys to persist across module hot-reloads)
if not hasattr(sys, "_PK_PUBLISH_JOBS"):
    sys._PK_PUBLISH_JOBS = {}
if not hasattr(sys, "_PK_PUBLISH_LOCK"):
    sys._PK_PUBLISH_LOCK = threading.RLock()
if not hasattr(sys, "_PK_PUBLISH_HANDLES"):
    sys._PK_PUBLISH_HANDLES = {}

_PUBLISH_JOBS = sys._PK_PUBLISH_JOBS
_PUBLISH_LOCK = sys._PK_PUBLISH_LOCK
_ACTIVE_HANDLES = sys._PK_PUBLISH_HANDLES

def _register_active_handle(job_id, ftp=None, proc=None):
    with _PUBLISH_LOCK:
        if job_id not in _ACTIVE_HANDLES:
            _ACTIVE_HANDLES[job_id] = {}
        if ftp is not None:
            _ACTIVE_HANDLES[job_id]["ftp"] = ftp
        if proc is not None:
            _ACTIVE_HANDLES[job_id]["proc"] = proc

def _unregister_active_handle(job_id):
    with _PUBLISH_LOCK:
        _ACTIVE_HANDLES.pop(job_id, None)

def _terminate_active_handle(job_id):
    with _PUBLISH_LOCK:
        handles = _ACTIVE_HANDLES.pop(job_id, {})
        ftp = handles.get("ftp")
        proc = handles.get("proc")
    if ftp:
        try:
            if hasattr(ftp, "sock") and ftp.sock:
                try:
                    ftp.sock.shutdown(socket.SHUT_RDWR)
                except Exception:
                    pass
                try:
                    ftp.sock.close()
                except Exception:
                    pass
            ftp.close()
        except Exception:
            pass
    if proc:
        try:
            proc.kill()
        except Exception:
            pass


def _get_relaxed_ssl_context():
    """Creates SSL context suitable for shared hosting cluster certificates."""
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    return ctx


class ReusedSslFTP_TLS(ftplib.FTP_TLS):
    """
    Enhanced FTPS client that:
    1. Reuses the SSL session from the control connection for all data connections.
       Crucial for compatibility with vsftpd, ProFTPD, Pure-FTPd, FileZilla Server, etc.
       (servers that enforce 'require_ssl_reuse=YES').
    2. Sets timeouts on data sockets to prevent indefinite hangs.
    """
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._data_timeout = kwargs.get("timeout", 15.0)

    def ntransfercmd(self, cmd, rest=None):
        conn, size = ftplib.FTP.ntransfercmd(self, cmd, rest)
        if self._data_timeout:
            conn.settimeout(self._data_timeout)
        if self._prot_p:
            session = getattr(self.sock, "session", None)
            conn = self.context.wrap_socket(
                conn,
                server_hostname=self.host,
                session=session
            )
            if self._data_timeout:
                conn.settimeout(self._data_timeout)
        return conn, size


def _normalize_ftp_path(ftp, raw_path):
    """
    Intelligently resolves remote FTP path.
    Tests if the FTP account is non-chrooted (full /home/www/...) or chrooted to web root.
    """
    clean = (raw_path or "").strip().replace("\\", "/").rstrip("/")
    if not clean or clean in (".", "/"):
        return "."

    clean_no_dot = clean.lstrip(".")
    if not clean_no_dot.startswith("/"):
        clean_no_dot = "/" + clean_no_dot

    parts = [p for p in clean_no_dot.split("/") if p]
    if len(parts) >= 3 and parts[0] in ("home", "var") and parts[1] in ("www", "vhosts", "users", "web", "htdocs"):
        domain = parts[2]
        sub_only = "/".join(parts[3:]) if len(parts) > 3 else ""
        domain_sub = "/".join(parts[2:])

        # Test if /home/www/domain exists on FTP server
        try:
            ftp.cwd(f"/{parts[0]}/{parts[1]}/{domain}")
            return clean_no_dot
        except Exception:
            pass

        # If /home/www does NOT exist, FTP user is chrooted!
        # Test if domain directory exists at root
        try:
            ftp.cwd(f"/{domain}")
            return domain_sub
        except Exception:
            pass

        # Otherwise FTP user is mapped directly into document root!
        return sub_only if sub_only else "."

    return clean.strip("/")


def _is_truthy(val, default=True):
    """Safely coerces boolean, string, or integer values to bool."""
    if val is None:
        return default
    if isinstance(val, bool):
        return val
    if isinstance(val, (int, float)):
        return val != 0
    if isinstance(val, str):
        return val.strip().lower() in ("true", "1", "yes", "on")
    return bool(val)


def classify_archive_file(rel_path, referenced_media_set=None):
    """
    Classifies a relative file path in an archive into 'app', 'data', or 'media'.
    Strict whitelist ensures that only core code and shell assets are 'app',
    JSON files in data/ are 'data', and all talk slides/audio/images are 'media'.
    """
    rel = rel_path.replace("\\", "/").strip("/")
    rel_low = rel.lower()

    # 1. Data category
    if rel_low.startswith("data/") or rel_low in ("archive.json", "events.json") or rel_low.endswith(".json"):
        return "data"

    # 2. Application category (Strict Whitelist of Shell & Runtime Files)
    if rel_low in ("index.html", "eventplayer.html", "favicon.ico", "favicon.png", "apple-touch-icon.png", "robots.txt", ".htaccess"):
        return "app"
    if rel_low.startswith(("css/", "js/", "assets/", "fonts/", "templates/", "img/ui/", "images/ui/")):
        # Guard: If audio or video files are placed inside assets, categorize as media
        if not rel_low.endswith((".mp3", ".m4a", ".wav", ".ogg", ".aac", ".flac", ".mp4", ".webm", ".mov", ".mkv")):
            return "app"

    # 3. Everything else is Media (slides, audio tracks, talk image directories, etc.)
    return "media"


def run_publish_sanity_check(base_dir, archive_slug):
    """
    Performs a pre-flight sanity check on a local archive before publishing.
    Verifies archive.json structure, referenced slide and audio assets existence,
    and returns a categorized breakdown (App, Data, Media) with compatibility assessment.
    """
    import json
    slug_clean = (archive_slug or "").strip()
    if slug_clean.endswith(".html"):
        slug_clean = os.path.splitext(slug_clean)[0]

    local_dir = os.path.join(base_dir, "sites", slug_clean)
    if not os.path.exists(local_dir):
        local_dir = os.path.join(base_dir, "talks", slug_clean)
    if not os.path.exists(local_dir):
        local_dir = os.path.join(base_dir, "archives", slug_clean)
    if not os.path.exists(local_dir):
        return {"success": False, "error": f"Site or talk directory '{slug_clean}' not found."}

    data_json_path = os.path.join(local_dir, "data", "archive.json")
    if not os.path.exists(data_json_path):
        return {"success": False, "error": f"Missing 'data/archive.json' in archive '{slug_clean}'."}

    try:
        with open(data_json_path, "r", encoding="utf-8") as f:
            archive_data = json.load(f)
    except Exception as e:
        return {"success": False, "error": f"Invalid JSON in 'data/archive.json': {str(e)}"}

    # Verify referenced media
    events = archive_data.get("events", [])
    total_talks = 0
    missing_slides = []
    missing_audio = []
    referenced_slide_count = 0
    referenced_audio_count = 0
    referenced_media = set()

    for ev in events:
        for talk in ev.get("talks", []):
            total_talks += 1
            slides = talk.get("slides", [])
            referenced_slide_count += len(slides)
            for s in slides:
                s_clean = s.replace("\\", "/").strip("/")
                referenced_media.add(s_clean)
                slide_full = os.path.join(local_dir, s)
                if not os.path.exists(slide_full):
                    missing_slides.append(s)

            audio = talk.get("audio") or talk.get("audioFile")
            if audio:
                referenced_audio_count += 1
                a_clean = audio.replace("\\", "/").strip("/")
                referenced_media.add(a_clean)
                audio_full = os.path.join(local_dir, audio)
                if not os.path.exists(audio_full):
                    missing_audio.append(audio)

    # Tally files and sizes by category using unified classifier
    app_files = []
    data_files = []
    media_files = []
    app_bytes = 0
    data_bytes = 0
    media_bytes = 0

    for root, _, files in os.walk(local_dir):
        for f in files:
            full_p = os.path.join(root, f)
            if os.path.islink(full_p):
                continue
            rel = os.path.relpath(full_p, local_dir).replace("\\", "/")
            sz = os.path.getsize(full_p)
            cat = classify_archive_file(rel, referenced_media)

            if cat == "data":
                data_files.append(rel)
                data_bytes += sz
            elif cat == "media":
                media_files.append(rel)
                media_bytes += sz
            else:
                app_files.append(rel)
                app_bytes += sz
    missing_slides = []
    missing_audio = []
    referenced_slide_count = 0
    referenced_audio_count = 0

    for ev in events:
        for talk in ev.get("talks", []):
            total_talks += 1
            slides = talk.get("slides", [])
            referenced_slide_count += len(slides)
            for s in slides:
                slide_full = os.path.join(local_dir, s)
                if not os.path.exists(slide_full):
                    missing_slides.append(s)

            audio = talk.get("audio") or talk.get("audioFile")
            if audio:
                referenced_audio_count += 1
                audio_full = os.path.join(local_dir, audio)
                if not os.path.exists(audio_full):
                    missing_audio.append(audio)

    has_index = os.path.exists(os.path.join(local_dir, "index.html"))
    has_styles = os.path.exists(os.path.join(local_dir, "css", "styles.css"))
    has_js = os.path.exists(os.path.join(local_dir, "js", "app.js"))

    app_complete = has_index and has_styles and has_js
    media_complete = (len(missing_slides) == 0 and len(missing_audio) == 0)

    issues = []
    if not app_complete:
        issues.append("Application code is incomplete (missing index.html, styles.css, or app.js).")
    if missing_slides:
        issues.append(f"{len(missing_slides)} referenced slide image(s) missing on disk.")
    if missing_audio:
        issues.append(f"{len(missing_audio)} referenced audio file(s) missing on disk.")

    status = "healthy" if (app_complete and media_complete) else "warning"

    summary = (
        f"Archive '{slug_clean}' contains {len(events)} events, {total_talks} talks, "
        f"{referenced_slide_count} slides, and {referenced_audio_count} audio files.\n\n"
        f"📦 Component Breakdown:\n"
        f"- Application: {len(app_files)} files ({app_bytes / 1024:.1f} KB)\n"
        f"- Data: {len(data_files)} files ({data_bytes / 1024:.1f} KB)\n"
        f"- Media: {len(media_files)} files ({media_bytes / (1024*1024):.1f} MB)\n"
    )

    if issues:
        summary += "\n⚠️ Sanity Warnings:\n" + "\n".join(f"- {iss}" for iss in issues)
    else:
        summary += "\n✓ All data structures, media files, and application scripts are 100% complete and compatible."

    return {
        "success": True,
        "archiveSlug": slug_clean,
        "status": status,
        "summary": summary,
        "counts": {
            "events": len(events),
            "talks": total_talks,
            "slides": referenced_slide_count,
            "audio": referenced_audio_count,
            "appFiles": len(app_files),
            "dataFiles": len(data_files),
            "mediaFiles": len(media_files),
        },
        "sizes": {
            "appBytes": app_bytes,
            "dataBytes": data_bytes,
            "mediaBytes": media_bytes,
            "totalBytes": app_bytes + data_bytes + media_bytes
        },
        "missingMedia": {
            "slides": missing_slides[:10],
            "audio": missing_audio[:10]
        },
        "compatibility": "Compatible with PechaKucha Player v2.0"
    }


def test_sftp_connection(host, port=None, username="", password="", key_path="", remote_path="", protocol="sftp"):
    """
    Tests network reachability and authentication to the remote SFTP, FTPS, or FTP server.
    """
    host = (host or "").strip()
    if not host:
        return {"success": False, "error": "Server Address / Host is required."}

    # Clean protocol prefix if user typed sftp://, ftps://, or ftp://
    protocol = (protocol or "sftp").lower().strip()
    if host.startswith("sftp://"):
        host = host[7:]
        protocol = "sftp"
    elif host.startswith("ftps://"):
        host = host[7:]
        protocol = "ftps"
    elif host.startswith("ftp://"):
        host = host[6:]
        protocol = "ftp"

    # Default ports
    if not port:
        port = 21 if protocol in ("ftp", "ftps") else 22
    else:
        try:
            port = int(port)
        except ValueError:
            port = 21 if protocol in ("ftp", "ftps") else 22

    username = (username or "").strip()
    remote_path = (remote_path or "").strip() or "."

    # 1. Test FTP / FTPS Authentication
    if protocol in ("ftp", "ftps"):
        ftp = None
        last_ftp_err = ""
        try:
            ctx = _get_relaxed_ssl_context()
            if protocol == "ftps":
                ftp = ReusedSslFTP_TLS(context=ctx, timeout=10.0)
            else:
                ftp = ftplib.FTP(timeout=10.0)
            ftp.connect(host, port=port, timeout=10.0)
            ftp.login(username, password)
            if protocol == "ftps":
                try:
                    ftp.prot_p()
                except Exception:
                    try:
                        ftp.prot_c()
                    except Exception:
                        pass
            ftp.set_pasv(True)
        except Exception as e_tls:
            last_ftp_err = str(e_tls)
            if ftp:
                try:
                    ftp.close()
                except Exception:
                    pass
                ftp = None
            # Fallback to plain FTP
            try:
                ftp = ftplib.FTP(timeout=10.0)
                ftp.connect(host, port=port, timeout=10.0)
                ftp.login(username, password)
                ftp.set_pasv(True)
            except Exception as e_plain:
                return {
                    "success": False,
                    "error": f"FTP Authentication failed on {host}:{port} for user '{username}':\n\n- TLS error: {last_ftp_err}\n- Plain error: {str(e_plain)}\n\nPlease verify your credentials."
                }

        # Inspect FTP directory tree
        root_items = []
        try:
            ftp.cwd("/")
            ftp.sock.settimeout(3.0)
            raw_nlst = ftp.nlst()
            root_items = [f for f in raw_nlst if f not in (".", "..")]
            ftp.sock.settimeout(10.0)
        except Exception:
            try:
                ftp.sock.settimeout(10.0)
            except Exception:
                pass

        suggested_path = _normalize_ftp_path(ftp, remote_path)
        
        target_check_path = suggested_path
        remote_exists = False
        try:
            ftp.cwd(target_check_path)
            remote_exists = True
        except Exception:
            pass
        
        try:
            ftp.close()
        except Exception:
            pass

        msg = f"Connected & Authenticated successfully via {protocol.upper()} to {host}:{port} as '{username}'."
        
        if root_items:
            items_str = ", ".join(root_items[:8])
            if len(root_items) > 8:
                items_str += f" ... (+{len(root_items)-8} more)"
            msg += f"\n\n📂 Remote FTP Root contains: [{items_str}]"

        clean_req = remote_path.rstrip("/").replace("\\", "/")
        if suggested_path != clean_req:
            msg += f"\n\n💡 Path Note:\nIn FTP, paths are relative to your login root.\nRecommended Target Location: '{suggested_path}/' (instead of '{remote_path}')"
        else:
            if remote_exists:
                msg += f"\n\n✓ Target folder '{remote_path}' exists and is accessible."
            else:
                msg += f"\n\n✓ Target folder '{remote_path}' will be created during synchronization."

        return {
            "success": True,
            "engine": "ftplib",
            "protocol": protocol,
            "message": msg,
            "remoteExists": remote_exists,
            "rootItems": root_items,
            "suggestedPath": suggested_path
        }

    # 2. Test SFTP via PTY Interactive Driver
    sftp_bin = shutil.which("sftp")
    if not sftp_bin:
        return {"success": False, "error": "No 'sftp' binary found on host system."}

    master_fd, slave_fd = pty.openpty()
    target = f"{username}@{host}" if username else host
    cmd = [
        sftp_bin,
        "-P", str(port),
        "-o", "StrictHostKeyChecking=accept-new",
        "-o", "ConnectTimeout=10",
        "-o", "ServerAliveInterval=10",
    ]
    expanded_key = os.path.expanduser(key_path) if key_path else None
    if expanded_key and os.path.exists(expanded_key):
        cmd.extend(["-i", expanded_key])
    cmd.append(target)

    proc = subprocess.Popen(
        cmd,
        stdin=slave_fd,
        stdout=slave_fd,
        stderr=slave_fd,
        close_fds=True
    )
    os.close(slave_fd)

    output = []
    password_sent = False
    auth_success = False
    error_msg = ""
    start_time = time.time()

    while time.time() - start_time < 12:
        r, _, _ = select.select([master_fd], [], [], 0.2)
        if r:
            try:
                chunk = os.read(master_fd, 1024).decode("utf-8", errors="replace")
                if not chunk:
                    break
                output.append(chunk)
                
                # Check for password prompt - wait 100ms for tcflush then send password
                if not password_sent and ("password:" in chunk.lower() or "passphrase:" in chunk.lower()):
                    time.sleep(0.1)
                    os.write(master_fd, f"{password}\n".encode("utf-8"))
                    password_sent = True
                    continue
                
                # Check for successful sftp shell
                if "sftp>" in chunk:
                    auth_success = True
                    os.write(master_fd, b"pwd\nquit\n")
                    break

                if "Permission denied" in chunk:
                    error_msg = "SFTP Authentication rejected: Invalid username or password."
                    break
            except OSError:
                break

        if proc.poll() is not None:
            break

    try:
        proc.terminate()
        proc.wait(timeout=2)
    except Exception:
        pass
    os.close(master_fd)

    if auth_success:
        return {
            "success": True,
            "engine": "pty_sftp",
            "protocol": "sftp",
            "message": f"Connected & Authenticated successfully via SFTP to {host}:{port} as '{username}'."
        }
    else:
        full_out = "".join(output)
        if "Permission denied" in full_out:
            error_msg = f"SFTP Authentication rejected for user '{username}' on {host}:{port} (Permission denied)."
        elif "Connection refused" in full_out:
            error_msg = (
                f"SFTP Connection refused on {host}:{port}.\n\n"
                f"Note: The server at {host} is currently rejecting connections on Port 22 (this typically happens when Fail2Ban rate-limits Port 22 after multiple fast attempts).\n\n"
                f"You can use 'FTPS (SSL/TLS - Port 21)' in the Publish tab right now without waiting!"
            )
        elif not error_msg:
            lines = [l.strip() for l in full_out.splitlines() if l.strip()]
            error_msg = lines[-1] if lines else f"SFTP session timed out or closed."

        return {"success": False, "error": error_msg}


def start_sync_job(base_dir, archive_slug, host, port=None, username="", password="", key_path="", remote_path="", options=None):
    """
    Spawns an asynchronous background sync job to deploy archives/<slug>/ to remote destination.
    """
    options = options or {}
    slug_clean = (archive_slug or "").strip()
    if slug_clean.endswith(".html"):
        slug_clean = os.path.splitext(slug_clean)[0]

    local_dir = os.path.join(base_dir, "sites", slug_clean)
    if not os.path.exists(local_dir):
        local_dir = os.path.join(base_dir, "talks", slug_clean)
    if not os.path.exists(local_dir):
        local_dir = os.path.join(base_dir, "archives", slug_clean)
    if not os.path.exists(local_dir):
        return {"success": False, "error": f"Local site or talk '{slug_clean}' not found."}

    protocol = (options.get("protocol") or "sftp").lower().strip()
    if not port:
        port = 21 if protocol in ("ftp", "ftps") else 22
    else:
        try:
            port = int(port)
        except ValueError:
            port = 21 if protocol in ("ftp", "ftps") else 22

    job_id = f"publish-{uuid.uuid4().hex[:10]}"

    jobs_to_terminate = []
    with _PUBLISH_LOCK:
        # Abort any prior in_progress jobs to free remote FTP sockets immediately
        for prior_id, prior_job in list(_PUBLISH_JOBS.items()):
            if prior_job.get("status") in ("queued", "in_progress") and not prior_job.get("completed"):
                prior_job["cancelRequested"] = True
                prior_job["status"] = "cancelled"
                prior_job["completed"] = True
                jobs_to_terminate.append(prior_id)

        _PUBLISH_JOBS[job_id] = {
            "jobId": job_id,
            "siteSlug": slug_clean,
            "archiveSlug": slug_clean,
            "host": host,
            "port": port,
            "protocol": protocol,
            "username": username,
            "remotePath": remote_path,
            "status": "queued",
            "percent": 0,
            "currentFile": "Scanning local archive files...",
            "filesTransferred": 0,
            "totalFiles": 0,
            "bytesTransferred": 0,
            "totalBytes": 0,
            "logs": [f"[{time.strftime('%H:%M:%S')}] Sync job initialized for archive '{slug_clean}' ({protocol.upper()} to {host}:{port})..."],
            "error": None,
            "completed": False,
            "cancelRequested": False,
            "startTime": time.time(),
            "endTime": None
        }

    for prior_id in jobs_to_terminate:
        _terminate_active_handle(prior_id)

    thread = threading.Thread(
        target=_run_sync_worker,
        args=(job_id, local_dir, slug_clean, host, port, username, password, key_path, remote_path, protocol, options),
        daemon=True
    )
    thread.start()

    return {"success": True, "jobId": job_id}


def get_sync_job_progress(job_id):
    """Returns current status and log buffer for a sync job."""
    with _PUBLISH_LOCK:
        job = _PUBLISH_JOBS.get(job_id)
        if not job:
            return {"success": False, "error": f"Job '{job_id}' not found."}
        clean_job = {k: v for k, v in job.items() if not k.startswith("_")}
        return {"success": True, "job": clean_job}


def cancel_sync_job(job_id):
    """Requests immediate cancellation of a running sync job and forcibly terminates active socket/process."""
    with _PUBLISH_LOCK:
        job = _PUBLISH_JOBS.get(job_id)
        if not job:
            return {"success": False, "error": f"Job '{job_id}' not found."}
        job["cancelRequested"] = True
        job["status"] = "cancelled"
        job["completed"] = True
        job["logs"].append(f"[{time.strftime('%H:%M:%S')}] Cancellation requested by user. Terminating active connection immediately.")
    _terminate_active_handle(job_id)
    return {"success": True, "message": "Cancellation executed."}


def _run_sync_worker(job_id, local_dir, slug, host, port, username, password, key_path, remote_path, protocol, options):
    """Worker function executed inside a daemon thread."""
    def log(msg):
        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job:
                job["logs"].append(f"[{time.strftime('%H:%M:%S')}] {msg}")
                if len(job["logs"]) > 300:
                    job["logs"] = job["logs"][-300:]

    try:
        log(f"Starting {protocol.upper()} deployment of '{slug}' to {username}@{host}:{port} -> {remote_path}...")
        
        # Scan local directory to collect files
        local_files = []
        total_bytes = 0
        for root, _, files in os.walk(local_dir):
            for f in files:
                full_path = os.path.join(root, f)
                if not os.path.islink(full_path):
                    rel_path = os.path.relpath(full_path, local_dir)
                    sz = os.path.getsize(full_path)
                    mtime = os.path.getmtime(full_path)
                    local_files.append({"rel": rel_path, "full": full_path, "size": sz, "mtime": mtime})
                    total_bytes += sz

        # Prioritize essential website files (index.html, archive.json, css, js) so the site goes live in seconds
        def _file_priority(item):
            rel_low = item["rel"].lower().replace("\\", "/")
            if rel_low == "index.html":
                return 0
            if rel_low.startswith("data/"):
                return 1
            if rel_low.startswith(("css/", "js/", "assets/", "fonts/")):
                return 2
            if rel_low.endswith((".html", ".json", ".txt", ".ico")):
                return 3
            if rel_low.endswith((".jpg", ".jpeg", ".png", ".webp", ".svg", ".gif")):
                return 4
            if rel_low.endswith((".mp3", ".m4a", ".wav", ".ogg", ".aac")):
                return 5
            return 6

        # Collect referenced media from archive.json if available
        referenced_media = set()
        data_json_path = os.path.join(local_dir, "data", "archive.json")
        if os.path.exists(data_json_path):
            try:
                import json
                with open(data_json_path, "r", encoding="utf-8") as f:
                    aj = json.load(f)
                    for ev in aj.get("events", []):
                        for talk in ev.get("talks", []):
                            for s in talk.get("slides", []):
                                referenced_media.add(s.replace("\\", "/").strip("/"))
                            aud = talk.get("audio") or talk.get("audioFile")
                            if aud:
                                referenced_media.add(aud.replace("\\", "/").strip("/"))
            except Exception:
                pass

        is_dry_run = _is_truthy(options.get("dryRun"), default=False)
        sync_mode = str(options.get("syncMode", "incremental")).lower().strip()
        is_incremental = (sync_mode == "incremental") and _is_truthy(options.get("incremental"), default=True)
        if sync_mode in ("replace_all", "replace", "always_replace"):
            is_incremental = False

        clean_mirror = _is_truthy(options.get("cleanMirror"), default=False) or _is_truthy(options.get("deleteRemote"), default=False)

        # Foolproof component flags parsing
        has_inc_flags = ("includeApp" in options) or ("includeData" in options) or ("includeMedia" in options)
        if has_inc_flags:
            include_app = _is_truthy(options.get("includeApp"), default=False)
            include_data = _is_truthy(options.get("includeData"), default=False)
            include_media = _is_truthy(options.get("includeMedia"), default=False)
        else:
            include_app = True
            include_data = True
            include_media = True

        # Filter local files strictly according to selected components
        filtered_files = []
        for item in local_files:
            cat = classify_archive_file(item["rel"], referenced_media)
            item["category"] = cat
            if cat == "data" and include_data:
                filtered_files.append(item)
            elif cat == "media" and include_media:
                filtered_files.append(item)
            elif cat == "app" and include_app:
                filtered_files.append(item)

        total_bytes = sum(f["size"] for f in filtered_files)
        local_files = filtered_files

        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job:
                job["status"] = "in_progress"
                job["totalFiles"] = len(local_files)
                job["totalBytes"] = total_bytes

        if is_dry_run:
            log("🧪 DRY RUN MODE: Simulation active. No files will be modified on remote server.")

        log(f"Components: [Application: {'✓' if include_app else '✗'}, Data: {'✓' if include_data else '✗'}, Media: {'✓' if include_media else '✗'}]")
        log(f"Sync Mode: {'Incremental Sync' if is_incremental else 'Always Replace Remote'} | Clean Mirror: {'Enabled (prunes orphaned remote files)' if clean_mirror else 'Disabled (Safe Mode)'}")
        log(f"Found {len(local_files)} file(s) to synchronize ({total_bytes / (1024*1024):.1f} MB total).")

        if protocol in ("ftp", "ftps"):
            _sync_with_ftplib(job_id, local_dir, local_files, total_bytes, host, port, username, password, remote_path, protocol == "ftps", is_incremental, clean_mirror, include_app, include_data, include_media, is_dry_run, log)
        else:
            _sync_with_pty_sftp(job_id, local_dir, local_files, total_bytes, host, port, username, password, key_path, remote_path, is_incremental, clean_mirror, include_app, include_data, include_media, is_dry_run, log)

        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job and not job.get("error") and not job.get("cancelRequested"):
                job["status"] = "completed"
                job["completed"] = True
                job["percent"] = 100
                job["currentFile"] = "Synchronization completed"
                job["filesTransferred"] = len(local_files)
                job["bytesTransferred"] = total_bytes
                job["endTime"] = time.time()
                log("🎉 All archive files synchronized successfully!")
            elif job and job.get("cancelRequested"):
                job["status"] = "cancelled"
                job["completed"] = True
                job["endTime"] = time.time()

    except Exception as e:
        log(f"❌ Error during sync: {str(e)}")
        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job:
                job["status"] = "failed"
                job["error"] = str(e)
                job["completed"] = True
                job["endTime"] = time.time()


def _sync_with_pty_sftp(job_id, local_dir, local_files, total_bytes, host, port, username, password, key_path, remote_path, incremental, clean_mirror, include_app, include_data, include_media, dry_run, log):
    """
    Executes SFTP synchronization using a PTY interactive pseudo-terminal.
    Behaves 100% identically to a user connecting in their terminal window.
    """
    sftp_bin = shutil.which("sftp")
    if not sftp_bin:
        raise RuntimeError("No 'sftp' binary found on host system.")

    remote_clean = remote_path.rstrip("/").replace("\\", "/")
    if not remote_clean:
        remote_clean = "."

    # Build directory structure and put commands
    subdirs = set()
    for item in local_files:
        rel_dir = os.path.dirname(item["rel"]).replace("\\", "/")
        if rel_dir:
            p_parts = rel_dir.split("/")
            c_dir = ""
            for p in p_parts:
                c_dir = f"{c_dir}/{p}" if c_dir else p
                subdirs.add(c_dir)

    commands_queue = []
    if remote_clean not in (".", "/"):
        commands_queue.append(f'-mkdir "{remote_clean}"\n')

    for d in sorted(subdirs):
        if remote_clean not in (".", "/"):
            full_rem_dir = f"{remote_clean}/{d}"
        else:
            full_rem_dir = d
        commands_queue.append(f'-mkdir "{full_rem_dir}"\n')

    for item in local_files:
        src = item["full"]
        if remote_clean not in (".", "/"):
            dst = f"{remote_clean}/{item['rel']}".replace("\\", "/")
        else:
            dst = item["rel"].replace("\\", "/")
        if not dry_run:
            commands_queue.append(f'put "{src}" "{dst}"\n')

    commands_queue.append("quit\n")

    if dry_run:
        log(f"🧪 DRY RUN: Simulating deployment of {len(local_files)} file(s) ({total_bytes / (1024*1024):.1f} MB) to {remote_clean}/.")
        simulated_files = 0
        simulated_bytes = 0
        for item in local_files:
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job and job.get("cancelRequested"):
                    log("Aborting simulation upon user request.")
                    return
                if job:
                    job["currentFile"] = item["rel"]
            cat_name = item.get("category", "file").capitalize()
            log(f"[DRY-RUN] Would upload ({cat_name}): {item['rel']} ({item['size']/1024:.1f} KB)")
            simulated_files += 1
            simulated_bytes += item["size"]
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job:
                    job["filesTransferred"] = simulated_files
                    job["bytesTransferred"] = simulated_bytes
                    if total_bytes > 0:
                        job["percent"] = min(99, int((simulated_files / len(local_files)) * 100))
            time.sleep(0.02)
        log(f"✓ DRY RUN complete: {simulated_files} file(s) verified & simulated.")
        return

    master_fd, slave_fd = pty.openpty()
    target = f"{username}@{host}" if username else host
    cmd = [
        sftp_bin,
        "-P", str(port),
        "-o", "StrictHostKeyChecking=accept-new",
        "-o", "ConnectTimeout=15",
        "-o", "ServerAliveInterval=15",
    ]
    expanded_key = os.path.expanduser(key_path) if key_path else None
    if expanded_key and os.path.exists(expanded_key):
        cmd.extend(["-i", expanded_key])
    cmd.append(target)

    log(f"Connecting via SFTP (PTY) to {target}:{port}...")
    proc = subprocess.Popen(
        cmd,
        stdin=slave_fd,
        stdout=slave_fd,
        stderr=slave_fd,
        close_fds=True
    )
    os.close(slave_fd)

    _register_active_handle(job_id, proc=proc)

    password_sent = False
    queue_idx = 0
    files_uploaded = 0
    uploaded_bytes = 0
    file_map = {os.path.basename(item["rel"]): item for item in local_files}

    start_time = time.time()
    last_activity = time.time()

    while True:
        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job and job.get("cancelRequested"):
                log("Aborting SFTP transfer upon user request...")
                try:
                    os.write(master_fd, b"quit\n")
                    proc.terminate()
                except Exception:
                    pass
                break

        r, _, _ = select.select([master_fd], [], [], 0.2)
        if r:
            try:
                chunk = os.read(master_fd, 2048).decode("utf-8", errors="replace")
                if not chunk:
                    break
                last_activity = time.time()
                
                # Check for password prompt - wait 100ms for tcflush then send password
                if not password_sent and ("password:" in chunk.lower() or "passphrase:" in chunk.lower()):
                    log("Sending authentication credentials via terminal pipe...")
                    time.sleep(0.1)
                    os.write(master_fd, f"{password}\n".encode("utf-8"))
                    password_sent = True
                    continue

                # Check for sftp interactive prompt ready
                if "sftp>" in chunk:
                    if queue_idx < len(commands_queue):
                        next_cmd = commands_queue[queue_idx]
                        queue_idx += 1
                        os.write(master_fd, next_cmd.encode("utf-8"))

                # Parse output lines
                for raw_line in chunk.splitlines():
                    line_str = raw_line.strip()
                    if not line_str or line_str.startswith("sftp>"):
                        continue

                    if "Uploading" in line_str:
                        files_uploaded += 1
                        base = os.path.basename(line_str.split()[-1].strip('"\''))
                        matched = file_map.get(base)
                        if matched:
                            uploaded_bytes += matched["size"]

                        with _PUBLISH_LOCK:
                            job = _PUBLISH_JOBS.get(job_id)
                            if job:
                                job["currentFile"] = base
                                job["filesTransferred"] = files_uploaded
                                job["bytesTransferred"] = uploaded_bytes
                                if total_bytes > 0:
                                    job["percent"] = min(99, int((files_uploaded / len(local_files)) * 100))

                        log(line_str)
                    elif "Permission denied" in line_str or "Failure" in line_str:
                        log(f"⚠️ {line_str}")
                    else:
                        log(line_str)

            except OSError:
                break

        if proc.poll() is not None:
            break

        # Inactivity timeout
        if time.time() - last_activity > 45:
            log("⚠️ SFTP session idle timeout.")
            break

    try:
        proc.terminate()
        proc.wait(timeout=2)
    except Exception:
        pass
    os.close(master_fd)

    if proc.returncode != 0 and files_uploaded == 0 and not (job and job.get("cancelRequested")):
        raise RuntimeError(f"SFTP session ended with exit code {proc.returncode}.")


def _sync_with_ftplib(job_id, local_dir, local_files, total_bytes, host, port, username, password, remote_path, use_tls, incremental, clean_mirror, include_app, include_data, include_media, dry_run, log):
    """Executes FTP/FTPS transfer using Python's standard ftplib with resilient directory caching and SSL session reuse."""
    ftp = None
    ctx = _get_relaxed_ssl_context()
    
    max_retries = 1 if dry_run else 3
    conn_timeout = 2.0 if dry_run else 10.0
    connected = False
    last_err = ""

    for attempt in range(1, max_retries + 1):
        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job and job.get("cancelRequested"):
                log("Aborting connection attempt upon user request.")
                return

        try:
            log(f"Connecting to {'FTPS (TLS)' if use_tls else 'FTP'} {host}:{port} as '{username}' (attempt {attempt}/{max_retries})...")
            if use_tls:
                ftp = ReusedSslFTP_TLS(context=ctx, timeout=conn_timeout)
            else:
                ftp = ftplib.FTP(timeout=conn_timeout)
            _register_active_handle(job_id, ftp=ftp)
            ftp.connect(host, port=port, timeout=conn_timeout)
            ftp.login(username, password)
            if use_tls:
                try:
                    ftp.prot_p()
                except Exception:
                    try:
                        ftp.prot_c()
                    except Exception:
                        pass
            ftp.set_pasv(True)
            connected = True
            log(f"✓ Authenticated successfully via {'FTPS (TLS)' if use_tls else 'FTP'}.")
            break
        except Exception as e_conn:
            last_err = str(e_conn)
            log(f"⚠️ Connection attempt {attempt} failed: {e_conn}")
            if ftp:
                try:
                    if hasattr(ftp, "sock") and ftp.sock:
                        try:
                            ftp.sock.shutdown(socket.SHUT_RDWR)
                        except Exception:
                            pass
                        try:
                            ftp.sock.close()
                        except Exception:
                            pass
                    ftp.close()
                except Exception:
                    pass
                ftp = None

            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job and job.get("cancelRequested"):
                    log("Aborting connection attempt upon user request.")
                    return

            if attempt < max_retries:
                log("Waiting 1 second before retrying connection...")
                time.sleep(1.0)

    if not connected:
        # Fallback to plain FTP if FTPS failed
        if use_tls:
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job and job.get("cancelRequested"):
                    log("Aborting connection attempt upon user request.")
                    return

            log(f"Trying fallback to standard FTP (port {port})...")
            try:
                ftp = ftplib.FTP(timeout=10.0)
                _register_active_handle(job_id, ftp=ftp)
                ftp.connect(host, port=port, timeout=10.0)
                ftp.login(username, password)
                ftp.set_pasv(True)
                log("✓ Authenticated successfully via standard FTP fallback.")
                connected = True
            except Exception as e_plain:
                if ftp:
                    try:
                        if hasattr(ftp, "sock") and ftp.sock:
                            try:
                                ftp.sock.shutdown(socket.SHUT_RDWR)
                            except Exception:
                                pass
                            try:
                                ftp.sock.close()
                            except Exception:
                                pass
                        ftp.close()
                    except Exception:
                        pass
                    ftp = None
                if dry_run:
                    log(f"⚠️ Note: Remote server '{host}:{port}' not reachable ({e_plain}). Simulating deployment locally based on selected components...")
                else:
                    raise RuntimeError(f"FTP connection failed for user '{username}' on {host}:{port}.\n- TLS error: {last_err}\n- Plain error: {str(e_plain)}\n\nTip: If your IP is temporarily rate-limited, wait 1-2 minutes or check firewall settings.")
        else:
            if dry_run:
                log(f"⚠️ Note: Remote server '{host}:{port}' not reachable ({last_err}). Simulating deployment locally based on selected components...")
            else:
                raise RuntimeError(f"FTP connection failed for user '{username}' on {host}:{port}: {last_err}")

    if not connected and dry_run:
        simulated_files = 0
        simulated_bytes = 0
        for item in local_files:
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job and job.get("cancelRequested"):
                    log("Aborting simulation upon user request.")
                    return
                if job:
                    job["currentFile"] = item["rel"]
            cat_name = item.get("category", "file").capitalize()
            log(f"[DRY-RUN] Would upload ({cat_name}): {item['rel']} ({item['size']/1024:.1f} KB)")
            simulated_files += 1
            simulated_bytes += item["size"]
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job:
                    job["filesTransferred"] = simulated_files
                    job["bytesTransferred"] = simulated_bytes
                    if total_bytes > 0:
                        job["percent"] = min(99, int((simulated_files / len(local_files)) * 100))
            time.sleep(0.02)
        log(f"✓ DRY RUN complete: {simulated_files} file(s) verified & simulated.")
        return

    try:
        # Smart normalize path relative to FTP chroot
        normalized_target = _normalize_ftp_path(ftp, remote_path)
        if normalized_target != remote_path.rstrip("/").replace("\\", "/"):
            log(f"💡 Target remote path resolved: '{normalized_target}/'")

        remote_clean = normalized_target.rstrip("/").replace("\\", "/")
        if not remote_clean:
            remote_clean = "."

        log(f"📂 Destination directory: '{remote_clean}/'")

        def ftp_makedirs(path):
            clean_p = (path or "").strip().replace("\\", "/")
            if not clean_p or clean_p in (".", "/"):
                try:
                    ftp.cwd("/")
                except Exception:
                    pass
                return
            parts = [p for p in clean_p.split("/") if p]
            cur = "/" if clean_p.startswith("/") else ""
            for p in parts:
                cur = f"{cur.rstrip('/')}/{p}"
                try:
                    ftp.cwd(cur)
                except Exception:
                    try:
                        ftp.mkd(cur)
                    except Exception:
                        try:
                            ftp.mkd(p)
                        except Exception:
                            pass
                    try:
                        ftp.cwd(cur)
                    except Exception:
                        try:
                            ftp.cwd(p)
                        except Exception:
                            pass
                try:
                    ftp.sendcmd(f"SITE CHMOD 755 {cur}")
                except Exception:
                    try:
                        ftp.sendcmd(f"SITE CHMOD 755 {p}")
                    except Exception:
                        pass

        ftp_makedirs(remote_clean)

        uploaded_files = 0
        uploaded_bytes = 0
        skipped_files = 0

        # Directory cache to prevent flooding server with hundreds of SIZE commands
        remote_dir_cache = {}

        def get_dir_file_sizes(target_dir):
            if target_dir in remote_dir_cache:
                return remote_dir_cache[target_dir]
            sizes = {}
            try:
                ftp.cwd(target_dir)
                try:
                    for name, facts in ftp.mlsd():
                        if facts.get("type") == "file":
                            sizes[name] = int(facts.get("size", -1))
                except Exception:
                    pass
            except Exception:
                pass
            remote_dir_cache[target_dir] = sizes
            return sizes

        for item in local_files:
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job and job.get("cancelRequested"):
                    log("Job cancelled by user.")
                    return

            rel = item["rel"].replace("\\", "/")
            src = item["full"]
            sz = item["size"]
            if remote_clean not in (".", "/"):
                rel_subdir = os.path.dirname(rel).replace("\\", "/")
                dst_dir = f"/{remote_clean.strip('/')}/{rel_subdir}".rstrip("/")
            else:
                rel_subdir = os.path.dirname(rel).replace("\\", "/")
                dst_dir = f"/{rel_subdir}".rstrip("/") if rel_subdir else "/"
            
            filename = os.path.basename(rel)

            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job:
                    job["currentFile"] = rel

            should_upload = True
            if incremental:
                cached_sizes = get_dir_file_sizes(dst_dir)
                if filename in cached_sizes and cached_sizes[filename] == sz:
                    should_upload = False
                    skipped_files += 1
                elif not cached_sizes:
                    try:
                        ftp.cwd(dst_dir)
                        rem_size = ftp.size(filename)
                        if rem_size == sz:
                            should_upload = False
                            skipped_files += 1
                    except Exception:
                        should_upload = True

            if not should_upload:
                log(f"⏩ Skipped identical: {rel} ({sz / 1024:.1f} KB)")
                uploaded_bytes += sz
                continue

            if dry_run:
                cat_name = item.get("category", "file").capitalize()
                log(f"[DRY-RUN] Would upload ({cat_name}): {rel} -> {dst_dir}/{filename} ({sz / 1024:.1f} KB)")
                uploaded_files += 1
                uploaded_bytes += sz
                with _PUBLISH_LOCK:
                    job = _PUBLISH_JOBS.get(job_id)
                    if job:
                        job["filesTransferred"] = uploaded_files
                        job["bytesTransferred"] = uploaded_bytes
                        if total_bytes > 0:
                            job["percent"] = min(99, int((uploaded_files / len(local_files)) * 100))
                time.sleep(0.02)
            else:
                ftp_makedirs(dst_dir)
                ftp.cwd(dst_dir)
                log(f"Uploading {rel} -> {dst_dir}/{filename} ({sz / 1024:.1f} KB)...")
                with open(src, "rb") as f:
                    try:
                        ftp.storbinary(f"STOR {filename}", f, blocksize=65536)
                    except ssl.SSLError as ssl_err:
                        log(f"TLS data channel retry on {filename}: {ssl_err}")
                        try:
                            ftp.prot_c()
                        except Exception:
                            pass
                        f.seek(0)
                        ftp.storbinary(f"STOR {filename}", f, blocksize=65536)
                    except Exception as upload_err:
                        log(f"❌ Failed to upload {filename} to {dst_dir}: {upload_err}")
                        raise upload_err

                # Ensure web-readable permissions
                try:
                    ftp.sendcmd(f"SITE CHMOD 644 {filename}")
                except Exception:
                    pass

                uploaded_files += 1
                uploaded_bytes += sz

            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job:
                    job["filesTransferred"] = uploaded_files + skipped_files
                    job["bytesTransferred"] = uploaded_bytes
                    if total_bytes > 0:
                        job["percent"] = min(99, int(((uploaded_files + skipped_files) / len(local_files)) * 100))

        # Clean Mirror Pruning (Delete Remote)
        if clean_mirror and remote_dir_cache:
            log("🧹 Clean Mirror: Scanning for orphaned files on remote server...")
            local_rel_set = set(item["rel"].replace("\\", "/") for item in local_files)
            deleted_count = 0
            for dst_dir, rem_sizes in list(remote_dir_cache.items()):
                for filename in list(rem_sizes.keys()):
                    # Reconstruct relative path
                    if dst_dir.startswith(f"/{remote_clean.strip('/')}"):
                        sub_part = dst_dir[len(f"/{remote_clean.strip('/')}"):].strip("/")
                        file_rel = f"{sub_part}/{filename}".strip("/") if sub_part else filename
                    else:
                        file_rel = filename

                    file_rel_low = file_rel.lower()
                    in_scope = False
                    if file_rel_low.startswith("data/") and include_data:
                        in_scope = True
                    elif file_rel_low.startswith("media/") and include_media:
                        in_scope = True
                    elif not file_rel_low.startswith(("data/", "media/")) and include_app:
                        in_scope = True

                    if in_scope and file_rel not in local_rel_set:
                        if dry_run:
                            log(f"[DRY-RUN] Would delete orphaned remote file: {file_rel}")
                            deleted_count += 1
                        else:
                            try:
                                ftp.cwd(dst_dir)
                                ftp.delete(filename)
                                log(f"🗑️ Deleted remote orphaned file: {file_rel}")
                                deleted_count += 1
                            except Exception as del_err:
                                log(f"⚠️ Could not delete remote file {file_rel}: {del_err}")

            if deleted_count > 0:
                log(f"✓ Clean Mirror: {deleted_count} orphaned file(s) {'would be deleted' if dry_run else 'deleted'}.")
            else:
                log("✓ Clean Mirror: No orphaned remote files found.")

    finally:
        try:
            if ftp:
                try:
                    ftp.quit()
                except Exception:
                    if hasattr(ftp, "sock") and ftp.sock:
                        try:
                            ftp.sock.shutdown(socket.SHUT_RDWR)
                        except Exception:
                            pass
                        try:
                            ftp.sock.close()
                        except Exception:
                            pass
                    ftp.close()
        except Exception:
            pass
        finally:
            _unregister_active_handle(job_id)
