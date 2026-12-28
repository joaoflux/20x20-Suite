import ftplib
import json
import os
import shutil
import sys
import tempfile
import unittest
from unittest import mock

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if REPO_ROOT not in sys.path:
    sys.path.insert(0, REPO_ROOT)

import scripts.sftp_publisher as pub


class FakeFTP:
    """In-memory FTP server simulator for verifying uploads, deletes, and rmd."""
    def __init__(self, initial_files=None, initial_dirs=None):
        self.files = dict(initial_files or {})
        self.dirs = {"/"}
        for d in (initial_dirs or []):
            self._add_dir_chain(d)
        for p in list(self.files.keys()):
            self._add_dir_chain(os.path.dirname(p))
        self.cwd_path = "/"
        self.sock = None

    def _add_dir_chain(self, d):
        d = "/" + d.strip("/") if d.strip("/") else "/"
        parts = [p for p in d.split("/") if p]
        cur = ""
        for p in parts:
            cur += "/" + p
            self.dirs.add(cur)

    def _resolve(self, p):
        if not p or p == ".":
            return self.cwd_path
        if p.startswith("/"):
            norm = "/" + p.strip("/") if p.strip("/") else "/"
        else:
            base = "" if self.cwd_path == "/" else self.cwd_path
            norm = base + "/" + p.strip("/")
        return norm or "/"

    def voidcmd(self, cmd):
        return "200 OK"

    def sendcmd(self, cmd):
        return "200 OK"

    def close(self):
        pass

    def cwd(self, path):
        target = self._resolve(path)
        if target not in self.dirs:
            raise ftplib.error_perm(f"550 {target}: No such directory")
        self.cwd_path = target
        return "250 OK"

    def mkd(self, path):
        target = self._resolve(path)
        self._add_dir_chain(target)
        return target

    def mlsd(self):
        for fpath, content in list(self.files.items()):
            if os.path.dirname(fpath) == self.cwd_path:
                yield os.path.basename(fpath), {"type": "file", "size": str(len(content))}

    def storbinary(self, cmd, fp, blocksize=65536):
        fname = cmd.split(" ", 1)[1].strip()
        full = self._resolve(fname)
        self.files[full] = fp.read()
        return "226 Transfer complete"

    def delete(self, fname):
        full = self._resolve(fname)
        if full not in self.files:
            raise ftplib.error_perm(f"550 {full}: No such file")
        del self.files[full]
        return "250 Deleted"

    def rmd(self, path):
        target = self._resolve(path)
        if target not in self.dirs:
            raise ftplib.error_perm(f"550 {target}: No such directory")
        if target == self.cwd_path:
            raise ftplib.error_perm(f"550 Cannot remove current working directory {target}")
        prefix = target + "/"
        for f in self.files:
            if f.startswith(prefix):
                raise ftplib.error_perm(f"550 Directory not empty: {target}")
        for d in self.dirs:
            if d != target and d.startswith(prefix):
                raise ftplib.error_perm(f"550 Directory not empty: {target}")
        self.dirs.remove(target)
        return "250 Removed"


class TestHiddenTalkPublishing(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.mkdtemp(prefix="pk_test_site_")
        self.site_dir = os.path.join(self.tmpdir, "sites", "demo")
        os.makedirs(os.path.join(self.site_dir, "data"), exist_ok=True)
        os.makedirs(os.path.join(self.site_dir, "css"), exist_ok=True)
        os.makedirs(os.path.join(self.site_dir, "js"), exist_ok=True)
        os.makedirs(os.path.join(self.site_dir, "media", "EV1", "01"), exist_ok=True)
        os.makedirs(os.path.join(self.site_dir, "media", "EV1", "02"), exist_ok=True)
        os.makedirs(os.path.join(self.site_dir, "media", "EV2", "01"), exist_ok=True)

        self._write("index.html", "<html><body>Demo</body></html>")
        self._write("css/styles.css", "body {}")
        self._write("js/app.js", "console.log('ok');")

        self._write("media/EV1/01/01.jpg", "VIS_SLIDE_1")
        self._write("media/EV1/01/recording.mp3", "VIS_AUDIO_1")
        self._write("media/EV1/02/01.jpg", "HIDDEN_SLIDE_1")
        self._write("media/EV1/02/02.jpg", "HIDDEN_SLIDE_2")
        self._write("media/EV1/02/extra_unreferenced.jpg", "HIDDEN_EXTRA")
        self._write("media/EV1/02/recording.mp3", "HIDDEN_AUDIO")
        self._write("media/EV2/01/01.jpg", "HIDDEN_EV_SLIDE")
        self._write("media/EV2/01/recording.mp3", "HIDDEN_EV_AUDIO")

        self.archive_data = {
            "siteName": "Demo Archive",
            "startPage": {
                "featuredMode": "handpicked",
                "featuredTalkId": "EV1_02",
            },
            "totalEvents": 1,
            "totalTalks": 1,
            "totalSlides": 1,
            "events": [
                {
                    "id": "EV1",
                    "title": "Event 1",
                    "talkCount": 2,
                    "talks": [
                        {
                            "id": "EV1_01",
                            "eventId": "EV1",
                            "slot": "01",
                            "speaker": "Visible Speaker",
                            "title": "Visible Talk",
                            "hidden": False,
                            "included": True,
                            "slideCount": 1,
                            "slides": ["media/EV1/01/01.jpg"],
                            "thumbnail": "media/EV1/01/01.jpg",
                            "hasAudio": True,
                            "audio": "media/EV1/01/recording.mp3",
                        },
                        {
                            "id": "EV1_02",
                            "eventId": "EV1",
                            "slot": "02",
                            "speaker": "Copyrighted Speaker",
                            "title": "Taken Down Talk",
                            "hidden": True,
                            "included": False,
                            "slideCount": 2,
                            "slides": ["media/EV1/02/01.jpg", "media/EV1/02/02.jpg"],
                            "thumbnail": "media/EV1/02/01.jpg",
                            "hasAudio": True,
                            "audio": "media/EV1/02/recording.mp3",
                        },
                    ],
                },
                {
                    "id": "EV2",
                    "title": "Hidden Event",
                    "hidden": True,
                    "included": False,
                    "talkCount": 1,
                    "talks": [
                        {
                            "id": "EV2_01",
                            "eventId": "EV2",
                            "slot": "01",
                            "speaker": "Hidden Event Speaker",
                            "title": "Hidden Event Talk",
                            "slideCount": 1,
                            "slides": ["media/EV2/01/01.jpg"],
                            "thumbnail": "media/EV2/01/01.jpg",
                            "hasAudio": True,
                            "audio": "media/EV2/01/recording.mp3",
                        }
                    ],
                },
            ],
        }
        self._write("data/archive.json", json.dumps(self.archive_data, indent=2))

    def tearDown(self):
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def _write(self, rel, content):
        full = os.path.join(self.site_dir, rel)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w", encoding="utf-8") as f:
            f.write(content)

    def test_analyze_hidden_content_and_shared_file_safety(self):
        info = pub.analyze_hidden_content(self.site_dir)
        self.assertTrue(info["has_archive_json"])
        self.assertEqual(info["hidden_events_count"], 1)
        self.assertEqual(info["hidden_talks_count"], 2)

        expected_hidden = {
            "media/EV1/02/01.jpg",
            "media/EV1/02/02.jpg",
            "media/EV1/02/extra_unreferenced.jpg",
            "media/EV1/02/recording.mp3",
            "media/EV2/01/01.jpg",
            "media/EV2/01/recording.mp3",
        }
        self.assertEqual(set(info["hidden_media_files"]), expected_hidden)

        self.assertIn("media/EV1/02", info["hidden_media_dirs"])
        self.assertIn("media/EV2/01", info["hidden_media_dirs"])
        self.assertIn("media/EV2", info["hidden_media_dirs"])
        self.assertNotIn("media/EV1", info["hidden_media_dirs"])
        self.assertLess(
            info["hidden_media_dirs"].index("media/EV2/01"),
            info["hidden_media_dirs"].index("media/EV2"),
        )

        san = info["sanitized_archive_data"]
        self.assertEqual(san["totalEvents"], 1)
        self.assertEqual(san["totalTalks"], 1)
        self.assertEqual(san["totalSlides"], 1)
        self.assertEqual(len(san["events"]), 1)
        self.assertEqual([t["id"] for t in san["events"][0]["talks"]], ["EV1_01"])
        self.assertIsNone(san["startPage"]["featuredTalkId"])

        # Shared media safety guard
        self.archive_data["events"][0]["talks"][0]["slides"].append("media/EV1/02/01.jpg")
        self._write("data/archive.json", json.dumps(self.archive_data, indent=2))
        info2 = pub.analyze_hidden_content(self.site_dir)
        self.assertNotIn("media/EV1/02/01.jpg", info2["hidden_media_files"])
        self.assertNotIn("media/EV1/02", info2["hidden_media_dirs"])

    def _run_ftp_sync(self, fake_ftp, options):
        job_id = "test-job-" + str(id(fake_ftp))
        with pub._PUBLISH_LOCK:
            pub._PUBLISH_JOBS[job_id] = {
                "jobId": job_id,
                "status": "queued",
                "logs": [],
                "completed": False,
                "cancelRequested": False,
                "error": None,
                "startTime": 0,
            }

        def fake_connect(self_mgr, *args, **kwargs):
            self_mgr.ftp = fake_ftp
            self_mgr.normalized_target = "/remote"
            self_mgr.remote_clean = "/remote"
            return True

        with mock.patch.object(pub.FTPConnectionManager, "connect", fake_connect):
            pub._run_sync_worker(
                job_id=job_id,
                local_dir=self.site_dir,
                slug="demo",
                host="example.com",
                port=21,
                username="u",
                password="p",
                key_path="",
                remote_path="/remote",
                protocol="ftp",
                options=options,
            )

        with pub._PUBLISH_LOCK:
            return dict(pub._PUBLISH_JOBS[job_id])

    def test_ftp_publish_removes_hidden_talks_and_media_by_default(self):
        fake_ftp = FakeFTP(
            initial_files={
                "/remote/media/EV1/01/01.jpg": b"VIS_SLIDE_1",
                "/remote/media/EV1/01/recording.mp3": b"VIS_AUDIO_1",
                "/remote/media/EV1/02/01.jpg": b"HIDDEN_SLIDE_1",
                "/remote/media/EV1/02/02.jpg": b"HIDDEN_SLIDE_2",
                "/remote/media/EV1/02/extra_unreferenced.jpg": b"HIDDEN_EXTRA",
                "/remote/media/EV1/02/recording.mp3": b"HIDDEN_AUDIO",
                "/remote/media/EV2/01/01.jpg": b"HIDDEN_EV_SLIDE",
                "/remote/media/EV2/01/recording.mp3": b"HIDDEN_EV_AUDIO",
            }
        )

        job = self._run_ftp_sync(
            fake_ftp,
            {"includeApp": True, "includeData": True, "includeMedia": True, "incremental": True},
        )
        self.assertEqual(job["status"], "completed", msg="\n".join(job["logs"]))

        for hidden_path in [
            "/remote/media/EV1/02/01.jpg",
            "/remote/media/EV1/02/02.jpg",
            "/remote/media/EV1/02/extra_unreferenced.jpg",
            "/remote/media/EV1/02/recording.mp3",
            "/remote/media/EV2/01/01.jpg",
            "/remote/media/EV2/01/recording.mp3",
        ]:
            self.assertNotIn(hidden_path, fake_ftp.files)

        self.assertNotIn("/remote/media/EV1/02", fake_ftp.dirs)
        self.assertNotIn("/remote/media/EV2/01", fake_ftp.dirs)
        self.assertNotIn("/remote/media/EV2", fake_ftp.dirs)
        self.assertIn("/remote/media/EV1/01", fake_ftp.dirs)
        self.assertIn("/remote/media/EV1/01/01.jpg", fake_ftp.files)
        self.assertIn("/remote/media/EV1/01/recording.mp3", fake_ftp.files)

        remote_archive = json.loads(fake_ftp.files["/remote/data/archive.json"].decode("utf-8"))
        self.assertEqual(len(remote_archive["events"]), 1)
        self.assertEqual([t["id"] for t in remote_archive["events"][0]["talks"]], ["EV1_01"])
        self.assertNotIn("Copyrighted Speaker", json.dumps(remote_archive))

        with open(os.path.join(self.site_dir, "data", "archive.json"), encoding="utf-8") as f:
            local_archive = json.load(f)
        self.assertEqual(len(local_archive["events"]), 2)
        self.assertEqual(len(local_archive["events"][0]["talks"]), 2)
        self.assertTrue(os.path.exists(os.path.join(self.site_dir, "media/EV1/02/01.jpg")))

    def test_ftp_publish_app_and_data_only_still_deletes_hidden_media(self):
        fake_ftp = FakeFTP(
            initial_files={
                "/remote/media/EV1/01/01.jpg": b"VIS_SLIDE_1",
                "/remote/media/EV1/02/01.jpg": b"HIDDEN_SLIDE_1",
                "/remote/media/EV1/02/recording.mp3": b"HIDDEN_AUDIO",
            }
        )
        job = self._run_ftp_sync(
            fake_ftp,
            {
                "includeApp": True,
                "includeData": True,
                "includeMedia": False,
                "removeHiddenFromServer": True,
            },
        )
        self.assertEqual(job["status"], "completed", msg="\n".join(job["logs"]))
        self.assertNotIn("/remote/media/EV1/02/01.jpg", fake_ftp.files)
        self.assertNotIn("/remote/media/EV1/02/recording.mp3", fake_ftp.files)
        self.assertIn("/remote/media/EV1/01/01.jpg", fake_ftp.files)
        remote_archive = json.loads(fake_ftp.files["/remote/data/archive.json"].decode("utf-8"))
        self.assertEqual(len(remote_archive["events"]), 1)

    def test_ftp_publish_when_option_disabled_keeps_hidden_content(self):
        fake_ftp = FakeFTP()
        job = self._run_ftp_sync(
            fake_ftp,
            {
                "includeApp": True,
                "includeData": True,
                "includeMedia": True,
                "removeHiddenFromServer": False,
            },
        )
        self.assertEqual(job["status"], "completed", msg="\n".join(job["logs"]))
        self.assertIn("/remote/media/EV1/02/01.jpg", fake_ftp.files)
        self.assertIn("/remote/media/EV2/01/recording.mp3", fake_ftp.files)
        remote_archive = json.loads(fake_ftp.files["/remote/data/archive.json"].decode("utf-8"))
        self.assertEqual(len(remote_archive["events"]), 2)
        self.assertEqual(len(remote_archive["events"][0]["talks"]), 2)

    def test_dry_run_logs_sanitization_and_deletions_without_touching_server(self):
        fake_ftp = FakeFTP(initial_files={"/remote/media/EV1/02/01.jpg": b"HIDDEN_SLIDE_1"})
        job = self._run_ftp_sync(
            fake_ftp,
            {
                "includeApp": True,
                "includeData": True,
                "includeMedia": True,
                "removeHiddenFromServer": True,
                "dryRun": True,
            },
        )
        self.assertEqual(job["status"], "completed")
        joined = "\n".join(job["logs"])
        self.assertIn("[sanitized: hidden talks stripped]", joined)
        self.assertIn("[DRY-RUN] Would delete remote hidden media file: media/EV1/02/01.jpg", joined)
        self.assertIn("/remote/media/EV1/02/01.jpg", fake_ftp.files)

    def test_sftp_dry_run_and_command_generation(self):
        job_id = "test-sftp-dry"
        with pub._PUBLISH_LOCK:
            pub._PUBLISH_JOBS[job_id] = {
                "jobId": job_id,
                "status": "queued",
                "logs": [],
                "completed": False,
                "cancelRequested": False,
                "error": None,
                "startTime": 0,
            }
        pub._run_sync_worker(
            job_id=job_id,
            local_dir=self.site_dir,
            slug="demo",
            host="example.com",
            port=22,
            username="u",
            password="p",
            key_path="",
            remote_path="/var/www/demo",
            protocol="sftp",
            options={"includeApp": True, "includeData": True, "includeMedia": True, "dryRun": True},
        )
        with pub._PUBLISH_LOCK:
            job = dict(pub._PUBLISH_JOBS[job_id])
        self.assertEqual(job["status"], "completed")
        joined = "\n".join(job["logs"])
        self.assertIn("[sanitized: hidden talks stripped]", joined)
        self.assertIn("[DRY-RUN] Would delete remote hidden media file: media/EV1/02/01.jpg", joined)
        self.assertNotIn("Would upload (Media): media/EV1/02/01.jpg", joined)
        self.assertIn("Would upload (Media): media/EV1/01/01.jpg", joined)

    @unittest.skipIf(pub.pty is None, "PTY SFTP test requires POSIX pty")
    def test_sftp_pty_executes_rm_and_rmdir_and_skips_hidden_puts(self):
        cmd_log_path = os.path.join(self.tmpdir, "sftp_cmds.log")
        fake_sftp_script = os.path.join(self.tmpdir, "fake_sftp.py")
        with open(fake_sftp_script, "w", encoding="utf-8") as f:
            f.write(
                f"""#!/usr/bin/env python3
import sys
log_path = {cmd_log_path!r}
sys.stdout.write("Connected to example.com.\\nsftp> ")
sys.stdout.flush()
for raw in sys.stdin:
    line = raw.strip()
    if not line:
        continue
    with open(log_path, "a", encoding="utf-8") as lf:
        lf.write(line + "\\n")
    if line == "quit":
        break
    elif line.startswith("put "):
        parts = line.split('"')
        src = parts[1] if len(parts) > 1 else ""
        dst = parts[3] if len(parts) > 3 else ""
        sys.stdout.write(f"Uploading {{src}} to {{dst}}\\n")
    elif line.startswith("-rm "):
        parts = line.split('"')
        dst = parts[1] if len(parts) > 1 else ""
        if "EV1/02" in dst:
            sys.stdout.write(f"Removing {{dst}}\\n")
        else:
            sys.stdout.write("Couldn't delete file: No such file or directory\\n")
    elif line.startswith("-rmdir "):
        parts = line.split('"')
        dst = parts[1] if len(parts) > 1 else ""
        if "EV1/02" in dst:
            sys.stdout.write(f"Removing {{dst}}\\n")
        else:
            sys.stdout.write("Couldn't remove directory: No such file or directory\\n")
    sys.stdout.write("sftp> ")
    sys.stdout.flush()
"""
            )
        os.chmod(fake_sftp_script, 0o755)

        job_id = "test-sftp-live-mock"
        with pub._PUBLISH_LOCK:
            pub._PUBLISH_JOBS[job_id] = {
                "jobId": job_id,
                "status": "queued",
                "logs": [],
                "completed": False,
                "cancelRequested": False,
                "error": None,
                "startTime": 0,
            }

        with mock.patch("scripts.sftp_publisher.shutil.which", return_value=fake_sftp_script):
            pub._run_sync_worker(
                job_id=job_id,
                local_dir=self.site_dir,
                slug="demo",
                host="example.com",
                port=22,
                username="u",
                password="",
                key_path="",
                remote_path="/var/www/demo",
                protocol="sftp",
                options={"includeApp": True, "includeData": True, "includeMedia": True, "removeHiddenFromServer": True},
            )

        with pub._PUBLISH_LOCK:
            job = dict(pub._PUBLISH_JOBS[job_id])
        self.assertEqual(job["status"], "completed", msg="\n".join(job["logs"]))

        with open(cmd_log_path, "r", encoding="utf-8") as lf:
            cmds = [l.strip() for l in lf if l.strip()]

        self.assertIn('-rm "/var/www/demo/media/EV1/02/01.jpg"', cmds)
        self.assertIn('-rm "/var/www/demo/media/EV1/02/recording.mp3"', cmds)
        self.assertIn('-rm "/var/www/demo/media/EV2/01/01.jpg"', cmds)
        self.assertIn('-rmdir "/var/www/demo/media/EV1/02"', cmds)
        self.assertIn('-rmdir "/var/www/demo/media/EV2/01"', cmds)
        self.assertIn('-rmdir "/var/www/demo/media/EV2"', cmds)

        for c in cmds:
            if c.startswith("put "):
                self.assertNotIn("EV1/02", c)
                self.assertNotIn("EV2/01", c)

        rm_idx = cmds.index('-rm "/var/www/demo/media/EV1/02/01.jpg"')
        vis_put_idx = next(i for i, c in enumerate(cmds) if c.startswith("put ") and "media/EV1/01/01.jpg" in c)
        self.assertLess(rm_idx, vis_put_idx)

        archive_put = next(c for c in cmds if c.startswith("put ") and 'data/archive.json"' in c)
        self.assertIn("pk_sanitized_archive_", archive_put)

        joined = "\n".join(job["logs"])
        self.assertIn("Deleted 5 remote hidden file(s)/directory(ies)", joined)
        self.assertNotIn("No such file", joined)

    def test_ui_files_have_checked_by_default_option(self):
        with open(os.path.join(REPO_ROOT, "manager.html"), encoding="utf-8") as f:
            html = f.read()
        with open(os.path.join(REPO_ROOT, "js", "manager.js"), encoding="utf-8") as f:
            js = f.read()
        self.assertIn('id="publish-remove-hidden" checked', html)
        self.assertIn("Remove hidden talks &amp; files from server", html)
        self.assertIn("cfg.removeHiddenFromServer !== false", js)
        self.assertIn("removeHiddenFromServer,", js)


if __name__ == "__main__":
    unittest.main(verbosity=2)
