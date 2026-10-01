#!/usr/bin/env python3
"""
Automated Test Suite for Single Talk Player
Verifies:
1. Creation of standalone single-talk micro-sites in talks/
2. Backend REST API endpoints (/api/list-talks, /api/get-talk-detail, /api/save-talk, /api/create-talk)
3. Full compilation of talks/<slug>/index.html with single_talk_template.html
4. Persistence of Contact Form, Site Settings (Impressum, Privacy, Password, Anti-Scraping), UX, and Remote Publish config
5. sync_sites.py synchronization of talks/
6. Local publish sanity check for single talks
"""

import os
import sys
import json
import shutil
import unittest

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

SCRIPTS_DIR = os.path.join(BASE_DIR, "scripts")
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import importer_engine as engine
import sftp_publisher as publisher
import sync_sites


class TestSingleTalkPlayer(unittest.TestCase):

    def setUp(self):
        self.test_slug = "TEST_SINGLE_TALK_UNIT"
        self.talks_dir = os.path.join(BASE_DIR, "talks")
        self.test_dir = os.path.join(self.talks_dir, self.test_slug)
        if os.path.exists(self.test_dir):
            shutil.rmtree(self.test_dir)

    def tearDown(self):
        if os.path.exists(self.test_dir):
            shutil.rmtree(self.test_dir)

    def test_01_create_single_talk(self):
        """Verify creating a standalone single talk micro-site in talks/"""
        payload = {
            "slug": self.test_slug,
            "speaker": "Alice Wonderland",
            "title": "Adventures in Typography",
            "source": "sample"
        }
        res = engine.create_standalone_talk(BASE_DIR, payload)
        self.assertTrue(res.get("success"), f"Creation failed: {res.get('error')}")
        self.assertTrue(os.path.exists(self.test_dir), "Talk directory not created.")
        self.assertTrue(os.path.exists(os.path.join(self.test_dir, "data", "archive.json")), "archive.json missing.")
        self.assertTrue(os.path.exists(os.path.join(self.test_dir, "index.html")), "index.html missing.")

        # Read archive.json
        with open(os.path.join(self.test_dir, "data", "archive.json"), "r", encoding="utf-8") as f:
            data = json.load(f)

        self.assertTrue(data.get("isSingleTalk"), "isSingleTalk must be true.")
        self.assertEqual(data.get("totalTalks"), 1)
        self.assertEqual(data.get("totalSlides"), 20)
        self.assertEqual(data["events"][0]["talks"][0]["speaker"], "Alice Wonderland")
        self.assertEqual(data["events"][0]["talks"][0]["title"], "Adventures in Typography")

    def test_02_list_and_get_talk_detail(self):
        """Verify listing single talks and getting detailed talk data"""
        payload = {
            "slug": self.test_slug,
            "speaker": "Bob Builder",
            "title": "Designing Resilient Web Tools",
            "source": "sample"
        }
        create_res = engine.create_standalone_talk(BASE_DIR, payload)
        self.assertTrue(create_res.get("success"))

        # List talks
        talks_list = engine.list_existing_talks(BASE_DIR)
        matched = [t for t in talks_list if t.get("slug") == self.test_slug]
        self.assertEqual(len(matched), 1, "Created talk not found in list_existing_talks.")
        self.assertEqual(matched[0]["speaker"], "Bob Builder")
        self.assertEqual(matched[0]["title"], "Designing Resilient Web Tools")
        self.assertEqual(matched[0]["url"], f"/talks/{self.test_slug}/index.html")

        # Get talk detail
        detail = engine.get_talk_detail(BASE_DIR, self.test_slug)
        self.assertTrue(detail.get("success"))
        self.assertEqual(detail.get("talkSlug"), self.test_slug)
        self.assertEqual(detail.get("slideCount"), 20)
        self.assertIn("diskSizeBytes", detail)

    def test_03_save_talk_data_and_compliance(self):
        """Verify saving updated UX, Contact form, Impressum, and Privacy Policy settings"""
        payload = {
            "slug": self.test_slug,
            "speaker": "Dr. Carl Sagan",
            "title": "Cosmic Perspectives",
            "source": "sample"
        }
        engine.create_standalone_talk(BASE_DIR, payload)

        update_payload = {
            "slug": self.test_slug,
            "siteName": "Cosmic Perspectives — Carl Sagan",
            "archiveTitle": "Cosmic Perspectives (Remastered)",
            "theme": "retro",
            "colorScheme": "cyan",
            "themeMode": "light",
            "languages": ["en", "de"],
            "defaultLanguage": "en",
            "hideFromSearchEngines": True,
            "talk": {
                "speaker": "Dr. Carl Sagan",
                "title": "Cosmic Perspectives (Remastered)",
                "event": "PechaKucha Night Geneva",
                "date": "23.09.2026",
                "link": "https://carlsagan.com",
                "delayMs": 500,
                "description": {
                    "en": "A journey through the cosmos in 20 images.",
                    "de": "Eine Reise durch den Kosmos in 20 Bildern."
                }
            },
            "contact": {
                "enabled": True,
                "endpoint": "https://api.cosmos.org/contact",
                "method": "POST",
                "headers": "{\"Authorization\": \"Bearer token\"}",
                "fields": {
                    "name": {"enabled": True, "required": True},
                    "email": {"enabled": True, "required": True},
                    "phone": {"enabled": False, "required": False},
                    "topic": {"enabled": True, "required": True},
                    "subject": {"enabled": True, "required": True},
                    "message": {"enabled": True, "required": True}
                },
                "texts": {
                    "en": {
                        "title": "Contact Speaker",
                        "description": "Send a note to Carl Sagan.",
                        "submitButton": "Send Cosmic Transmission",
                        "topics": "Astronomy\nKeynote\nPress",
                        "successTitle": "Transmission Received!",
                        "successMessage": "Your message traveled across the cosmos.",
                        "sendAnotherButton": "Send Another"
                    }
                }
            },
            "impressum": {
                "enabled": True,
                "name": "Dr. Carl Sagan",
                "organization": "Cosmos Foundation",
                "address": "Geneva, Switzerland",
                "email": "carl@cosmos.org",
                "phone": "+41 22 123 4567",
                "website": "https://cosmos.org",
                "texts": {
                    "en": "Legal Notice (§ 5 DDG)\n\nPublished by Dr. Carl Sagan, Cosmos Foundation."
                }
            },
            "privacy": {
                "enabled": True,
                "texts": {
                    "en": "Privacy Policy (GDPR)\n\nNo cookies or personal logs are stored."
                }
            },
            "publish": {
                "protocol": "sftp",
                "host": "ftp.cosmos.org",
                "port": 22,
                "username": "sagan",
                "remoteDir": "/var/www/carl_sagan/",
                "mode": "incremental",
                "scope": {"app": True, "data": True, "media": True},
                "dryRun": True
            }
        }

        save_res = engine.save_talk_data(BASE_DIR, update_payload)
        self.assertTrue(save_res.get("success"), f"Save failed: {save_res.get('error')}")

        # Check archive.json
        with open(os.path.join(self.test_dir, "data", "archive.json"), "r", encoding="utf-8") as f:
            saved = json.load(f)

        self.assertEqual(saved.get("theme"), "retro")
        self.assertEqual(saved.get("colorScheme"), "cyan")
        self.assertEqual(saved.get("themeMode"), "light")
        self.assertTrue(saved.get("hideFromSearchEngines"))
        self.assertEqual(saved.get("contact", {}).get("endpoint"), "https://api.cosmos.org/contact")
        self.assertEqual(saved.get("impressum", {}).get("organization"), "Cosmos Foundation")
        self.assertEqual(saved.get("publish", {}).get("host"), "ftp.cosmos.org")

        # Check compiled index.html
        with open(os.path.join(self.test_dir, "index.html"), "r", encoding="utf-8") as f:
            html_content = f.read()

        self.assertIn('data-theme="retro-cyan"', html_content)
        self.assertIn('data-theme-style="retro"', html_content)
        self.assertIn('data-color="cyan"', html_content)
        self.assertIn('data-mode="light"', html_content)
        self.assertIn('content="noindex, nofollow"', html_content)
        self.assertIn('Cosmic Perspectives — Carl Sagan', html_content)
        self.assertIn('player-link-impressum', html_content)
        self.assertIn('player-link-privacy', html_content)
        self.assertIn('player-link-contact', html_content)

    def test_04_sync_sites_and_sanity_check(self):
        """Verify sync_sites.py compiles single talk sites and publisher sanity check works"""
        payload = {
            "slug": self.test_slug,
            "speaker": "Grace Hopper",
            "title": "Nanoseconds & Compilers",
            "source": "sample"
        }
        engine.create_standalone_talk(BASE_DIR, payload)

        # Run sync_sites
        res = sync_sites.sync_all_sites()

        # Run sanity check
        sanity = publisher.run_publish_sanity_check(BASE_DIR, self.test_slug)
        self.assertTrue(sanity.get("success"), f"Sanity check failed: {sanity.get('error')}")
        self.assertGreater(sanity.get("counts", {}).get("appFiles", 0), 0)
        self.assertGreater(sanity.get("sizes", {}).get("totalBytes", 0), 0)


if __name__ == "__main__":
    unittest.main()
