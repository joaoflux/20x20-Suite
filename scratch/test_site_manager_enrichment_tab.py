import os
import shutil
import subprocess
import unittest

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class TestSiteManagerEnrichmentTab(unittest.TestCase):
    def setUp(self):
        with open(os.path.join(REPO_ROOT, "manager.html"), encoding="utf-8") as f:
            self.html = f.read()
        with open(os.path.join(REPO_ROOT, "js", "manager.js"), encoding="utf-8") as f:
            self.js = f.read()

    def test_enrichment_tab_button_is_between_ux_and_partners(self):
        tabs_start = self.html.find('id="settings-tabs-bar"')
        tabs_end = self.html.find('id="archive-settings-card"')
        self.assertGreater(tabs_start, 0)
        self.assertGreater(tabs_end, tabs_start)
        tabs_html = self.html[tabs_start:tabs_end]

        ux_idx = tabs_html.find('data-tab="tab-settings-ux"')
        enrich_idx = tabs_html.find('data-tab="tab-settings-enrichment"')
        partners_idx = tabs_html.find('data-tab="tab-settings-partners"')

        self.assertGreater(ux_idx, -1)
        self.assertGreater(enrich_idx, ux_idx, "Enrichment tab must come after UX")
        self.assertGreater(partners_idx, enrich_idx, "Enrichment tab must come before Partner Sites")
        self.assertIn("<span>Enrichment</span>", tabs_html[enrich_idx:partners_idx])

    def test_enrichment_pane_contains_auto_detect_and_filters_row_does_not(self):
        ux_pane_idx = self.html.find('id="tab-settings-ux"')
        enrich_pane_idx = self.html.find('id="tab-settings-enrichment"')
        partners_pane_idx = self.html.find('id="tab-settings-partners"')

        self.assertGreater(ux_pane_idx, -1)
        self.assertGreater(enrich_pane_idx, ux_pane_idx)
        self.assertGreater(partners_pane_idx, enrich_pane_idx)

        enrich_pane_html = self.html[enrich_pane_idx:partners_pane_idx]
        self.assertIn('id="btn-detect-languages"', enrich_pane_html)
        self.assertIn('id="enrichment-lang-summary"', enrich_pane_html)

        # Ensure btn-detect-languages appears exactly once and NOT in the filters row
        self.assertEqual(self.html.count('id="btn-detect-languages"'), 1)

        filters_start = self.html.find('class="editor-talks-filters-row"')
        filters_end = self.html.find('id="editor-events-container"')
        filters_html = self.html[filters_start:filters_end]
        self.assertNotIn('id="btn-detect-languages"', filters_html)

    def test_manager_js_wires_enrichment_and_parses_cleanly(self):
        self.assertIn("this.btnDetectLanguages = document.getElementById('btn-detect-languages')", self.js)
        self.assertIn("this.btnDetectLanguages.addEventListener('click', () => this.openDetectModal())", self.js)
        self.assertIn("document.getElementById('enrichment-lang-summary')", self.js)

        node_bin = shutil.which("node")
        jsc_bin = "/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc"
        if node_bin:
            res = subprocess.run(
                [node_bin, "--check", os.path.join(REPO_ROOT, "js", "manager.js")],
                capture_output=True,
                text=True,
            )
            self.assertEqual(res.returncode, 0, msg=res.stderr)
        elif os.path.exists(jsc_bin):
            res = subprocess.run(
                [jsc_bin, "-e", f"new Function(read({os.path.join(REPO_ROOT, 'js', 'manager.js')!r})); print('SYNTAX OK');"],
                capture_output=True,
                text=True,
            )
            self.assertEqual(res.returncode, 0, msg=res.stdout + res.stderr)


if __name__ == "__main__":
    unittest.main(verbosity=2)
