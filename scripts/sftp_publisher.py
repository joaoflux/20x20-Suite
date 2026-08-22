#!/usr/bin/env python3
"""
PechaKucha Remote Publisher & Synchronization Engine.
Supports SFTP (SSH), FTPS (TLS with session reuse), and standard FTP
with non-interactive OpenSSH automation, resilient directory replication,
and real-time activity log streaming.
"""

import os
import sys
import time
import uuid
import ssl
import socket
import ftplib
import tempfile
import threading
import subprocess
import shutil

# Try importing paramiko for pure-python SFTP if installed
try:
    import paramiko
    HAS_PARAMIKO = True
except ImportError:
    paramiko = None
    HAS_PARAMIKO = False

# Global sync job tracker (stored on sys to persist across module hot-reloads)
if not hasattr(sys, "_PK_PUBLISH_JOBS"):
    sys._PK_PUBLISH_JOBS = {}
if not hasattr(sys, "_PK_PUBLISH_LOCK"):
    sys._PK_PUBLISH_LOCK = threading.Lock()

_PUBLISH_JOBS = sys._PK_PUBLISH_JOBS
_PUBLISH_LOCK = sys._PK_PUBLISH_LOCK


class ReusedSSL_FTP_TLS(ftplib.FTP_TLS):
    """
    FTP_TLS client that reuses SSL session for data connections.
    Required by ProFTPD / vsftpd (e.g. DomainFactory, GoServer, Host Europe, cPanel)
    to prevent '425 Unable to build data connection: Operation not permitted'.
    """
    def ntransfercmd(self, cmd, rest=None):
        conn, size = super().ntransfercmd(cmd, rest)
        if self._prot_p:
            conn = self.context.wrap_socket(
                conn,
                server_hostname=self.host,
                session=self.sock.session
            )
        return conn, size


def _get_relaxed_ssl_context():
    """Creates SSL context suitable for shared hosting cluster certificates."""
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    return ctx


def _create_askpass_script(password):
    """
    Creates a secure, executable askpass script.
    Uses /bin/sh with cat EOF for fast, 100% verbatim password output.
    """
    f = tempfile.NamedTemporaryFile("w", delete=False, suffix=".sh")
    clean_pass = password or ""
    f.write("#!/bin/sh\n")
    f.write("cat << 'PK_ASKPASS_EOF'\n")
    f.write(f"{clean_pass}\n")
    f.write("PK_ASKPASS_EOF\n")
    f.close()
    try:
        os.chmod(f.name, 0o755)
    except Exception:
        pass
    return f.name


def _get_ssh_env(askpass_path):
    """Constructs environment dict forcing OpenSSH to use SSH_ASKPASS non-interactively."""
    env = dict(os.environ)
    if askpass_path and os.path.exists(askpass_path):
        env["SSH_ASKPASS"] = askpass_path
        env["SSH_ASKPASS_REQUIRE"] = "force"
        env["DISPLAY"] = ":0"
    return env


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

    # 1. Test TCP Reachability
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(5.0)
        result = sock.connect_ex((host, port))
        sock.close()
        if result != 0:
            return {
                "success": False,
                "error": f"Could not connect to {host}:{port} (Port is unreachable or connection timed out)."
            }
    except Exception as e:
        return {"success": False, "error": f"Network error reaching {host}:{port}: {str(e)}"}

    # 2. Test FTP / FTPS Authentication (Supports Explicit TLS and plain FTP)
    if protocol in ("ftp", "ftps"):
        # First try FTPS (TLS)
        ftp = None
        last_ftp_err = ""
        try:
            ctx = _get_relaxed_ssl_context()
            ftp = ReusedSSL_FTP_TLS(context=ctx)
            ftp.connect(host, port=port, timeout=10.0)
            ftp.login(username, password)
            ftp.prot_p()
        except Exception as e_tls:
            last_ftp_err = str(e_tls)
            if ftp:
                try:
                    ftp.quit()
                except Exception:
                    pass
            # Fallback to plain FTP
            try:
                ftp = ftplib.FTP()
                ftp.connect(host, port=port, timeout=10.0)
                ftp.login(username, password)
            except Exception as e_plain:
                return {
                    "success": False,
                    "error": f"FTP Authentication failed on {host}:{port} for user '{username}':\n\n- TLS Login error: {last_ftp_err}\n- Plain Login error: {str(e_plain)}\n\nPlease verify that your FTP username (e.g. web43 or web43p1) and password are correct."
                }

        remote_exists = False
        try:
            ftp.cwd(remote_path)
            remote_exists = True
        except Exception:
            pass
        
        try:
            ftp.quit()
        except Exception:
            pass

        msg = f"Connected successfully via {protocol.upper()} to {host}:{port} as '{username}'."
        if remote_exists:
            msg += f"\nTarget folder '{remote_path}' exists and is accessible."
        else:
            msg += f"\nTarget folder '{remote_path}' will be created during synchronization."

        return {
            "success": True,
            "engine": "ftplib",
            "protocol": protocol,
            "message": msg,
            "remoteExists": remote_exists
        }

    # 3. Test SFTP Authentication (Paramiko if available)
    if HAS_PARAMIKO:
        ssh = None
        try:
            ssh = paramiko.SSHClient()
            ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
            
            expanded_key = os.path.expanduser(key_path) if key_path else None
            if expanded_key and os.path.exists(expanded_key):
                ssh.connect(hostname=host, port=port, username=username, key_filename=expanded_key, timeout=10.0)
            elif password:
                ssh.connect(hostname=host, port=port, username=username, password=password, timeout=10.0, allow_agent=False, look_for_keys=False)
            else:
                ssh.connect(hostname=host, port=port, username=username, timeout=10.0)

            sftp = ssh.open_sftp()
            remote_exists = False
            try:
                sftp.stat(remote_path)
                remote_exists = True
            except IOError:
                pass

            sftp.close()
            ssh.close()

            status_msg = f"Connected successfully via SFTP to {host}:{port} as '{username}'."
            if remote_exists:
                status_msg += f"\nTarget folder '{remote_path}' exists."
            else:
                status_msg += f"\nTarget folder '{remote_path}' will be created during synchronization."

            return {
                "success": True,
                "engine": "paramiko",
                "protocol": "sftp",
                "message": status_msg,
                "remoteExists": remote_exists
            }
        except Exception as e:
            if ssh:
                try:
                    ssh.close()
                except Exception:
                    pass
            return {"success": False, "error": f"SFTP Authentication failed: {str(e)}"}

    # 4. Native SFTP Authentication test with OpenSSH and SSH_ASKPASS
    sftp_bin = shutil.which("sftp")
    if sftp_bin:
        askpass_path = _create_askpass_script(password)
        env = _get_ssh_env(askpass_path)
        
        with tempfile.NamedTemporaryFile("w", delete=False, suffix=".txt") as bf:
            bf.write("pwd\nquit\n")
            batch_file = bf.name

        target = f"{username}@{host}" if username else host
        cmd = [
            sftp_bin,
            "-b", batch_file,
            "-P", str(port),
            "-o", "BatchMode=no",
            "-o", "StrictHostKeyChecking=no",
            "-o", "UserKnownHostsFile=/dev/null",
            "-o", "ConnectTimeout=10",
            "-o", "NumberOfPasswordPrompts=1",
            "-o", "ServerAliveInterval=10",
        ]
        
        expanded_key = os.path.expanduser(key_path) if key_path else None
        if expanded_key and os.path.exists(expanded_key):
            cmd.extend(["-i", expanded_key])
            
        cmd.append(target)
        
        try:
            res = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                env=env,
                stdin=subprocess.DEVNULL,
                timeout=12
            )
            if askpass_path and os.path.exists(askpass_path):
                os.remove(askpass_path)
            if os.path.exists(batch_file):
                os.remove(batch_file)
                
            if res.returncode == 0:
                return {
                    "success": True,
                    "engine": "native_sftp",
                    "protocol": "sftp",
                    "message": f"Connected & Authenticated successfully via SFTP to {host}:{port} as '{username}'."
                }
            else:
                err_text = res.stderr.strip() or res.stdout.strip() or f"sftp exited with code {res.returncode}"
                if "Permission denied" in err_text:
                    return {
                        "success": False,
                        "error": f"SFTP Authentication rejected by {host}:{port} for user '{username}' (Permission denied).\n\n"
                                 f"Note for DomainFactory / GoServer / Shared Hosting:\n"
                                 f"Standard web hosting accounts ({username}) use FTP / FTPS on Port 21 by default.\n"
                                 f"Please switch the Protocol dropdown to 'FTP (Standard - Port 21)' or 'FTPS' and test again."
                    }
                return {"success": False, "error": f"SFTP Connection test failed: {err_text}"}
        except Exception as e:
            if askpass_path and os.path.exists(askpass_path):
                os.remove(askpass_path)
            if os.path.exists(batch_file):
                os.remove(batch_file)
            return {"success": False, "error": f"SFTP test error: {str(e)}"}

    return {
        "success": True,
        "engine": "tcp_verified",
        "protocol": protocol,
        "message": f"Server {host}:{port} is reachable and responding."
    }


def start_sync_job(base_dir, archive_slug, host, port=None, username="", password="", key_path="", remote_path="", options=None):
    """
    Spawns an asynchronous background sync job to deploy archives/<slug>/ to remote destination.
    """
    options = options or {}
    slug_clean = (archive_slug or "").strip()
    if slug_clean.endswith(".html"):
        slug_clean = os.path.splitext(slug_clean)[0]

    local_dir = os.path.join(base_dir, "archives", slug_clean)
    if not os.path.exists(local_dir):
        return {"success": False, "error": f"Local archive '{slug_clean}' not found."}

    protocol = (options.get("protocol") or "sftp").lower().strip()
    if not port:
        port = 21 if protocol in ("ftp", "ftps") else 22
    else:
        try:
            port = int(port)
        except ValueError:
            port = 21 if protocol in ("ftp", "ftps") else 22

    job_id = f"publish-{uuid.uuid4().hex[:10]}"

    with _PUBLISH_LOCK:
        _PUBLISH_JOBS[job_id] = {
            "jobId": job_id,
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
        return {"success": True, "job": dict(job)}


def cancel_sync_job(job_id):
    """Requests cancellation of a running sync job."""
    with _PUBLISH_LOCK:
        job = _PUBLISH_JOBS.get(job_id)
        if not job:
            return {"success": False, "error": f"Job '{job_id}' not found."}
        job["cancelRequested"] = True
        job["logs"].append(f"[{time.strftime('%H:%M:%S')}] Cancellation requested by user.")
        return {"success": True, "message": "Cancellation requested."}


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

        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job:
                job["status"] = "in_progress"
                job["totalFiles"] = len(local_files)
                job["totalBytes"] = total_bytes

        log(f"Found {len(local_files)} files to synchronize ({total_bytes / (1024*1024):.1f} MB total).")

        is_dry_run = bool(options.get("dryRun", False))
        is_incremental = bool(options.get("incremental", True))
        delete_remote = bool(options.get("deleteRemote", False))

        if is_dry_run:
            log("🧪 DRY RUN MODE: No files will be modified on remote server.")

        if protocol in ("ftp", "ftps"):
            _sync_with_ftplib(job_id, local_dir, local_files, total_bytes, host, port, username, password, remote_path, protocol == "ftps", is_incremental, is_dry_run, log)
        elif HAS_PARAMIKO:
            _sync_with_paramiko(job_id, local_dir, local_files, total_bytes, host, port, username, password, key_path, remote_path, is_incremental, is_dry_run, delete_remote, log)
        else:
            _sync_with_native_sftp(job_id, local_dir, local_files, total_bytes, host, port, username, password, key_path, remote_path, is_incremental, is_dry_run, log)

        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job and not job.get("error"):
                job["status"] = "completed"
                job["completed"] = True
                job["percent"] = 100
                job["currentFile"] = "Synchronization completed"
                job["filesTransferred"] = len(local_files)
                job["bytesTransferred"] = total_bytes
                job["endTime"] = time.time()
        log("🎉 All archive files synchronized successfully!")

    except Exception as e:
        log(f"❌ Error during sync: {str(e)}")
        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job:
                job["status"] = "failed"
                job["error"] = str(e)
                job["completed"] = True
                job["endTime"] = time.time()


def _sync_with_native_sftp(job_id, local_dir, local_files, total_bytes, host, port, username, password, key_path, remote_path, incremental, dry_run, log):
    """
    Executes file transfer using native SFTP batch mode with SSH_ASKPASS automation and stdin=DEVNULL.
    """
    sftp_bin = shutil.which("sftp")
    if not sftp_bin:
        raise RuntimeError("No native 'sftp' binary found on host system.")

    askpass_path = _create_askpass_script(password)
    env = _get_ssh_env(askpass_path)

    try:
        remote_clean = remote_path.rstrip("/").replace("\\", "/")
        if not remote_clean:
            remote_clean = "."

        log(f"Preparing SFTP upload batch for {len(local_files)} files...")

        # Build directory creation hierarchy
        lines = []
        
        # Ensure remote target directory
        if remote_clean not in (".", "/"):
            lines.append(f'-mkdir "{remote_clean}"')

        # Collect subdirectories (audio, slides, css, js, data)
        subdirs = set()
        for item in local_files:
            rel_dir = os.path.dirname(item["rel"]).replace("\\", "/")
            if rel_dir:
                p_parts = rel_dir.split("/")
                c_dir = ""
                for p in p_parts:
                    c_dir = f"{c_dir}/{p}" if c_dir else p
                    subdirs.add(c_dir)

        for d in sorted(subdirs):
            if remote_clean not in (".", "/"):
                full_rem_dir = f"{remote_clean}/{d}"
            else:
                full_rem_dir = d
            lines.append(f'-mkdir "{full_rem_dir}"')

        # Add put commands for all files
        for item in local_files:
            src = item["full"]
            if remote_clean not in (".", "/"):
                dst = f"{remote_clean}/{item['rel']}".replace("\\", "/")
            else:
                dst = item["rel"].replace("\\", "/")
            if not dry_run:
                lines.append(f'put "{src}" "{dst}"')

        lines.append("quit\n")

        with tempfile.NamedTemporaryFile("w", delete=False, suffix=".sftp") as bf:
            bf.write("\n".join(lines))
            batch_file = bf.name

        if dry_run:
            log(f"🧪 DRY RUN: Verified {len(local_files)} files for deployment to {remote_clean}/.")
            for item in local_files[:15]:
                log(f"[DRY-RUN] Would upload: {item['rel']} ({item['size']/1024:.1f} KB)")
            if len(local_files) > 15:
                log(f"[DRY-RUN] ... and {len(local_files)-15} more files.")
            return

        target = f"{username}@{host}" if username else host
        cmd = [
            sftp_bin,
            "-b", batch_file,
            "-P", str(port),
            "-o", "BatchMode=no",
            "-o", "StrictHostKeyChecking=no",
            "-o", "UserKnownHostsFile=/dev/null",
            "-o", "ConnectTimeout=15",
            "-o", "NumberOfPasswordPrompts=1",
            "-o", "ServerAliveInterval=15",
        ]
        
        expanded_key = os.path.expanduser(key_path) if key_path else None
        if expanded_key and os.path.exists(expanded_key):
            cmd.extend(["-i", expanded_key])
            
        cmd.append(target)

        log(f"Connecting via SFTP to {target} (port {port})...")
        proc = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            stdin=subprocess.DEVNULL,
            text=True,
            env=env,
            bufsize=1
        )

        files_uploaded = 0
        uploaded_bytes = 0
        all_output = []

        file_map = {os.path.basename(item["rel"]): item for item in local_files}

        for line in proc.stdout:
            line_str = line.strip()
            if not line_str:
                continue
            all_output.append(line_str)

            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job and job.get("cancelRequested"):
                    log("Aborting SFTP transfer upon user request...")
                    proc.terminate()
                    break

            if "Uploading" in line_str or "put " in line_str:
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
            elif "Permission denied" in line_str or "No such file" in line_str or "Failure" in line_str:
                log(f"⚠️ {line_str}")
            else:
                log(line_str)

        proc.wait()
        if os.path.exists(batch_file):
            os.remove(batch_file)

        if proc.returncode != 0 and not (job and job.get("cancelRequested")):
            err_summary = "\n".join(all_output[-6:]) if all_output else f"Exit code {proc.returncode}"
            if "Permission denied" in err_summary:
                raise RuntimeError(f"SFTP Authentication failed (Permission denied).\nTip: If your host uses standard FTP, try selecting 'FTP' (Port 21) in the Publish settings.")
            raise RuntimeError(f"SFTP failed (code {proc.returncode}):\n{err_summary}")

    finally:
        if askpass_path and os.path.exists(askpass_path):
            try:
                os.remove(askpass_path)
            except Exception:
                pass


def _sync_with_ftplib(job_id, local_dir, local_files, total_bytes, host, port, username, password, remote_path, use_tls, incremental, dry_run, log):
    """Executes FTP/FTPS transfer using Python's ftplib with TLS session reuse."""
    log(f"Connecting to {'FTPS' if use_tls else 'FTP'} server {host}:{port} as '{username}'...")
    
    ftp = None
    try:
        ctx = _get_relaxed_ssl_context()
        ftp = ReusedSSL_FTP_TLS(context=ctx)
        ftp.connect(host, port=port, timeout=15.0)
        ftp.login(username, password)
        ftp.prot_p()
        log("Authenticated successfully via FTPS (TLS).")
    except Exception as e_tls:
        if ftp:
            try:
                ftp.quit()
            except Exception:
                pass
        log(f"TLS connection note: {str(e_tls)}. Trying standard FTP...")
        try:
            ftp = ftplib.FTP()
            ftp.connect(host, port=port, timeout=15.0)
            ftp.login(username, password)
            log("Authenticated successfully via standard FTP.")
        except Exception as e_plain:
            raise RuntimeError(f"FTP Authentication failed for user '{username}' on {host}:{port}.\n- TLS error: {str(e_tls)}\n- Plain error: {str(e_plain)}")

    log("Checking remote directory tree...")

    remote_clean = remote_path.rstrip("/").replace("\\", "/")
    if not remote_clean:
        remote_clean = "."

    def ftp_makedirs(path):
        if not path or path in (".", "/"):
            return
        parts = [p for p in path.split("/") if p]
        cur = "/" if path.startswith("/") else ""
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
                    pass

    ftp_makedirs(remote_clean)

    uploaded_files = 0
    uploaded_bytes = 0
    skipped_files = 0

    for item in local_files:
        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job and job.get("cancelRequested"):
                log("Job cancelled by user.")
                try:
                    ftp.quit()
                except Exception:
                    pass
                return

        rel = item["rel"].replace("\\", "/")
        src = item["full"]
        sz = item["size"]
        if remote_clean not in (".", "/"):
            dst_dir = f"{remote_clean}/{os.path.dirname(rel)}".rstrip("/")
        else:
            dst_dir = os.path.dirname(rel) or "."
        filename = os.path.basename(rel)

        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job:
                job["currentFile"] = rel

        should_upload = True
        if incremental:
            try:
                ftp.cwd(dst_dir)
                rem_size = ftp.size(filename)
                if rem_size == sz:
                    should_upload = False
                    skipped_files += 1
            except Exception:
                should_upload = True

        if not should_upload:
            uploaded_bytes += sz
            continue

        if dry_run:
            log(f"[DRY-RUN] Would upload: {rel} ({sz / 1024:.1f} KB)")
            uploaded_files += 1
            uploaded_bytes += sz
            time.sleep(0.01)
        else:
            ftp_makedirs(dst_dir)
            ftp.cwd(dst_dir)
            log(f"Uploading {rel} ({sz / 1024:.1f} KB)...")
            with open(src, "rb") as f:
                ftp.storbinary(f"STOR {filename}", f, blocksize=65536)
            uploaded_files += 1
            uploaded_bytes += sz

        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job:
                job["filesTransferred"] = uploaded_files + skipped_files
                job["bytesTransferred"] = uploaded_bytes
                if total_bytes > 0:
                    job["percent"] = min(99, int((uploaded_bytes / total_bytes) * 100))

    if skipped_files > 0:
        log(f"⚡ Incremental sync: {skipped_files} unchanged files skipped ({uploaded_files} uploaded).")

    try:
        ftp.quit()
    except Exception:
        pass


def _sync_with_paramiko(job_id, local_dir, local_files, total_bytes, host, port, username, password, key_path, remote_path, incremental, dry_run, delete_remote, log):
    """Executes SFTP transfer using paramiko."""
    log(f"Connecting to SFTP server {host}:{port}...")
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    
    expanded_key = os.path.expanduser(key_path) if key_path else None
    if expanded_key and os.path.exists(expanded_key):
        ssh.connect(host, port=port, username=username, key_filename=expanded_key, timeout=12.0)
    elif password:
        ssh.connect(host, port=port, username=username, password=password, timeout=12.0)
    else:
        ssh.connect(host, port=port, username=username, timeout=12.0)

    sftp = ssh.open_sftp()
    log("Connected. Checking remote directory tree...")

    remote_clean = remote_path.rstrip("/").replace("\\", "/")
    parts = [p for p in remote_clean.split("/") if p]
    cur = "/" if remote_clean.startswith("/") else ""
    for part in parts:
        cur = f"{cur.rstrip('/')}/{part}"
        try:
            sftp.stat(cur)
        except IOError:
            try:
                sftp.mkdir(cur)
            except Exception:
                pass

    uploaded_files = 0
    uploaded_bytes = 0
    skipped_files = 0

    for item in local_files:
        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job and job.get("cancelRequested"):
                log("Job cancelled by user.")
                sftp.close()
                ssh.close()
                return

        rel = item["rel"].replace("\\", "/")
        src = item["full"]
        sz = item["size"]
        mtime = item["mtime"]
        dst = f"{remote_clean}/{rel}"
        dst_dir = os.path.dirname(dst)

        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job:
                job["currentFile"] = rel

        should_upload = True
        if incremental:
            try:
                rem_stat = sftp.stat(dst)
                if rem_stat.st_size == sz and rem_stat.st_mtime >= int(mtime):
                    should_upload = False
                    skipped_files += 1
            except IOError:
                should_upload = True

        if not should_upload:
            uploaded_bytes += sz
            continue

        if dry_run:
            log(f"[DRY-RUN] Would upload: {rel} ({sz / 1024:.1f} KB)")
            uploaded_files += 1
            uploaded_bytes += sz
            time.sleep(0.01)
        else:
            # Ensure subdirectory
            p_parts = [p for p in dst_dir.split("/") if p]
            cur = "/" if dst_dir.startswith("/") else ""
            for p in p_parts:
                cur = f"{cur.rstrip('/')}/{p}"
                try:
                    sftp.stat(cur)
                except IOError:
                    try:
                        sftp.mkdir(cur)
                    except Exception:
                        pass

            log(f"Uploading {rel} ({sz / 1024:.1f} KB)...")
            sftp.put(src, dst)
            try:
                sftp.utime(dst, (int(mtime), int(mtime)))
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
                    job["percent"] = min(99, int((uploaded_bytes / total_bytes) * 100))

    if skipped_files > 0:
        log(f"⚡ Incremental sync: {skipped_files} unchanged files skipped ({uploaded_files} uploaded).")

    sftp.close()
    ssh.close()
