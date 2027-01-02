import os
import re
import shutil
import subprocess
import unittest

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class TestSiteManagerVisibilityAndFilters(unittest.TestCase):
    def setUp(self):
        with open(os.path.join(REPO_ROOT, "manager.html"), encoding="utf-8") as f:
            self.html = f.read()
        with open(os.path.join(REPO_ROOT, "js", "manager.js"), encoding="utf-8") as f:
            self.js = f.read()
        with open(os.path.join(REPO_ROOT, "css", "styles.css"), encoding="utf-8") as f:
            self.css = f.read()

    def test_filter_pills_exist_in_manager_html(self):
        filters_start = self.html.find('class="editor-talks-filters-row"')
        filters_end = self.html.find('id="editor-events-container"')
        self.assertGreater(filters_start, 0)
        self.assertGreater(filters_end, filters_start)
        filters_html = self.html[filters_start:filters_end]

        for filter_id, data_filter, count_id in [
            ("btn-filter-all", "all", "count-filter-all"),
            ("btn-filter-visible", "visible", "count-filter-visible"),
            ("btn-filter-hidden", "hidden", "count-filter-hidden"),
            ("btn-filter-featured", "featured", "count-filter-featured"),
            ("btn-filter-start-page", "start-page", "count-filter-start-page"),
            ("btn-filter-incomplete", "incomplete", "count-filter-incomplete"),
            ("btn-filter-lang-unknown", "language-unknown", "count-filter-lang-unknown"),
            ("btn-filter-inconclusive", "language-inconclusive", "count-filter-inconclusive"),
        ]:
            self.assertIn(f'id="{filter_id}"', filters_html)
            self.assertIn(f'data-filter="{data_filter}"', filters_html)
            self.assertIn(f'id="{count_id}"', filters_html)

    def test_visibility_eye_and_crossed_eye_icons_and_styles(self):
        # Header has eye icon alongside Vis
        self.assertIn("this._getVisibilityIconSvg(true, 14)} Vis", self.js)
        # Talk rows render interactive eye / crossed-out eye button
        self.assertIn("class=\"talk-visibility-btn", self.js)
        self.assertIn("this._getVisibilityIconSvg(!isTalkHidden, 16)", self.js)
        # Crossed-out eye SVG includes diagonal slash line
        self.assertIn('<line x1="1" y1="1" x2="23" y2="23"></line>', self.js)
        # CSS defines button states
        self.assertIn(".talk-visibility-btn", self.css)
        self.assertIn(".talk-visibility-btn.is-visible", self.css)
        self.assertIn(".talk-visibility-btn.is-hidden", self.css)

    def test_js_syntax_and_filter_predicates(self):
        node_bin = shutil.which("node")
        jsc_bin = "/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc"
        has_jsc = os.path.exists(jsc_bin)
        if not node_bin and not has_jsc:
            self.skipTest("Neither node nor jsc available")

        # 1. Full js/manager.js syntax check
        if node_bin:
            res = subprocess.run(
                [node_bin, "--check", os.path.join(REPO_ROOT, "js", "manager.js")],
                capture_output=True,
                text=True,
            )
        else:
            res = subprocess.run(
                [jsc_bin, "-e", f"new Function(read({os.path.join(REPO_ROOT, 'js', 'manager.js')!r})); print('SYNTAX OK');"],
                capture_output=True,
                text=True,
            )
        self.assertEqual(res.returncode, 0, msg=f"JS syntax error:\n{res.stdout}\n{res.stderr}")

        # 2. Extract helper methods from js/manager.js and run real JS assertions
        methods = []
        for name in [
            "_getVisibilityIconSvg",
            "_isEventHidden",
            "_isTalkHidden",
            "_isTalkFeatured",
            "_isTalkStartPage",
            "_matchesTalkFilter",
        ]:
            m = re.search(rf"({name}\([^)]*\)\s*\{{[\s\S]*?\n  \}})", self.js)
            self.assertIsNotNone(m, f"Method {name} not found in js/manager.js")
            methods.append(m.group(1))

        log_fn = "console.log" if node_bin else "print"
        fail_stmt = "process.exit(1)" if node_bin else "throw new Error(msg)"

        js_test = f"""
        const helper = {{
          {",".join(methods)}
        }};

        const assert = (cond, msg) => {{ if (!cond) {{ {log_fn}('FAIL: ' + msg); {fail_stmt}; }} }};

        // Visibility icons: visible has circle pupil and no slash; hidden has slash line
        const eyeSvg = helper._getVisibilityIconSvg(true, 16);
        const eyeOffSvg = helper._getVisibilityIconSvg(false, 16);
        assert(eyeSvg.includes('<circle cx="12" cy="12" r="3"></circle>'), 'visible eye icon');
        assert(!eyeSvg.includes('<line x1="1" y1="1" x2="23" y2="23"></line>'), 'visible eye has no slash');
        assert(eyeOffSvg.includes('<line x1="1" y1="1" x2="23" y2="23"></line>'), 'hidden eye has slash');

        const archive = {{
          startPage: {{ featuredTalkId: 'T2' }}
        }};
        const visibleEv = {{ id: 'EV1', hidden: false, included: true }};
        const hiddenEv = {{ id: 'EV2', hidden: true, included: false }};

        const tVisible = {{ id: 'T1', hidden: false, included: true, featured: false, selectedForStartPage: true, hasAudio: true, slideCount: 20, language: 'English' }};
        const tFeatured = {{ id: 'T2', hidden: false, included: true, featured: false, startPageSelected: false, hasAudio: true, slideCount: 20, language: 'German' }};
        const tHidden = {{ id: 'T3', hidden: true, included: false, featured: false, selectedForStartPage: false, hasAudio: true, slideCount: 20, language: 'German' }};
        const tInheritedHidden = {{ id: 'T4', hidden: false, included: true, featured: false, selectedForStartPage: false, hasAudio: true, slideCount: 20, language: 'English' }};

        // Hidden filter
        assert(helper._matchesTalkFilter(visibleEv, tVisible, 'hidden', archive) === false, 'visible talk not hidden');
        assert(helper._matchesTalkFilter(visibleEv, tHidden, 'hidden', archive) === true, 'hidden talk matches hidden');
        assert(helper._matchesTalkFilter(hiddenEv, tInheritedHidden, 'hidden', archive) === true, 'talk in hidden event matches hidden');

        // Visible filter
        assert(helper._matchesTalkFilter(visibleEv, tVisible, 'visible', archive) === true, 'visible talk matches visible');
        assert(helper._matchesTalkFilter(visibleEv, tHidden, 'visible', archive) === false, 'hidden talk excluded from visible');
        assert(helper._matchesTalkFilter(hiddenEv, tInheritedHidden, 'visible', archive) === false, 'talk in hidden event excluded from visible');

        // Featured filter (via startPage.featuredTalkId and via talk.featured)
        assert(helper._matchesTalkFilter(visibleEv, tFeatured, 'featured', archive) === true, 'featuredTalkId matches featured');
        assert(helper._matchesTalkFilter(visibleEv, tVisible, 'featured', archive) === false, 'non-featured talk excluded');
        assert(helper._matchesTalkFilter(visibleEv, {{ ...tVisible, featured: true }}, 'featured', {{}}) === true, 'talk.featured flag matches featured');

        // Start Page filter
        assert(helper._matchesTalkFilter(visibleEv, tVisible, 'start-page', archive) === true, 'selectedForStartPage matches start-page');
        assert(helper._matchesTalkFilter(visibleEv, tFeatured, 'start-page', archive) === false, 'non-start-page talk excluded');
        assert(helper._matchesTalkFilter(visibleEv, {{ ...tFeatured, startPageSelected: true }}, 'start-page', archive) === true, 'startPageSelected alias matches start-page');

        {log_fn}('ALL VISIBILITY AND FILTER ASSERTIONS PASSED');
        """
        runner = [node_bin, "-e", js_test] if node_bin else [jsc_bin, "-e", js_test]
        res2 = subprocess.run(runner, capture_output=True, text=True)
        self.assertEqual(res2.returncode, 0, msg=f"JS assertions failed:\n{res2.stdout}\n{res2.stderr}")
        self.assertIn("ALL VISIBILITY AND FILTER ASSERTIONS PASSED", res2.stdout)


if __name__ == "__main__":
    unittest.main(verbosity=2)
