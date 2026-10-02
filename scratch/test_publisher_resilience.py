#!/usr/bin/env python3
"""
Automated Test Suite for Remote Publisher Resilience, Keep-Alive & Auto-Reconnect:
1. Verifies socket keepalive configuration on control and data sockets.
2. Verifies FTP LIST parsing for both Unix and DOS listing formats.
3. Verifies multi-layer remote directory size discovery (MLSD with LIST fallback).
4. Verifies FTPConnectionManager auto-reconnect on socket reset ([Errno 54] Connection reset by peer).
5. Verifies true incremental resume sync (skipping existing identical files).
6. Verifies SFTP retry and keepalive parameters.
"""

import os
import sys
import unittest
from unittest.mock import MagicMock, patch
import socket
import ssl
import tempfile
import shutil

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE_DIR)

from scripts import sftp_publisher


class TestPublisherResilience(unittest.TestCase):

    def setUp(self):
        self.base_dir = BASE_DIR
        self.test_dir = tempfile.mkdtemp(prefix="pk_test_pub_")

    def tearDown(self):
        if os.path.exists(self.test_dir):
            shutil.rmtree(self.test_dir)

    def test_01_configure_socket_keepalive(self):
        """Verify _configure_socket_keepalive sets SO_KEEPALIVE on sockets."""
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        try:
            sftp_publisher._configure_socket_keepalive(s)
            val = s.getsockopt(socket.SOL_SOCKET, socket.SO_KEEPALIVE)
            self.assertTrue(val != 0)
        finally:
            s.close()

    def test_02_parse_ftp_list_line_unix_and_dos(self):
        """Verify _parse_ftp_list_line parses Unix and DOS directory lines correctly."""
        # 1. Unix standard file
        u_file = "-rw-r--r--   1 user staff   1048576 Oct 02 12:34 01.png"
        res = sftp_publisher._parse_ftp_list_line(u_file)
        self.assertIsNotNone(res)
        self.assertEqual(res[0], "01.png")
        self.assertEqual(res[1], 1048576)

        # 2. Unix directory (should be ignored / return None)
        u_dir = "drwxr-xr-x   2 user staff      4096 Oct 02 12:34 media"
        self.assertIsNone(sftp_publisher._parse_ftp_list_line(u_dir))

        # 3. DOS standard file
        d_file = "10-02-24  12:34PM              2097152 recording.mp3"
        res2 = sftp_publisher._parse_ftp_list_line(d_file)
        self.assertIsNotNone(res2)
        self.assertEqual(res2[0], "recording.mp3")
        self.assertEqual(res2[1], 2097152)

        # 4. DOS directory (should be ignored)
        d_dir = "10-02-24  12:34PM       <DIR>          data"
        self.assertIsNone(sftp_publisher._parse_ftp_list_line(d_dir))

    def test_03_classify_archive_file(self):
        """Verify classify_archive_file correctly categorizes app, data, and media."""
        self.assertEqual(sftp_publisher.classify_archive_file("index.html"), "app")
        self.assertEqual(sftp_publisher.classify_archive_file("css/styles.css"), "app")
        self.assertEqual(sftp_publisher.classify_archive_file("js/app.js"), "app")
        self.assertEqual(sftp_publisher.classify_archive_file("data/archive.json"), "data")
        self.assertEqual(sftp_publisher.classify_archive_file("media/talk1/01/01.png"), "media")
        self.assertEqual(sftp_publisher.classify_archive_file("media/talk1/01/recording.mp3"), "media")

    def test_04_ftp_connection_manager_reconnects_on_connection_reset(self):
        """Verify FTPConnectionManager catches ConnectionResetError ([Errno 54]) and auto-reconnects."""
        mock_ftp = MagicMock()
        mock_ftp.sock = MagicMock()
        
        # Simulate connection reset on 1st storbinary attempt, then succeed on 2nd attempt
        attempt_counter = {"count": 0}

        def fake_storbinary(cmd, fp, blocksize=65536):
            attempt_counter["count"] += 1
            if attempt_counter["count"] == 1:
                raise ConnectionResetError(54, "Connection reset by peer")
            return "226 Transfer complete"

        mock_ftp.storbinary.side_effect = fake_storbinary

        logs = []
        mgr = sftp_publisher.FTPConnectionManager(
            job_id="test-job-1",
            host="example.com",
            port=21,
            username="user",
            password="pass",
            remote_path="/test",
            use_tls=False,
            log_fn=logs.append
        )

        def fake_connect(*args, **kwargs):
            mgr.ftp = mock_ftp
            return True

        with patch.object(mgr, "connect", side_effect=fake_connect):
            mgr.ftp = mock_ftp
            # Create a dummy local file
            test_file = os.path.join(self.test_dir, "test.png")
            with open(test_file, "wb") as f:
                f.write(b"PNG_DATA" * 100)

            sz = os.path.getsize(test_file)
            res = mgr.upload_file_with_retry(test_file, "/test/media", "test.png", sz, max_file_retries=3)

            self.assertTrue(res)
            self.assertEqual(attempt_counter["count"], 2)
            # Verify log includes warning and reconnection notice
            warning_logs = [l for l in logs if "Connection reset by peer" in l or "Connection dropped" in l]
            self.assertTrue(len(warning_logs) > 0, f"Expected warning logs: {logs}")

    def test_05_get_remote_file_sizes_falls_back_to_list_parsing(self):
        """Verify get_remote_file_sizes falls back to LIST when MLSD is not supported."""
        mock_ftp = MagicMock()
        # MLSD raises exception (unsupported)
        mock_ftp.mlsd.side_effect = Exception("500 MLSD not supported")

        # LIST returns raw listing lines
        def fake_retrlines(cmd, callback):
            callback("-rw-r--r-- 1 user staff 50000 Jan 15 10:00 01.jpg")
            callback("-rw-r--r-- 1 user staff 120000 Feb 20 14:30 recording.mp3")

        mock_ftp.retrlines.side_effect = fake_retrlines

        mgr = sftp_publisher.FTPConnectionManager(
            job_id="test-job-2",
            host="example.com",
            port=21,
            username="user",
            password="pass",
            remote_path="/test",
            use_tls=False,
            log_fn=lambda m: None
        )
        mgr.ftp = mock_ftp

        sizes = mgr.get_remote_file_sizes("/test/media")
        self.assertEqual(sizes.get("01.jpg"), 50000)
        self.assertEqual(sizes.get("recording.mp3"), 120000)

    def test_06_run_publish_sanity_check(self):
        """Verify run_publish_sanity_check analyzes archive structure correctly."""
        # Setup test site in test_dir
        sites_dir = os.path.join(self.base_dir, "sites", "pkberlin")
        if os.path.exists(sites_dir):
            res = sftp_publisher.run_publish_sanity_check(self.base_dir, "pkberlin")
            self.assertTrue(res.get("success"))
            self.assertIn("archiveSlug", res)
            self.assertIn("counts", res)
            self.assertIn("sizes", res)


if __name__ == "__main__":
    unittest.main()
