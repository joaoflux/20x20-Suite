#!/usr/bin/env python3
"""
Core scanning, parsing, and archive building engine for PechaKucha archives.
Supports merging, replacing, and creating standalone archives.
"""

import os
import json
import shutil
import html
import re

IMAGE_EXTENSIONS = (".png", ".jpg", ".jpeg", ".gif", ".webp", ".PNG", ".JPG", ".JPEG")
AUDIO_EXTENSIONS = (".mp3", ".ogg", ".m4a", ".wav", ".aac")


def parse_amp_config_file(filepath):
    """Parses &key=value& text configuration files (_config.txt / config.txt)."""
    cfg = {}
    if not os.path.exists(filepath):
        return cfg

    try:
        with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read()

        tokens = content.split("&")
        for token in tokens:
            token = token.strip()
            if not token or "=" not in token:
                continue
            parts = token.split("=", 1)
            key = parts[0].strip().lower()
            val = parts[1].strip()
            cfg[key] = val
    except Exception as e:
        print(f"Error parsing config text file {filepath}: {e}")

    return cfg


def parse_delay_val(raw_val):
    """Normalizes delay into integer milliseconds."""
    if not raw_val:
        return 0
    raw_str = str(raw_val).strip()
    if ":" in raw_str:
        parts = raw_str.split(":")
        try:
            return (int(parts[0]) * 3600 + int(parts[1]) * 60 + int(parts[2])) * 1000
        except Exception:
            return 0
    elif raw_str.isdigit():
        return int(raw_str)
    return 0


def get_ordered_slides(talk_path):
    """Finds the 20 numbered slide image files for a talk."""
    if not os.path.exists(talk_path):
        return []

    try:
        all_files = sorted(os.listdir(talk_path))
    except Exception:
        return []

    slides = []
    for num in range(1, 21):
        num_str_2d = f"{num:02d}"
        num_str_1d = f"{num}"
        found = None

        for fname in all_files:
            for ext in IMAGE_EXTENSIONS:
                if fname.endswith(ext):
                    base = os.path.splitext(fname)[0]
                    if base == num_str_2d or base == num_str_1d or base == f"slide_{num_str_2d}":
                        found = fname
                        break
            if found:
                break

        if found:
            slides.append(found)

    return slides


def find_audio_file(talk_path):
    """Finds the audio recording file in a talk directory."""
    if not os.path.exists(talk_path):
        return None

    try:
        all_files = sorted(os.listdir(talk_path))
    except Exception:
        return None

    for fname in all_files:
        if fname.lower() in ("recording.mp3", "recording.ogg", "audio.mp3", "audio.ogg"):
            return fname

    for fname in all_files:
        for ext in AUDIO_EXTENSIONS:
            if fname.lower().endswith(ext):
                return fname

    return None


def is_talk_dir(path):
    """Determines if a directory is a talk slot directory (contains slides or talk config)."""
    if not os.path.isdir(path) or os.path.basename(path).startswith("."):
        return False
    slides = get_ordered_slides(path)
    if len(slides) >= 2:
        return True
    cfg_file = os.path.join(path, "_config.txt")
    if not os.path.exists(cfg_file):
        cfg_file = os.path.join(path, "config.txt")
    if os.path.exists(cfg_file):
        cfg = parse_amp_config_file(cfg_file)
        if "speaker" in cfg or "topic" in cfg:
            return True
    return False


def is_event_dir(path):
    """Determines if a directory contains talk subdirectories with slides/audio."""
    if not os.path.isdir(path) or os.path.basename(path).startswith("."):
        return False
    talk_count = 0
    try:
        for item in os.listdir(path):
            sub = os.path.join(path, item)
            if is_talk_dir(sub):
                talk_count += 1
    except Exception:
        pass
    return talk_count > 0


def normalize_language(val):
    """Normalizes language codes and strings to standard display names, leaving empty if none specified."""
    if not val:
        return ""
    v = str(val).strip().lower()
    if not v:
        return ""
    if v in ("de", "de-de", "de_de", "deutsch", "german", "ger"):
        return "German"
    elif v in ("en", "en-us", "en-gb", "en_us", "en_gb", "english", "englisch", "eng"):
        return "English"
    elif v in ("fr", "fr-fr", "french", "französisch", "fra"):
        return "French"
    elif v in ("es", "es-es", "spanish", "spanisch", "spa"):
        return "Spanish"
    elif v in ("it", "italian", "italienisch", "ita"):
        return "Italian"
    elif v in ("ja", "japanese", "japanisch", "jpn"):
        return "Japanese"
    elif v in ("pt", "portuguese", "portugiesisch", "por"):
        return "Portuguese"
    elif v in ("nl", "dutch", "niederländisch", "nld"):
        return "Dutch"
    else:
        return str(val).strip().capitalize()


def scan_talk_dir(talk_path, rel_talk_path, slot_num, event_id, event_title, event_date):
    """Extracts talk data and metadata from a talk slot directory."""
    config_file = os.path.join(talk_path, "_config.txt")
    if not os.path.exists(config_file):
        config_file = os.path.join(talk_path, "config.txt")

    cfg = {}
    if os.path.exists(config_file):
        cfg = parse_amp_config_file(config_file)
    else:
        json_cfg = os.path.join(talk_path, "_config.json")
        if os.path.exists(json_cfg):
            try:
                with open(json_cfg, "r", encoding="utf-8", errors="ignore") as f:
                    cfg = json.load(f)
            except Exception:
                cfg = {}

    speaker = cfg.get("speaker", f"Speaker {slot_num:02d}")
    topic = cfg.get("topic", cfg.get("title", f"Presentation {slot_num:02d}"))
    date_val = cfg.get("date", event_date or "")
    delay_in = parse_delay_val(cfg.get("delay_in", cfg.get("delay", "0")))
    link_val = cfg.get("link", "")
    raw_lang = cfg.get("language", cfg.get("lang", cfg.get("sprache", "")))
    language = normalize_language(raw_lang)

    slides = get_ordered_slides(talk_path)
    audio = find_audio_file(talk_path)

    talk_id = f"{event_id}_{slot_num:02d}"

    return {
        "id": talk_id,
        "eventId": event_id,
        "eventTitle": event_title,
        "slot": f"{slot_num:02d}",
        "speaker": speaker,
        "title": topic,
        "language": language,
        "date": date_val,
        "link": link_val,
        "delayMs": delay_in,
        "slideCount": len(slides),
        "slides": slides,
        "hasAudio": bool(audio),
        "audio": audio,
        "talkPath": rel_talk_path,
        "included": True
    }


def scan_event_dir(event_path, rel_event_path):
    """Scans an event directory containing talk subdirectories (01, 02, etc.)."""
    event_folder_name = os.path.basename(event_path)
    config_file = os.path.join(event_path, "_config.txt")
    if not os.path.exists(config_file):
        config_file = os.path.join(event_path, "config.txt")

    event_cfg = {}
    if os.path.exists(config_file):
        event_cfg = parse_amp_config_file(config_file)

    event_id = event_folder_name
    event_title = event_cfg.get("event", event_folder_name.replace("_", " "))
    if event_title.endswith("."):
        event_title = f"{event_title} {event_cfg.get('place', '')}".strip()

    event_date = event_cfg.get("date", "")
    event_place = event_cfg.get("place", "")

    subdirs = []
    try:
        for item in sorted(os.listdir(event_path)):
            full = os.path.join(event_path, item)
            if is_talk_dir(full):
                subdirs.append(item)
    except Exception as e:
        print(f"Error reading event dir {event_path}: {e}")
        return None

    talks = []
    slot = 1
    for subdir in subdirs:
        talk_full_path = os.path.join(event_path, subdir)
        rel_talk_path = os.path.join(rel_event_path, subdir)
        talk_data = scan_talk_dir(talk_full_path, rel_talk_path, slot, event_id, event_title, event_date)
        talks.append(talk_data)
        slot += 1

    if not talks:
        return None

    return {
        "id": event_id,
        "title": event_title,
        "date": event_date,
        "location": event_place,
        "folder": rel_event_path,
        "talkCount": len(talks),
        "talks": talks,
        "included": True
    }


def scan_import_target(base_dir, selected_rel_path):
    """Scans a selected directory inside import/."""
    selected_rel_path = (selected_rel_path or "").strip().strip("/\\")
    import_dir = os.path.join(base_dir, "import")
    target_abs_path = os.path.join(import_dir, selected_rel_path)
    if not os.path.exists(target_abs_path) or not os.path.isdir(target_abs_path):
        return {"error": f"Path not found: {selected_rel_path}"}

    events = []
    if is_event_dir(target_abs_path):
        single_event = scan_event_dir(target_abs_path, selected_rel_path)
        if single_event and len(single_event["talks"]) > 0:
            events.append(single_event)
    else:
        try:
            for item in sorted(os.listdir(target_abs_path)):
                item_full = os.path.join(target_abs_path, item)
                if is_event_dir(item_full):
                    item_rel = os.path.join(selected_rel_path, item)
                    ev = scan_event_dir(item_full, item_rel)
                    if ev and len(ev["talks"]) > 0:
                        events.append(ev)
        except Exception as e:
            return {"error": f"Error scanning directory: {str(e)}"}

    total_talks = sum(len(e["talks"]) for e in events)
    return {
        "success": True,
        "targetPath": selected_rel_path,
        "eventCount": len(events),
        "totalTalks": total_talks,
        "events": events
    }


def list_import_directories(base_dir):
    """Lists folders and sub-events inside the import/ directory."""
    import_dir = os.path.join(base_dir, "import")
    if not os.path.exists(import_dir):
        os.makedirs(import_dir, exist_ok=True)
        return []

    result = []
    try:
        for top in sorted(os.listdir(import_dir)):
            top_path = os.path.join(import_dir, top)
            if os.path.isdir(top_path) and not top.startswith("."):
                sub_events = []
                for sub in sorted(os.listdir(top_path)):
                    sub_path = os.path.join(top_path, sub)
                    if os.path.isdir(sub_path) and not sub.startswith(".") and is_event_dir(sub_path):
                        sub_events.append({
                            "name": sub,
                            "relPath": os.path.join(top, sub)
                        })

                result.append({
                    "name": top,
                    "relPath": top,
                    "eventCount": len(sub_events),
                    "events": sub_events
                })
    except Exception as e:
        print(f"Error listing import dir: {e}")

    return result


def list_available_events(base_dir):
    """Lists all individual live events stored in the events/ directory."""
    events_dir = os.path.join(base_dir, "events")
    if not os.path.exists(events_dir):
        return []

    result = []
    try:
        # If events.json exists, read fast
        manifest_path = os.path.join(events_dir, "events.json")
        if os.path.exists(manifest_path):
            try:
                with open(manifest_path, "r", encoding="utf-8") as f:
                    manifest = json.load(f)
                if "events" in manifest and isinstance(manifest["events"], list):
                    return manifest["events"]
            except Exception as e:
                print(f"Error loading events.json manifest: {e}")

        # Scan directory fallback
        for item in sorted(os.listdir(events_dir)):
            item_path = os.path.join(events_dir, item)
            json_path = os.path.join(item_path, "data", "archive.json")
            if os.path.isdir(item_path) and os.path.exists(json_path):
                try:
                    with open(json_path, "r", encoding="utf-8") as f:
                        data = json.load(f)
                    events = data.get("events", [])
                    first_ev = events[0] if events else {}
                    talks = first_ev.get("talks", [])
                    total_slides = sum(t.get("slideCount", len(t.get("slides", []))) for t in talks)
                    result.append({
                        "id": first_ev.get("id", item),
                        "title": first_ev.get("title", item),
                        "date": first_ev.get("date", ""),
                        "location": first_ev.get("location", ""),
                        "talkCount": len(talks),
                        "slideCount": total_slides,
                        "thumbnail": f"events/{item}/{talks[0]['thumbnail']}" if (talks and talks[0].get("thumbnail")) else "",
                        "dataPath": f"events/{item}/data/archive.json"
                    })
                except Exception:
                    pass
    except Exception as e:
        print(f"Error listing available events: {e}")

    return result


def get_event_detail(base_dir, event_id):
    """Loads full archive.json for a single event in events/<event_id>/."""
    ev_clean = (event_id or "").strip()
    events_dir = os.path.join(base_dir, "events")
    event_path = os.path.join(events_dir, ev_clean)
    json_path = os.path.join(event_path, "data", "archive.json")

    if not os.path.exists(event_path) or not os.path.exists(json_path):
        return {"success": False, "error": f"Event '{ev_clean}' not found in events/."}

    try:
        with open(json_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return {"success": True, "event": data, "eventDir": f"events/{ev_clean}"}
    except Exception as e:
        return {"success": False, "error": f"Failed to load event '{ev_clean}': {str(e)}"}


def list_existing_archives(base_dir):
    """Lists all compiled standalone archives inside archives/."""
    archives_dir = os.path.join(base_dir, "archives")
    if not os.path.exists(archives_dir):
        return []

    result = []
    try:
        for item in sorted(os.listdir(archives_dir)):
            item_path = os.path.join(archives_dir, item)
            json_path = os.path.join(item_path, "data", "archive.json")
            if os.path.isdir(item_path) and os.path.exists(json_path):
                try:
                    with open(json_path, "r", encoding="utf-8") as f:
                        data = json.load(f)
                    events = data.get("events", [])
                    result.append({
                        "slug": item,
                        "fileName": f"{item}.html",
                        "title": data.get("siteName") or data.get("archiveTitle", item),
                        "theme": data.get("theme", "standard"),
                        "colorScheme": data.get("colorScheme", "red"),
                        "eventCount": len(events),
                        "talkCount": data.get("totalTalks", sum(len(e.get("talks", [])) for e in events)),
                        "events": [e["id"] for e in events]
                    })
                except Exception:
                    pass
    except Exception as e:
        print(f"Error listing existing archives: {e}")

    return result


def check_archive_exists(base_dir, file_name_or_slug):
    """
    Checks if a standalone archive already exists in archives/.
    Returns existing metadata and events to allow merging or replacing.
    """
    name_clean = (file_name_or_slug or "").strip()
    if name_clean.endswith(".html"):
        slug = os.path.splitext(name_clean)[0]
    else:
        slug = name_clean

    archives_dir = os.path.join(base_dir, "archives")
    target_dir = os.path.join(archives_dir, slug)
    json_path = os.path.join(target_dir, "data", "archive.json")

    if os.path.exists(target_dir) and os.path.exists(json_path):
        try:
            with open(json_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            events = data.get("events", [])
            return {
                "exists": True,
                "archiveSlug": slug,
                "archiveTitle": data.get("archiveTitle", slug),
                "eventCount": len(events),
                "talkCount": data.get("totalTalks", sum(len(e.get("talks", [])) for e in events)),
                "events": [{"id": e["id"], "title": e.get("title", e["id"]), "talkCount": len(e.get("talks", []))} for e in events]
            }
        except Exception as e:
            print(f"Error reading existing archive {json_path}: {e}")

    return {
        "exists": False,
        "archiveSlug": slug
    }


def get_directory_size_bytes(path):
    """Calculates total size on disk in bytes and file count for a directory."""
    total_size = 0
    file_count = 0
    if not os.path.exists(path):
        return 0, 0
    for root, _, files in os.walk(path):
        for f in files:
            fp = os.path.join(root, f)
            if not os.path.islink(fp):
                try:
                    total_size += os.path.getsize(fp)
                    file_count += 1
                except OSError:
                    pass
    return total_size, file_count


def format_bytes_human(size_bytes):
    """Converts bytes to human readable format (KB, MB, GB)."""
    s = float(size_bytes)
    for unit in ['B', 'KB', 'MB', 'GB']:
        if s < 1024.0:
            return f"{s:.1f} {unit}"
        s /= 1024.0
    return f"{s:.1f} TB"


def get_archive_detail(base_dir, slug):
    """
    Fetches full archive data tree and verifies existence of media files on disk.
    """
    slug_clean = (slug or "").strip()
    if slug_clean.endswith(".html"):
        slug_clean = os.path.splitext(slug_clean)[0]

    archives_dir = os.path.join(base_dir, "archives")
    target_dir = os.path.join(archives_dir, slug_clean)
    json_path = os.path.join(target_dir, "data", "archive.json")

    if not os.path.exists(target_dir) or not os.path.exists(json_path):
        return {"success": False, "error": f"Archive '{slug_clean}' not found."}

    try:
        with open(json_path, "r", encoding="utf-8") as f:
            data = json.load(f)

        events = data.get("events", [])
        total_slides = 0
        total_talks = 0

        for event in events:
            ev_id = event.get("id", "")
            talks = event.get("talks", [])
            for talk in talks:
                total_talks += 1
                slot = talk.get("slot", "")
                
                # Check media on disk inside archives/<slug>/media/<event_id>/<slot>/
                talk_media_dir = os.path.join(target_dir, "media", ev_id, slot)
                
                # Verify slide files
                actual_slides = []
                if os.path.exists(talk_media_dir):
                    actual_slides = [
                        f for f in sorted(os.listdir(talk_media_dir))
                        if f.lower().endswith(IMAGE_EXTENSIONS)
                    ]

                if actual_slides:
                    talk["slideCount"] = len(actual_slides)
                    talk["slides"] = [f"media/{ev_id}/{slot}/{s}" for s in actual_slides]
                    talk["thumbnail"] = f"media/{ev_id}/{slot}/{actual_slides[0]}"
                else:
                    talk["slideCount"] = len(talk.get("slides", []))

                total_slides += talk["slideCount"]

                # Verify audio recording
                has_audio_on_disk = False
                audio_file = talk.get("audio")
                if audio_file:
                    audio_path = os.path.join(target_dir, audio_file)
                    if os.path.exists(audio_path) and os.path.getsize(audio_path) > 0:
                        has_audio_on_disk = True
                else:
                    if os.path.exists(talk_media_dir):
                        for f in os.listdir(talk_media_dir):
                            if f.lower().endswith(AUDIO_EXTENSIONS):
                                has_audio_on_disk = True
                                talk["audio"] = f"media/{ev_id}/{slot}/{f}"
                                break

                talk["hasAudio"] = has_audio_on_disk
                talk["language"] = normalize_language(talk.get("language", ""))

        has_site_name = ("siteName" in data and bool(data.get("siteName")))
        site_name_val = data.get("siteName") or data.get("archiveTitle") or slug_clean
        archive_title_val = data.get("archiveTitle") if has_site_name else "PechaKucha Presentation Archive"

        data["siteName"] = site_name_val
        data["archiveTitle"] = archive_title_val
        raw_theme = data.get("theme", "")
        raw_color = data.get("colorScheme", "red")
        if raw_color.startswith("retro-"):
            theme = "retro"
            color_scheme = raw_color.replace("retro-", "")
        elif raw_theme:
            theme = raw_theme
            color_scheme = raw_color
        else:
            theme = "standard"
            color_scheme = raw_color
        if color_scheme in ("green", "retro-green"):
            color_scheme = "emerald"

        data["theme"] = theme
        data["colorScheme"] = color_scheme
        data["startPageOrder"] = data.get("startPageOrder", "chronological")
        data["enablePagination"] = data.get("enablePagination", True)
        data["hideFromSearchEngines"] = bool(data.get("hideFromSearchEngines", False))
        data["contentProtection"] = data.get("contentProtection", {
            "enabled": False,
            "canvasRendering": True,
            "blobAudio": True,
            "preventContextMenu": True,
            "watermark": ""
        })
        data["languages"] = data.get("languages", ["en", "de", "fr", "es"])
        data["defaultLanguage"] = data.get("defaultLanguage", "en")
        data["showMissingAudioIndicator"] = data.get("showMissingAudioIndicator", True)
        data["pages"] = data.get("pages", {})
        disk_size_bytes, file_count = get_directory_size_bytes(target_dir)
        data["totalEvents"] = len(events)
        data["totalTalks"] = total_talks
        data["totalSlides"] = total_slides
        data["diskSizeBytes"] = disk_size_bytes
        data["diskSizeFormatted"] = format_bytes_human(disk_size_bytes)
        data["fileCount"] = file_count
        data["archiveSlug"] = slug_clean
        data["fileName"] = f"{slug_clean}.html"
        data["url"] = f"/archives/{slug_clean}/index.html"

        return {"success": True, "archive": data}
    except Exception as e:
        return {"success": False, "error": f"Failed to load archive detail: {str(e)}"}


def get_viewer_template(base_dir):
    """Loads the HTML master template for standalone archive viewers."""
    tmpl_path = os.path.join(base_dir, "templates", "archive_template.html")
    if os.path.exists(tmpl_path):
        with open(tmpl_path, "r", encoding="utf-8") as f:
            return f.read()
    fallback_path = os.path.join(base_dir, "index.html")
    if os.path.exists(fallback_path):
        with open(fallback_path, "r", encoding="utf-8") as f:
            return f.read()
    return ""


def save_archive_data(base_dir, payload):
    """
    Saves updated archive metadata, event settings, and talk configurations.
    Re-renders the title in index.html and updates data/archive.json.
    """
    slug = payload.get("slug", payload.get("archiveSlug", "")).strip()
    if slug.endswith(".html"):
        slug = os.path.splitext(slug)[0]

    if not slug:
        return {"success": False, "error": "Missing archive slug."}

    archives_dir = os.path.join(base_dir, "archives")
    target_dir = os.path.join(archives_dir, slug)
    json_path = os.path.join(target_dir, "data", "archive.json")

    if not os.path.exists(target_dir):
        return {"success": False, "error": f"Archive '{slug}' does not exist."}

    site_name = payload.get("siteName", "").strip() or payload.get("archiveTitle", "PechaKucha Archive").strip()
    archive_title = payload.get("archiveTitle", "").strip() or "PechaKucha Presentation Archive"
    archive_desc = payload.get("archiveDescription", "").strip() or "20 images × 20 seconds. Explore and listen to recorded talks from the PechaKucha archive."
    
    raw_theme = payload.get("theme", "").strip()
    raw_color = payload.get("colorScheme", "red").strip() or "red"
    if raw_color.startswith("retro-"):
        theme = "retro"
        color_scheme = raw_color.replace("retro-", "")
    elif raw_theme:
        theme = raw_theme
        color_scheme = raw_color
    else:
        theme = "standard"
        color_scheme = raw_color

    if color_scheme in ("green", "retro-green"):
        color_scheme = "emerald"

    effective_theme = f"retro-{color_scheme}" if theme == "retro" else color_scheme
    languages = payload.get("languages", ["en", "de", "fr", "es"])
    default_lang = payload.get("defaultLanguage", "en")
    show_missing_audio = payload.get("showMissingAudioIndicator", True)
    events = payload.get("events", [])
    visible_events = [e for e in events if not e.get("hidden") and e.get("included", True) is not False]
    total_talks = sum(len([t for t in e.get("talks", []) if not t.get("hidden") and t.get("included", True) is not False]) for e in visible_events)
    total_slides = sum(sum(t.get("slideCount", len(t.get("slides", []))) for t in e.get("talks", []) if not t.get("hidden") and t.get("included", True) is not False) for e in visible_events)

    # Normalize talk languages & metadata
    for ev in events:
        ev["talkCount"] = len(ev.get("talks", []))
        if "hidden" in ev:
            ev["hidden"] = bool(ev["hidden"])
        if "included" in ev:
            ev["included"] = bool(ev["included"])

        for t in ev.get("talks", []):
            t["language"] = normalize_language(t.get("language", ""))
            if not t.get("id"):
                t["id"] = f"{ev.get('id', 'EV')}_{t.get('slot', '01')}"
            t["eventId"] = ev.get("id", "")
            t["eventTitle"] = ev.get("title", "")
            if "hidden" in t:
                t["hidden"] = bool(t["hidden"])
            if "included" in t:
                t["included"] = bool(t["included"])
            if "delayMs" in t:
                try:
                    t["delayMs"] = int(t["delayMs"])
                except Exception:
                    t["delayMs"] = 0
            if "languageInconclusive" in t:
                t["languageInconclusive"] = bool(t["languageInconclusive"])
            if "languageConfidence" in t and t["languageConfidence"] is not None:
                try:
                    t["languageConfidence"] = round(float(t["languageConfidence"]), 4)
                except Exception:
                    pass
            if "languageSnippet" in t and t["languageSnippet"]:
                t["languageSnippet"] = str(t["languageSnippet"])

    pages = payload.get("pages", {})
    start_page_order = payload.get("startPageOrder", "chronological")
    enable_pagination = payload.get("enablePagination", True)
    hide_from_search_engines = bool(payload.get("hideFromSearchEngines", False))
    content_protection = payload.get("contentProtection", {
        "enabled": False,
        "canvasRendering": True,
        "blobAudio": True,
        "preventContextMenu": True,
        "watermark": ""
    })

    archive_json_data = {
        "version": "2.0.0",
        "siteName": site_name,
        "archiveTitle": archive_title,
        "archiveDescription": archive_desc,
        "theme": theme,
        "colorScheme": color_scheme,
        "startPageOrder": start_page_order,
        "enablePagination": bool(enable_pagination),
        "hideFromSearchEngines": hide_from_search_engines,
        "contentProtection": content_protection,
        "languages": languages,
        "defaultLanguage": default_lang,
        "showMissingAudioIndicator": bool(show_missing_audio),
        "pages": pages,
        "totalEvents": len(visible_events),
        "totalTalks": total_talks,
        "totalSlides": total_slides,
        "events": events
    }

    try:
        # 1. Write data/archive.json
        os.makedirs(os.path.dirname(json_path), exist_ok=True)
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(archive_json_data, f, indent=2, ensure_ascii=False)

        # 2. Copy latest JS & CSS Assets to archive
        target_css_dir = os.path.join(target_dir, "css")
        target_js_dir = os.path.join(target_dir, "js")
        os.makedirs(target_css_dir, exist_ok=True)
        os.makedirs(target_js_dir, exist_ok=True)

        shutil.copy2(os.path.join(base_dir, "css", "styles.css"), os.path.join(target_css_dir, "styles.css"))
        shutil.copy2(os.path.join(base_dir, "js", "data.js"), os.path.join(target_js_dir, "data.js"))
        if os.path.exists(os.path.join(base_dir, "js", "i18n.js")):
            shutil.copy2(os.path.join(base_dir, "js", "i18n.js"), os.path.join(target_js_dir, "i18n.js"))
        shutil.copy2(os.path.join(base_dir, "js", "player.js"), os.path.join(target_js_dir, "player.js"))
        shutil.copy2(os.path.join(base_dir, "js", "ui.js"), os.path.join(target_js_dir, "ui.js"))
        shutil.copy2(os.path.join(base_dir, "js", "app.js"), os.path.join(target_js_dir, "app.js"))

        # 3. Update index.html inside the archive from master template
        archive_index_path = os.path.join(target_dir, "index.html")
        template_html = get_viewer_template(base_dir)
        if template_html:
            escaped_site = html.escape(site_name)
            escaped_title = html.escape(archive_title)
            escaped_desc = html.escape(archive_desc)

            custom_html = re.sub(
                r'<html\s+[^>]*>',
                f'<html lang="en" data-theme="{effective_theme}" data-theme-style="{theme}" data-color="{color_scheme}">',
                template_html
            ).replace(
                "<title>PechaKucha 20x20 Archive</title>",
                f"<title>{escaped_site} - PechaKucha 20×20</title>"
            ).replace(
                '<span class="brand-title" id="brand-title">PechaKucha Archive</span>',
                f'<span class="brand-title" id="brand-title">{escaped_site}</span>'
            ).replace(
                '<span class="brand-title">PechaKucha</span>',
                f'<span class="brand-title" id="brand-title">{escaped_site}</span>'
            ).replace(
                '<h1 id="archive-hero-title">PechaKucha Presentation Archive</h1>',
                f'<h1 id="archive-hero-title">{escaped_title}</h1>'
            ).replace(
                '<p class="hero-desc" id="archive-hero-desc">20 images &times; 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.</p>',
                f'<p class="hero-desc" id="archive-hero-desc">{escaped_desc}</p>'
            )

            if hide_from_search_engines:
                custom_html = custom_html.replace(
                    '<meta name="robots" content="index, follow" id="meta-robots">',
                    '<meta name="robots" content="noindex, nofollow" id="meta-robots">'
                )
                if 'id="meta-robots"' not in custom_html:
                    custom_html = custom_html.replace(
                        '</head>',
                        '  <meta name="robots" content="noindex, nofollow" id="meta-robots">\n</head>'
                    )
            else:
                custom_html = custom_html.replace(
                    '<meta name="robots" content="noindex, nofollow" id="meta-robots">',
                    '<meta name="robots" content="index, follow" id="meta-robots">'
                )

            with open(archive_index_path, "w", encoding="utf-8") as f:
                f.write(custom_html)

        # 4. Generate robots.txt
        robots_txt_path = os.path.join(target_dir, "robots.txt")
        robots_content = "User-agent: *\nDisallow: /\n" if hide_from_search_engines else "User-agent: *\nAllow: /\n"
        with open(robots_txt_path, "w", encoding="utf-8") as f:
            f.write(robots_content)

        # 3. Update redirect file if present
        redirect_file = os.path.join(archives_dir, f"{slug}.html")
        if os.path.exists(redirect_file):
            redirect_html = f"""<!DOCTYPE html>
<html>
<head>
  <meta http-equiv="refresh" content="0; url='{slug}/index.html'">
  <title>{site_name}</title>
</head>
<body>
  <p>Redirecting to <a href="{slug}/index.html">{site_name}</a>...</p>
</body>
</html>"""
            with open(redirect_file, "w", encoding="utf-8") as f:
                f.write(redirect_html)

        disk_size_bytes, file_count = get_directory_size_bytes(target_dir)

        return {
            "success": True,
            "archiveSlug": slug,
            "siteName": site_name,
            "archiveTitle": archive_title,
            "archiveDescription": archive_desc,
            "totalEvents": len(visible_events),
            "totalTalks": total_talks,
            "totalSlides": total_slides,
            "diskSizeBytes": disk_size_bytes,
            "diskSizeFormatted": format_bytes_human(disk_size_bytes),
            "fileCount": file_count,
            "url": f"/archives/{slug}/index.html"
        }
    except Exception as e:
        return {"success": False, "error": f"Failed to save archive: {str(e)}"}


def delete_archive(base_dir, slug):
    """
    Deletes an entire standalone archive folder in archives/<slug>/ and its redirect file archives/<slug>.html.
    """
    slug_clean = (slug or "").strip()
    if slug_clean.endswith(".html"):
        slug_clean = os.path.splitext(slug_clean)[0]

    if not slug_clean:
        return {"success": False, "error": "Missing archive slug."}

    archives_dir = os.path.join(base_dir, "archives")
    target_dir = os.path.join(archives_dir, slug_clean)
    redirect_file = os.path.join(archives_dir, f"{slug_clean}.html")

    if not os.path.exists(target_dir):
        return {"success": False, "error": f"Archive '{slug_clean}' not found."}

    try:
        shutil.rmtree(target_dir, ignore_errors=False)
        if os.path.exists(redirect_file):
            os.remove(redirect_file)
        return {"success": True, "deletedSlug": slug_clean}
    except Exception as e:
        return {"success": False, "error": f"Failed to delete archive: {str(e)}"}


def create_standalone_archive(base_dir, payload):
    """
    Compiles and creates a standalone archive inside archives/.
    Supports writeMode: 'merge' (default), 'replace', or 'new'.
    Also acts as a dynamic action router for manager operations.
    """
    action = payload.get("action")
    if action == "list-archives":
        return {"success": True, "archives": list_existing_archives(base_dir)}
    elif action == "get-archive-detail":
        return get_archive_detail(base_dir, payload.get("slug", payload.get("archiveSlug", "")))
    elif action == "save-archive":
        return save_archive_data(base_dir, payload)
    elif action == "delete-archive":
        return delete_archive(base_dir, payload.get("slug", payload.get("archiveSlug", "")))
    elif action == "detect-languages":
        import importlib
        try:
            import scripts.language_detector as detector
        except ModuleNotFoundError:
            import language_detector as detector
        importlib.reload(detector)
        return detector.start_batch_detection_job(base_dir, payload)
    elif action == "detect-progress":
        import importlib
        try:
            import scripts.language_detector as detector
        except ModuleNotFoundError:
            import language_detector as detector
        importlib.reload(detector)
        return detector.get_detection_job_progress(payload.get("jobId", ""))
    elif action == "cancel-detect-languages":
        import importlib
        try:
            import scripts.language_detector as detector
        except ModuleNotFoundError:
            import language_detector as detector
        importlib.reload(detector)
        return detector.cancel_detection_job(payload.get("jobId", ""))
    elif action == "publish-test-connection":
        import importlib
        try:
            import scripts.sftp_publisher as publisher
        except ModuleNotFoundError:
            import sftp_publisher as publisher
        importlib.reload(publisher)
        return publisher.test_sftp_connection(
            host=payload.get("host", ""),
            port=payload.get("port"),
            username=payload.get("username", ""),
            password=payload.get("password", ""),
            key_path=payload.get("keyPath", ""),
            remote_path=payload.get("remotePath", ""),
            protocol=payload.get("protocol", "sftp")
        )
    elif action == "publish-sync":
        import importlib
        try:
            import scripts.sftp_publisher as publisher
        except ModuleNotFoundError:
            import sftp_publisher as publisher
        importlib.reload(publisher)
        return publisher.start_sync_job(
            base_dir=base_dir,
            archive_slug=payload.get("archiveSlug", payload.get("slug", "")),
            host=payload.get("host", ""),
            port=payload.get("port", 22),
            username=payload.get("username", ""),
            password=payload.get("password", ""),
            key_path=payload.get("keyPath", ""),
            remote_path=payload.get("remotePath", ""),
            options=payload.get("options", {})
        )
    elif action == "publish-status":
        import importlib
        try:
            import scripts.sftp_publisher as publisher
        except ModuleNotFoundError:
            import sftp_publisher as publisher
        importlib.reload(publisher)
        return publisher.get_sync_job_progress(payload.get("jobId", ""))
    elif action == "publish-cancel":
        import importlib
        try:
            import scripts.sftp_publisher as publisher
        except ModuleNotFoundError:
            import sftp_publisher as publisher
        importlib.reload(publisher)
        return publisher.cancel_sync_job(payload.get("jobId", ""))

    archives_dir = os.path.join(base_dir, "archives")
    import_dir = os.path.join(base_dir, "import")

    site_name = payload.get("siteName", "").strip() or payload.get("archiveTitle", "PechaKucha Archive").strip()
    archive_title = payload.get("archiveTitle", "").strip() or "PechaKucha Presentation Archive"
    archive_desc = payload.get("archiveDescription", "").strip() or "20 images × 20 seconds. Explore and listen to recorded talks from the PechaKucha archive."
    file_name = (payload.get("fileName") or payload.get("slug") or payload.get("archiveSlug") or "my-pk-archive.html").strip()
    transfer_mode = payload.get("transferMode", "copy")
    write_mode = payload.get("writeMode", "merge")  # "merge" | "replace" | "new"
    new_events_data = payload.get("events", [])

    if not file_name.endswith(".html"):
        file_name += ".html"

    archive_slug = os.path.splitext(file_name)[0]
    target_archive_dir = os.path.join(archives_dir, archive_slug)
    json_path = os.path.join(target_archive_dir, "data", "archive.json")

    # If writeMode is 'ask' and archive already exists, return conflict info so UI can show prompt modal
    if write_mode == "ask" and os.path.exists(target_archive_dir) and os.path.exists(json_path):
        try:
            with open(json_path, "r", encoding="utf-8") as f:
                existing_data = json.load(f)
            existing_events = existing_data.get("events", [])
            return {
                "success": False,
                "conflict": True,
                "archiveSlug": archive_slug,
                "siteName": existing_data.get("siteName", archive_slug),
                "archiveTitle": existing_data.get("archiveTitle", archive_slug),
                "archiveDescription": existing_data.get("archiveDescription", ""),
                "eventCount": len(existing_events),
                "talkCount": existing_data.get("totalTalks", sum(len(e.get("talks", [])) for e in existing_events)),
                "events": [{"id": e["id"], "title": e.get("title", e["id"]), "talkCount": len(e.get("talks", []))} for e in existing_events]
            }
        except Exception as e:
            print(f"Error checking conflict: {e}")

    os.makedirs(target_archive_dir, exist_ok=True)

    target_media_dir = os.path.join(target_archive_dir, "media")
    target_data_dir = os.path.join(target_archive_dir, "data")
    target_css_dir = os.path.join(target_archive_dir, "css")
    target_js_dir = os.path.join(target_archive_dir, "js")

    os.makedirs(target_media_dir, exist_ok=True)
    os.makedirs(target_data_dir, exist_ok=True)
    os.makedirs(target_css_dir, exist_ok=True)
    os.makedirs(target_js_dir, exist_ok=True)

    # If writeMode is 'replace', clear existing media/ folder
    if write_mode == "replace":
        for item in os.listdir(target_media_dir):
            item_path = os.path.join(target_media_dir, item)
            if os.path.isdir(item_path):
                shutil.rmtree(item_path, ignore_errors=True)
            elif os.path.isfile(item_path):
                os.remove(item_path)

    # 1. Copy Core JS & CSS Assets
    shutil.copy2(os.path.join(base_dir, "css", "styles.css"), os.path.join(target_css_dir, "styles.css"))
    shutil.copy2(os.path.join(base_dir, "js", "data.js"), os.path.join(target_js_dir, "data.js"))
    if os.path.exists(os.path.join(base_dir, "js", "i18n.js")):
        shutil.copy2(os.path.join(base_dir, "js", "i18n.js"), os.path.join(target_js_dir, "i18n.js"))
    shutil.copy2(os.path.join(base_dir, "js", "player.js"), os.path.join(target_js_dir, "player.js"))
    shutil.copy2(os.path.join(base_dir, "js", "ui.js"), os.path.join(target_js_dir, "ui.js"))
    shutil.copy2(os.path.join(base_dir, "js", "app.js"), os.path.join(target_js_dir, "app.js"))

    # Read and customize template index.html for this standalone archive
    template_html = get_viewer_template(base_dir)

    raw_theme = payload.get("theme", "").strip()
    raw_color = payload.get("colorScheme", "red").strip() or "red"
    if raw_color.startswith("retro-"):
        theme = "retro"
        color_scheme = raw_color.replace("retro-", "")
    elif raw_theme:
        theme = raw_theme
        color_scheme = raw_color
    else:
        theme = "standard"
        color_scheme = raw_color

    if color_scheme in ("green", "retro-green"):
        color_scheme = "emerald"

    effective_theme = f"retro-{color_scheme}" if theme == "retro" else color_scheme

    escaped_site = html.escape(site_name)
    escaped_title = html.escape(archive_title)
    escaped_desc = html.escape(archive_desc)
    customized_html = re.sub(
        r'<html\s+[^>]*>',
        f'<html lang="en" data-theme="{effective_theme}" data-theme-style="{theme}" data-color="{color_scheme}">',
        template_html
    ).replace(
        "<title>PechaKucha 20x20 Archive</title>",
        f"<title>{escaped_site} - PechaKucha 20×20</title>"
    ).replace(
        '<span class="brand-title" id="brand-title">PechaKucha Archive</span>',
        f'<span class="brand-title" id="brand-title">{escaped_site}</span>'
    ).replace(
        '<span class="brand-title">PechaKucha</span>',
        f'<span class="brand-title" id="brand-title">{escaped_site}</span>'
    ).replace(
        '<h1 id="archive-hero-title">PechaKucha Presentation Archive</h1>',
        f'<h1 id="archive-hero-title">{escaped_title}</h1>'
    ).replace(
        '<p class="hero-desc" id="archive-hero-desc">20 images &times; 20 seconds. Explore and listen to recorded talks from the PechaKucha archive.</p>',
        f'<p class="hero-desc" id="archive-hero-desc">{escaped_desc}</p>'
    )

    hide_from_search_engines = bool(payload.get("hideFromSearchEngines", existing_archive_json.get("hideFromSearchEngines", False) if existing_archive_json else False))

    if hide_from_search_engines:
        customized_html = customized_html.replace(
            '<meta name="robots" content="index, follow" id="meta-robots">',
            '<meta name="robots" content="noindex, nofollow" id="meta-robots">'
        )
        if 'id="meta-robots"' not in customized_html:
            customized_html = customized_html.replace(
                '</head>',
                '  <meta name="robots" content="noindex, nofollow" id="meta-robots">\n</head>'
            )
    else:
        customized_html = customized_html.replace(
            '<meta name="robots" content="noindex, nofollow" id="meta-robots">',
            '<meta name="robots" content="index, follow" id="meta-robots">'
        )

    with open(os.path.join(target_archive_dir, "index.html"), "w", encoding="utf-8") as f:
        f.write(customized_html)

    # Write robots.txt
    robots_txt_path = os.path.join(target_archive_dir, "robots.txt")
    robots_content = "User-agent: *\nDisallow: /\n" if hide_from_search_engines else "User-agent: *\nAllow: /\n"
    with open(robots_txt_path, "w", encoding="utf-8") as f:
        f.write(robots_content)

    # Create root html redirect file in archives/
    redirect_html = f"""<!DOCTYPE html>
<html>
<head>
  <meta http-equiv="refresh" content="0; url='{archive_slug}/index.html'">
  <title>{site_name}</title>
</head>
<body>
  <p>Redirecting to <a href="{archive_slug}/index.html">{site_name}</a>...</p>
</body>
</html>"""
    with open(os.path.join(archives_dir, file_name), "w", encoding="utf-8") as f:
        f.write(redirect_html)

    # Load existing events if archive exists (unless writeMode is explicitly 'replace')
    existing_events_map = {}
    existing_json_path = os.path.join(target_data_dir, "archive.json")
    if write_mode != "replace" and os.path.exists(existing_json_path):
        try:
            with open(existing_json_path, "r", encoding="utf-8") as f:
                old_data = json.load(f)
                for old_ev in old_data.get("events", []):
                    existing_events_map[old_ev["id"]] = old_ev
        except Exception as e:
            print(f"Error loading existing events for merge: {e}")

    # 2. Process Newly Imported Events and Talks
    for ev in new_events_data:
        if not ev.get("included", True):
            continue

        ev_id = ev.get("id", "event")
        ev_title = ev.get("title", ev_id)
        ev_date = ev.get("date", "")
        ev_loc = ev.get("location", "")
        talks_in_ev = []

        for talk in ev.get("talks", []):
            if not talk.get("included", True):
                continue

            talk_id = talk.get("id")
            slot = talk.get("slot", "01")
            speaker = talk.get("speaker", "")
            title = talk.get("title", "")
            date_val = talk.get("date", ev_date)
            delay_ms = int(talk.get("delayMs", 0))
            link_val = talk.get("link", "")
            orig_rel_path = talk.get("talkPath", "")
            orig_abs_path = os.path.join(import_dir, orig_rel_path)

            dest_talk_rel = os.path.join("media", ev_id, slot)
            dest_talk_abs = os.path.join(target_archive_dir, dest_talk_rel)
            os.makedirs(dest_talk_abs, exist_ok=True)

            # Transfer Slide Images
            dest_slides = []
            for slide_name in talk.get("slides", []):
                src_slide = os.path.join(orig_abs_path, slide_name)
                dest_slide = os.path.join(dest_talk_abs, slide_name)
                if os.path.exists(src_slide):
                    if transfer_mode == "move":
                        shutil.move(src_slide, dest_slide)
                    else:
                        shutil.copy2(src_slide, dest_slide)
                    dest_slides.append(os.path.join(dest_talk_rel, slide_name))
                elif os.path.exists(dest_slide):
                    dest_slides.append(os.path.join(dest_talk_rel, slide_name))

            # Transfer Audio Recording
            dest_audio = None
            if talk.get("hasAudio") and talk.get("audio"):
                audio_name = talk.get("audio")
                src_audio = os.path.join(orig_abs_path, audio_name)
                dest_audio_path = os.path.join(dest_talk_abs, audio_name)
                if os.path.exists(src_audio):
                    if transfer_mode == "move":
                        shutil.move(src_audio, dest_audio_path)
                    else:
                        shutil.copy2(src_audio, dest_audio_path)
                    dest_audio = os.path.join(dest_talk_rel, audio_name)
                elif os.path.exists(dest_audio_path):
                    dest_audio = os.path.join(dest_talk_rel, audio_name)

            lang_val = normalize_language(talk.get("language", ""))

            compiled_talk = {
                "id": talk_id,
                "eventId": ev_id,
                "eventTitle": ev_title,
                "slot": slot,
                "speaker": speaker,
                "title": title,
                "language": lang_val,
                "date": date_val,
                "link": link_val,
                "delayMs": delay_ms,
                "slideCount": len(dest_slides),
                "slides": dest_slides,
                "thumbnail": dest_slides[0] if dest_slides else None,
                "hasAudio": bool(dest_audio),
                "audio": dest_audio,
                "hasNotes": False,
                "notes": []
            }
            if "languageInconclusive" in talk:
                compiled_talk["languageInconclusive"] = bool(talk["languageInconclusive"])
            if "languageConfidence" in talk and talk["languageConfidence"] is not None:
                try:
                    compiled_talk["languageConfidence"] = round(float(talk["languageConfidence"]), 4)
                except Exception:
                    pass
            if "languageSnippet" in talk and talk["languageSnippet"]:
                compiled_talk["languageSnippet"] = str(talk["languageSnippet"])
            talks_in_ev.append(compiled_talk)

        if talks_in_ev:
            compiled_ev = {
                "id": ev_id,
                "title": ev_title,
                "date": ev_date,
                "location": ev_loc,
                "talkCount": len(talks_in_ev),
                "talks": talks_in_ev
            }
            # Put or replace in map
            existing_events_map[ev_id] = compiled_ev

    # Convert map to list
    final_events = list(existing_events_map.values())
    total_talks_imported = sum(len(e["talks"]) for e in final_events)
    total_slides_imported = sum(sum(t.get("slideCount", len(t.get("slides", []))) for t in e["talks"]) for e in final_events)

    # 3. Write data/archive.json inside the standalone archive
    show_missing_audio = payload.get("showMissingAudioIndicator", True)
    languages = payload.get("languages", ["en", "de", "fr", "es"])
    default_lang = payload.get("defaultLanguage", "en")
    start_page_order = payload.get("startPageOrder", "chronological")
    enable_pagination = payload.get("enablePagination", True)
    content_protection = payload.get("contentProtection", existing_archive_json.get("contentProtection", {
        "enabled": False,
        "canvasRendering": True,
        "blobAudio": True,
        "preventContextMenu": True,
        "watermark": ""
    }) if existing_archive_json else {
        "enabled": False,
        "canvasRendering": True,
        "blobAudio": True,
        "preventContextMenu": True,
        "watermark": ""
    })
    pages = payload.get("pages", existing_archive_json.get("pages", {}) if existing_archive_json else {})
    archive_json_data = {
        "version": "2.0.0",
        "siteName": site_name,
        "archiveTitle": archive_title,
        "archiveDescription": archive_desc,
        "theme": theme,
        "colorScheme": color_scheme,
        "startPageOrder": start_page_order,
        "enablePagination": bool(enable_pagination),
        "hideFromSearchEngines": hide_from_search_engines,
        "contentProtection": content_protection,
        "languages": languages,
        "defaultLanguage": default_lang,
        "showMissingAudioIndicator": bool(show_missing_audio),
        "pages": pages,
        "totalEvents": len(final_events),
        "totalTalks": total_talks_imported,
        "totalSlides": total_slides_imported,
        "events": final_events
    }

    with open(os.path.join(target_data_dir, "archive.json"), "w", encoding="utf-8") as f:
        json.dump(archive_json_data, f, indent=2, ensure_ascii=False)

    return {
        "success": True,
        "archiveSlug": archive_slug,
        "siteName": site_name,
        "archiveTitle": archive_title,
        "archiveDescription": archive_desc,
        "fileName": file_name,
        "archiveDir": target_archive_dir,
        "url": f"/archives/{archive_slug}/index.html",
        "totalEvents": len(final_events),
        "totalTalks": total_talks_imported,
        "totalSlides": total_slides_imported,
        "merged": (write_mode == "merge" and len(final_events) > len(new_events_data))
    }
