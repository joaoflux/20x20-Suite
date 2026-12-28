#!/usr/bin/env python3
"""
PechaKucha Remote Publisher & Synchronization Engine.
Supports SFTP (SSH with PTY interactive bridge), FTPS (FTP over TLS), and standard FTP
with resilient directory replication, auto-reconnect on socket disconnects / connection resets,
true incremental resume sync, and real-time activity log streaming.
"""

import os
import sys
try:
    import pty
except ImportError:
    pty = None
import time
import uuid
import ssl
import select
import socket
import ftplib
import threading
import subprocess
import shutil
import re
import json
import copy
import tempfile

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


def _configure_socket_keepalive(sock):
    """Enables TCP SO_KEEPALIVE and configures idle/interval/count probe parameters."""
    if not sock:
        return
    try:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_KEEPALIVE, 1)
        # macOS / BSD TCP keepalive settings (in seconds)
        if hasattr(socket, "TCP_KEEPALIVE"):
            sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_KEEPALIVE, 30)
        # Linux TCP keepalive settings
        if hasattr(socket, "TCP_KEEPIDLE"):
            sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_KEEPIDLE, 30)
        if hasattr(socket, "TCP_KEEPINTVL"):
            sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_KEEPINTVL, 10)
        if hasattr(socket, "TCP_KEEPCNT"):
            sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_KEEPCNT, 5)
    except Exception:
        pass


def _get_relaxed_ssl_context():
    """Creates SSL context suitable for shared hosting cluster certificates."""
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    return ctx


class ResilientFTP_TLS(ftplib.FTP_TLS):
    """
    Enhanced FTPS client with SSL session reuse, TCP keep-alives,
    and configurable data transfer timeouts.
    """
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._data_timeout = kwargs.get("timeout", 60.0)

    def connect(self, host='', port=0, timeout=-999):
        res = super().connect(host=host, port=port, timeout=timeout)
        if self.sock:
            _configure_socket_keepalive(self.sock)
        return res

    def ntransfercmd(self, cmd, rest=None):
        conn, size = ftplib.FTP.ntransfercmd(self, cmd, rest)
        if conn:
            _configure_socket_keepalive(conn)
            if self._data_timeout:
                conn.settimeout(self._data_timeout)
        if self._prot_p:
            session = getattr(self.sock, "session", None)
            conn = self.context.wrap_socket(
                conn,
                server_hostname=self.host,
                session=session
            )
            if conn:
                _configure_socket_keepalive(conn)
                if self._data_timeout:
                    conn.settimeout(self._data_timeout)
        return conn, size


class ResilientFTP(ftplib.FTP):
    """
    Enhanced plain FTP client with TCP keep-alives
    and configurable data transfer timeouts.
    """
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._data_timeout = kwargs.get("timeout", 60.0)

    def connect(self, host='', port=0, timeout=-999):
        res = super().connect(host=host, port=port, timeout=timeout)
        if self.sock:
            _configure_socket_keepalive(self.sock)
        return res

    def ntransfercmd(self, cmd, rest=None):
        conn, size = super().ntransfercmd(cmd, rest)
        if conn:
            _configure_socket_keepalive(conn)
            if self._data_timeout:
                conn.settimeout(self._data_timeout)
        return conn, size


# Backward compatibility alias
ReusedSslFTP_TLS = ResilientFTP_TLS


def _parse_ftp_list_line(line):
    """
    Parses a single line from FTP LIST command (Unix or DOS format).
    Returns (filename, size_bytes) or None if unparseable or directory.
    """
    line = (line or "").strip()
    if not line or line.startswith("total "):
        return None

    # 1. Unix format:
    # Standard 9-column: -rw-r--r-- 1 user group 1234567 Jan 15 12:34 file.png
    # Standard 8-column (no group): -rw-r--r-- 1 user 1234567 Jan 15 12:34 file.png
    if line.startswith("-"):
        # Regex matching standard Unix ftp listing
        # e.g.: -rw-r--r--   1 owner group     1234 Jan 15 12:34 filename.ext
        # e.g.: -rw-r--r--   1 owner           1234 Jan 15  2023 filename.ext
        m_unix = re.match(
            r'^[-][-rwxstST]{9}\+?\s+\d+\s+(?:\S+\s+){1,2}(\d+)\s+(?:[A-Za-z]{3}\s+\d+|\d+\s+[A-Za-z]{3})\s+(?:\d{1,2}:\d{2}|\d{4})\s+(.+)$',
            line
        )
        if m_unix:
            size_str, name = m_unix.groups()
            name = name.strip()
            if name not in (".", ".."):
                try:
                    return (name, int(size_str))
                except ValueError:
                    pass

        # Fallback split check for 9-column unix
        parts = line.split(None, 8)
        if len(parts) >= 9:
            try:
                name = parts[8].strip()
                if name not in (".", ".."):
                    return (name, int(parts[4]))
            except ValueError:
                pass

        # Fallback split check for 8-column unix
        parts8 = line.split(None, 7)
        if len(parts8) >= 8:
            try:
                name = parts8[7].strip()
                if name not in (".", ".."):
                    return (name, int(parts8[3]))
            except ValueError:
                pass

    # 2. DOS format: 01-15-24 01:23PM 1234567 file.png (or <DIR>)
    m_dos = re.match(r'^\d{2}-\d{2}-\d{2,4}\s+\d{2}:\d{2}(?:[AP]M)?\s+(?:<DIR>|(\d+))\s+(.+)$', line, re.IGNORECASE)
    if m_dos:
        size_str, name = m_dos.groups()
        if not size_str or size_str.upper() == "<DIR>":
            return None  # Directory
        name = name.strip()
        if name in (".", ".."):
            return None
        try:
            return (name, int(size_str))
        except ValueError:
            return None

    return None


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
    if rel_low in ("index.html", "eventplayer.html", "singletalkplayer.html", "favicon.ico", "favicon.png", "apple-touch-icon.png", "robots.txt", ".htaccess"):
        return "app"
    if rel_low.startswith(("css/", "js/", "assets/", "fonts/", "templates/", "img/ui/", "images/ui/")):
        if not rel_low.endswith((".mp3", ".m4a", ".wav", ".ogg", ".aac", ".flac", ".mp4", ".webm", ".mov", ".mkv")):
            return "app"

    # 3. Everything else is Media (slides, audio tracks, talk image directories, etc.)
    return "media"


def _normalize_rel_media_path(raw_path):
    """
    Normalizes a relative media path from archive.json (e.g. 'media/PK_27/05/01.jpg').
    Returns None for empty values, external URLs, data URIs, or unsafe traversal paths.
    """
    if not isinstance(raw_path, str):
        return None
    p = raw_path.strip().replace("\\", "/")
    if not p:
        return None
    p_low = p.lower()
    if p_low.startswith(("http://", "https://", "data:", "blob:", "//")):
        return None
    while p.startswith("./"):
        p = p[2:]
    p = p.strip("/")
    if not p:
        return None
    parts = [seg for seg in p.split("/") if seg]
    if not parts or any(seg in (".", "..") for seg in parts):
        return None
    return "/".join(parts)


def _extract_talk_media_paths(talk):
    """Extracts all normalized relative media file paths referenced by a single talk object."""
    paths = set()
    if not isinstance(talk, dict):
        return paths

    slides = talk.get("slides")
    if isinstance(slides, list):
        for s in slides:
            norm = _normalize_rel_media_path(s)
            if norm:
                paths.add(norm)

    for key in ("thumbnail", "audio", "audioFile", "poster", "video"):
        val = talk.get(key)
        norm = _normalize_rel_media_path(val)
        if norm:
            paths.add(norm)

    return paths


def analyze_hidden_content(local_dir):
    """
    Inspects data/archive.json inside local_dir to identify hidden events and talks,
    collect media files exclusively belonging to hidden talks (never touching files
    still referenced by visible talks), collect exclusive emptyable talk/event media
    directories, and construct a sanitized copy of archive.json with all hidden
    events and talks stripped out.
    """
    result = {
        "has_archive_json": False,
        "hidden_events_count": 0,
        "hidden_talks_count": 0,
        "hidden_media_files": [],
        "hidden_media_dirs": [],
        "sanitized_archive_data": None,
        "referenced_media": set(),
    }

    data_json_path = os.path.join(local_dir, "data", "archive.json")
    if not os.path.exists(data_json_path):
        return result

    try:
        with open(data_json_path, "r", encoding="utf-8") as f:
            archive_data = json.load(f)
    except Exception:
        return result

    if not isinstance(archive_data, dict):
        return result

    result["has_archive_json"] = True

    visible_files = set()
    raw_hidden_files = set()
    hidden_talk_ids = set()
    sanitized_events = []
    hidden_events_count = 0
    hidden_talks_count = 0

    for ev in archive_data.get("events", []):
        if not isinstance(ev, dict):
            continue
        is_ev_hidden = (ev.get("hidden") is True) or (ev.get("included", True) is False)
        if is_ev_hidden:
            hidden_events_count += 1

        visible_talks = []
        for talk in ev.get("talks", []):
            if not isinstance(talk, dict):
                continue
            is_talk_hidden = is_ev_hidden or (talk.get("hidden") is True) or (talk.get("included", True) is False)
            talk_media = _extract_talk_media_paths(talk)
            if is_talk_hidden:
                hidden_talks_count += 1
                raw_hidden_files.update(talk_media)
                if talk.get("id") is not None:
                    hidden_talk_ids.add(talk.get("id"))
            else:
                visible_files.update(talk_media)
                visible_talks.append(copy.deepcopy(talk))

        if not is_ev_hidden and visible_talks:
            ev_copy = copy.deepcopy(ev)
            ev_copy["talks"] = visible_talks
            ev_copy["talkCount"] = len(visible_talks)
            sanitized_events.append(ev_copy)

    # Safety guard: never exclude or delete any file still referenced by a visible talk
    hidden_files = set(raw_hidden_files - visible_files)

    # Identify exclusive talk-level media directories (e.g. media/<event>/<slot>)
    # and also check if an entire event-level media directory (media/<event>) is now exclusive
    exclusive_talk_dirs = set()
    candidate_event_dirs = set()
    for rel_p in list(hidden_files):
        parent_dir = os.path.dirname(rel_p).replace("\\", "/").strip("/")
        parts = parent_dir.split("/") if parent_dir else []
        # Talk directory is typically media/<event>/<slot> (depth >= 3 under root)
        if len(parts) >= 3 and parts[0].lower() == "media":
            prefix = parent_dir + "/"
            if not any(vf.startswith(prefix) for vf in visible_files):
                exclusive_talk_dirs.add(parent_dir)
                # Also collect any unreferenced local files sitting inside that exclusive talk dir
                local_talk_dir = os.path.join(local_dir, parent_dir)
                if os.path.isdir(local_talk_dir):
                    for walk_root, _, walk_files in os.walk(local_talk_dir):
                        for wf in walk_files:
                            wf_full = os.path.join(walk_root, wf)
                            if not os.path.islink(wf_full):
                                wf_rel = os.path.relpath(wf_full, local_dir).replace("\\", "/")
                                if wf_rel not in visible_files:
                                    hidden_files.add(wf_rel)
                # Track parent event dir (media/<event>) in case all talks in that event are hidden
                event_dir = "/".join(parts[:2])
                candidate_event_dirs.add(event_dir)

    hidden_dirs = set(exclusive_talk_dirs)
    for ev_dir in candidate_event_dirs:
        ev_prefix = ev_dir + "/"
        if not any(vf.startswith(ev_prefix) for vf in visible_files):
            hidden_dirs.add(ev_dir)

    # Construct sanitized archive.json payload
    sanitized = copy.deepcopy(archive_data)
    sanitized["events"] = sanitized_events
    sanitized["totalEvents"] = len(sanitized_events)
    sanitized["totalTalks"] = sum(len(e.get("talks", [])) for e in sanitized_events)
    sanitized["totalSlides"] = sum(
        sum(t.get("slideCount", len(t.get("slides", []))) for t in e.get("talks", []))
        for e in sanitized_events
    )
    if isinstance(sanitized.get("startPage"), dict):
        if sanitized["startPage"].get("featuredTalkId") in hidden_talk_ids:
            sanitized["startPage"]["featuredTalkId"] = None

    result["hidden_events_count"] = hidden_events_count
    result["hidden_talks_count"] = hidden_talks_count
    result["hidden_media_files"] = sorted(hidden_files)
    # Sort deepest directories first so child talk folders are removed before parent event folders
    result["hidden_media_dirs"] = sorted(hidden_dirs, key=lambda d: (d.count("/"), d), reverse=True)
    result["sanitized_archive_data"] = sanitized
    result["referenced_media"] = visible_files | raw_hidden_files
    return result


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
        local_dir = os.path.join(base_dir, "events", slug_clean)
    if not os.path.exists(local_dir):
        local_dir = os.path.join(base_dir, "archives", slug_clean)
    if not os.path.exists(local_dir):
        return {"success": False, "error": f"Site, event, or talk directory '{slug_clean}' not found."}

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
    hidden_events_count = 0
    hidden_talks_count = 0
    missing_slides = []
    missing_audio = []
    referenced_slide_count = 0
    referenced_audio_count = 0
    referenced_media = set()

    for ev in events:
        is_ev_hidden = (ev.get("hidden") is True) or (ev.get("included", True) is False)
        if is_ev_hidden:
            hidden_events_count += 1
        for talk in ev.get("talks", []):
            is_talk_hidden = is_ev_hidden or (talk.get("hidden") is True) or (talk.get("included", True) is False)
            if is_talk_hidden:
                hidden_talks_count += 1
            total_talks += 1
            slides = talk.get("slides", [])
            referenced_slide_count += len(slides)
            for s in slides:
                s_clean = s.replace("\\", "/").strip("/")
                referenced_media.add(s_clean)
                slide_full = os.path.join(local_dir, s)
                if not is_talk_hidden and not os.path.exists(slide_full):
                    missing_slides.append(s)

            audio = talk.get("audio") or talk.get("audioFile")
            if audio:
                referenced_audio_count += 1
                a_clean = audio.replace("\\", "/").strip("/")
                referenced_media.add(a_clean)
                audio_full = os.path.join(local_dir, audio)
                if not is_talk_hidden and not os.path.exists(audio_full):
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

    has_index = os.path.exists(os.path.join(local_dir, "index.html"))
    has_styles = os.path.exists(os.path.join(local_dir, "css", "styles.css"))
    has_js = os.path.exists(os.path.join(local_dir, "js", "app.js")) or os.path.exists(os.path.join(local_dir, "js", "event-player.js"))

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
    if hidden_talks_count > 0 or hidden_events_count > 0:
        summary += (
            f"\n🔒 Hidden Content:\n"
            f"- {hidden_talks_count} hidden talk(s) / {hidden_events_count} hidden event(s) detected.\n"
            f"  When 'Remove hidden talks & files from server' is checked, these will be stripped from published archive.json and their media removed from the server.\n"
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
                ftp = ResilientFTP_TLS(context=ctx, timeout=15.0)
            else:
                ftp = ResilientFTP(timeout=15.0)
            ftp.connect(host, port=port, timeout=15.0)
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
                ftp = ResilientFTP(timeout=15.0)
                ftp.connect(host, port=port, timeout=15.0)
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
            ftp.sock.settimeout(5.0)
            raw_nlst = ftp.nlst()
            root_items = [f for f in raw_nlst if f not in (".", "..")]
            ftp.sock.settimeout(15.0)
        except Exception:
            try:
                ftp.sock.settimeout(15.0)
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

    if not pty:
        return {"success": False, "error": "SFTP interactive PTY is not supported on Windows."}

    master_fd, slave_fd = pty.openpty()
    target = f"{username}@{host}" if username else host
    cmd = [
        sftp_bin,
        "-P", str(port),
        "-o", "StrictHostKeyChecking=accept-new",
        "-o", "ConnectTimeout=15",
        "-o", "ServerAliveInterval=15",
        "-o", "ServerAliveCountMax=6",
        "-o", "TCPKeepAlive=yes",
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

    while time.time() - start_time < 15:
        r, _, _ = select.select([master_fd], [], [], 0.2)
        if r:
            try:
                chunk = os.read(master_fd, 1024).decode("utf-8", errors="replace")
                if not chunk:
                    break
                output.append(chunk)

                # Check for password prompt
                if not password_sent and ("password:" in chunk.lower() or "passphrase:" in chunk.lower()):
                    time.sleep(0.1)
                    os.write(master_fd, f"{password}\n".encode("utf-8"))
                    password_sent = True
                    continue

                # Check for successful sftp prompt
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
                f"Note: The server at {host} is currently rejecting connections on Port 22.\n\n"
                f"You can use 'FTPS (SSL/TLS - Port 21)' in the Publish tab to sync without waiting."
            )
        elif not error_msg:
            lines = [l.strip() for l in full_out.splitlines() if l.strip()]
            error_msg = lines[-1] if lines else "SFTP session timed out or closed."

        return {"success": False, "error": error_msg}


def start_sync_job(base_dir, archive_slug, host, port=None, username="", password="", key_path="", remote_path="", options=None):
    """
    Spawns an asynchronous background sync job to deploy local site/event/talk to remote destination.
    """
    options = options or {}
    slug_clean = (archive_slug or "").strip()
    if slug_clean.endswith(".html"):
        slug_clean = os.path.splitext(slug_clean)[0]

    local_dir = os.path.join(base_dir, "sites", slug_clean)
    if not os.path.exists(local_dir):
        local_dir = os.path.join(base_dir, "talks", slug_clean)
    if not os.path.exists(local_dir):
        local_dir = os.path.join(base_dir, "events", slug_clean)
    if not os.path.exists(local_dir):
        local_dir = os.path.join(base_dir, "archives", slug_clean)
    if not os.path.exists(local_dir):
        return {"success": False, "error": f"Local site, event, or talk '{slug_clean}' not found."}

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


class FTPConnectionManager:
    """
    Manages persistent, auto-reconnecting FTP/FTPS connections with TCP keep-alives,
    transparent retry on socket resets ([Errno 54], broken pipe, timeout),
    and multi-layer remote directory file size discovery (MLSD, LIST parsing, SIZE fallback).
    """
    def __init__(self, job_id, host, port, username, password, remote_path, use_tls, log_fn):
        self.job_id = job_id
        self.host = host
        self.port = port
        self.username = username
        self.password = password
        self.remote_path = remote_path
        self.use_tls = use_tls
        self.log = log_fn
        self.ftp = None
        self.ctx = _get_relaxed_ssl_context()
        self.normalized_target = None
        self.remote_clean = None
        self.created_dirs = set()
        self.dir_cache = {}

    def connect(self, max_retries=5, conn_timeout=30.0, data_timeout=60.0):
        self.close()
        last_err = ""
        for attempt in range(1, max_retries + 1):
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(self.job_id)
                if job and job.get("cancelRequested"):
                    return False

            try:
                if attempt > 1:
                    self.log(f"🔄 Reconnecting to {'FTPS (TLS)' if self.use_tls else 'FTP'} {self.host}:{self.port} (attempt {attempt}/{max_retries})...")
                else:
                    self.log(f"Connecting to {'FTPS (TLS)' if self.use_tls else 'FTP'} {self.host}:{self.port} as '{self.username}'...")

                if self.use_tls:
                    ftp = ResilientFTP_TLS(context=self.ctx, timeout=conn_timeout)
                else:
                    ftp = ResilientFTP(timeout=conn_timeout)

                ftp._data_timeout = data_timeout
                _register_active_handle(self.job_id, ftp=ftp)
                ftp.connect(self.host, port=self.port, timeout=conn_timeout)
                ftp.login(self.username, self.password)

                if self.use_tls:
                    try:
                        ftp.prot_p()
                    except Exception:
                        try:
                            ftp.prot_c()
                        except Exception:
                            pass

                ftp.set_pasv(True)
                self.ftp = ftp

                if self.normalized_target is None:
                    self.normalized_target = _normalize_ftp_path(ftp, self.remote_path)
                    self.remote_clean = self.normalized_target.rstrip("/").replace("\\", "/") or "."

                self.log(f"✓ {'Re-connected' if attempt > 1 else 'Authenticated'} successfully via {'FTPS (TLS)' if self.use_tls else 'FTP'}.")
                return True
            except Exception as e:
                last_err = str(e)
                self.close()
                with _PUBLISH_LOCK:
                    job = _PUBLISH_JOBS.get(self.job_id)
                    if job and job.get("cancelRequested"):
                        return False
                if attempt < max_retries:
                    backoff = min(10.0, attempt * 2.0)
                    self.log(f"⚠️ Connection attempt {attempt} failed: {e}. Retrying in {backoff:.1f}s...")
                    time.sleep(backoff)

        # Fallback to plain FTP if FTPS failed
        if self.use_tls:
            self.log(f"Trying fallback to standard FTP (port {self.port})...")
            try:
                ftp = ResilientFTP(timeout=conn_timeout)
                ftp._data_timeout = data_timeout
                _register_active_handle(self.job_id, ftp=ftp)
                ftp.connect(self.host, port=self.port, timeout=conn_timeout)
                ftp.login(self.username, self.password)
                ftp.set_pasv(True)
                self.ftp = ftp
                self.use_tls = False
                if self.normalized_target is None:
                    self.normalized_target = _normalize_ftp_path(ftp, self.remote_path)
                    self.remote_clean = self.normalized_target.rstrip("/").replace("\\", "/") or "."
                self.log("✓ Authenticated successfully via standard FTP fallback.")
                return True
            except Exception as e_plain:
                self.close()
                raise RuntimeError(f"FTP connection failed for user '{self.username}' on {self.host}:{self.port}.\n- TLS error: {last_err}\n- Plain error: {e_plain}")
        else:
            raise RuntimeError(f"FTP connection failed for user '{self.username}' on {self.host}:{self.port}: {last_err}")

    def close(self):
        if self.ftp:
            try:
                if hasattr(self.ftp, "sock") and self.ftp.sock:
                    try:
                        self.ftp.sock.shutdown(socket.SHUT_RDWR)
                    except Exception:
                        pass
                    try:
                        self.ftp.sock.close()
                    except Exception:
                        pass
                self.ftp.close()
            except Exception:
                pass
            self.ftp = None
        _unregister_active_handle(self.job_id)

    def ensure_connected(self):
        if not self.ftp:
            return self.connect()
        try:
            self.ftp.voidcmd("NOOP")
            return True
        except Exception:
            return self.connect()

    def makedirs(self, path):
        clean_p = (path or "").strip().replace("\\", "/")
        if not clean_p or clean_p in (".", "/"):
            return
        if clean_p in self.created_dirs:
            return
        parts = [p for p in clean_p.split("/") if p]
        cur = "/" if clean_p.startswith("/") else ""
        for p in parts:
            cur = f"{cur.rstrip('/')}/{p}"
            if cur in self.created_dirs:
                continue
            try:
                self.ftp.cwd(cur)
                self.created_dirs.add(cur)
            except Exception:
                try:
                    self.ftp.mkd(cur)
                    self.created_dirs.add(cur)
                except Exception:
                    try:
                        self.ftp.mkd(p)
                        self.created_dirs.add(cur)
                    except Exception:
                        pass
                try:
                    self.ftp.cwd(cur)
                except Exception:
                    try:
                        self.ftp.cwd(p)
                    except Exception:
                        pass
            try:
                self.ftp.sendcmd(f"SITE CHMOD 755 {cur}")
            except Exception:
                pass

    def get_remote_file_sizes(self, target_dir):
        """
        Discovers file sizes in target_dir using a multi-layer strategy:
        1. MLSD (RFC 3659)
        2. LIST parsing (Unix and DOS listing formats)
        3. Caching to prevent redundant network round-trips
        """
        if target_dir in self.dir_cache:
            return self.dir_cache[target_dir]

        sizes = {}
        try:
            self.ensure_connected()
            self.ftp.cwd(target_dir)

            # Layer 1: MLSD
            mlsd_worked = False
            try:
                for name, facts in self.ftp.mlsd():
                    if facts.get("type") == "file":
                        sz_val = facts.get("size")
                        if sz_val is not None:
                            sizes[name] = int(sz_val)
                            mlsd_worked = True
            except Exception:
                mlsd_worked = False

            # Layer 2: LIST parsing fallback
            if not mlsd_worked:
                list_lines = []
                try:
                    self.ftp.retrlines("LIST", list_lines.append)
                    for line in list_lines:
                        parsed = _parse_ftp_list_line(line)
                        if parsed:
                            sizes[parsed[0]] = parsed[1]
                except Exception:
                    pass
        except Exception:
            pass

        self.dir_cache[target_dir] = sizes
        return sizes

    def upload_file_with_retry(self, src_path, dst_dir, filename, sz, max_file_retries=5):
        """
        Uploads a single file, automatically recovering from socket errors,
        broken pipes, or connection resets ([Errno 54]).
        """
        for attempt in range(1, max_file_retries + 1):
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(self.job_id)
                if job and job.get("cancelRequested"):
                    return False

            try:
                self.ensure_connected()
                self.makedirs(dst_dir)
                self.ftp.cwd(dst_dir)

                with open(src_path, "rb") as f:
                    try:
                        self.ftp.storbinary(f"STOR {filename}", f, blocksize=65536)
                    except ssl.SSLError as ssl_err:
                        self.log(f"TLS data channel retry on '{filename}': {ssl_err}")
                        try:
                            self.ftp.prot_c()
                        except Exception:
                            pass
                        f.seek(0)
                        self.ftp.storbinary(f"STOR {filename}", f, blocksize=65536)

                try:
                    self.ftp.sendcmd(f"SITE CHMOD 644 {filename}")
                except Exception:
                    pass

                # Update directory cache with freshly uploaded file size
                if dst_dir in self.dir_cache:
                    self.dir_cache[dst_dir][filename] = sz

                return True
            except (OSError, ssl.SSLError, EOFError, *ftplib.all_errors) as net_err:
                self.close()
                with _PUBLISH_LOCK:
                    job = _PUBLISH_JOBS.get(self.job_id)
                    if job and job.get("cancelRequested"):
                        return False

                if attempt < max_file_retries:
                    backoff = min(12.0, attempt * 2.0)
                    self.log(f"⚠️ Connection dropped during upload of '{filename}' ({net_err}). Reconnecting in {backoff:.1f}s (retry {attempt}/{max_file_retries})...")
                    time.sleep(backoff)
                else:
                    self.log(f"❌ Failed to upload '{filename}' after {max_file_retries} attempts: {net_err}")
                    raise net_err

    def _remote_dir_for_rel(self, rel_subdir):
        remote_clean = self.remote_clean or "."
        clean_sub = (rel_subdir or "").replace("\\", "/").strip("/")
        if remote_clean not in (".", "/"):
            return f"/{remote_clean.strip('/')}/{clean_sub}".rstrip("/")
        return f"/{clean_sub}".rstrip("/") if clean_sub else "/"

    def delete_remote_hidden_files(self, hidden_files, hidden_dirs=None):
        """
        Deletes remote media files belonging to hidden talks (and removes any
        now-empty exclusive hidden talk/event directories). Silently skips files
        or directories that are already absent on the remote server.
        """
        hidden_files = hidden_files or []
        hidden_dirs = hidden_dirs or []
        if not hidden_files and not hidden_dirs:
            return 0

        self.log(f"🔒 Hidden Content Removal: Checking {len(hidden_files)} hidden talk media file(s) on remote server...")

        # Group hidden files by their remote parent directory
        files_by_dir = {}
        for rel in hidden_files:
            rel_norm = rel.replace("\\", "/").strip("/")
            rel_subdir = os.path.dirname(rel_norm).replace("\\", "/")
            fname = os.path.basename(rel_norm)
            dst_dir = self._remote_dir_for_rel(rel_subdir)
            files_by_dir.setdefault(dst_dir, []).append((rel_norm, fname))

        deleted_count = 0
        for dst_dir, file_entries in files_by_dir.items():
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(self.job_id)
                if job and job.get("cancelRequested"):
                    return deleted_count

            # Check whether the remote directory exists
            dir_exists = False
            for attempt in range(1, 4):
                try:
                    self.ensure_connected()
                    self.ftp.cwd(dst_dir)
                    dir_exists = True
                    break
                except ftplib.error_perm:
                    dir_exists = False
                    break
                except (OSError, ssl.SSLError, EOFError, *ftplib.all_errors):
                    self.close()
                    if attempt < 3:
                        time.sleep(attempt * 1.5)

            if not dir_exists:
                continue

            remote_sizes = self.get_remote_file_sizes(dst_dir)
            for rel_norm, fname in file_entries:
                with _PUBLISH_LOCK:
                    job = _PUBLISH_JOBS.get(self.job_id)
                    if job and job.get("cancelRequested"):
                        return deleted_count

                # If directory listing succeeded and the file isn't listed, skip DELE round-trip
                if remote_sizes and fname not in remote_sizes:
                    continue

                for attempt in range(1, 4):
                    try:
                        self.ensure_connected()
                        self.ftp.cwd(dst_dir)
                        self.ftp.delete(fname)
                        deleted_count += 1
                        if dst_dir in self.dir_cache:
                            self.dir_cache[dst_dir].pop(fname, None)
                        self.log(f"🗑️ Removed hidden talk file from server: {rel_norm}")
                        break
                    except ftplib.error_perm:
                        # Already absent or not deletable
                        break
                    except (OSError, ssl.SSLError, EOFError, *ftplib.all_errors) as net_err:
                        self.close()
                        if attempt < 3:
                            self.log(f"⚠️ Connection dropped while deleting '{rel_norm}' ({net_err}). Retrying...")
                            time.sleep(attempt * 1.5)
                        else:
                            self.log(f"⚠️ Could not delete hidden file '{rel_norm}': {net_err}")

        # Attempt to remove empty exclusive hidden talk/event directories (deepest first)
        removed_dirs = 0
        for rel_dir in hidden_dirs:
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(self.job_id)
                if job and job.get("cancelRequested"):
                    return deleted_count
            dst_dir = self._remote_dir_for_rel(rel_dir)
            parent_dir = os.path.dirname(dst_dir).replace("\\", "/") or "/"
            try:
                self.ensure_connected()
                try:
                    self.ftp.cwd(parent_dir)
                except Exception:
                    pass
                self.ftp.rmd(dst_dir)
                removed_dirs += 1
                self.dir_cache.pop(dst_dir, None)
                self.created_dirs.discard(dst_dir)
                self.log(f"🗑️ Removed empty hidden talk directory: {rel_dir}")
            except Exception:
                # Directory either didn't exist or is not empty — safe to ignore
                pass

        if deleted_count > 0 or removed_dirs > 0:
            self.log(f"✓ Hidden Content Removal: Deleted {deleted_count} file(s) and {removed_dirs} empty directory(ies) from server.")
        else:
            self.log("✓ Hidden Content Removal: No hidden talk media files were present on server.")

        return deleted_count


def _run_sync_worker(job_id, local_dir, slug, host, port, username, password, key_path, remote_path, protocol, options):
    """Worker function executed inside a daemon thread."""
    def log(msg):
        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job:
                job["logs"].append(f"[{time.strftime('%H:%M:%S')}] {msg}")
                if len(job["logs"]) > 400:
                    job["logs"] = job["logs"][-400:]

    sanitized_tmp_path = None
    try:
        log(f"Starting {protocol.upper()} deployment of '{slug}' to {username}@{host}:{port} -> {remote_path}...")

        # Analyze hidden talks/events before scanning/filtering files
        remove_hidden = _is_truthy(options.get("removeHiddenFromServer"), default=True)
        hidden_info = analyze_hidden_content(local_dir)
        referenced_media = hidden_info.get("referenced_media", set())
        has_hidden_content = (hidden_info["hidden_talks_count"] > 0) or (hidden_info["hidden_events_count"] > 0)
        hidden_files_set = set(hidden_info["hidden_media_files"]) if remove_hidden else set()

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
            if rel_low in ("index.html", "eventplayer.html", "singletalkplayer.html"):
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

        local_files.sort(key=_file_priority)

        is_dry_run = _is_truthy(options.get("dryRun"), default=False)
        sync_mode = str(options.get("syncMode", "incremental")).lower().strip()
        is_incremental = (sync_mode == "incremental") and _is_truthy(options.get("incremental"), default=True)
        if sync_mode in ("replace_all", "replace", "always_replace"):
            is_incremental = False

        clean_mirror = _is_truthy(options.get("cleanMirror"), default=False) or _is_truthy(options.get("deleteRemote"), default=False)

        # Component filter flags
        has_inc_flags = ("includeApp" in options) or ("includeData" in options) or ("includeMedia" in options)
        if has_inc_flags:
            include_app = _is_truthy(options.get("includeApp"), default=False)
            include_data = _is_truthy(options.get("includeData"), default=False)
            include_media = _is_truthy(options.get("includeMedia"), default=False)
        else:
            include_app = True
            include_data = True
            include_media = True

        # Prepare sanitized temporary data/archive.json if hidden content removal is active
        if remove_hidden and include_data and hidden_info["has_archive_json"] and has_hidden_content:
            tmp_fd, sanitized_tmp_path = tempfile.mkstemp(prefix="pk_sanitized_archive_", suffix=".json")
            with os.fdopen(tmp_fd, "w", encoding="utf-8") as tmp_f:
                json.dump(hidden_info["sanitized_archive_data"], tmp_f, indent=2, ensure_ascii=False)
            sanitized_size = os.path.getsize(sanitized_tmp_path)
            for item in local_files:
                if item["rel"].replace("\\", "/").lower() == "data/archive.json":
                    item["full"] = sanitized_tmp_path
                    item["size"] = sanitized_size
                    item["alwaysUpload"] = True
                    item["sanitized"] = True
                    break
        elif remove_hidden and include_data and hidden_info["has_archive_json"]:
            # Always re-upload archive.json when remove_hidden is enabled so visibility toggles
            # (e.g. unhiding a previously hidden talk) never risk an accidental size-match skip
            for item in local_files:
                if item["rel"].replace("\\", "/").lower() == "data/archive.json":
                    item["alwaysUpload"] = True
                    break

        filtered_files = []
        skipped_hidden_upload_count = 0
        for item in local_files:
            rel_norm = item["rel"].replace("\\", "/").strip("/")
            cat = classify_archive_file(item["rel"], referenced_media)
            item["category"] = cat
            if cat == "media" and remove_hidden and rel_norm in hidden_files_set:
                skipped_hidden_upload_count += 1
                continue
            if cat == "data" and include_data:
                filtered_files.append(item)
            elif cat == "media" and include_media:
                filtered_files.append(item)
            elif cat == "app" and include_app:
                filtered_files.append(item)

        hidden_files_to_delete = list(hidden_info["hidden_media_files"]) if (remove_hidden and (include_data or include_media)) else []
        hidden_dirs_to_remove = list(hidden_info["hidden_media_dirs"]) if (remove_hidden and (include_data or include_media)) else []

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
        log(f"Sync Mode: {'Incremental Sync (skips unchanged files)' if is_incremental else 'Always Replace Remote'} | Clean Mirror: {'Enabled (prunes orphaned remote files)' if clean_mirror else 'Disabled (Safe Mode)'}")
        if remove_hidden:
            if has_hidden_content:
                log(
                    f"🔒 Remove Hidden Talks & Files: Enabled "
                    f"({hidden_info['hidden_talks_count']} hidden talk(s), {hidden_info['hidden_events_count']} hidden event(s) stripped from published archive.json; "
                    f"{skipped_hidden_upload_count} hidden file(s) excluded from upload; "
                    f"{len(hidden_files_to_delete)} file(s) queued for remote removal)."
                )
            else:
                log("🔒 Remove Hidden Talks & Files: Enabled (no hidden talks or events found).")
        else:
            log("🔓 Remove Hidden Talks & Files: Disabled (hidden talks & media files will remain on server).")
        log(f"Found {len(local_files)} file(s) to synchronize ({total_bytes / (1024*1024):.1f} MB total).")

        if protocol in ("ftp", "ftps"):
            _sync_with_ftplib(
                job_id, local_dir, local_files, total_bytes, host, port, username, password, remote_path,
                protocol == "ftps", is_incremental, clean_mirror, include_app, include_data, include_media,
                is_dry_run, log,
                hidden_files_to_delete=hidden_files_to_delete,
                hidden_dirs_to_remove=hidden_dirs_to_remove
            )
        else:
            _sync_with_pty_sftp(
                job_id, local_dir, local_files, total_bytes, host, port, username, password, key_path, remote_path,
                is_incremental, clean_mirror, include_app, include_data, include_media,
                is_dry_run, log,
                hidden_files_to_delete=hidden_files_to_delete,
                hidden_dirs_to_remove=hidden_dirs_to_remove
            )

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
                elapsed = max(1.0, job["endTime"] - job["startTime"])
                speed_str = f"{(total_bytes / (1024*1024)) / elapsed:.2f} MB/s" if total_bytes > 1024*1024 else f"{(total_bytes / 1024) / elapsed:.1f} KB/s"
                log(f"🎉 All archive files synchronized successfully in {int(elapsed//60)}m {int(elapsed%60)}s ({speed_str} avg)!")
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
    finally:
        if sanitized_tmp_path and os.path.exists(sanitized_tmp_path):
            try:
                os.remove(sanitized_tmp_path)
            except Exception:
                pass


def _sync_with_ftplib(job_id, local_dir, local_files, total_bytes, host, port, username, password, remote_path, use_tls, incremental, clean_mirror, include_app, include_data, include_media, dry_run, log, hidden_files_to_delete=None, hidden_dirs_to_remove=None):
    """
    Executes FTP/FTPS transfer using the resilient connection manager with TCP keep-alives,
    auto-reconnect on socket disconnects, multi-layer remote size discovery, hidden-content
    remote deletion, and clean mirror pruning.
    """
    hidden_files_to_delete = hidden_files_to_delete or []
    hidden_dirs_to_remove = hidden_dirs_to_remove or []

    if dry_run:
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
            sanitized_tag = " [sanitized: hidden talks stripped]" if item.get("sanitized") else ""
            log(f"[DRY-RUN] Would upload ({cat_name}): {item['rel']} ({item['size']/1024:.1f} KB){sanitized_tag}")
            simulated_files += 1
            simulated_bytes += item["size"]
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job:
                    job["filesTransferred"] = simulated_files
                    job["bytesTransferred"] = simulated_bytes
                    if total_bytes > 0:
                        job["percent"] = min(99, int((simulated_files / max(1, len(local_files))) * 100))
            time.sleep(0.02)
        for hidden_rel in hidden_files_to_delete:
            log(f"[DRY-RUN] Would delete remote hidden media file: {hidden_rel}")
        for hidden_dir in hidden_dirs_to_remove:
            log(f"[DRY-RUN] Would remove empty remote hidden directory: {hidden_dir}")
        log(f"✓ DRY RUN complete: {simulated_files} file(s) verified & simulated, {len(hidden_files_to_delete)} hidden media file(s) scheduled for remote deletion.")
        return

    mgr = FTPConnectionManager(job_id, host, port, username, password, remote_path, use_tls, log)
    try:
        mgr.connect(max_retries=5, conn_timeout=30.0, data_timeout=60.0)

        remote_clean = mgr.remote_clean or "."
        if mgr.normalized_target != remote_path.rstrip("/").replace("\\", "/"):
            log(f"💡 Target remote path resolved: '{mgr.normalized_target}/'")
        log(f"📂 Destination directory: '{remote_clean}/'")

        mgr.makedirs(remote_clean)

        uploaded_files = 0
        uploaded_bytes = 0
        skipped_files = 0
        skipped_bytes = 0

        transfer_start_time = time.time()
        last_progress_update = time.time()
        hidden_cleanup_done = not (hidden_files_to_delete or hidden_dirs_to_remove)

        for item in local_files:
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job and job.get("cancelRequested"):
                    log("Job cancelled by user.")
                    return

            # Perform hidden talk media removal immediately after essential app/data files
            # and before potentially long media uploads so takedowns take effect in seconds
            if not hidden_cleanup_done and item.get("category") == "media":
                mgr.delete_remote_hidden_files(hidden_files_to_delete, hidden_dirs_to_remove)
                hidden_cleanup_done = True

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
            if incremental and not item.get("alwaysUpload"):
                cached_sizes = mgr.get_remote_file_sizes(dst_dir)
                if filename in cached_sizes and cached_sizes[filename] == sz:
                    should_upload = False
                    skipped_files += 1
                    skipped_bytes += sz
                elif not cached_sizes:
                    try:
                        mgr.ftp.cwd(dst_dir)
                        rem_size = mgr.ftp.size(filename)
                        if rem_size == sz:
                            should_upload = False
                            skipped_files += 1
                            skipped_bytes += sz
                    except Exception:
                        should_upload = True

            if not should_upload:
                log(f"⏩ Skipped identical: {rel} ({sz / 1024:.1f} KB)")
                transferred_total = uploaded_bytes + skipped_bytes
                with _PUBLISH_LOCK:
                    job = _PUBLISH_JOBS.get(job_id)
                    if job:
                        job["filesTransferred"] = uploaded_files + skipped_files
                        job["bytesTransferred"] = transferred_total
                        if total_bytes > 0:
                            job["percent"] = min(99, int((transferred_total / total_bytes) * 100))
                continue

            # Upload file with auto-recovery
            cat_name = item.get("category", "file").capitalize()
            sanitized_tag = " [sanitized]" if item.get("sanitized") else ""
            log(f"Uploading ({cat_name}) {rel} ({sz / 1024:.1f} KB){sanitized_tag}...")
            mgr.upload_file_with_retry(src, dst_dir, filename, sz, max_file_retries=5)

            uploaded_files += 1
            uploaded_bytes += sz

            now = time.time()
            transferred_total = uploaded_bytes + skipped_bytes
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job:
                    job["filesTransferred"] = uploaded_files + skipped_files
                    job["bytesTransferred"] = transferred_total
                    if total_bytes > 0:
                        job["percent"] = min(99, int((transferred_total / total_bytes) * 100))

        # Run hidden media removal if it didn't trigger before media items (e.g. App+Data sync)
        if not hidden_cleanup_done:
            mgr.delete_remote_hidden_files(hidden_files_to_delete, hidden_dirs_to_remove)
            hidden_cleanup_done = True

        # Clean Mirror Pruning
        if clean_mirror and mgr.dir_cache:
            log("🧹 Clean Mirror: Scanning for orphaned files on remote server...")
            local_rel_set = set(item["rel"].replace("\\", "/") for item in local_files)
            deleted_count = 0
            for dst_dir, rem_sizes in list(mgr.dir_cache.items()):
                for filename in list(rem_sizes.keys()):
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
                        try:
                            mgr.ftp.cwd(dst_dir)
                            mgr.ftp.delete(filename)
                            log(f"🗑️ Deleted remote orphaned file: {file_rel}")
                            deleted_count += 1
                        except Exception as del_err:
                            log(f"⚠️ Could not delete remote file {file_rel}: {del_err}")

            if deleted_count > 0:
                log(f"✓ Clean Mirror: {deleted_count} orphaned file(s) deleted.")
            else:
                log("✓ Clean Mirror: No orphaned remote files found.")

    finally:
        mgr.close()


def _sync_with_pty_sftp(job_id, local_dir, local_files, total_bytes, host, port, username, password, key_path, remote_path, incremental, clean_mirror, include_app, include_data, include_media, dry_run, log, hidden_files_to_delete=None, hidden_dirs_to_remove=None):
    """
    Executes SFTP synchronization using a PTY interactive pseudo-terminal with SSH keep-alives,
    automatic reconnection, hidden-content remote deletion, and incremental resume support.
    """
    hidden_files_to_delete = hidden_files_to_delete or []
    hidden_dirs_to_remove = hidden_dirs_to_remove or []

    sftp_bin = shutil.which("sftp")
    if not sftp_bin:
        raise RuntimeError("No 'sftp' binary found on host system.")

    remote_clean = remote_path.rstrip("/").replace("\\", "/")
    if not remote_clean:
        remote_clean = "."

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
            sanitized_tag = " [sanitized: hidden talks stripped]" if item.get("sanitized") else ""
            log(f"[DRY-RUN] Would upload ({cat_name}): {item['rel']} ({item['size']/1024:.1f} KB){sanitized_tag}")
            simulated_files += 1
            simulated_bytes += item["size"]
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job:
                    job["filesTransferred"] = simulated_files
                    job["bytesTransferred"] = simulated_bytes
                    if total_bytes > 0:
                        job["percent"] = min(99, int((simulated_files / max(1, len(local_files))) * 100))
            time.sleep(0.02)
        for hidden_rel in hidden_files_to_delete:
            log(f"[DRY-RUN] Would delete remote hidden media file: {hidden_rel}")
        for hidden_dir in hidden_dirs_to_remove:
            log(f"[DRY-RUN] Would remove empty remote hidden directory: {hidden_dir}")
        log(f"✓ DRY RUN complete: {simulated_files} file(s) verified & simulated, {len(hidden_files_to_delete)} hidden media file(s) scheduled for remote deletion.")
        return

    # Build directory structure
    subdirs = set()
    for item in local_files:
        rel_dir = os.path.dirname(item["rel"]).replace("\\", "/")
        if rel_dir:
            p_parts = rel_dir.split("/")
            c_dir = ""
            for p in p_parts:
                c_dir = f"{c_dir}/{p}" if c_dir else p
                subdirs.add(c_dir)

    target = f"{username}@{host}" if username else host
    expanded_key = os.path.expanduser(key_path) if key_path else None

    # Auto-reconnection SFTP loop
    current_file_idx = 0
    max_sftp_retries = 5
    files_uploaded = 0
    uploaded_bytes = 0
    hidden_removed_count = 0
    hidden_cleanup_done = not (hidden_files_to_delete or hidden_dirs_to_remove)
    file_map = {os.path.basename(item["rel"]): item for item in local_files}

    for session_attempt in range(1, max_sftp_retries + 1):
        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job and job.get("cancelRequested"):
                log("Job cancelled by user.")
                return

        if current_file_idx >= len(local_files) and hidden_cleanup_done:
            break

        remaining_files = local_files[current_file_idx:]
        commands_queue = []

        # Ensure remote directories exist on first attempt
        if session_attempt == 1:
            if remote_clean not in (".", "/"):
                commands_queue.append(f'-mkdir "{remote_clean}"\n')
            for d in sorted(subdirs):
                full_rem_dir = f"{remote_clean}/{d}" if remote_clean not in (".", "/") else d
                commands_queue.append(f'-mkdir "{full_rem_dir}"\n')

        cleanup_end_queue_idx = None
        cleanup_inserted = hidden_cleanup_done

        def _append_hidden_cleanup_commands():
            nonlocal cleanup_end_queue_idx, cleanup_inserted
            if cleanup_inserted:
                return
            for h_rel in hidden_files_to_delete:
                h_dst = f"{remote_clean}/{h_rel}".replace("\\", "/") if remote_clean not in (".", "/") else h_rel.replace("\\", "/")
                commands_queue.append(f'-rm "{h_dst}"\n')
            for h_dir in hidden_dirs_to_remove:
                h_dir_dst = f"{remote_clean}/{h_dir}".replace("\\", "/") if remote_clean not in (".", "/") else h_dir.replace("\\", "/")
                commands_queue.append(f'-rmdir "{h_dir_dst}"\n')
            cleanup_end_queue_idx = len(commands_queue)
            cleanup_inserted = True

        for item in remaining_files:
            # Remove hidden talk media immediately after app/data files and before media uploads
            if not cleanup_inserted and item.get("category") == "media":
                _append_hidden_cleanup_commands()
            src = item["full"]
            dst = f"{remote_clean}/{item['rel']}".replace("\\", "/") if remote_clean not in (".", "/") else item["rel"].replace("\\", "/")
            commands_queue.append(f'put "{src}" "{dst}"\n')

        if not cleanup_inserted:
            _append_hidden_cleanup_commands()

        commands_queue.append("quit\n")

        if not pty:
            log("❌ Error: Interactive SFTP (pty) is not supported on Windows.")
            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job:
                    job["status"] = "failed"
                    job["error"] = "Interactive SFTP (pty) is not supported on Windows."
                    job["completed"] = True
            return

        master_fd, slave_fd = pty.openpty()
        cmd = [
            sftp_bin,
            "-P", str(port),
            "-o", "StrictHostKeyChecking=accept-new",
            "-o", "ConnectTimeout=30",
            "-o", "ServerAliveInterval=15",
            "-o", "ServerAliveCountMax=6",
            "-o", "TCPKeepAlive=yes",
        ]
        if expanded_key and os.path.exists(expanded_key):
            cmd.extend(["-i", expanded_key])
        cmd.append(target)

        if session_attempt > 1:
            log(f"🔄 Reconnecting via SFTP (attempt {session_attempt}/{max_sftp_retries}) to resume from file {current_file_idx + 1}/{len(local_files)}...")
        else:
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
        last_activity = time.time()
        session_succeeded = False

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

                    # Check for password prompt
                    if not password_sent and ("password:" in chunk.lower() or "passphrase:" in chunk.lower()):
                        log("Sending authentication credentials via terminal pipe...")
                        time.sleep(0.1)
                        os.write(master_fd, f"{password}\n".encode("utf-8"))
                        password_sent = True
                        continue

                    # Parse upload and removal progress lines before advancing prompt queue
                    for raw_line in chunk.splitlines():
                        line_str = raw_line.strip()
                        if not line_str or line_str.startswith("sftp>"):
                            continue

                        if "Uploading" in line_str:
                            files_uploaded += 1
                            current_file_idx += 1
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
                                        job["percent"] = min(99, int((uploaded_bytes / total_bytes) * 100))

                            log(line_str)
                        elif line_str.startswith("Removing "):
                            hidden_removed_count += 1
                            log(f"🗑️ {line_str}")
                        elif "No such file" in line_str or "Couldn't remove directory" in line_str or "Couldn't delete file" in line_str:
                            # Expected when hidden files or directories are already absent on server
                            continue
                        elif "Permission denied" in line_str or "Failure" in line_str:
                            log(f"⚠️ {line_str}")
                        else:
                            log(line_str)

                    # Feed next command when prompt ready
                    if "sftp>" in chunk:
                        if cleanup_end_queue_idx is not None and queue_idx >= cleanup_end_queue_idx and not hidden_cleanup_done:
                            hidden_cleanup_done = True
                            if hidden_removed_count > 0:
                                log(f"✓ Hidden Content Removal: Deleted {hidden_removed_count} remote hidden file(s)/directory(ies).")
                            else:
                                log("✓ Hidden Content Removal: No hidden talk media files were present on server.")
                        if queue_idx < len(commands_queue):
                            next_cmd = commands_queue[queue_idx]
                            queue_idx += 1
                            os.write(master_fd, next_cmd.encode("utf-8"))
                        else:
                            session_succeeded = True

                except OSError:
                    break

            if proc.poll() is not None:
                break

            # Inactivity timeout (60s)
            if time.time() - last_activity > 60:
                log("⚠️ SFTP session idle timeout.")
                break

        try:
            proc.terminate()
            proc.wait(timeout=2)
        except Exception:
            pass
        os.close(master_fd)
        _unregister_active_handle(job_id)

        if current_file_idx >= len(local_files) and hidden_cleanup_done:
            break

        if session_attempt < max_sftp_retries:
            backoff = min(10.0, session_attempt * 2.0)
            log(f"⚠️ SFTP session disconnected at file {current_file_idx}/{len(local_files)}. Reconnecting in {backoff:.1f}s...")
            time.sleep(backoff)
        else:
            raise RuntimeError(f"SFTP session terminated after {max_sftp_retries} attempts.")
