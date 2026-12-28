import os
import re
import shutil
import subprocess
import unittest

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class TestSiteManagerTalkSearch(unittest.TestCase):
    def setUp(self):
        with open(os.path.join(REPO_ROOT, "manager.html"), encoding="utf-8") as f:
            self.html = f.read()
        with open(os.path.join(REPO_ROOT, "js", "manager.js"), encoding="utf-8") as f:
            self.js = f.read()

    def test_header_row_with_site_title_counts_and_search_is_above_filters_row(self):
        header_row_idx = self.html.find('class="editor-talks-header-row"')
        filters_row_idx = self.html.find('class="editor-talks-filters-row"')
        self.assertGreater(header_row_idx, 0, "Missing .editor-talks-header-row")
        self.assertGreater(filters_row_idx, header_row_idx, "Header row must appear above filters row")

        header_row_html = self.html[header_row_idx:filters_row_idx]
        filters_row_html = self.html[filters_row_idx:self.html.find('id="editor-events-container"')]

        # Site title, total badge, and talk search input must all be in the separate row above filters
        self.assertIn('id="editor-stats-heading"', header_row_html)
        self.assertIn('id="editor-total-badge"', header_row_html)
        self.assertIn('id="input-search-talks"', header_row_html)
        self.assertIn('id="btn-clear-talks-search"', header_row_html)

        # Filters row must contain filter pills and NOT the site title or total badge
        self.assertIn('id="btn-filter-all"', filters_row_html)
        self.assertIn('id="btn-filter-incomplete"', filters_row_html)
        self.assertIn('id="btn-editor-expand-all"', filters_row_html)
        self.assertNotIn('id="editor-stats-heading"', filters_row_html)
        self.assertNotIn('id="editor-total-badge"', filters_row_html)

    def test_manager_js_wires_talk_search_and_does_not_reset_settings(self):
        self.assertIn("this.inputSearchTalks = document.getElementById('input-search-talks')", self.js)
        self.assertIn("this.btnClearTalksSearch = document.getElementById('btn-clear-talks-search')", self.js)
        self.assertIn("renderEditorTalks()", self.js)
        self.assertIn("_matchesTalkSearch(talk, query)", self.js)
        self.assertIn("clearTalksSearch()", self.js)

        # Verify input listener calls renderEditorTalks() instead of full renderEditor()
        m = re.search(r"if \(this\.inputSearchTalks\)\s*\{[\s\S]*?\n    \}", self.js)
        self.assertIsNotNone(m, "inputSearchTalks listener block not found")
        self.assertIn("this.renderEditorTalks()", m.group(0))
        self.assertNotIn("this.renderEditor()", m.group(0))

    def test_js_syntax_and_matching_behavior(self):
        node_bin = shutil.which("node")
        jsc_bin = "/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc"
        has_jsc = os.path.exists(jsc_bin)

        if not node_bin and not has_jsc:
            self.skipTest("Neither node nor jsc available")

        # 1. Syntax check of full js/manager.js
        if node_bin:
            res = subprocess.run(
                [node_bin, "--check", os.path.join(REPO_ROOT, "js", "manager.js")],
                capture_output=True,
                text=True,
            )
            self.assertEqual(res.returncode, 0, msg=f"JS syntax error:\n{res.stderr}")
        elif has_jsc:
            res = subprocess.run(
                [jsc_bin, "-e", f"new Function(read({os.path.join(REPO_ROOT, 'js', 'manager.js')!r})); print('SYNTAX OK');"],
                capture_output=True,
                text=True,
            )
            self.assertEqual(res.returncode, 0, msg=f"JS syntax error:\n{res.stdout}\n{res.stderr}")

        # 2. Extract _matchesTalkSearch method and execute real behavioral assertions
        method_match = re.search(
            r"(_matchesTalkSearch\(talk,\s*query\)\s*\{[\s\S]*?\n  \})",
            self.js,
        )
        self.assertIsNotNone(method_match, "_matchesTalkSearch method not found")
        method_src = method_match.group(1)

        log_fn = "console.log" if node_bin else "print"
        fail_stmt = "process.exit(1)" if node_bin else "throw new Error(msg)"

        js_test = f"""
        const helper = {{
          {method_src}
        }};
        const talk = {{
          speaker: 'Paul Philipp Krengel',
          title: 'Weltreise und Vietnamesische Spezial Brötchen',
          eventTitle: '27. Berlin',
          language: 'German',
          date: '07.02.2012',
          link: 'https://example.org/secret'
        }};

        const assert = (cond, msg) => {{ if (!cond) {{ {log_fn}('FAIL: ' + msg); {fail_stmt}; }} }};

        // Empty / whitespace query matches everything
        assert(helper._matchesTalkSearch(talk, '') === true, 'empty query');
        assert(helper._matchesTalkSearch(talk, '   ') === true, 'whitespace query');

        // Matches speaker (case-insensitive)
        assert(helper._matchesTalkSearch(talk, 'krengel') === true, 'speaker surname');
        assert(helper._matchesTalkSearch(talk, 'PAUL') === true, 'speaker uppercase');
        assert(helper._matchesTalkSearch(talk, 'paul krengel') === true, 'multi-token speaker');

        // Matches title (case-insensitive)
        assert(helper._matchesTalkSearch(talk, 'weltreise') === true, 'title word');
        assert(helper._matchesTalkSearch(talk, 'spezial brötchen') === true, 'multi-token title');

        // Matches across speaker + title combined
        assert(helper._matchesTalkSearch(talk, 'paul weltreise') === true, 'cross speaker+title');

        // Must NOT match eventTitle, language, date, or link
        assert(helper._matchesTalkSearch(talk, 'Berlin') === false, 'must not match eventTitle');
        assert(helper._matchesTalkSearch(talk, 'German') === false, 'must not match language');
        assert(helper._matchesTalkSearch(talk, '2012') === false, 'must not match date');
        assert(helper._matchesTalkSearch(talk, 'secret') === false, 'must not match link');

        // Must fail when one token does not match
        assert(helper._matchesTalkSearch(talk, 'paul nonexistent') === false, 'partial token mismatch');

        // Handles missing/null speaker or title gracefully
        assert(helper._matchesTalkSearch({{ speaker: null, title: 'Only Title' }}, 'title') === true, 'null speaker');
        assert(helper._matchesTalkSearch({{ speaker: 'Only Speaker' }}, 'speaker') === true, 'missing title');

        {log_fn}('ALL JS ASSERTIONS PASSED');
        """
        runner = [node_bin, "-e", js_test] if node_bin else [jsc_bin, "-e", js_test]
        res2 = subprocess.run(runner, capture_output=True, text=True)
        self.assertEqual(res2.returncode, 0, msg=f"JS test failed:\n{res2.stdout}\n{res2.stderr}")
        self.assertIn("ALL JS ASSERTIONS PASSED", res2.stdout)


if __name__ == "__main__":
    unittest.main(verbosity=2)
