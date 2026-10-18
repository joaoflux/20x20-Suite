#!/usr/bin/env python3
"""
Site Synchronizer Script
Propagates updated master CSS, JavaScript engines, and HTML templates
to all standalone compiled sites in sites/.
"""

import os
import sys
import json
import shutil
import html
import re

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
try:
    import scripts.workspace_config as ws_cfg
    WORKSPACE = ws_cfg.get_workspace()
    SITES_DIR = WORKSPACE.get_sites_dir()
except Exception:
    SITES_DIR = os.path.join(BASE_DIR, "sites")
    if not os.path.exists(SITES_DIR) and os.path.exists(os.path.join(BASE_DIR, "archives")):
        SITES_DIR = os.path.join(BASE_DIR, "archives")

TEMPLATE_PATH = os.path.join(BASE_DIR, "templates", "site_template.html")
if not os.path.exists(TEMPLATE_PATH):
    TEMPLATE_PATH = os.path.join(BASE_DIR, "templates", "archive_template.html")


def sync_all_sites():
    if not os.path.exists(SITES_DIR):
        print(f"Sites directory not found at {SITES_DIR}")
        return

    if not os.path.exists(TEMPLATE_PATH):
        print(f"Master template not found at {TEMPLATE_PATH}")
        return

    with open(TEMPLATE_PATH, "r", encoding="utf-8") as f:
        master_template = f.read()

    js_files = ["app.js", "data.js", "i18n.js", "player.js", "ui.js"]
    css_file = "styles.css"

    count = 0
    for entry in sorted(os.listdir(SITES_DIR)):
        site_path = os.path.join(SITES_DIR, entry)
        if not os.path.isdir(site_path) or entry.startswith("."):
            continue

        json_path = os.path.join(site_path, "data", "archive.json")
        if not os.path.exists(json_path):
            continue

        print(f"Syncing site: {entry}...")

        # 1. Load site configuration
        try:
            with open(json_path, "r", encoding="utf-8") as f:
                site_data = json.load(f)
        except Exception as e:
            print(f"  Warning: failed to read {json_path}: {e}")
            continue

        site_name = site_data.get("siteName", "").strip() or site_data.get("archiveTitle", "PechaKucha Site").strip()
        site_title = site_data.get("archiveTitle", "").strip() or site_data.get("siteTitle", "").strip() or "PechaKucha Presentation Archive"
        desc_val = site_data.get("archiveDescription", "")
        if isinstance(desc_val, dict):
            site_desc = desc_val.get("en", "") or desc_val.get("de", "") or ""
        elif isinstance(desc_val, str):
            site_desc = desc_val.strip()
        else:
            site_desc = ""
        if not site_desc:
            site_desc = site_data.get("siteDescription", "").strip() if isinstance(site_data.get("siteDescription"), str) else "20 images × 20 seconds. Explore and listen to recorded talks."

        theme = site_data.get("theme", "standard").strip() or "standard"
        color_scheme = site_data.get("colorScheme", "red").strip() or "red"
        theme_mode = site_data.get("themeMode", "").strip() or site_data.get("mode", "").strip() or "dark"
        effective_theme = f"retro-{color_scheme}" if theme == "retro" else color_scheme
        hide_from_search = bool(site_data.get("hideFromSearchEngines", False))

        # 2. Copy CSS
        target_css_dir = os.path.join(site_path, "css")
        os.makedirs(target_css_dir, exist_ok=True)
        src_css = os.path.join(BASE_DIR, "css", css_file)
        if os.path.exists(src_css):
            shutil.copy2(src_css, os.path.join(target_css_dir, css_file))

        # 3. Copy JS
        target_js_dir = os.path.join(site_path, "js")
        os.makedirs(target_js_dir, exist_ok=True)
        for js_name in js_files:
            src_js = os.path.join(BASE_DIR, "js", js_name)
            if os.path.exists(src_js):
                shutil.copy2(src_js, os.path.join(target_js_dir, js_name))

        # 4. Render and update index.html
        escaped_site = html.escape(site_name)
        escaped_title = html.escape(site_title)
        escaped_desc = html.escape(site_desc)
        html_class = "theme-light" if theme_mode == "light" else "theme-dark"
        body_class = "theme-light" if theme_mode == "light" else "theme-dark"

        custom_html = re.sub(
            r'<html\s+[^>]*>',
            f'<html lang="en" class="{html_class}" data-theme="{effective_theme}" data-theme-style="{theme}" data-color="{color_scheme}" data-mode="{theme_mode}" data-theme-mode="{theme_mode}">',
            master_template
        ).replace(
            '<body class="theme-dark">',
            f'<body class="{body_class}" data-theme="{effective_theme}" data-theme-style="{theme}" data-color="{color_scheme}" data-mode="{theme_mode}" data-theme-mode="{theme_mode}">'
        ).replace(
            "<title>PechaKucha 20x20 Archive</title>",
            f"<title>{escaped_site} - 20×20</title>"
        ).replace(
            "<title>20×20 Archive</title>",
            f"<title>{escaped_site} - 20×20</title>"
        ).replace(
            '<span class="brand-title" id="brand-title">PechaKucha Archive</span>',
            f'<span class="brand-title" id="brand-title">{escaped_site}</span>'
        ).replace(
            '<span class="brand-title" id="brand-title">20×20 Archive</span>',
            f'<span class="brand-title" id="brand-title">{escaped_site}</span>'
        ).replace(
            '<span class="brand-title">PechaKucha</span>',
            f'<span class="brand-title" id="brand-title">{escaped_site}</span>'
        ).replace(
            '<h1 id="archive-hero-title">PechaKucha Presentation Archive</h1>',
            f'<h1 id="archive-hero-title">{escaped_title}</h1>'
        ).replace(
            '<p class="hero-desc" id="archive-hero-desc">\n                <span id="hero-desc-text">20 images &times; 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.</span>',
            f'<p class="hero-desc" id="archive-hero-desc">\n                <span id="hero-desc-text">{escaped_desc}</span>'
        )

        if hide_from_search:
            custom_html = custom_html.replace(
                '<meta name="robots" content="index, follow" id="meta-robots">',
                '<meta name="robots" content="noindex, nofollow" id="meta-robots">'
            )
        else:
            custom_html = custom_html.replace(
                '<meta name="robots" content="noindex, nofollow" id="meta-robots">',
                '<meta name="robots" content="index, follow" id="meta-robots">'
            )

        index_out = os.path.join(site_path, "index.html")
        with open(index_out, "w", encoding="utf-8") as f:
            f.write(custom_html)

        count += 1

    print(f"Successfully synced {count} standalone sites.")

    # Also compile and synchronize all standalone event players in events/
    try:
        sys.path.insert(0, os.path.join(BASE_DIR, "scripts"))
        import importer_engine
        res = importer_engine.compile_all_events(BASE_DIR)
        print(f"Successfully synced {res.get('compiled_count', 0)} standalone events in events/.")
    except Exception as e:
        print(f"Warning: Failed to sync events: {e}")

    # Also compile and synchronize all standalone single-talk micro-sites in talks/
    try:
        sys.path.insert(0, os.path.join(BASE_DIR, "scripts"))
        import importer_engine
        res_talks = importer_engine.compile_all_talks(BASE_DIR)
        print(f"Successfully synced {res_talks.get('compiled_count', 0)} standalone single-talk sites in talks/.")
    except Exception as e:
        print(f"Warning: Failed to sync single talks: {e}")


# Backward compatibility alias
sync_all_archives = sync_all_sites

if __name__ == "__main__":
    sync_all_sites()

