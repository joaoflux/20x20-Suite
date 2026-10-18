#!/usr/bin/env python3
"""
Unit tests for WorkspaceConfig browser mode and server endpoints.
"""

import os
import sys
import json
import threading
import urllib.request
import unittest
from unittest.mock import patch, MagicMock

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS_DIR = os.path.join(BASE_DIR, "scripts")
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import workspace_config as ws_cfg
import importer_engine as engine
import serve


class TestWorkspaceBrowserMode(unittest.TestCase):
    def setUp(self):
        self.ws = ws_cfg.WorkspaceConfig()

    def test_get_summary_fields(self):
        summary = self.ws.get_summary()
        self.assertTrue(summary.get("success"))
        self.assertIn("workspace_root", summary)
        self.assertIn("import_dir", summary)
        self.assertIn("events_dir", summary)
        self.assertIn("sites_dir", summary)
        self.assertIn("talks_dir", summary)
        self.assertIn("stats", summary)
        self.assertIn("is_desktop", summary)

    @patch("subprocess.run")
    def test_browse_native_dialog_macos_success(self, mock_run):
        mock_proc = MagicMock()
        mock_proc.returncode = 0
        mock_proc.stdout = f"{BASE_DIR}\n"
        mock_run.return_value = mock_proc

        with patch("sys.platform", "darwin"):
            res = self.ws.browse_native_dialog(prompt="Select Folder")
            self.assertTrue(res.get("success"))
            self.assertEqual(res.get("selected_path"), os.path.abspath(BASE_DIR))
            self.assertFalse(res.get("is_desktop"))

    @patch("subprocess.run")
    def test_browse_native_dialog_macos_cancelled(self, mock_run):
        mock_proc = MagicMock()
        mock_proc.returncode = 0
        mock_proc.stdout = "__CANCELLED__\n"
        mock_run.return_value = mock_proc

        with patch("sys.platform", "darwin"):
            res = self.ws.browse_native_dialog()
            self.assertFalse(res.get("success"))
            self.assertTrue(res.get("cancelled"))

    def test_list_import_directories_contains_import_dir(self):
        dirs = engine.list_import_directories(BASE_DIR)
        self.assertIsInstance(dirs, list)
        self.assertTrue(os.path.exists(self.ws.get_import_dir()))


class TestServeApiEndpoints(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Start serve test server on ephemeral port
        cls.server = serve.ReusableHTTPServer(("127.0.0.1", 8942), serve.FullServerHTTPRequestHandler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def test_api_workspace_get(self):
        req = urllib.request.Request("http://127.0.0.1:8942/api/workspace/get")
        with urllib.request.urlopen(req) as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode("utf-8"))
            self.assertTrue(data.get("success"))
            self.assertIn("workspace_root", data)
            self.assertIn("stats", data)

    def test_api_list_import_folders_includes_meta(self):
        req = urllib.request.Request("http://127.0.0.1:8942/api/list-import-folders")
        with urllib.request.urlopen(req) as resp:
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode("utf-8"))
            self.assertTrue(data.get("success"))
            self.assertIn("importDir", data)
            self.assertIn("workspaceRoot", data)
            self.assertIsInstance(data.get("folders"), list)

    def test_api_workspace_set(self):
        ws = ws_cfg.get_workspace()
        original_root = ws.workspace_root
        try:
            payload = json.dumps({"workspace_root": BASE_DIR}).encode("utf-8")
            req = urllib.request.Request("http://127.0.0.1:8942/api/workspace/set", data=payload, headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req) as resp:
                self.assertEqual(resp.status, 200)
                data = json.loads(resp.read().decode("utf-8"))
                self.assertTrue(data.get("success"))
                self.assertEqual(data.get("workspace_root"), BASE_DIR)
        finally:
            ws.update(workspace_root=original_root)


if __name__ == "__main__":
    unittest.main()
