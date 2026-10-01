#!/usr/bin/env python3
"""
Comprehensive Automated Test Suite for Talk Editor & Single Talk Player Runtime
Tests UI naming, UX parity, Slide/Audio management, Player dock standards, and API endpoints.
Zero external dependencies (uses standard library).
"""

import os
import sys
import json
import re
import unittest
import urllib.request
import urllib.parse

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

import scripts.importer_engine as engine


class TestTalkEditor(unittest.TestCase):

    def setUp(self):
        self.base_dir = BASE_DIR
        self.server_url = "http://localhost:8000"

    def test_01_talk_editor_html_structure_and_naming(self):
        """Verify talkEditor.html exists, has 'Talk Editor' branding, 'Title & Info' tab, collapsible chevrons, and 5 tabs."""
        html_path = os.path.join(self.base_dir, "talkEditor.html")
        self.assertTrue(os.path.exists(html_path), "talkEditor.html should exist")

        with open(html_path, "r", encoding="utf-8") as f:
            content = f.read()

        # Title and Branding
        self.assertIn("<title>PechaKucha Talk Editor</title>", content)
        self.assertIn('<span class="brand-title">PechaKucha Tools</span>', content)
        self.assertIn('<span>🎙️ Talk Editor</span>', content)

        # Tab 1 Renamed to "Title & Info"
        self.assertIn('data-tab="tab-settings-identity"', content)
        self.assertIn('<span>Title &amp; Info</span>', content)

        # 5 Tab buttons in settings-tabs-bar with toggle indicators
        self.assertIn('class="settings-tabs-bar"', content)
        self.assertIn('class="tab-indicator-icon indicator-up"', content)
        self.assertIn('data-tab="tab-settings-ux"', content)
        self.assertIn('data-tab="tab-settings-contact"', content)
        self.assertIn('data-tab="tab-settings-site"', content)
        self.assertIn('data-tab="tab-settings-publish"', content)

        # Persistent Media Management Workspace outside collapsible settings tabs
        self.assertIn('class="talk-media-workspace"', content)
        self.assertIn('id="dropzone-audio"', content)
        self.assertIn('id="btn-remove-audio"', content)
        self.assertIn('id="dropzone-slides"', content)
        self.assertIn('id="btn-upload-bulk-slides"', content)
        self.assertIn('id="editor-slides-grid"', content)
        self.assertIn('id="slide-count-badge"', content)

    def test_02_ux_panel_parity_with_site_manager(self):
        """Verify UX panel matches manager.html in styles, colors, default mode, audio indicators, and languages."""
        with open(os.path.join(self.base_dir, "talkEditor.html"), "r", encoding="utf-8") as f:
            content = f.read()

        # Theme Style radios
        self.assertIn('name="editor-theme-style" value="standard"', content)
        self.assertIn('name="editor-theme-style" value="retro"', content)

        # 10 Color Schemes
        for c in ["red", "blue", "emerald", "amber", "purple", "slate", "cyan", "yellow", "pink", "black"]:
            self.assertIn(f'name="editor-color-scheme" value="{c}"', content, f"Color scheme {c} should exist")

        # Default Mode selector in section header
        self.assertIn('id="editor-theme-mode"', content)
        self.assertIn('<option value="dark"', content)
        self.assertIn('<option value="light"', content)
        self.assertIn('<option value="auto"', content)

        # Audio indicator checkbox
        self.assertIn('id="editor-show-missing-audio"', content)

        # Languages with default radio buttons
        for l in ["en", "de", "fr", "es"]:
            self.assertIn(f'class="editor-lang-check" value="{l}"', content)
            self.assertIn(f'name="editor-default-lang" value="{l}"', content)

    def test_03_single_talk_template_player_dock_standard(self):
        """Verify single_talk_template.html uses standard player dock IDs."""
        tmpl_path = os.path.join(self.base_dir, "templates", "single_talk_template.html")
        with open(tmpl_path, "r", encoding="utf-8") as f:
            content = f.read()

        # Dock IDs
        self.assertIn('id="time-current"', content)
        self.assertIn('id="time-total"', content)
        self.assertIn('id="indicator-cur-slide"', content)
        self.assertIn('id="indicator-slide-timer"', content)
        self.assertIn('id="btn-volume"', content)
        self.assertIn('id="volume-slider"', content)
        self.assertIn('id="btn-speed"', content)
        self.assertIn('id="speed-menu"', content)
        self.assertIn('id="player-audio-badge"', content)

        # Compliance buttons in top bar and splash
        self.assertIn('id="player-link-impressum"', content)
        self.assertIn('id="player-link-privacy"', content)
        self.assertIn('id="player-link-contact"', content)
        self.assertIn('id="splash-link-impressum"', content)
        self.assertIn('id="splash-link-privacy"', content)
        self.assertIn('id="splash-link-contact"', content)

    def test_04_suite_navigation_links(self):
        """Verify all tools suite headers link to talkEditor.html."""
        for filename in ["index.html", "manager.html", "eventManager.html", "importer.html"]:
            path = os.path.join(self.base_dir, filename)
            with open(path, "r", encoding="utf-8") as f:
                content = f.read()
            self.assertIn('href="talkEditor.html"', content, f"{filename} should link to talkEditor.html")
            self.assertIn("Talk Editor", content, f"{filename} should contain 'Talk Editor'")

    def test_05_backend_upload_and_manage_media(self):
        """Verify /api/upload-talk-media can upload slides, audio, and recompile talk."""
        slug = "test_upload_talk"
        # 1. Create empty talk
        create_res = engine.create_standalone_talk(self.base_dir, {
            "slug": slug,
            "speaker": "Test Speaker",
            "title": "Test Title",
            "source": "empty"
        })
        self.assertTrue(create_res.get("success"), f"Talk creation failed: {create_res}")

        # 2. Upload sample 1x1 png as slide 1
        sample_png_b64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        upload_slide_res = engine.upload_talk_media(self.base_dir, {
            "slug": slug,
            "slideIndex": 1,
            "slideFilename": "01.png",
            "slideData": sample_png_b64
        })
        self.assertTrue(upload_slide_res.get("success"))
        self.assertIn("media/test_upload_talk/01/01.png", upload_slide_res["slides"])

        # 3. Bulk upload slides 2, 3
        bulk_res = engine.upload_talk_media(self.base_dir, {
            "slug": slug,
            "slides": [
                {"index": 2, "filename": "02.png", "data": sample_png_b64},
                {"index": 3, "filename": "03.png", "data": sample_png_b64}
            ]
        })
        self.assertTrue(bulk_res.get("success"))
        self.assertEqual(len(bulk_res["slides"]), 3)

        # 4. Upload audio file
        sample_audio_b64 = "data:audio/mp3;base64,//uQZAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAFAAADhAA="
        audio_res = engine.upload_talk_media(self.base_dir, {
            "slug": slug,
            "audioFilename": "recording.mp3",
            "audioData": sample_audio_b64
        })
        self.assertTrue(audio_res.get("success"))
        self.assertTrue(audio_res["hasAudio"])
        self.assertEqual(audio_res["audio"], "media/test_upload_talk/01/recording.mp3")

        # 5. Verify get_talk_detail returns accurate existingSlides metadata with filename/name/path/exists
        detail_res = engine.get_talk_detail(self.base_dir, slug)
        self.assertTrue(detail_res.get("success"))
        self.assertEqual(detail_res["slideCount"], 3)
        self.assertTrue(detail_res["hasAudio"])
        existing = detail_res["existingSlides"]
        self.assertEqual(len(existing), 3)
        self.assertEqual(existing[0]["filename"], "01.png")
        self.assertEqual(existing[0]["name"], "01.png")
        self.assertEqual(existing[0]["path"], "media/test_upload_talk/01/01.png")
        self.assertTrue(existing[0]["exists"])

        # 6. Replace slide 1 with a JPEG image
        upload_jpg_res = engine.upload_talk_media(self.base_dir, {
            "slug": slug,
            "slideIndex": 1,
            "slideFilename": "01.jpeg",
            "slideData": sample_png_b64
        })
        self.assertTrue(upload_jpg_res.get("success"))
        detail_jpg = engine.get_talk_detail(self.base_dir, slug)
        self.assertEqual(detail_jpg["existingSlides"][0]["filename"], "01.jpeg")

        # 7. Delete slide 3
        del_slide_res = engine.upload_talk_media(self.base_dir, {
            "slug": slug,
            "action": "delete_slide",
            "slideIndex": 3
        })
        self.assertTrue(del_slide_res.get("success"))
        self.assertEqual(len(del_slide_res["slides"]), 2)

        # 8. Remove audio
        del_audio_res = engine.upload_talk_media(self.base_dir, {
            "slug": slug,
            "action": "delete_audio"
        })
        self.assertTrue(del_audio_res.get("success"))
        self.assertFalse(del_audio_res["hasAudio"])

        # 9. Cleanup
        del_res = engine.delete_talk_site(self.base_dir, slug)
        self.assertTrue(del_res.get("success"))

    def test_06_single_talk_player_top_bar_and_shortcuts(self):
        """Verify keyboard shortcuts modal ID, centered top bar layout, and light mode styles."""
        # 1. Template checks
        tmpl_path = os.path.join(self.base_dir, "templates", "single_talk_template.html")
        with open(tmpl_path, "r", encoding="utf-8") as f:
            tmpl_content = f.read()

        self.assertIn('id="modal-shortcuts"', tmpl_content, "Shortcuts modal ID should be modal-shortcuts")
        self.assertIn('id="player-btn-shortcuts"', tmpl_content)
        self.assertIn('id="btn-theme-toggle"', tmpl_content)
        self.assertIn('class="player-title-info"', tmpl_content)

        # 2. CSS Centering & Light Mode Top Bar Rules
        css_path = os.path.join(self.base_dir, "css", "styles.css")
        with open(css_path, "r", encoding="utf-8") as f:
            css_content = f.read()

        self.assertIn('.player-title-info {', css_content)
        self.assertIn('left: 50%;', css_content)
        self.assertIn('[data-mode="light"] .player-top-bar', css_content)
        self.assertIn('[data-mode="light"] .player-top-actions .btn', css_content)
        self.assertIn('[data-mode="light"] .player-heading', css_content)

        # 3. UI JS fallback resolution
        ui_path = os.path.join(self.base_dir, "js", "ui.js")
        with open(ui_path, "r", encoding="utf-8") as f:
            ui_content = f.read()

        self.assertIn('modal-shortcuts', ui_content)
        self.assertIn('toggleShortcutsModal', ui_content)


if __name__ == "__main__":
    unittest.main()
