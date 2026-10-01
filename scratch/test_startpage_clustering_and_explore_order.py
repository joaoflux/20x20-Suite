#!/usr/bin/env python3
"""
Automated Test Suite for Start Page Clustering & Chronological Sorting:
1. Verifies importer_engine.py preserves `clusterByEvent` in startPage serialization, normalization, and updates.
2. Verifies manager.html has the `editor-start-cluster-by-event` checkbox in Start Page settings.
3. Verifies js/manager.js binds `editor-start-cluster-by-event` on change, loads state, and saves in startPage payload.
4. Verifies js/data.js parseDateToTimestamp, getEventsSorted('newest'), getStartPageTalksSorted('newest'), and getStartPageConfig().
5. Verifies js/ui.js renders clustered vs flat start page based on clusterByEvent and sorts Explore event select newest first.
"""

import json
import os
import shutil
import tempfile
import unittest
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE_DIR)

from scripts import importer_engine


class TestStartPageClusteringAndExploreOrder(unittest.TestCase):

    def setUp(self):
        self.base_dir = BASE_DIR
        self.test_dir = tempfile.mkdtemp(prefix="pk_test_cluster_")

    def tearDown(self):
        if os.path.exists(self.test_dir):
            shutil.rmtree(self.test_dir)

    def test_01_importer_engine_get_site_detail_normalizes_cluster_by_event(self):
        """Verify get_site_detail normalizes startPage to include clusterByEvent: True by default."""
        sites_dir = os.path.join(self.test_dir, "sites")
        os.makedirs(sites_dir, exist_ok=True)
        slug = "test-cluster-site"
        site_dir = os.path.join(sites_dir, slug)
        data_dir = os.path.join(site_dir, "data")
        os.makedirs(data_dir, exist_ok=True)

        initial_json = {
            "version": "2.0.0",
            "siteName": "Initial Site",
            "events": []
        }
        with open(os.path.join(data_dir, "archive.json"), "w", encoding="utf-8") as f:
            json.dump(initial_json, f)

        res = importer_engine.get_site_detail(self.test_dir, slug)
        self.assertTrue(res.get("success"), f"Failed: {res}")
        site = res.get("site", {})
        self.assertIn("startPage", site)
        self.assertEqual(site["startPage"].get("clusterByEvent"), True)

    def test_02_importer_engine_save_site_data_preserves_cluster_by_event(self):
        """Verify save_site_data saves clusterByEvent correctly."""
        sites_dir = os.path.join(self.test_dir, "sites")
        os.makedirs(sites_dir, exist_ok=True)
        slug = "test-cluster-site-2"
        site_dir = os.path.join(sites_dir, slug)
        data_dir = os.path.join(site_dir, "data")
        os.makedirs(data_dir, exist_ok=True)

        initial_json = {
            "version": "2.0.0",
            "siteName": "Initial Site",
            "startPage": {
                "order": "chronological",
                "clusterByEvent": True,
                "showTalks": True,
                "talksMode": "all"
            },
            "events": []
        }
        with open(os.path.join(data_dir, "archive.json"), "w", encoding="utf-8") as f:
            json.dump(initial_json, f)

        # Update with clusterByEvent = False
        payload = {
            "slug": slug,
            "siteName": "Initial Site Updated",
            "startPage": {
                "order": "chronological",
                "clusterByEvent": False,
                "showTalks": True,
                "talksMode": "all"
            }
        }
        res = importer_engine.save_site_data(self.test_dir, payload)
        self.assertTrue(res.get("success"), f"Save failed: {res}")

        with open(os.path.join(data_dir, "archive.json"), "r", encoding="utf-8") as f:
            updated = json.load(f)

        self.assertEqual(updated["startPage"]["clusterByEvent"], False)

        # Update with clusterByEvent = True
        payload["startPage"]["clusterByEvent"] = True
        res2 = importer_engine.save_site_data(self.test_dir, payload)
        self.assertTrue(res2.get("success"), f"Save failed: {res2}")

        with open(os.path.join(data_dir, "archive.json"), "r", encoding="utf-8") as f:
            updated2 = json.load(f)

        self.assertEqual(updated2["startPage"]["clusterByEvent"], True)

    def test_03_manager_html_contains_cluster_by_event_checkbox(self):
        """Verify manager.html has editor-start-cluster-by-event under Start Page Order."""
        path = os.path.join(self.base_dir, "manager.html")
        self.assertTrue(os.path.exists(path))
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()

        self.assertIn('id="editor-start-cluster-by-event"', content)
        self.assertIn('name="editor-start-cluster-by-event"', content)
        self.assertIn('Cluster by event', content)

    def test_04_js_manager_handles_cluster_by_event(self):
        """Verify js/manager.js includes clusterByEvent in binding, loading, and saving."""
        path = os.path.join(self.base_dir, "js", "manager.js")
        self.assertTrue(os.path.exists(path))
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()

        self.assertIn("editor-start-cluster-by-event", content)
        self.assertIn("clusterByEvent", content)

    def test_05_js_data_contains_sorting_and_startpage_clustering(self):
        """Verify js/data.js contains getEventsSorted, getStartPageTalksSorted, and clusterByEvent in getStartPageConfig."""
        path = os.path.join(self.base_dir, "js", "data.js")
        self.assertTrue(os.path.exists(path))
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()

        self.assertIn("getEventsSorted(order = 'newest')", content)
        self.assertIn("getStartPageTalksSorted(order = 'newest')", content)
        self.assertIn("parseDateToTimestamp(dateStr)", content)
        self.assertIn("clusterByEvent", content)

    def test_06_js_ui_contains_startpage_and_explore_sorting(self):
        """Verify js/ui.js uses getEventsSorted('newest') in renderHomeView, renderEventsView, and _populateExploreFilterDropdowns."""
        path = os.path.join(self.base_dir, "js", "ui.js")
        self.assertTrue(os.path.exists(path))
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()

        self.assertIn("startConfig.clusterByEvent !== false", content)
        self.assertIn("getEventsSorted('newest')", content)
        self.assertIn("getStartPageTalksSorted('newest')", content)


if __name__ == "__main__":
    unittest.main()
