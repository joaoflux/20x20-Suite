#!/usr/bin/env python3
"""
PechaKucha Remote Publisher & Synchronization Engine.
Supports SFTP (SSH), FTP, and FTPS with incremental delta sync,
file diff calculation, connection verification, SSH_ASKPASS automation,
and live progress streaming.
"""

import os
import sys
import time
import uuid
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


def _create_askpass_script(password):
    """
    Creates a secure temporary askpass executable script for OpenSSH.
    Returns the file path.
    """
    f = tempfile.NamedTemporaryFile("w", delete=False, suffix=".sh")
    f.write("#!/bin/sh\n")
    safe_pass = (password or "").replace("'", "'\\''")
    f.write(f"echo '{safe_pass}'\n")
    f.close()
    try:
        os.chmod(f.name, 0o700)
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
    Tests network reachability and authentication to the remote SFTP or FTP server.
    """
    host = (host or "").strip()
    if not host:
        return {"success": False, "error": "Server Address / Host is required."}

    # Clean protocol prefix if user typed sftp:// or ftp://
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
    remote_path = (remote_path or "").strip() or "/"

    # 1. Test TCP Reachability
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(5.0)
        result = sock.connect_ex((host, port))
        sock.close()
        if result != 0:
            return {
                "success": False,
                "error": f"Could not connect to {host}:{port} (TCP Port is unreachable, closed, or timed out)."
            }
    except Exception as e:
        return {"success": False, "error": f"Network error reaching {host}:{port}: {str(e)}"}

    # 2. Test FTP / FTPS Authentication via Python standard library
    if protocol in ("ftp", "ftps"):
        try:
            if protocol == "ftps":
                ftp = ftplib.FTP_TLS()
                ftp.connect(host, port=port, timeout=8.0)
                ftp.login(username, password)
                ftp.prot_p()
            else:
                ftp = ftplib.FTP()
                ftp.connect(host, port=port, timeout=8.0)
                ftp.login(username, password)

            remote_exists = False
            try:
                ftp.cwd(remote_path)
                remote_exists = True
            except ftplib.error_perm:
                pass
            ftp.quit()

            msg = f"Connected successfully via {protocol.upper()} to {host}:{port} as '{username}'."
            if remote_exists:
                msg += f"\nTarget folder '{remote_path}' exists and is accessible."
            else:
                msg += f"\nTarget folder '{remote_path}' will be automatically created during sync."

            return {
                "success": True,
                "engine": "ftplib",
                "protocol": protocol,
                "message": msg,
                "remoteExists": remote_exists
            }
        except Exception as e:
            return {"success": False, "error": f"{protocol.upper()} Authentication failed: {str(e)}"}

    # 3. Test SFTP Authentication (Paramiko if available)
    if HAS_PARAMIKO:
        ssh = None
        try:
            ssh = paramiko.SSHClient()
            ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
            
            expanded_key = os.path.expanduser(key_path) if key_path else None
            if expanded_key and os.path.exists(expanded_key):
                ssh.connect(hostname=host, port=port, username=username, key_filename=expanded_key, timeout=8.0)
            elif password:
                ssh.connect(hostname=host, port=port, username=username, password=password, timeout=8.0, allow_agent=False, look_for_keys=False)
            else:
                ssh.connect(hostname=host, port=port, username=username, timeout=8.0)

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

    # 4. Native SSH / SFTP Authentication test with SSH_ASKPASS
    ssh_bin = shutil.which("ssh")
    if ssh_bin:
        askpass_path = _create_askpass_script(password)
        env = _get_ssh_env(askpass_path)
        
        target = f"{username}@{host}" if username else host
        cmd = [
            ssh_bin,
            "-p", str(port),
            "-o", "StrictHostKeyChecking=accept-new",
            "-o", "ConnectTimeout=8",
            "-o", "NumberOfPasswordPrompts=1",
            "-o", "ServerAliveInterval=10",
        ]
        
        expanded_key = os.path.expanduser(key_path) if key_path else None
        if expanded_key and os.path.exists(expanded_key):
            cmd.extend(["-i", expanded_key])
            
        cmd.extend([target, "echo 'PK_SSH_AUTH_OK'"])
        
        try:
            res = subprocess.run(cmd, capture_output=True, text=True, env=env, timeout=10)
            if askpass_path and os.path.exists(askpass_path):
                os.remove(askpass_path)
                
            if res.returncode == 0 and "PK_SSH_AUTH_OK" in res.stdout:
                return {
                    "success": True,
                    "engine": "native_ssh",
                    "protocol": "sftp",
                    "message": f"Connected & Authenticated successfully to {host}:{port} as '{username}'."
                }
            else:
                err_text = res.stderr.strip() or res.stdout.strip() or f"SSH exited with code {res.returncode}"
                if "Permission denied" in err_text:
                    return {"success": False, "error": f"SFTP Authentication failed: Invalid username or password ({err_text})"}
                return {"success": False, "error": f"SFTP Connection test failed: {err_text}"}
        except Exception as e:
            if askpass_path and os.path.exists(askpass_path):
                os.remove(askpass_path)
            return {"success": False, "error": f"SSH connection error: {str(e)}"}

    return {
        "success": True,
        "engine": "tcp_verified",
        "protocol": protocol,
        "message": f"Server {host}:{port} is reachable and responding."
    }


def start_sync_job(base_dir, archive_slug, host, port=None, username="", password="", key_path="", remote_path="", options=None):
    """
    Spawns an asynchronous background sync job to deploy archives/<slug>/ to remote SFTP or FTP destination.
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
            "currentFile": "Scanning local archive...",
            "filesTransferred": 0,
            "totalFiles": 0,
            "bytesTransferred": 0,
            "totalBytes": 0,
            "logs": [f"[{time.strftime('%H:%M:%S')}] Sync job initialized for '{slug_clean}' ({protocol.upper()} to {host}:{port})..."],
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
        log(f"Starting {protocol.upper()} deployment of '{slug}' to {username}@{host}:{port}{remote_path}...")
        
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
            _sync_with_native_ssh_or_rsync(job_id, local_dir, local_files, total_bytes, host, port, username, password, key_path, remote_path, is_incremental, is_dry_run, delete_remote, log)

        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job and not job.get("error"):
                job["status"] = "completed"
                job["completed"] = True
                job["percent"] = 100
                job["currentFile"] = "Completed"
                job["endTime"] = time.time()
        log("🎉 Synchronization finished successfully!")

    except Exception as e:
        log(f"❌ Error during sync: {str(e)}")
        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job:
                job["status"] = "failed"
                job["error"] = str(e)
                job["completed"] = True
                job["endTime"] = time.time()


def _sync_with_native_ssh_or_rsync(job_id, local_dir, local_files, total_bytes, host, port, username, password, key_path, remote_path, incremental, dry_run, delete_remote, log):
    """
    Executes synchronization using native rsync over SSH with SSH_ASKPASS automation.
    Falls back to native sftp batch if rsync is unavailable on remote.
    """
    rsync_bin = shutil.which("rsync")
    if not rsync_bin:
        raise RuntimeError("Neither 'paramiko' nor system 'rsync' binary was found on host.")

    askpass_path = _create_askpass_script(password)
    env = _get_ssh_env(askpass_path)

    try:
        log("Connecting to remote server via SSH/rsync...")
        
        # Ensure remote directory exists via SSH mkdir -p
        ssh_bin = shutil.which("ssh")
        if ssh_bin:
            target = f"{username}@{host}" if username else host
            mkdir_cmd = [
                ssh_bin,
                "-p", str(port),
                "-o", "StrictHostKeyChecking=accept-new",
                "-o", "ConnectTimeout=10",
                "-o", "NumberOfPasswordPrompts=1",
            ]
            if key_path and os.path.exists(os.path.expanduser(key_path)):
                mkdir_cmd.extend(["-i", os.path.expanduser(key_path)])
            
            mkdir_cmd.extend([target, f"mkdir -p '{remote_path}'"])
            log(f"Ensuring remote directory '{remote_path}' exists...")
            mkdir_res = subprocess.run(mkdir_cmd, capture_output=True, text=True, env=env, timeout=15)
            if mkdir_res.returncode != 0:
                err_msg = mkdir_res.stderr.strip() or f"mkdir returned code {mkdir_res.returncode}"
                log(f"Remote directory check note: {err_msg}")

        # Construct rsync command
        ssh_cmd = f"ssh -p {port} -o StrictHostKeyChecking=accept-new -o ConnectTimeout=12 -o NumberOfPasswordPrompts=1 -o ServerAliveInterval=15"
        if key_path and os.path.exists(os.path.expanduser(key_path)):
            ssh_cmd += f" -i {os.path.expanduser(key_path)}"

        target_spec = f"{username}@{host}:{remote_path}" if username else f"{host}:{remote_path}"
        src_path = local_dir.rstrip("/") + "/"

        cmd = [rsync_bin, "-avz", "--progress", "-e", ssh_cmd]
        if dry_run:
            cmd.append("--dry-run")
        if delete_remote:
            cmd.append("--delete")
        cmd.extend([src_path, target_spec])

        log(f"Executing: rsync delta sync...")
        proc = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            env=env,
            bufsize=1
        )

        files_seen = 0
        for line in proc.stdout:
            line_str = line.strip()
            if not line_str:
                continue

            with _PUBLISH_LOCK:
                job = _PUBLISH_JOBS.get(job_id)
                if job and job.get("cancelRequested"):
                    log("Aborting rsync process upon user request...")
                    proc.terminate()
                    break

            # Parse rsync output
            if "%" in line_str:
                # Progress line e.g. "  1,245,184 100%    5.21MB/s    0:00:00"
                try:
                    parts = line_str.split()
                    for p in parts:
                        if p.endswith("%"):
                            pct = min(99, int(p.rstrip("%")))
                            with _PUBLISH_LOCK:
                                job = _PUBLISH_JOBS.get(job_id)
                                if job:
                                    job["percent"] = max(job.get("percent", 0), pct)
                except Exception:
                    pass
            elif not line_str.startswith("sending incremental file list") and not line_str.startswith("sent ") and not line_str.startswith("total size is"):
                # File transferred
                files_seen += 1
                with _PUBLISH_LOCK:
                    job = _PUBLISH_JOBS.get(job_id)
                    if job:
                        job["currentFile"] = line_str
                        job["filesTransferred"] = min(len(local_files), files_seen)
                        if total_bytes > 0 and len(local_files) > 0:
                            job["percent"] = min(99, int((files_seen / len(local_files)) * 100))
                log(line_str)
            else:
                log(line_str)

        proc.wait()
        if proc.returncode != 0 and not (job and job.get("cancelRequested")):
            raise RuntimeError(f"rsync failed with exit code {proc.returncode}")

    finally:
        if askpass_path and os.path.exists(askpass_path):
            try:
                os.remove(askpass_path)
            except Exception:
                pass


def _sync_with_ftplib(job_id, local_dir, local_files, total_bytes, host, port, username, password, remote_path, use_tls, incremental, dry_run, log):
    """Executes FTP/FTPS transfer using Python's standard ftplib."""
    log(f"Connecting to {'FTPS' if use_tls else 'FTP'} server {host}:{port}...")
    if use_tls:
        ftp = ftplib.FTP_TLS()
        ftp.connect(host, port=port, timeout=12.0)
        ftp.login(username, password)
        ftp.prot_p()
    else:
        ftp = ftplib.FTP()
        ftp.connect(host, port=port, timeout=12.0)
        ftp.login(username, password)

    log("Connected. Checking remote directory tree...")

    # Ensure remote directory exists
    def ftp_makedirs(path):
        parts = path.strip("/").split("/")
        current = "/" if path.startswith("/") else ""
        for p in parts:
            if not p:
                continue
            current = os.path.join(current, p).replace("\\", "/")
            try:
                ftp.cwd(current)
            except ftplib.error_perm:
                try:
                    ftp.mkd(current)
                    ftp.cwd(current)
                except Exception:
                    pass

    ftp_makedirs(remote_path)

    uploaded_files = 0
    uploaded_bytes = 0
    skipped_files = 0

    for item in local_files:
        with _PUBLISH_LOCK:
            job = _PUBLISH_JOBS.get(job_id)
            if job and job.get("cancelRequested"):
                log("Job cancelled by user.")
                ftp.quit()
                return

        rel = item["rel"]
        src = item["full"]
        sz = item["size"]
        dst_dir = os.path.join(remote_path, os.path.dirname(rel)).replace("\\", "/")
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

    ftp.quit()


def _sync_with_paramiko(job_id, local_dir, local_files, total_bytes, host, port, username, password, key_path, remote_path, incremental, dry_run, delete_remote, log):
    """Executes SFTP transfer using paramiko."""
    log(f"Connecting to SFTP server {host}:{port}...")
    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    
    expanded_key = os.path.expanduser(key_path) if key_path else None
    if expanded_key and os.path.exists(expanded_key):
        ssh.connect(host, port=port, username=username, key_filename=expanded_key, timeout=10.0)
    elif password:
        ssh.connect(host, port=port, username=username, password=password, timeout=10.0)
    else:
        ssh.connect(host, port=port, username=username, timeout=10.0)

    sftp = ssh.open_sftp()
    log("Connected. Checking remote directory tree...")

    parts = remote_path.strip("/").split("/")
    current = "/" if remote_path.startswith("/") else ""
    for part in parts:
        if not part:
            continue
        current = os.path.join(current, part)
        try:
            sftp.stat(current)
        except IOError:
            try:
                sftp.mkdir(current)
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

        rel = item["rel"]
        src = item["full"]
        sz = item["size"]
        mtime = item["mtime"]
        dst = os.path.join(remote_path, rel).replace("\\", "/")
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
            # ensure dir
            p_parts = dst_dir.strip("/").split("/")
            cur = "/" if dst_dir.startswith("/") else ""
            for p in p_parts:
                if not p:
                    continue
                cur = os.path.join(cur, p)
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
