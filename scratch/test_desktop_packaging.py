#!/usr/bin/env python3
"""
Unit tests for 20×20 Suite Desktop Application Launcher & Packaging Spec.
Verifies icons, desktop launcher, PyInstaller specification, and CI release workflow.
"""

import os
import sys
import unittest

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class TestDesktopPackaging(unittest.TestCase):
    """Test desktop launcher, icons, spec, and data decoupling."""

    def test_01_app_icons_exist(self):
        """Verify icon assets exist for macOS, Windows, and Linux."""
        icon_png = os.path.join(BASE_DIR, "assets", "icon.png")
        icon_ico = os.path.join(BASE_DIR, "assets", "icon.ico")
        icon_icns = os.path.join(BASE_DIR, "assets", "icon.icns")

        self.assertTrue(os.path.isfile(icon_png), "assets/icon.png must exist (Linux/web)")
        self.assertTrue(os.path.isfile(icon_ico), "assets/icon.ico must exist (Windows)")
        self.assertTrue(os.path.isfile(icon_icns), "assets/icon.icns must exist (macOS)")

        self.assertGreater(os.path.getsize(icon_png), 1000, "assets/icon.png should be valid")
        self.assertGreater(os.path.getsize(icon_ico), 1000, "assets/icon.ico should be valid")
        self.assertGreater(os.path.getsize(icon_icns), 1000, "assets/icon.icns should be valid")

    def test_02_launcher_structure_and_cli_support(self):
        """Verify app.py has desktop launcher functions and CLI flags."""
        app_path = os.path.join(BASE_DIR, "app.py")
        self.assertTrue(os.path.isfile(app_path), "app.py must exist")

        with open(app_path, "r", encoding="utf-8") as f:
            code = f.read()

        self.assertIn("find_free_port", code)
        self.assertIn("wait_for_server", code)
        self.assertIn("start_server_thread", code)
        self.assertIn("--server-only", code)
        self.assertIn("--browser", code)
        self.assertIn("webview.create_window", code)

    def test_03_pyinstaller_spec_configuration(self):
        """Verify 20x20-suite.spec excludes user data folders and bundles core assets."""
        spec_path = os.path.join(BASE_DIR, "20x20-suite.spec")
        self.assertTrue(os.path.isfile(spec_path), "20x20-suite.spec must exist")

        with open(spec_path, "r", encoding="utf-8") as f:
            spec = f.read()

        # Core app asset bundles
        self.assertIn("('css', 'css')", spec)
        self.assertIn("('js', 'js')", spec)
        self.assertIn("('templates', 'templates')", spec)
        self.assertIn("('scripts', 'scripts')", spec)

        # Ensure user data folders are NOT bundled
        self.assertNotIn("('events', 'events')", spec)
        self.assertNotIn("('sites', 'sites')", spec)
        self.assertNotIn("('talks', 'talks')", spec)
        self.assertNotIn("('import', 'import')", spec)

        # Bundle metadata
        self.assertIn("20x20-Suite", spec)
        self.assertIn("com.joaoflux.suite20x20", spec)

    def test_04_serve_and_engine_data_separation(self):
        """Verify serve.py and importer_engine.py decouple app bundle from user data."""
        serve_path = os.path.join(BASE_DIR, "scripts", "serve.py")
        engine_path = os.path.join(BASE_DIR, "scripts", "importer_engine.py")

        with open(serve_path, "r", encoding="utf-8") as f:
            serve_code = f.read()
        with open(engine_path, "r", encoding="utf-8") as f:
            engine_code = f.read()

        self.assertIn("DATA_DIR = get_user_data_dir()", serve_code)
        self.assertIn("get_app_dir", engine_code)
        self.assertIn("_MEIPASS", serve_code)
        self.assertIn("_MEIPASS", engine_code)

    def test_05_release_workflow_matrix(self):
        """Verify .github/workflows/release.yml covers macOS, Windows, and Linux."""
        workflow_path = os.path.join(BASE_DIR, ".github", "workflows", "release.yml")
        self.assertTrue(os.path.isfile(workflow_path), ".github/workflows/release.yml must exist")

        with open(workflow_path, "r", encoding="utf-8") as f:
            workflow = f.read()

        self.assertIn("macos-latest", workflow)
        self.assertIn("windows-latest", workflow)
        self.assertTrue("ubuntu-latest" in workflow or "ubuntu-22.04" in workflow)
        self.assertIn("20x20-Suite-macOS.dmg", workflow)
        self.assertIn("20x20-Suite-Windows.zip", workflow)
        self.assertIn("20x20-Suite-Linux-x64.tar.gz", workflow)
        self.assertIn("softprops/action-gh-release@v2", workflow)


if __name__ == "__main__":
    unittest.main()
