#!/usr/bin/env python3
"""
Unit tests for 20×20 Suite Workspace & Content Directory Configuration.
Tests WorkspaceConfig, dynamic path translation, REST API endpoints,
and external folder scanning in importer_engine.
"""

import os
import sys
import json
import shutil
import tempfile
import unittest

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if REPO_ROOT not in sys.path:
    sys.path.insert(0, REPO_ROOT)
SCRIPTS_DIR = os.path.join(REPO_ROOT, "scripts")
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import scripts.workspace_config as ws_cfg
import scripts.importer_engine as importer_engine
import scripts.serve as serve


class TestWorkspaceConfig(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.mkdtemp(prefix="20x20_test_workspace_")
        self.config_file = os.path.join(self.temp_dir, "test_settings.json")
        self.ws_root = os.path.join(self.temp_dir, "master_ws")
        os.makedirs(self.ws_root, exist_ok=True)

    def tearDown(self):
        shutil.rmtree(self.temp_dir, ignore_errors=True)

    def test_init_and_persistence(self):
        """Verify WorkspaceConfig loads, saves, and persists settings correctly."""
        ws = ws_cfg.WorkspaceConfig(config_path=self.config_file)
        ws.update(workspace_root=self.ws_root)

        self.assertEqual(ws.workspace_root, self.ws_root)
        self.assertEqual(ws.get_import_dir(), os.path.join(self.ws_root, "import"))
        self.assertEqual(ws.get_events_dir(), os.path.join(self.ws_root, "events"))
        self.assertEqual(ws.get_sites_dir(), os.path.join(self.ws_root, "sites"))
        self.assertEqual(ws.get_talks_dir(), os.path.join(self.ws_root, "talks"))

        # Verify settings file was created
        self.assertTrue(os.path.isfile(self.config_file))
        with open(self.config_file, "r", encoding="utf-8") as f:
            saved = json.load(f)
        self.assertEqual(saved.get("workspace_root"), self.ws_root)

        # Verify reload from disk
        ws2 = ws_cfg.WorkspaceConfig(config_path=self.config_file)
        self.assertEqual(ws2.workspace_root, self.ws_root)

    def test_individual_folder_overrides(self):
        """Verify individual folder overrides work and can be reset."""
        custom_import = os.path.join(self.temp_dir, "custom_import_external")
        custom_sites = os.path.join(self.temp_dir, "custom_sites_external")

        ws = ws_cfg.WorkspaceConfig(config_path=self.config_file)
        ws.update(workspace_root=self.ws_root, import_dir=custom_import, sites_dir=custom_sites)

        self.assertEqual(ws.get_import_dir(), custom_import)
        self.assertEqual(ws.get_sites_dir(), custom_sites)
        self.assertEqual(ws.get_events_dir(), os.path.join(self.ws_root, "events"))

        # Reset overrides back to inherit from master
        ws.update(import_dir="", sites_dir="")
        self.assertEqual(ws.get_import_dir(), os.path.join(self.ws_root, "import"))
        self.assertEqual(ws.get_sites_dir(), os.path.join(self.ws_root, "sites"))

    def test_summary_and_stats(self):
        """Verify summary stats correctly detect site, event, and import folders."""
        ws = ws_cfg.WorkspaceConfig(config_path=self.config_file)
        ws.update(workspace_root=self.ws_root)

        # Create dummy site folder
        os.makedirs(os.path.join(ws.get_sites_dir(), "site_alpha"), exist_ok=True)
        os.makedirs(os.path.join(ws.get_sites_dir(), "site_beta"), exist_ok=True)

        # Create dummy event folder
        os.makedirs(os.path.join(ws.get_events_dir(), "event_01"), exist_ok=True)

        summary = ws.get_summary()
        self.assertTrue(summary["success"])
        self.assertEqual(summary["stats"]["sites_count"], 2)
        self.assertEqual(summary["stats"]["events_count"], 1)

    def test_smart_sites_folder_detection(self):
        """Verify selecting a sites/ folder as workspace_root auto-maps it to sites_dir without polluting it."""
        ext_sites = os.path.join(self.temp_dir, "external_drive", "sites")
        site_dir = os.path.join(ext_sites, "pkberlin", "data")
        os.makedirs(site_dir, exist_ok=True)
        with open(os.path.join(site_dir, "archive.json"), "w", encoding="utf-8") as f:
            json.dump({"siteName": "PK Berlin", "events": []}, f)

        ws = ws_cfg.WorkspaceConfig(config_path=self.config_file)
        ws.update(workspace_root=self.ws_root)

        summary = ws.update(workspace_root=ext_sites, sites_dir="")
        self.assertEqual(ws.get_sites_dir(), ext_sites)
        self.assertEqual(ws.workspace_root, self.ws_root)
        self.assertIn("notice", summary)
        # Ensure we did NOT create empty nested sites/ or events/ inside the external sites folder
        self.assertFalse(os.path.exists(os.path.join(ext_sites, "sites")))
        self.assertFalse(os.path.exists(os.path.join(ext_sites, "events")))

    def test_smart_single_site_folder_detection(self):
        """Verify selecting a single site folder maps its parent directory as sites_dir."""
        ext_sites = os.path.join(self.temp_dir, "ext_sites")
        single_site = os.path.join(ext_sites, "pkcologne")
        os.makedirs(os.path.join(single_site, "data"), exist_ok=True)
        with open(os.path.join(single_site, "data", "archive.json"), "w", encoding="utf-8") as f:
            json.dump({"siteName": "PK Cologne", "events": []}, f)

        ws = ws_cfg.WorkspaceConfig(config_path=self.config_file)
        ws.update(workspace_root=self.ws_root)

        summary = ws.update(sites_dir=single_site)
        self.assertEqual(ws.get_sites_dir(), ext_sites)
        self.assertIn("notice", summary)

    def test_webview_storage_dir_and_dialog_lock(self):
        """Verify persistent webview storage dir and non-blocking dialog lock guard."""
        orig_env = os.environ.get("SUITE_20X20_CONFIG_FILE")
        try:
            os.environ["SUITE_20X20_CONFIG_FILE"] = self.config_file
            storage_dir = ws_cfg.get_webview_storage_dir()
            self.assertTrue(os.path.isdir(storage_dir))
            self.assertEqual(storage_dir, os.path.join(self.temp_dir, "webview_storage"))
        finally:
            if orig_env is None:
                os.environ.pop("SUITE_20X20_CONFIG_FILE", None)
            else:
                os.environ["SUITE_20X20_CONFIG_FILE"] = orig_env

        ws = ws_cfg.WorkspaceConfig(config_path=self.config_file)
        self.assertTrue(ws_cfg._DIALOG_LOCK.acquire(blocking=False))
        try:
            res = ws.browse_native_dialog()
            self.assertFalse(res.get("success"))
            self.assertTrue(res.get("busy"))
        finally:
            ws_cfg._DIALOG_LOCK.release()


class TestDynamicPathTranslation(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.mkdtemp(prefix="20x20_test_translate_")
        self.config_file = os.path.join(self.temp_dir, "test_settings.json")
        self.ws_root = os.path.join(self.temp_dir, "ws_root")
        self.custom_sites = os.path.join(self.temp_dir, "custom_sites")
        os.makedirs(self.ws_root, exist_ok=True)
        os.makedirs(self.custom_sites, exist_ok=True)

        # Set singleton workspace
        self.orig_singleton = ws_cfg._WORKSPACE_INSTANCE
        ws_cfg._WORKSPACE_INSTANCE = ws_cfg.WorkspaceConfig(config_path=self.config_file)
        ws_cfg._WORKSPACE_INSTANCE.update(workspace_root=self.ws_root, sites_dir=self.custom_sites)

    def tearDown(self):
        ws_cfg._WORKSPACE_INSTANCE = self.orig_singleton
        shutil.rmtree(self.temp_dir, ignore_errors=True)

    def test_translate_path_routing(self):
        """Verify serve.FullServerHTTPRequestHandler translates paths to active workspace folders."""
        # Create a mock request handler without binding socket
        class MockHandler(serve.FullServerHTTPRequestHandler):
            def __init__(self):
                self.directory = serve.BASE_DIR

        handler = MockHandler()

        # /sites/my-archive/index.html -> custom_sites/my-archive/index.html
        res_site = handler.translate_path("/sites/my-archive/index.html")
        expected_site = os.path.join(self.custom_sites, "my-archive", "index.html")
        self.assertEqual(os.path.abspath(res_site), os.path.abspath(expected_site))

        # /events/my-event/media/01.jpg -> ws_root/events/my-event/media/01.jpg
        res_event = handler.translate_path("/events/my-event/media/01.jpg")
        expected_event = os.path.join(self.ws_root, "events", "my-event", "media", "01.jpg")
        self.assertEqual(os.path.abspath(res_event), os.path.abspath(expected_event))

        # /index.html -> BASE_DIR/index.html (app asset)
        res_hub = handler.translate_path("/index.html")
        expected_hub = os.path.join(serve.BASE_DIR, "index.html")
        self.assertEqual(os.path.abspath(res_hub), os.path.abspath(expected_hub))


class TestImporterExternalPaths(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.mkdtemp(prefix="20x20_test_importer_")
        self.external_drive = os.path.join(self.temp_dir, "external_usb_folder")
        os.makedirs(self.external_drive, exist_ok=True)

        # Build dummy PechaKucha event inside external drive
        self.event_dir = os.path.join(self.external_drive, "PK_Berlin_12")
        os.makedirs(self.event_dir, exist_ok=True)
        # Talk slot 01 with 20 dummy slide images
        slot_dir = os.path.join(self.event_dir, "01")
        os.makedirs(slot_dir, exist_ok=True)
        with open(os.path.join(slot_dir, "_config.txt"), "w") as f:
            f.write("&speaker=Alice Wonder&topic=Future of Design&delay_in=0&lang=English&\n")
        for i in range(1, 21):
            with open(os.path.join(slot_dir, f"{i:02d}.jpg"), "wb") as f:
                f.write(b"\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x01\x00H\x00H\x00\x00\xFF\xDB")

    def tearDown(self):
        shutil.rmtree(self.temp_dir, ignore_errors=True)

    def test_list_custom_import_directory(self):
        """Verify list_import_directories scans an arbitrary external folder."""
        folders = importer_engine.list_import_directories(custom_path=self.external_drive)
        self.assertEqual(len(folders), 1)
        self.assertEqual(folders[0]["name"], "PK_Berlin_12")

    def test_scan_absolute_external_path(self):
        """Verify scan_import_target correctly scans an absolute path anywhere on disk."""
        result = importer_engine.scan_import_target(base_dir=None, selected_rel_path=self.event_dir)
        self.assertTrue(result.get("success"))
        self.assertEqual(result.get("eventCount"), 1)
        self.assertEqual(result.get("totalTalks"), 1)
        event = result["events"][0]
        self.assertEqual(len(event["talks"]), 1)
        talk = event["talks"][0]
        self.assertEqual(talk["speaker"], "Alice Wonder")
        self.assertEqual(talk["title"], "Future of Design")
        self.assertEqual(talk["slideCount"], 20)
        # Verify talkPath points to the absolute directory
        self.assertTrue(os.path.isabs(talk["talkPath"]))

    def test_get_site_detail_single_pass_media_verification(self):
        """Verify optimized single-pass get_site_detail checks slides, audio, and exact disk stats."""
        sites_dir = os.path.join(self.temp_dir, "sites")
        site_dir = os.path.join(sites_dir, "perf-site")
        os.makedirs(os.path.join(site_dir, "data"), exist_ok=True)
        os.makedirs(os.path.join(site_dir, "media", "EV1", "01"), exist_ok=True)
        os.makedirs(os.path.join(site_dir, "media", "EV1", "02"), exist_ok=True)
        os.makedirs(os.path.join(site_dir, "media", "EV1", "03"), exist_ok=True)

        # Talk 01: 2 slides + valid explicit audio
        with open(os.path.join(site_dir, "media", "EV1", "01", "02.jpg"), "wb") as f:
            f.write(b"slide2")
        with open(os.path.join(site_dir, "media", "EV1", "01", "01.jpg"), "wb") as f:
            f.write(b"slide1")
        with open(os.path.join(site_dir, "media", "EV1", "01", "recording.mp3"), "wb") as f:
            f.write(b"mp3data")

        # Talk 02: 1 slide + empty 0-byte explicit audio -> hasAudio must be False
        with open(os.path.join(site_dir, "media", "EV1", "02", "01.png"), "wb") as f:
            f.write(b"png1")
        with open(os.path.join(site_dir, "media", "EV1", "02", "recording.mp3"), "wb") as f:
            pass

        # Talk 03: 1 slide + fallback audio not listed in archive.json -> auto-detected
        with open(os.path.join(site_dir, "media", "EV1", "03", "01.jpg"), "wb") as f:
            f.write(b"s1")
        with open(os.path.join(site_dir, "media", "EV1", "03", "audio.mp3"), "wb") as f:
            f.write(b"aud3")

        archive_data = {
            "siteName": "Perf Site",
            "events": [{
                "id": "EV1",
                "title": "Event 1",
                "talks": [
                    {"slot": "01", "speaker": "A", "title": "T1", "audio": "media/EV1/01/recording.mp3"},
                    {"slot": "02", "speaker": "B", "title": "T2", "audio": "media/EV1/02/recording.mp3"},
                    {"slot": "03", "speaker": "C", "title": "T3"},
                ]
            }]
        }
        with open(os.path.join(site_dir, "data", "archive.json"), "w", encoding="utf-8") as f:
            json.dump(archive_data, f)

        res = importer_engine.get_site_detail(self.temp_dir, "perf-site")
        self.assertTrue(res.get("success"))
        site = res["site"]
        talks = site["events"][0]["talks"]

        self.assertEqual(talks[0]["slides"], ["media/EV1/01/01.jpg", "media/EV1/01/02.jpg"])
        self.assertEqual(talks[0]["thumbnail"], "media/EV1/01/01.jpg")
        self.assertTrue(talks[0]["hasAudio"])

        self.assertEqual(talks[1]["slideCount"], 1)
        self.assertFalse(talks[1]["hasAudio"])

        self.assertEqual(talks[2]["slideCount"], 1)
        self.assertTrue(talks[2]["hasAudio"])
        self.assertEqual(talks[2]["audio"], "media/EV1/03/audio.mp3")

        expected_size, expected_count = importer_engine.get_directory_size_bytes(site_dir)
        self.assertEqual(site["diskSizeBytes"], expected_size)
        self.assertEqual(site["fileCount"], expected_count)
        self.assertEqual(site["totalSlides"], 4)
        self.assertEqual(site["totalTalks"], 3)


if __name__ == "__main__":
    unittest.main()
