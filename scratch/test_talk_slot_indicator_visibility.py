#!/usr/bin/env python3
"""
Unit test suite verifying talk slot number indicator visibility:
- Shows slot badge (#01, #02) when talks are in an event cluster (Start page clustered by event).
- Shows slot badge in Events list (renderEventsView).
- Does NOT show slot badge in All Talks list (renderAllTalks).
- Does NOT show slot badge in Explore / Search view (renderExploreResults).
- Does NOT show slot badge in flat Start Page (manual or unclustered chronological).
"""

import os
import re
import unittest

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UI_JS_PATH = os.path.join(BASE_DIR, "js", "ui.js")


class TestTalkSlotIndicatorVisibility(unittest.TestCase):
    def setUp(self):
        with open(UI_JS_PATH, "r", encoding="utf-8") as f:
            self.ui_content = f.read()

    def test_01_create_talk_card_options_support(self):
        """Verify _createTalkCard accepts options parameter and checks showSlot === true."""
        self.assertIn("_createTalkCard(talk, options = {})", self.ui_content)
        self.assertIn("const showSlot = options.showSlot === true;", self.ui_content)
        # Check conditional slotBadge rendering
        self.assertIn('const slotBadge = showSlot', self.ui_content)
        self.assertIn('<div class="card-badge-slot">#${talk.slot || "01"}</div>', self.ui_content)

    def test_02_start_page_clustered_by_event_shows_slot(self):
        """Verify Start page clustered by event passes { showSlot: true }."""
        # Find the renderHomeView function
        home_view_match = re.search(
            r'renderHomeView\(\) \{(.*?)\n  // ==========================================\n  // VIEW 2: ALL TALKS',
            self.ui_content,
            re.DOTALL
        )
        self.assertIsNotNone(home_view_match, "renderHomeView block should exist")
        home_code = home_view_match.group(1)

        # In clustered section
        self.assertIn('else if (startConfig.clusterByEvent !== false)', home_code)
        self.assertIn('this._createTalkCard(talk, { showSlot: true })', home_code)

    def test_03_events_view_shows_slot(self):
        """Verify renderEventsView passes { showSlot: true }."""
        events_view_match = re.search(
            r'renderEventsView\(\) \{(.*?)\n  navigateEventStep',
            self.ui_content,
            re.DOTALL
        )
        self.assertIsNotNone(events_view_match, "renderEventsView block should exist")
        events_view_code = events_view_match.group(1)
        self.assertIn('this._createTalkCard(talk, { showSlot: true })', events_view_code)

    def test_04_all_talks_view_hides_slot(self):
        """Verify renderAllTalks passes { showSlot: false }."""
        all_talks_match = re.search(
            r'renderAllTalks\(\) \{(.*?)\n  // ==========================================\n  // VIEW 3: EVENTS',
            self.ui_content,
            re.DOTALL
        )
        self.assertIsNotNone(all_talks_match, "renderAllTalks block should exist")
        all_talks_code = all_talks_match.group(1)
        self.assertIn('this._createTalkCard(talk, { showSlot: false })', all_talks_code)
        self.assertNotIn('this._createTalkCard(talk, { showSlot: true })', all_talks_code)

    def test_05_explore_view_hides_slot(self):
        """Verify renderExploreResults passes { showSlot: false }."""
        explore_match = re.search(
            r'renderExploreResults\(\) \{(.*?)\n  _renderExploreFilterChips',
            self.ui_content,
            re.DOTALL
        )
        self.assertIsNotNone(explore_match, "renderExploreResults block should exist")
        explore_code = explore_match.group(1)
        self.assertIn('this._createTalkCard(talk, { showSlot: false })', explore_code)
        self.assertNotIn('this._createTalkCard(talk, { showSlot: true })', explore_code)

    def test_06_start_page_flat_modes_hide_slot(self):
        """Verify Start page random and flat chronological modes pass { showSlot: false }."""
        home_view_match = re.search(
            r'renderHomeView\(\) \{(.*?)\n  // ==========================================\n  // VIEW 2: ALL TALKS',
            self.ui_content,
            re.DOTALL
        )
        self.assertIsNotNone(home_view_match, "renderHomeView block should exist")
        home_code = home_view_match.group(1)

        # Random / flat branch
        self.assertIn('if (startOrder === "random")', home_code)
        # Flat chronological branch
        self.assertIn('// Chronological Order: Continuous Flat Grid (Sorted Newest First without event clustering)', home_code)
        # Verify showSlot: false occurs in both flat sections
        self.assertEqual(home_code.count('this._createTalkCard(talk, { showSlot: false })'), 2)


if __name__ == "__main__":
    unittest.main()
