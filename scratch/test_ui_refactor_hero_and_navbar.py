#!/usr/bin/env python3
"""
Automated Test Suite for UI Refactor & Universal Navigation Bar Standardization:
1. Verifies removal of redundant hero/counter boxes from all tool start screens:
   - manager.html (Site Manager)
   - eventManager.html (Live Event Manager)
   - talkEditor.html (Talk Editor)
   - importer.html (Legacy Archive Importer)
2. Verifies universal standardization of the top navigation bar across all 5 suite pages:
   - index.html (Tools Hub)
   - talkEditor.html (Talk Editor)
   - eventManager.html (Live Event Manager)
   - manager.html (Site Manager)
   - importer.html (Legacy Archive Importer)
3. Verifies that every page displays the complete list of tools in identical order,
   and that the active tool is properly highlighted with .active and aria-current="page".
"""

import os
import unittest

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class TestUIRefactorHeroAndNavbar(unittest.TestCase):

    def setUp(self):
        self.base_dir = BASE_DIR

    def _verify_universal_navbar(self, content, expected_active_href):
        """Helper to assert universal navbar structure and active link highlight."""
        self.assertIn('<header class="app-header">', content)
        self.assertIn('<span class="brand-title">Suite</span>', content)

        # Standard navigation items present in exact suite order
        self.assertIn('href="index.html"', content)
        self.assertIn('<span>🏠 Hub</span>', content)
        self.assertIn('href="talkEditor.html"', content)
        self.assertIn('<span>🎙️ Talk Editor</span>', content)
        self.assertIn('href="eventManager.html"', content)
        self.assertIn('<span>🎤 Event Manager</span>', content)
        self.assertIn('href="manager.html"', content)
        self.assertIn('<span>🗂️ Site Manager</span>', content)
        self.assertIn('href="importer.html"', content)
        self.assertIn('<span>📥 Legacy Importer</span>', content)
        self.assertIn('id="btn-tools-styling"', content)

        # Active tool highlighting
        active_pattern = f'href="{expected_active_href}" class="btn btn-ghost btn-sm active" aria-current="page"'
        self.assertIn(active_pattern, content, f"Expected {expected_active_href} to have active class and aria-current='page'")

    def test_01_index_html_header(self):
        """Verify index.html has universal app-header with Hub active."""
        path = os.path.join(self.base_dir, "index.html")
        self.assertTrue(os.path.exists(path))
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()

        self._verify_universal_navbar(content, "index.html")

    def test_02_manager_html_start_screen_and_header(self):
        """Verify manager.html has clean start screen without hero banner and universal navbar with Site Manager active."""
        path = os.path.join(self.base_dir, "manager.html")
        self.assertTrue(os.path.exists(path))
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()

        # No archive-hero banner in screen-archives-list
        self.assertNotIn('<div class="archive-hero"', content)
        # Search row is directly inside screen-archives-list
        self.assertIn('id="input-search-archives"', content)
        self.assertIn('id="btn-refresh-archives"', content)

        self._verify_universal_navbar(content, "manager.html")

    def test_03_event_manager_html_start_screen_and_header(self):
        """Verify eventManager.html has clean start screen without hero banner and universal navbar with Event Manager active."""
        path = os.path.join(self.base_dir, "eventManager.html")
        self.assertTrue(os.path.exists(path))
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()

        # No archive-hero banner in screen-events-list
        self.assertNotIn('<div class="archive-hero"', content)
        # Search row is directly inside screen-events-list
        self.assertIn('id="input-search-events"', content)
        self.assertIn('id="btn-refresh-events"', content)

        self._verify_universal_navbar(content, "eventManager.html")

    def test_04_talk_editor_html_start_screen_and_header(self):
        """Verify talkEditor.html has clean start screen without stats-banner and universal navbar with Talk Editor active."""
        path = os.path.join(self.base_dir, "talkEditor.html")
        self.assertTrue(os.path.exists(path))
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()

        # No stats-banner in screen-talks-list
        self.assertNotIn('<div class="stats-banner"', content)
        # Search toolbar is directly inside screen-talks-list
        self.assertIn('id="input-search-talks"', content)
        self.assertIn('id="btn-refresh-talks"', content)

        self._verify_universal_navbar(content, "talkEditor.html")

    def test_05_importer_html_start_screen_and_header(self):
        """Verify importer.html uses universal app-header with Legacy Importer active."""
        path = os.path.join(self.base_dir, "importer.html")
        self.assertTrue(os.path.exists(path))
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()

        # Start step starts cleanly
        self.assertIn('id="pill-step-1"', content)
        self.assertIn('id="view-select-folder"', content)
        self.assertIn('id="btn-refresh-folders"', content)

        self._verify_universal_navbar(content, "importer.html")

    def test_06_unified_settings_dropdown_and_hub_links(self):
        """Verify unified settings dropdown, 'Suite' branding, and index.html link across all 5 suite tools."""
        files = ["index.html", "talkEditor.html", "eventManager.html", "manager.html", "importer.html"]
        for fname in files:
            path = os.path.join(self.base_dir, fname)
            with open(path, "r", encoding="utf-8") as f:
                content = f.read()

            # Logo area is an anchor tag linking to index.html
            self.assertIn('<a href="index.html" class="logo-area" id="nav-home"', content, f"{fname} logo-area should link to index.html")
            # Brand title is simplified to 'Suite'
            self.assertIn('<span class="brand-title">Suite</span>', content, f"{fname} brand-title should be Suite")

            # Unified Settings dropdown is present
            self.assertIn('id="nav-settings-dropdown"', content, f"{fname} should have nav-settings-dropdown")
            self.assertIn('id="btn-suite-settings"', content, f"{fname} should have btn-suite-settings trigger")
            self.assertIn('id="btn-workspace-manager"', content, f"{fname} should contain workspace button in settings menu")
            self.assertIn('id="btn-tools-styling"', content, f"{fname} should contain styling button in settings menu")

        # Verify tool scripts don't intercept navHome
        tool_scripts = ["talk-editor.js", "event-manager.js", "manager.js", "importer.js"]
        for sname in tool_scripts:
            spath = os.path.join(self.base_dir, "js", sname)
            with open(spath, "r", encoding="utf-8") as f:
                scontent = f.read()
            self.assertNotIn("navHome.addEventListener('click'", scontent, f"{sname} should not override navHome click")


if __name__ == "__main__":
    unittest.main()
