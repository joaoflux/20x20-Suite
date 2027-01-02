#!/usr/bin/env python3
"""
Core scanning, parsing, and archive building engine for PechaKucha archives.
Supports merging, replacing, and creating standalone archives.
"""

import os
import sys
import json
import shutil
import html
import re
import urllib.request
import urllib.parse
import hashlib
import base64

IMAGE_EXTENSIONS = (".png", ".jpg", ".jpeg", ".gif", ".webp")
VIDEO_EXTENSIONS = (".mp4", ".mov", ".m4v", ".webm", ".ogv")
AUDIO_EXTENSIONS = (".mp3", ".ogg", ".m4a", ".wav", ".aac")
SLIDE_EXTENSIONS = IMAGE_EXTENSIONS + VIDEO_EXTENSIONS + AUDIO_EXTENSIONS


try:
    import scripts.workspace_config as ws_cfg
except ModuleNotFoundError:
    try:
        import workspace_config as ws_cfg
    except ModuleNotFoundError:
        ws_cfg = None


def get_workspace_instance():
    """Returns the WorkspaceConfig instance if available."""
    if ws_cfg:
        return ws_cfg.get_workspace()
    return None


def get_import_dir(base_dir=None):
    """Returns active import directory managed by WorkspaceConfig, or base_dir/import."""
    ws = get_workspace_instance()
    if base_dir and ws and os.path.abspath(base_dir) != os.path.abspath(ws.workspace_root):
        return os.path.join(base_dir, "import")
    if ws:
        return ws.get_import_dir()
    return os.path.join(base_dir or "", "import")


def get_events_dir(base_dir=None):
    """Returns active events directory managed by WorkspaceConfig, or base_dir/events."""
    ws = get_workspace_instance()
    if base_dir and ws and os.path.abspath(base_dir) != os.path.abspath(ws.workspace_root):
        return os.path.join(base_dir, "events")
    if ws:
        return ws.get_events_dir()
    return os.path.join(base_dir or "", "events")


def get_sites_dir(base_dir=None):
    """Returns active sites directory managed by WorkspaceConfig, or base_dir/sites with fallback to archives."""
    ws = get_workspace_instance()
    if base_dir and ws and os.path.abspath(base_dir) != os.path.abspath(ws.workspace_root):
        sites_dir = os.path.join(base_dir, "sites")
        if not os.path.exists(sites_dir) and os.path.exists(os.path.join(base_dir, "archives")):
            return os.path.join(base_dir, "archives")
        return sites_dir
    if ws:
        return ws.get_sites_dir()
    sites_dir = os.path.join(base_dir or "", "sites")
    if not os.path.exists(sites_dir) and os.path.exists(os.path.join(base_dir or "", "archives")):
        return os.path.join(base_dir or "", "archives")
    return sites_dir


def get_talks_dir(base_dir=None):
    """Returns active talks directory managed by WorkspaceConfig, or base_dir/talks."""
    ws = get_workspace_instance()
    if base_dir and ws and os.path.abspath(base_dir) != os.path.abspath(ws.workspace_root):
        return os.path.join(base_dir, "talks")
    if ws:
        return ws.get_talks_dir()
    return os.path.join(base_dir or "", "talks")


def get_app_dir(base_dir=None):
    """Returns the directory containing static app templates, css, and js assets."""
    if base_dir and os.path.exists(os.path.join(base_dir, "templates")):
        return base_dir
    meipass = getattr(sys, '_MEIPASS', None)
    if meipass and os.path.exists(os.path.join(meipass, "templates")):
        return meipass
    repo_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    if os.path.exists(os.path.join(repo_root, "templates")):
        return repo_root
    return base_dir or repo_root



def compute_password_hash(password, salt="pk_archive_salt"):
    """Computes deterministic SHA-256 hash for password verification."""
    if not password:
        return ""
    return hashlib.sha256(f"{password}:{salt}".encode("utf-8")).hexdigest()


def auto_translate_single_segment(segment, src, target):
    """Translates a single short segment/sentence using MyMemory API with proper headers."""
    if not segment or not segment.strip() or src == target:
        return segment
    try:
        url = f"https://api.mymemory.translated.net/get?q={urllib.parse.quote(segment.strip())}&langpair={src}|{target}"
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"})
        with urllib.request.urlopen(req, timeout=8) as res:
            data = json.loads(res.read().decode("utf-8"))
            trans = data.get("responseData", {}).get("translatedText")
            if trans and not trans.startswith("INVALID") and not trans.startswith("MYMEMORY WARNING") and "QUERY LENGTH LIMIT" not in trans:
                return trans
    except Exception as e:
        print(f"Translation segment error ({src}->{target}): {e}")
    return segment


def auto_translate_full_text(text, src, target):
    """Translates text preserving newlines and markdown paragraphs."""
    if not text or not text.strip() or src == target:
        return text
    
    if len(text) < 400 and "\n" not in text:
        try:
            return auto_translate_single_segment(text, src, target)
        except Exception:
            pass

    paragraphs = text.split("\n")
    translated_paras = []
    for para in paragraphs:
        if not para.strip():
            translated_paras.append("")
            continue
        try:
            translated_paras.append(auto_translate_single_segment(para, src, target))
        except Exception:
            translated_paras.append(para)

    return "\n".join(translated_paras)


def auto_translate_text_multi(text, src_lang, target_langs):
    """Translates text into multiple target languages."""
    translations = {}
    translations[src_lang] = text
    for target in target_langs:
        if target == src_lang:
            continue
        try:
            translations[target] = auto_translate_full_text(text, src_lang, target)
        except Exception as e:
            print(f"Translation {src_lang}->{target} error: {e}")
            translations[target] = text
    return translations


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
    """Finds the 20 numbered slide files (images, video, audio) for a talk."""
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
            lower_name = fname.lower()
            # Ignore talk recording audio files so they aren't treated as slide 1
            if lower_name.startswith("recording.") or lower_name.startswith("audio.") or lower_name.startswith("speaker."):
                continue
            for ext in SLIDE_EXTENSIONS:
                if lower_name.endswith(ext.lower()):
                    base = os.path.splitext(fname)[0]
                    if base == num_str_2d or base == num_str_1d or base == f"slide_{num_str_2d}" or base == f"slide_{num_str_1d}":
                        found = fname
                        break
            if found:
                break

        if found:
            slides.append(found)

    return slides


def find_audio_file(talk_path):
    """Finds the main talk audio recording file in a talk directory."""
    if not os.path.exists(talk_path):
        return None

    try:
        all_files = sorted(os.listdir(talk_path))
    except Exception:
        return None

    # First priority: explicit recording/audio names
    for fname in all_files:
        if fname.lower() in ("recording.mp3", "recording.ogg", "recording.m4a", "recording.wav", "audio.mp3", "audio.ogg", "audio.m4a", "audio.wav"):
            return fname

    # Second priority: any audio file that is NOT a numbered slide (e.g. 01.mp3, 02.mp3)
    for fname in all_files:
        lower = fname.lower()
        for ext in AUDIO_EXTENSIONS:
            if lower.endswith(ext):
                base = os.path.splitext(fname)[0]
                if base.isdigit() or (base.startswith("slide_") and base[6:].isdigit()):
                    continue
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
    """Scans a selected directory inside import/, or an absolute path anywhere on disk."""
    raw_path = (selected_rel_path or "").strip()
    if os.path.isabs(raw_path) and os.path.exists(raw_path) and os.path.isdir(raw_path):
        target_abs_path = os.path.abspath(raw_path)
        rel_label = target_abs_path
    else:
        import_dir = get_import_dir(base_dir)
        clean_rel = raw_path.strip("/\\")
        target_abs_path = os.path.join(import_dir, clean_rel) if clean_rel else import_dir
        rel_label = clean_rel or os.path.basename(import_dir)

    if not os.path.exists(target_abs_path) or not os.path.isdir(target_abs_path):
        return {"error": f"Path not found: {selected_rel_path}"}

    events = []
    if is_event_dir(target_abs_path):
        single_event = scan_event_dir(target_abs_path, rel_label)
        if single_event and len(single_event["talks"]) > 0:
            events.append(single_event)
    else:
        try:
            for item in sorted(os.listdir(target_abs_path)):
                item_full = os.path.join(target_abs_path, item)
                if is_event_dir(item_full):
                    item_rel = item_full if os.path.isabs(raw_path) else os.path.join(rel_label, item)
                    ev = scan_event_dir(item_full, item_rel)
                    if ev and len(ev["talks"]) > 0:
                        events.append(ev)
        except Exception as e:
            return {"error": f"Error scanning directory: {str(e)}"}

    total_talks = sum(len(e["talks"]) for e in events)
    return {
        "success": True,
        "targetPath": selected_rel_path,
        "absolutePath": target_abs_path,
        "eventCount": len(events),
        "totalTalks": total_talks,
        "events": events
    }


def list_import_directories(base_dir=None, custom_path=None):
    """Lists folders and sub-events inside the active import/ directory, or custom_path."""
    if custom_path and os.path.isdir(custom_path):
        import_dir = os.path.abspath(custom_path)
    else:
        import_dir = get_import_dir(base_dir)

    if not os.path.exists(import_dir):
        try:
            os.makedirs(import_dir, exist_ok=True)
        except Exception:
            pass
        return []

    result = []
    try:
        # Check if import_dir itself is an event directory
        if is_event_dir(import_dir):
            return [{
                "name": os.path.basename(import_dir) or "Selected Event",
                "relPath": import_dir if (custom_path or os.path.isabs(import_dir)) else "",
                "isDirectEvent": True,
                "eventCount": 1,
                "events": [{
                    "name": os.path.basename(import_dir),
                    "relPath": import_dir if (custom_path or os.path.isabs(import_dir)) else ""
                }]
            }]

        for top in sorted(os.listdir(import_dir)):
            top_path = os.path.join(import_dir, top)
            if os.path.isdir(top_path) and not top.startswith("."):
                sub_events = []
                if is_event_dir(top_path):
                    sub_events.append({
                        "name": top,
                        "relPath": top_path if custom_path else top
                    })
                else:
                    for sub in sorted(os.listdir(top_path)):
                        sub_path = os.path.join(top_path, sub)
                        if os.path.isdir(sub_path) and not sub.startswith(".") and is_event_dir(sub_path):
                            sub_events.append({
                                "name": sub,
                                "relPath": sub_path if custom_path else os.path.join(top, sub)
                            })

                result.append({
                    "name": top,
                    "relPath": top_path if custom_path else top,
                    "eventCount": len(sub_events),
                    "events": sub_events
                })
    except Exception as e:
        print(f"Error listing import dir: {e}")

    return result


def list_available_events(base_dir=None):
    """Lists all individual live events stored in the events/ directory."""
    events_dir = get_events_dir(base_dir)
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
    events_dir = get_events_dir(base_dir)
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


def list_existing_sites(base_dir):
    """Lists all compiled standalone sites inside sites/ (or archives/)."""
    sites_dir = get_sites_dir(base_dir)
    if not os.path.exists(sites_dir):
        return []

    result = []
    try:
        for item in sorted(os.listdir(sites_dir)):
            item_path = os.path.join(sites_dir, item)
            json_path = os.path.join(item_path, "data", "archive.json")
            if os.path.isdir(item_path) and os.path.exists(json_path):
                try:
                    with open(json_path, "r", encoding="utf-8") as f:
                        data = json.load(f)
                    events = data.get("events", [])
                    result.append({
                        "slug": item,
                        "siteSlug": item,
                        "archiveSlug": item,
                        "fileName": f"{item}.html",
                        "title": data.get("siteName") or data.get("archiveTitle", item),
                        "theme": data.get("theme", "standard"),
                        "colorScheme": data.get("colorScheme", "red"),
                        "eventCount": len(events),
                        "talkCount": data.get("totalTalks", sum(len(e.get("talks", [])) for e in events)),
                        "events": [e["id"] for e in events],
                        "url": f"/sites/{item}/index.html"
                    })
                except Exception:
                    pass
    except Exception as e:
        print(f"Error listing existing sites: {e}")

    return result

# Backward compatibility alias
list_existing_archives = list_existing_sites


def check_site_exists(base_dir, file_name_or_slug):
    """
    Checks if a standalone site already exists in sites/.
    Returns existing metadata and events to allow merging or replacing.
    """
    name_clean = (file_name_or_slug or "").strip()
    if name_clean.endswith(".html"):
        slug = os.path.splitext(name_clean)[0]
    else:
        slug = name_clean

    sites_dir = get_sites_dir(base_dir)
    target_dir = os.path.join(sites_dir, slug)
    json_path = os.path.join(target_dir, "data", "archive.json")

    if os.path.exists(target_dir) and os.path.exists(json_path):
        try:
            with open(json_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            events = data.get("events", [])
            return {
                "exists": True,
                "slug": slug,
                "siteSlug": slug,
                "archiveSlug": slug,
                "siteName": data.get("siteName", slug),
                "archiveTitle": data.get("archiveTitle", data.get("siteName", slug)),
                "eventCount": len(events),
                "talkCount": data.get("totalTalks", sum(len(e.get("talks", [])) for e in events)),
                "events": [{"id": e["id"], "title": e.get("title", e["id"]), "talkCount": len(e.get("talks", []))} for e in events],
                "url": f"/sites/{slug}/index.html"
            }
        except Exception as e:
            print(f"Error reading existing site {json_path}: {e}")

    return {
        "exists": False,
        "slug": slug,
        "siteSlug": slug,
        "archiveSlug": slug
    }

# Backward compatibility alias
check_archive_exists = check_site_exists


def _walk_dir_size_scandir(root_path):
    """Iteratively computes (total_size_bytes, file_count) using a single os.scandir() pass."""
    total_size = 0
    file_count = 0
    stack = [root_path]
    while stack:
        current = stack.pop()
        try:
            with os.scandir(current) as it:
                for entry in it:
                    try:
                        if entry.is_file(follow_symlinks=False):
                            total_size += entry.stat(follow_symlinks=False).st_size
                            file_count += 1
                        elif entry.is_dir(follow_symlinks=False):
                            stack.append(entry.path)
                    except OSError:
                        pass
        except OSError:
            pass
    return total_size, file_count


def get_directory_size_bytes(path):
    """Calculates total size on disk in bytes and file count for a directory."""
    if not os.path.isdir(path):
        return 0, 0
    return _walk_dir_size_scandir(path)


def _scan_event_media_dir(ev_id, ev_path):
    """Scans one event media directory (media/<ev_id>/) and all its talk slots in a single scandir pass."""
    ev_size = 0
    ev_files = 0
    slot_entries = {}
    try:
        with os.scandir(ev_path) as ev_it:
            for slot_entry in ev_it:
                try:
                    if slot_entry.is_dir(follow_symlinks=False):
                        slot = slot_entry.name
                        files_list = []
                        try:
                            with os.scandir(slot_entry.path) as slot_it:
                                for f_entry in slot_it:
                                    try:
                                        if f_entry.is_file(follow_symlinks=False):
                                            sz = f_entry.stat(follow_symlinks=False).st_size
                                            ev_size += sz
                                            ev_files += 1
                                            files_list.append((f_entry.name, sz))
                                        elif f_entry.is_symlink():
                                            # Match legacy os.listdir + os.path.getsize semantics for symlinks
                                            try:
                                                sym_size = os.stat(f_entry.path).st_size
                                            except OSError:
                                                sym_size = 0
                                            files_list.append((f_entry.name, sym_size))
                                        elif f_entry.is_dir(follow_symlinks=False):
                                            sub_sz, sub_fc = _walk_dir_size_scandir(f_entry.path)
                                            ev_size += sub_sz
                                            ev_files += sub_fc
                                    except OSError:
                                        pass
                        except OSError:
                            pass
                        slot_entries[(ev_id, slot)] = files_list
                    elif slot_entry.is_file(follow_symlinks=False):
                        ev_size += slot_entry.stat(follow_symlinks=False).st_size
                        ev_files += 1
                except OSError:
                    pass
    except OSError:
        pass
    return ev_size, ev_files, slot_entries


def _scan_site_directory_single_pass(target_dir):
    """
    Performs a single os.scandir() traversal of a site directory.
    Returns (disk_size_bytes, file_count, media_index) where:
      media_index[(ev_id, slot)] = list of (filename, file_size_bytes)
    Avoids duplicate directory walks (media inspection + size calculation) and cuts syscalls dramatically.
    """
    total_size = 0
    total_files = 0
    media_index = {}

    try:
        with os.scandir(target_dir) as root_it:
            for entry in root_it:
                try:
                    if entry.is_file(follow_symlinks=False):
                        total_size += entry.stat(follow_symlinks=False).st_size
                        total_files += 1
                    elif entry.is_dir(follow_symlinks=False):
                        if entry.name == "media":
                            try:
                                with os.scandir(entry.path) as media_it:
                                    for ev_entry in media_it:
                                        try:
                                            if ev_entry.is_dir(follow_symlinks=False):
                                                ev_sz, ev_fc, slot_entries = _scan_event_media_dir(ev_entry.name, ev_entry.path)
                                                total_size += ev_sz
                                                total_files += ev_fc
                                                media_index.update(slot_entries)
                                            elif ev_entry.is_file(follow_symlinks=False):
                                                total_size += ev_entry.stat(follow_symlinks=False).st_size
                                                total_files += 1
                                        except OSError:
                                            pass
                            except OSError:
                                pass
                        else:
                            sz, fc = _walk_dir_size_scandir(entry.path)
                            total_size += sz
                            total_files += fc
                except OSError:
                    pass
    except OSError:
        return 0, 0, {}

    return total_size, total_files, media_index


def format_bytes_human(size_bytes):
    """Converts bytes to human readable format (KB, MB, GB)."""
    s = float(size_bytes)
    for unit in ['B', 'KB', 'MB', 'GB']:
        if s < 1024.0:
            return f"{s:.1f} {unit}"
        s /= 1024.0
    return f"{s:.1f} TB"


def get_site_detail(base_dir, slug):
    """
    Fetches full site data tree and verifies existence of media files on disk.
    """
    slug_clean = (slug or "").strip()
    if slug_clean.endswith(".html"):
        slug_clean = os.path.splitext(slug_clean)[0]

    sites_dir = get_sites_dir(base_dir)
    target_dir = os.path.join(sites_dir, slug_clean)
    json_path = os.path.join(target_dir, "data", "archive.json")

    if not os.path.isfile(json_path):
        return {"success": False, "error": f"Site '{slug_clean}' not found."}

    try:
        with open(json_path, "r", encoding="utf-8") as f:
            data = json.load(f)

        # Single parallel pass over disk: computes disk size, file count, and all talk media listings
        disk_size_bytes, file_count, media_index = _scan_site_directory_single_pass(target_dir)

        events = data.get("events", [])
        total_slides = 0
        total_talks = 0

        for event in events:
            ev_id = event.get("id", "")
            talks = event.get("talks", [])
            for talk in talks:
                total_talks += 1
                slot = talk.get("slot", "")

                # Lookup already-scanned entries for sites/<slug>/media/<ev_id>/<slot>/
                entries = media_index.get((ev_id, slot))
                actual_slides = []
                detected_audio = None
                entry_sizes = None

                if entries:
                    sorted_entries = sorted(entries, key=lambda item: item[0])
                    entry_sizes = {}
                    fallback_audio = None
                    for fname, fsize in sorted_entries:
                        entry_sizes[fname] = fsize
                        lower_f = fname.lower()
                        is_rec_or_audio = lower_f.startswith(("recording.", "audio."))
                        if not is_rec_or_audio and lower_f.endswith(SLIDE_EXTENSIONS):
                            actual_slides.append(fname)
                        if detected_audio is None:
                            if is_rec_or_audio:
                                detected_audio = fname
                            elif fallback_audio is None and lower_f.endswith(AUDIO_EXTENSIONS):
                                base_f = os.path.splitext(fname)[0]
                                if not base_f.isdigit() and not (base_f.startswith("slide_") and base_f[6:].isdigit()):
                                    fallback_audio = fname
                    if detected_audio is None:
                        detected_audio = fallback_audio

                if actual_slides:
                    prefix = f"media/{ev_id}/{slot}/"
                    talk["slideCount"] = len(actual_slides)
                    talk["slides"] = [prefix + s for s in actual_slides]
                    talk["thumbnail"] = prefix + actual_slides[0]
                else:
                    talk["slideCount"] = len(talk.get("slides", []))

                total_slides += talk["slideCount"]

                # Verify audio recording on disk
                has_audio_on_disk = False
                audio_file = talk.get("audio")
                if audio_file:
                    norm_audio = audio_file.replace("\\", "/").lstrip("./")
                    expected_prefix = f"media/{ev_id}/{slot}/"
                    if entry_sizes is not None and norm_audio.startswith(expected_prefix):
                        audio_name = norm_audio[len(expected_prefix):]
                        if "/" not in audio_name:
                            has_audio_on_disk = entry_sizes.get(audio_name, 0) > 0
                        else:
                            try:
                                has_audio_on_disk = os.stat(os.path.join(target_dir, audio_file)).st_size > 0
                            except OSError:
                                has_audio_on_disk = False
                    else:
                        try:
                            has_audio_on_disk = os.stat(os.path.join(target_dir, audio_file)).st_size > 0
                        except OSError:
                            has_audio_on_disk = False
                elif detected_audio:
                    has_audio_on_disk = True
                    talk["audio"] = f"media/{ev_id}/{slot}/{detected_audio}"

                talk["hasAudio"] = has_audio_on_disk
                talk["language"] = normalize_language(talk.get("language", ""))

        has_site_name = ("siteName" in data and bool(data.get("siteName")))
        site_name_val = data.get("siteName") or data.get("archiveTitle") or slug_clean
        archive_title_val = data.get("archiveTitle") if has_site_name else "PechaKucha Presentation Site"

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
        data["themeMode"] = data.get("themeMode", data.get("mode", "dark"))
        data["startPageOrder"] = data.get("startPageOrder", "chronological")
        data["startPage"] = data.get("startPage", {
            "order": data.get("startPageOrder", "chronological"),
            "clusterByEvent": data.get("clusterByEvent", True),
            "featuredMode": "none",
            "showFeatured": False,
            "featuredTalkId": None,
            "featuredTitle": "",
            "featuredText": "",
            "showTalks": True,
            "talksMode": "all"
        })
        if "clusterByEvent" not in data["startPage"]:
            data["startPage"]["clusterByEvent"] = data.get("clusterByEvent", True)
        data["enablePagination"] = data.get("enablePagination", True)
        data["navigation"] = data.get("navigation", {"talks": True, "events": True, "explore": True})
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
        data["partners"] = data.get("partners", {
            "enabled": False,
            "showInNav": False,
            "showInHeaderDropdown": False,
            "openInNewTab": True,
            "items": []
        })
        data["totalEvents"] = len(events)
        data["totalTalks"] = total_talks
        data["totalSlides"] = total_slides
        data["diskSizeBytes"] = disk_size_bytes
        data["diskSizeFormatted"] = format_bytes_human(disk_size_bytes)
        data["fileCount"] = file_count
        data["slug"] = slug_clean
        data["siteSlug"] = slug_clean
        data["archiveSlug"] = slug_clean
        data["fileName"] = f"{slug_clean}.html"
        data["url"] = f"/sites/{slug_clean}/index.html"

        return {"success": True, "site": data, "archive": data}
    except Exception as e:
        return {"success": False, "error": f"Failed to load site detail: {str(e)}"}

# Backward compatibility alias
get_archive_detail = get_site_detail


def get_viewer_template(base_dir):
    """Loads the HTML master template for standalone site viewers."""
    app_dir = get_app_dir(base_dir)
    tmpl_path = os.path.join(app_dir, "templates", "site_template.html")
    if os.path.exists(tmpl_path):
        with open(tmpl_path, "r", encoding="utf-8") as f:
            return f.read()
    fallback_tmpl = os.path.join(app_dir, "templates", "archive_template.html")
    if os.path.exists(fallback_tmpl):
        with open(fallback_tmpl, "r", encoding="utf-8") as f:
            return f.read()
    fallback_path = os.path.join(app_dir, "index.html")
    if os.path.exists(fallback_path):
        with open(fallback_path, "r", encoding="utf-8") as f:
            return f.read()
    return ""


def save_site_data(base_dir, payload):
    """
    Saves updated site metadata, event settings, and talk configurations.
    Re-renders the title in index.html and updates data/archive.json.
    """
    slug = payload.get("slug", payload.get("siteSlug", payload.get("archiveSlug", ""))).strip()
    if slug.endswith(".html"):
        slug = os.path.splitext(slug)[0]

    if not slug:
        return {"success": False, "error": "Missing site slug."}

    sites_dir = get_sites_dir(base_dir)
    target_dir = os.path.join(sites_dir, slug)
    json_path = os.path.join(target_dir, "data", "archive.json")

    if not os.path.exists(target_dir):
        return {"success": False, "error": f"Site '{slug}' does not exist."}

    existing_data = {}
    if os.path.exists(json_path):
        try:
            with open(json_path, "r", encoding="utf-8") as f:
                existing_data = json.load(f)
        except Exception:
            pass

    site_name = payload.get("siteName", "").strip() or existing_data.get("siteName", "").strip() or payload.get("archiveTitle", "").strip() or existing_data.get("archiveTitle", "PechaKucha Site").strip()
    archive_title = payload.get("archiveTitle", "").strip() or existing_data.get("archiveTitle", "").strip() or payload.get("siteTitle", "").strip() or existing_data.get("siteTitle", "").strip() or "PechaKucha Presentation Site"
    desc_raw = payload.get("archiveDescription") if "archiveDescription" in payload else existing_data.get("archiveDescription")
    if desc_raw is None:
        desc_raw = payload.get("siteDescription") or existing_data.get("siteDescription", "20 images × 20 seconds. Explore and listen to recorded talks.")
    if isinstance(desc_raw, dict):
        archive_desc = {k: str(v).strip() for k, v in desc_raw.items()}
    elif isinstance(desc_raw, str):
        archive_desc = desc_raw.strip()
    else:
        archive_desc = "20 images × 20 seconds. Explore and listen to recorded talks."
    
    raw_theme = payload.get("theme", "").strip() or existing_data.get("theme", "")
    raw_color = payload.get("colorScheme", "").strip() or existing_data.get("colorScheme", "red")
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
    theme_mode = payload.get("themeMode", "").strip() or existing_data.get("themeMode", "dark")
    languages = payload.get("languages") if "languages" in payload else existing_data.get("languages", ["en", "de", "fr", "es"])
    default_lang = payload.get("defaultLanguage", existing_data.get("defaultLanguage", "en"))
    show_missing_audio = payload.get("showMissingAudioIndicator", existing_data.get("showMissingAudioIndicator", True))
    
    if "events" in payload:
        events = payload.get("events", [])
    else:
        events = existing_data.get("events", [])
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
            if "language" in t:
                t["language"] = normalize_language(t["language"])
            if "hidden" in t:
                t["hidden"] = bool(t["hidden"])
            if "included" in t:
                t["included"] = bool(t["included"])

    # Build and write data/archive.json
    archive_json_data = {
        "siteName": site_name,
        "archiveTitle": archive_title,
        "archiveDescription": archive_desc,
        "theme": theme,
        "colorScheme": color_scheme,
        "themeMode": theme_mode,
        "startPageOrder": payload.get("startPageOrder", "chronological"),
        "startPage": payload.get("startPage", {
            "order": payload.get("startPageOrder", "chronological"),
            "clusterByEvent": payload.get("clusterByEvent", True),
            "featuredMode": "none",
            "showFeatured": False,
            "featuredTalkId": None,
            "featuredTitle": "",
            "featuredText": "",
            "showTalks": True,
            "talksMode": "all"
        }),
        "enablePagination": payload.get("enablePagination", True),
        "navigation": payload.get("navigation", {"talks": True, "events": True, "explore": True}),
        "hideFromSearchEngines": bool(payload.get("hideFromSearchEngines", False)),
        "contentProtection": payload.get("contentProtection", {
            "enabled": False,
            "canvasRendering": True,
            "blobAudio": True,
            "preventContextMenu": True,
            "watermark": ""
        }),
        "passwordProtection": (
            {
                "enabled": bool(payload.get("passwordProtection", {}).get("enabled", False)),
                "hash": payload.get("passwordProtection", {}).get("hash") or (compute_password_hash(payload.get("passwordProtection", {}).get("password")) if payload.get("passwordProtection", {}).get("password") else ""),
                "hint": payload.get("passwordProtection", {}).get("hint", "")
            }
            if isinstance(payload.get("passwordProtection"), dict)
            else existing_data.get("passwordProtection", {"enabled": False, "hash": "", "hint": ""})
        ),
        "languages": languages,
        "defaultLanguage": default_lang,
        "showMissingAudioIndicator": show_missing_audio,
        "pages": payload.get("pages", {}),
        "partners": payload.get("partners", existing_data.get("partners", {
            "enabled": False,
            "showInNav": False,
            "showInHeaderDropdown": False,
            "openInNewTab": True,
            "items": []
        })),
        "totalEvents": len(visible_events),
        "totalTalks": total_talks,
        "totalSlides": total_slides,
        "events": events
    }

    try:
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(archive_json_data, f, indent=2, ensure_ascii=False)

        # 2. Update index.html
        archive_index_path = os.path.join(target_dir, "index.html")
        master_template = get_viewer_template(base_dir)

        if master_template and os.path.exists(archive_index_path):
            escaped_site = html.escape(site_name)
            escaped_title = html.escape(archive_title)
            escaped_desc = html.escape(archive_desc)

            custom_html = re.sub(
                r'<html\s+[^>]*>',
                f'<html lang="en" data-theme="{effective_theme}" data-theme-style="{theme}" data-color="{color_scheme}">',
                master_template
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

            # Update robots meta tag
            hide_from_search_engines = bool(payload.get("hideFromSearchEngines", False))
            if hide_from_search_engines:
                if '<meta name="robots"' in custom_html:
                    custom_html = re.sub(
                        r'<meta name="robots"[^>]*>',
                        '<meta name="robots" content="noindex, nofollow" id="meta-robots">',
                        custom_html
                    )
                else:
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
        robots_content = "User-agent: *\nDisallow: /\n" if payload.get("hideFromSearchEngines", False) else "User-agent: *\nAllow: /\n"
        with open(robots_txt_path, "w", encoding="utf-8") as f:
            f.write(robots_content)

        # 3. Clean up any deprecated legacy redirect file if present
        redirect_file = os.path.join(sites_dir, f"{slug}.html")
        if os.path.exists(redirect_file):
            try:
                os.remove(redirect_file)
            except Exception:
                pass

        disk_size_bytes, file_count = get_directory_size_bytes(target_dir)

        return {
            "success": True,
            "slug": slug,
            "siteSlug": slug,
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
            "url": f"/sites/{slug}/index.html"
        }
    except Exception as e:
        return {"success": False, "error": f"Failed to save site: {str(e)}"}

# Backward compatibility alias
save_archive_data = save_site_data


def delete_site(base_dir, slug):
    """
    Deletes an entire standalone site folder in sites/<slug>/.
    """
    slug_clean = (slug or "").strip()
    if slug_clean.endswith(".html"):
        slug_clean = os.path.splitext(slug_clean)[0]

    if not slug_clean:
        return {"success": False, "error": "Missing site slug."}

    sites_dir = get_sites_dir(base_dir)
    target_dir = os.path.join(sites_dir, slug_clean)
    redirect_file = os.path.join(sites_dir, f"{slug_clean}.html")

    if not os.path.exists(target_dir):
        return {"success": False, "error": f"Site '{slug_clean}' not found."}

    try:
        shutil.rmtree(target_dir, ignore_errors=False)
        if os.path.exists(redirect_file):
            os.remove(redirect_file)
        return {"success": True, "deletedSlug": slug_clean}
    except Exception as e:
        return {"success": False, "error": f"Failed to delete site: {str(e)}"}

# Backward compatibility alias
delete_archive = delete_site


def create_standalone_site(base_dir, payload):
    """
    Compiles and creates a standalone site inside sites/.
    Supports writeMode: 'merge' (default), 'replace', or 'new'.
    Also acts as a dynamic action router for manager operations.
    """
    action = payload.get("action")
    if action in ("list-sites", "list-archives"):
        sites_list = list_existing_sites(base_dir)
        return {"success": True, "sites": sites_list, "archives": sites_list}
    elif action in ("get-site-detail", "get-archive-detail"):
        return get_site_detail(base_dir, payload.get("slug", payload.get("siteSlug", payload.get("archiveSlug", ""))))
    elif action in ("save-site", "save-archive"):
        return save_site_data(base_dir, payload)
    elif action in ("delete-site", "delete-archive"):
        return delete_site(base_dir, payload.get("slug", payload.get("siteSlug", payload.get("archiveSlug", ""))))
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
        try:
            import scripts.sftp_publisher as publisher
        except ModuleNotFoundError:
            import sftp_publisher as publisher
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
            importlib.reload(publisher)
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
            importlib.reload(publisher)
        except ModuleNotFoundError:
            import sftp_publisher as publisher
            importlib.reload(publisher)
        return publisher.get_sync_job_progress(payload.get("jobId", ""))
    elif action == "publish-cancel":
        import importlib
        try:
            import scripts.sftp_publisher as publisher
            importlib.reload(publisher)
        except ModuleNotFoundError:
            import sftp_publisher as publisher
            importlib.reload(publisher)
        return publisher.cancel_sync_job(payload.get("jobId", ""))
    elif action == "publish-sanity-check":
        import importlib
        try:
            import scripts.sftp_publisher as publisher
            importlib.reload(publisher)
        except ModuleNotFoundError:
            import sftp_publisher as publisher
            importlib.reload(publisher)
        return publisher.run_publish_sanity_check(
            base_dir=base_dir,
            archive_slug=payload.get("siteSlug", payload.get("archiveSlug", payload.get("slug", "")))
        )
    elif action == "auto-translate":
        text = payload.get("text", "")
        src_lang = payload.get("sourceLang", "en")
        target_langs = payload.get("targetLangs", ["de", "en", "fr", "es"])
        translations = auto_translate_text_multi(text, src_lang, target_langs)
        return {
            "success": True,
            "sourceLang": src_lang,
            "translations": translations
        }

    sites_dir = get_sites_dir(base_dir)
    import_dir = get_import_dir(base_dir)

    site_name = payload.get("siteName", "").strip() or payload.get("archiveTitle", "PechaKucha Site").strip()
    archive_title = payload.get("archiveTitle", "").strip() or payload.get("siteTitle", "").strip() or "PechaKucha Presentation Site"
    desc_raw = payload.get("archiveDescription") or payload.get("siteDescription") or "20 images × 20 seconds. Explore and listen to recorded talks."
    if isinstance(desc_raw, dict):
        archive_desc = {k: str(v).strip() for k, v in desc_raw.items()}
    elif isinstance(desc_raw, str):
        archive_desc = desc_raw.strip()
    else:
        archive_desc = "20 images × 20 seconds. Explore and listen to recorded talks."
    file_name = (payload.get("fileName") or payload.get("siteSlug") or payload.get("slug") or payload.get("archiveSlug") or "my-pk-site.html").strip()
    transfer_mode = payload.get("transferMode", "copy")
    write_mode = payload.get("writeMode", "merge")  # "merge" | "replace" | "new"
    new_events_data = payload.get("events", [])

    if not file_name.endswith(".html"):
        file_name += ".html"

    archive_slug = os.path.splitext(file_name)[0]
    site_slug = archive_slug
    target_archive_dir = os.path.join(sites_dir, archive_slug)
    json_path = os.path.join(target_archive_dir, "data", "archive.json")

    existing_archive_json = None
    if os.path.exists(target_archive_dir) and os.path.exists(json_path):
        try:
            with open(json_path, "r", encoding="utf-8") as f:
                existing_archive_json = json.load(f)
        except Exception as e:
            print(f"Error loading existing archive JSON: {e}")
            existing_archive_json = None

    # If writeMode is 'ask' and archive already exists, return conflict info so UI can show prompt modal
    if write_mode == "ask" and existing_archive_json is not None:
        existing_events = existing_archive_json.get("events", [])
        return {
            "success": False,
            "conflict": True,
            "archiveSlug": archive_slug,
            "siteName": existing_archive_json.get("siteName", archive_slug),
            "archiveTitle": existing_archive_json.get("archiveTitle", archive_slug),
            "archiveDescription": existing_archive_json.get("archiveDescription", ""),
            "eventCount": len(existing_events),
            "talkCount": existing_archive_json.get("totalTalks", sum(len(e.get("talks", [])) for e in existing_events)),
            "events": [{"id": e["id"], "title": e.get("title", e["id"]), "talkCount": len(e.get("talks", []))} for e in existing_events]
        }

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
    app_dir = get_app_dir(base_dir)
    shutil.copy2(os.path.join(app_dir, "css", "styles.css"), os.path.join(target_css_dir, "styles.css"))
    shutil.copy2(os.path.join(app_dir, "js", "data.js"), os.path.join(target_js_dir, "data.js"))
    if os.path.exists(os.path.join(app_dir, "js", "i18n.js")):
        shutil.copy2(os.path.join(app_dir, "js", "i18n.js"), os.path.join(target_js_dir, "i18n.js"))
    shutil.copy2(os.path.join(app_dir, "js", "player.js"), os.path.join(target_js_dir, "player.js"))
    shutil.copy2(os.path.join(app_dir, "js", "ui.js"), os.path.join(target_js_dir, "ui.js"))
    shutil.copy2(os.path.join(app_dir, "js", "app.js"), os.path.join(target_js_dir, "app.js"))

    # Read and customize template index.html for this standalone archive
    template_html = get_viewer_template(base_dir)

    raw_theme = payload.get("theme", existing_archive_json.get("theme", "standard") if existing_archive_json else "standard").strip() or "standard"
    raw_color = payload.get("colorScheme", existing_archive_json.get("colorScheme", "red") if existing_archive_json else "red").strip() or "red"
    if raw_color.startswith("retro-"):
        theme = "retro"
        color_scheme = raw_color.replace("retro-", "")
    elif raw_theme:
        theme = raw_theme
        color_scheme = raw_color
    else:
        theme = "standard"
        color_scheme = "red"

    if color_scheme in ("green", "retro-green"):
        color_scheme = "emerald"

    effective_theme = f"retro-{color_scheme}" if theme == "retro" else color_scheme
    theme_mode = payload.get("themeMode", existing_archive_json.get("themeMode", "dark") if existing_archive_json else "dark")

    escaped_site = html.escape(site_name)
    escaped_title = html.escape(archive_title)
    escaped_desc = html.escape(archive_desc)
    html_class = "theme-light" if theme_mode == "light" else "theme-dark"
    body_class = "theme-light" if theme_mode == "light" else "theme-dark"
    customized_html = re.sub(
        r'<html\s+[^>]*>',
        f'<html lang="en" class="{html_class}" data-theme="{effective_theme}" data-theme-style="{theme}" data-color="{color_scheme}" data-mode="{theme_mode}" data-theme-mode="{theme_mode}">',
        template_html
    ).replace(
        '<body class="theme-dark">',
        f'<body class="{body_class}" data-theme="{effective_theme}" data-theme-style="{theme}" data-color="{color_scheme}" data-mode="{theme_mode}" data-theme-mode="{theme_mode}">'
    )
    customized_html = customized_html.replace(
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

    # Clean up any deprecated legacy redirect file in archives/
    archives_dir = os.path.join(base_dir, "archives")
    if os.path.exists(archives_dir):
        for legacy_name in [file_name, f"{archive_slug}.html"]:
            legacy_path = os.path.join(archives_dir, legacy_name)
            if os.path.exists(legacy_path) and os.path.isfile(legacy_path):
                try:
                    os.remove(legacy_path)
                except Exception:
                    pass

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
            orig_rel_path = talk.get("talkPath", "")
            if os.path.isabs(orig_rel_path):
                orig_abs_path = orig_rel_path
            else:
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
    start_page = payload.get("startPage", existing_archive_json.get("startPage", {
        "order": start_page_order,
        "showFeatured": False,
        "featuredTalkId": None,
        "showTalks": True,
        "talksMode": "all"
    }) if existing_archive_json else {
        "order": start_page_order,
        "showFeatured": False,
        "featuredTalkId": None,
        "showTalks": True,
        "talksMode": "all"
    })
    start_page_order = start_page.get("order", start_page_order)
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
    navigation = payload.get("navigation", existing_archive_json.get("navigation", {"talks": True, "events": True, "explore": True}) if existing_archive_json else {"talks": True, "events": True, "explore": True})
    archive_json_data = {
        "version": "2.0.0",
        "siteName": site_name,
        "archiveTitle": archive_title,
        "archiveDescription": archive_desc,
        "theme": theme,
        "colorScheme": color_scheme,
        "themeMode": theme_mode,
        "startPageOrder": start_page_order,
        "startPage": {
            "order": start_page_order,
            "clusterByEvent": bool(start_page.get("clusterByEvent", True)),
            "featuredMode": start_page.get("featuredMode", "handpicked" if start_page.get("showFeatured", False) else "none"),
            "showFeatured": bool(start_page.get("showFeatured", False) or start_page.get("featuredMode") in ("handpicked", "random")),
            "featuredTalkId": start_page.get("featuredTalkId") or None,
            "featuredTitle": (
                {k: str(v).strip() for k, v in start_page.get("featuredTitle", {}).items() if str(v).strip()}
                if isinstance(start_page.get("featuredTitle"), dict)
                else ({"de": str(start_page.get("featuredTitle", "")).strip(), "en": str(start_page.get("featuredTitle", "")).strip()} if str(start_page.get("featuredTitle", "")).strip() else {})
            ),
            "featuredText": (
                {k: str(v).strip() for k, v in start_page.get("featuredText", {}).items() if str(v).strip()}
                if isinstance(start_page.get("featuredText"), dict)
                else ({"de": str(start_page.get("featuredText", "")).strip(), "en": str(start_page.get("featuredText", "")).strip()} if str(start_page.get("featuredText", "")).strip() else {})
            ),
            "showTalks": bool(start_page.get("showTalks", True)),
            "talksMode": start_page.get("talksMode", "all")
        },
        "enablePagination": bool(enable_pagination),
        "navigation": {
            "talks": bool(navigation.get("talks", True)),
            "events": bool(navigation.get("events", True)),
            "explore": bool(navigation.get("explore", True))
        },
        "hideFromSearchEngines": hide_from_search_engines,
        "contentProtection": content_protection,
        "passwordProtection": (
            {
                "enabled": bool(payload.get("passwordProtection", {}).get("enabled", False)),
                "hash": payload.get("passwordProtection", {}).get("hash") or (compute_password_hash(payload.get("passwordProtection", {}).get("password")) if payload.get("passwordProtection", {}).get("password") else ""),
                "hint": payload.get("passwordProtection", {}).get("hint", "")
            }
            if isinstance(payload.get("passwordProtection"), dict)
            else (existing_archive_json.get("passwordProtection", {"enabled": False, "hash": "", "hint": ""}) if existing_archive_json else {"enabled": False, "hash": "", "hint": ""})
        ),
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
        "slug": archive_slug,
        "siteSlug": archive_slug,
        "archiveSlug": archive_slug,
        "siteName": site_name,
        "archiveTitle": archive_title,
        "archiveDescription": archive_desc,
        "fileName": file_name,
        "siteDir": target_archive_dir,
        "archiveDir": target_archive_dir,
        "url": f"/sites/{archive_slug}/index.html",
        "totalEvents": len(final_events),
        "totalTalks": total_talks_imported,
        "totalSlides": total_slides_imported,
        "merged": (write_mode == "merge" and len(final_events) > len(new_events_data))
    }

# Backward compatibility alias
create_standalone_archive = create_standalone_site


def regenerate_events_bundle(base_dir):
    """
    Scans events/ directory, reads each event's data/archive.json,
    and updates events/events.json and events/events-data.js.
    """
    events_dir = get_events_dir(base_dir)
    if not os.path.exists(events_dir):
        return

    manifest = []
    events_dict = {}

    for item in sorted(os.listdir(events_dir)):
        item_path = os.path.join(events_dir, item)
        json_path = os.path.join(item_path, "data", "archive.json")
        if os.path.isdir(item_path) and os.path.exists(json_path):
            try:
                with open(json_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                ev_list = data.get("events", [])
                total_talks = data.get("totalTalks", sum(len(e.get("talks", [])) for e in ev_list))
                total_slides = data.get("totalSlides", sum(sum(t.get("slideCount", len(t.get("slides", []))) for t in e.get("talks", [])) for e in ev_list))
                
                # Check first slide thumbnail
                thumb = ""
                if ev_list and ev_list[0].get("talks") and ev_list[0]["talks"][0].get("slides"):
                    thumb = f"events/{item}/{ev_list[0]['talks'][0]['slides'][0]}"

                manifest.append({
                    "id": item,
                    "title": data.get("archiveTitle") or (ev_list[0]["title"] if ev_list else item),
                    "date": (ev_list[0].get("date", "") if ev_list else ""),
                    "location": (ev_list[0].get("location", "") if ev_list else ""),
                    "talkCount": total_talks,
                    "slideCount": total_slides,
                    "thumbnail": thumb,
                    "dataPath": f"events/{item}/data/archive.json"
                })
                events_dict[item] = data
            except Exception as e:
                print(f"Error reading event {item}: {e}")

    # Write events.json
    events_json_path = os.path.join(events_dir, "events.json")
    with open(events_json_path, "w", encoding="utf-8") as f:
        json.dump({
            "version": "2.0.0",
            "totalEvents": len(manifest),
            "events": manifest
        }, f, indent=2, ensure_ascii=False)

    # Write events-data.js
    events_data_js_path = os.path.join(events_dir, "events-data.js")
    js_content = "// Auto-generated events data bundle for offline file:// and web runtime\n"
    js_content += "window.PK_EVENTS_DATA = " + json.dumps({
        "manifest": manifest,
        "events": events_dict
    }, indent=2, ensure_ascii=False) + ";\n"

    with open(events_data_js_path, "w", encoding="utf-8") as f:
        f.write(js_content)


def save_event_data(base_dir, payload):
    """
    Saves updated event metadata, reorders talk folders in media/ if slots changed,
    and updates events/<id>/data/archive.json and events-data.js.
    """
    event_id = payload.get("id") or payload.get("eventId")
    if not event_id:
        return {"success": False, "error": "Missing event ID."}

    events_dir = get_events_dir(base_dir)
    event_dir = os.path.join(events_dir, event_id)
    json_path = os.path.join(event_dir, "data", "archive.json")

    if not os.path.exists(event_dir) or not os.path.exists(json_path):
        return {"success": False, "error": f"Event '{event_id}' not found in events/."}

    with open(json_path, "r", encoding="utf-8") as f:
        archive_data = json.load(f)

    # Update top-level archive fields
    title = payload.get("title") or archive_data.get("archiveTitle", event_id)
    archive_data["archiveTitle"] = title
    archive_data["siteName"] = f"PechaKucha Live - {title}"
    if "description" in payload:
        archive_data["archiveDescription"] = payload["description"]
    if "theme" in payload:
        archive_data["theme"] = payload["theme"]
    if "colorScheme" in payload:
        archive_data["colorScheme"] = payload["colorScheme"]
    if "themeMode" in payload or "mode" in payload:
        archive_data["themeMode"] = payload.get("themeMode") or payload.get("mode")
    if "ux" in payload and isinstance(payload["ux"], dict):
        archive_data["ux"] = payload["ux"]
        if "themeStyle" in payload["ux"]:
            archive_data["theme"] = payload["ux"]["themeStyle"]
        if "colorScheme" in payload["ux"]:
            archive_data["colorScheme"] = payload["ux"]["colorScheme"]
        if "mode" in payload["ux"]:
            archive_data["themeMode"] = payload["ux"]["mode"]

    event_entry = archive_data.get("events", [{}])[0]
    event_entry["id"] = event_id
    event_entry["title"] = title
    if "date" in payload:
        event_entry["date"] = payload["date"]
    if "location" in payload:
        event_entry["location"] = payload["location"]

    incoming_talks = payload.get("talks")
    if incoming_talks and isinstance(incoming_talks, list):
        media_base = os.path.join(event_dir, "media", event_id)
        # Check if media folder exists
        if os.path.exists(media_base):
            # Safe rename of talk folders using temp names
            temp_map = {}
            for idx, talk in enumerate(incoming_talks):
                orig_slot = str(talk.get("originalSlot") or talk.get("slot") or f"{idx + 1:02d}").zfill(2)
                orig_path = os.path.join(media_base, orig_slot)
                if os.path.exists(orig_path):
                    temp_path = os.path.join(media_base, f"__tmp_{idx:03d}")
                    try:
                        os.rename(orig_path, temp_path)
                        temp_map[idx] = temp_path
                    except Exception as e:
                        print(f"Error moving {orig_path} to temp: {e}")

            # Now move temp folders to new slots
            for idx, talk in enumerate(incoming_talks):
                new_slot = f"{idx + 1:02d}"
                new_path = os.path.join(media_base, new_slot)
                if idx in temp_map:
                    temp_path = temp_map[idx]
                    try:
                        if os.path.exists(new_path) and temp_path != new_path:
                            pass
                        os.rename(temp_path, new_path)
                    except Exception as e:
                        print(f"Error moving temp to {new_path}: {e}")

        # Update talk metadata & slide paths
        final_talks = []
        for idx, talk in enumerate(incoming_talks):
            new_slot = f"{idx + 1:02d}"
            slide_count = int(talk.get("slideCount", 20))
            
            # Recompute slide paths with new slot
            slides = []
            for s in range(1, slide_count + 1):
                slides.append(f"media/{event_id}/{new_slot}/{s:02d}.jpg")

            talk_entry = {
                "id": f"{event_id}_{new_slot}",
                "eventId": event_id,
                "eventTitle": title,
                "slot": new_slot,
                "speaker": talk.get("speaker", f"Speaker {idx + 1}"),
                "title": talk.get("title", f"Presentation {idx + 1}"),
                "date": talk.get("date") or event_entry.get("date", ""),
                "link": talk.get("link", ""),
                "delayMs": talk.get("delayMs", 0),
                "slideCount": slide_count,
                "slides": slides,
                "hasAudio": bool(talk.get("hasAudio", False))
            }
            if "language" in talk:
                talk_entry["language"] = talk["language"]
            final_talks.append(talk_entry)

        event_entry["talks"] = final_talks
        event_entry["talkCount"] = len(final_talks)
        archive_data["totalTalks"] = len(final_talks)
        archive_data["totalSlides"] = sum(t["slideCount"] for t in final_talks)

    # Save breaks if provided
    if "breaks" in payload:
        archive_data["breaks"] = payload["breaks"]
    if "welcome" in payload:
        archive_data["welcome"] = payload["welcome"]
    if "end" in payload:
        archive_data["end"] = payload["end"]
    if "ux" in payload:
        archive_data["ux"] = payload["ux"]
    if "passwordProtection" in payload:
        pwd_input = payload["passwordProtection"]
        if isinstance(pwd_input, dict):
            pwd_enabled = bool(pwd_input.get("enabled", False))
            pwd_hash = pwd_input.get("hash", "")
            if not pwd_hash and pwd_input.get("password"):
                pwd_hash = compute_password_hash(pwd_input["password"])
            pwd_hint = pwd_input.get("hint", "")
            archive_data["passwordProtection"] = {
                "enabled": pwd_enabled,
                "hash": pwd_hash,
                "hint": pwd_hint
            }

    # Write updated archive.json
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(archive_data, f, indent=2, ensure_ascii=False)

    # Compile standalone event player inside events/<event_id>/index.html
    compile_standalone_event(base_dir, event_id, payload)

    # Regenerate bundle
    regenerate_events_bundle(base_dir)

    return {"success": True, "event": archive_data, "eventId": event_id}


def compile_standalone_event(base_dir, event_id, payload=None):
    """
    Compiles a self-contained standalone event player inside events/<event_id>/.
    Copies css/styles.css, js/event-player.js, js/i18n.js, and js/tools-styling.js.
    Renders events/<event_id>/index.html with pre-configured theme attributes and event title.
    """
    events_dir = get_events_dir(base_dir)
    event_dir = os.path.join(events_dir, event_id)
    json_path = os.path.join(event_dir, "data", "archive.json")

    if not os.path.exists(event_dir) or not os.path.exists(json_path):
        return {"success": False, "error": f"Event '{event_id}' not found."}

    with open(json_path, "r", encoding="utf-8") as f:
        archive_data = json.load(f)

    # Determine theme settings
    theme = archive_data.get("theme") or (archive_data.get("ux", {}).get("themeStyle")) or "standard"
    color_scheme = archive_data.get("colorScheme") or (archive_data.get("ux", {}).get("colorScheme")) or "red"
    if color_scheme.startswith("retro-"):
        theme = "retro"
        color_scheme = color_scheme.replace("retro-", "")
    if color_scheme in ("green", "retro-green"):
        color_scheme = "emerald"

    effective_theme = f"retro-{color_scheme}" if theme == "retro" else color_scheme
    theme_mode = archive_data.get("themeMode") or (archive_data.get("ux", {}).get("mode")) or "dark"

    event_title = archive_data.get("archiveTitle") or archive_data.get("siteName") or event_id
    escaped_title = html.escape(event_title)

    # Ensure subdirectories exist
    target_css_dir = os.path.join(event_dir, "css")
    target_js_dir = os.path.join(event_dir, "js")
    os.makedirs(target_css_dir, exist_ok=True)
    os.makedirs(target_js_dir, exist_ok=True)

    # Copy Core JS & CSS Assets
    app_dir = get_app_dir(base_dir)
    shutil.copy2(os.path.join(app_dir, "css", "styles.css"), os.path.join(target_css_dir, "styles.css"))
    shutil.copy2(os.path.join(app_dir, "js", "event-player.js"), os.path.join(target_js_dir, "event-player.js"))
    shutil.copy2(os.path.join(app_dir, "js", "tools-styling.js"), os.path.join(target_js_dir, "tools-styling.js"))
    if os.path.exists(os.path.join(app_dir, "js", "i18n.js")):
        shutil.copy2(os.path.join(app_dir, "js", "i18n.js"), os.path.join(target_js_dir, "i18n.js"))

    # Load event template
    tmpl_path = os.path.join(app_dir, "templates", "event_template.html")
    if not os.path.exists(tmpl_path):
        tmpl_path = os.path.join(app_dir, "eventPlayer.html")
    with open(tmpl_path, "r", encoding="utf-8") as f:
        template_html = f.read()

    customized_html = re.sub(
        r'<html\s+[^>]*>',
        f'<html lang="en" data-theme="{effective_theme}" data-theme-style="{theme}" data-color="{color_scheme}" data-mode="{theme_mode}" data-theme-mode="{theme_mode}">',
        template_html
    )
    if theme_mode == "light":
        customized_html = customized_html.replace('class="stage-body controls-hidden"', 'class="theme-light stage-body controls-hidden"')
    else:
        customized_html = customized_html.replace('class="stage-body controls-hidden"', 'class="theme-dark stage-body controls-hidden"')

    customized_html = customized_html.replace(
        "<title>PechaKucha Live Event Player</title>",
        f"<title>{escaped_title} - 20×20 Live</title>"
    ).replace(
        "<title>20×20 Live Event Player</title>",
        f"<title>{escaped_title} - 20×20 Live</title>"
    )

    with open(os.path.join(event_dir, "index.html"), "w", encoding="utf-8") as f:
        f.write(customized_html)

    return {"success": True, "event_dir": event_dir, "index_path": os.path.join(event_dir, "index.html")}


def compile_all_events(base_dir):
    """
    Compiles all standalone event players inside events/<id>/index.html.
    """
    events_dir = get_events_dir(base_dir)
    if not os.path.exists(events_dir):
        return {"success": False, "error": "events/ directory not found."}

    compiled_count = 0
    for entry in sorted(os.listdir(events_dir)):
        event_dir = os.path.join(events_dir, entry)
        if not os.path.isdir(event_dir) or entry.startswith("."):
            continue
        json_path = os.path.join(event_dir, "data", "archive.json")
        if not os.path.exists(json_path):
            continue
        res = compile_standalone_event(base_dir, entry)
        if res.get("success"):
            compiled_count += 1

    return {"success": True, "compiled_count": compiled_count}


# ==============================================================================
# SINGLE TALK PLAYER ENGINE (Standalone micro-sites inside talks/)
# ==============================================================================


def list_existing_talks(base_dir):
    """Lists all compiled standalone single-talk micro-sites inside talks/."""
    talks_dir = get_talks_dir(base_dir)
    if not os.path.exists(talks_dir):
        return []

    result = []
    try:
        for item in sorted(os.listdir(talks_dir)):
            item_path = os.path.join(talks_dir, item)
            json_path = os.path.join(item_path, "data", "archive.json")
            if os.path.isdir(item_path) and os.path.exists(json_path):
                try:
                    with open(json_path, "r", encoding="utf-8") as f:
                        data = json.load(f)

                    # Extract primary talk info
                    events = data.get("events", [])
                    first_talk = {}
                    if events and events[0].get("talks"):
                        first_talk = events[0]["talks"][0]

                    speaker = first_talk.get("speaker") or data.get("speaker", "Speaker")
                    title = first_talk.get("title") or data.get("archiveTitle") or data.get("siteName", item)
                    event_name = first_talk.get("eventTitle") or (events[0].get("title") if events else "")
                    date_val = first_talk.get("date") or (events[0].get("date") if events else "")
                    thumbnail = first_talk.get("thumbnail") or (first_talk.get("slides", [""])[0] if first_talk.get("slides") else "")
                    has_audio = bool(first_talk.get("hasAudio") or first_talk.get("audio"))
                    slide_count = first_talk.get("slideCount", len(first_talk.get("slides", [])))

                    disk_size_bytes, _ = get_directory_size_bytes(item_path)
                    formatted_size = format_bytes_human(disk_size_bytes)

                    result.append({
                        "slug": item,
                        "talkSlug": item,
                        "title": title,
                        "speaker": speaker,
                        "eventName": event_name,
                        "date": date_val,
                        "thumbnail": thumbnail,
                        "hasAudio": has_audio,
                        "slideCount": slide_count or 20,
                        "theme": data.get("theme", "standard"),
                        "colorScheme": data.get("colorScheme", "red"),
                        "themeMode": data.get("themeMode", "dark"),
                        "isSingleTalk": True,
                        "sizeBytes": disk_size_bytes,
                        "sizeFormatted": formatted_size,
                        "url": f"/talks/{item}/index.html"
                    })
                except Exception as e:
                    print(f"Warning: error reading single talk '{item}': {e}")
    except Exception as e:
        print(f"Error listing single talks: {e}")

    return result


def get_talk_detail(base_dir, slug):
    """Loads complete single talk data and verifies referenced media files."""
    slug_clean = (slug or "").strip()
    if slug_clean.endswith(".html"):
        slug_clean = os.path.splitext(slug_clean)[0]

    talks_dir = get_talks_dir(base_dir)
    talk_dir = os.path.join(talks_dir, slug_clean)
    json_path = os.path.join(talk_dir, "data", "archive.json")

    if not os.path.exists(talk_dir) or not os.path.exists(json_path):
        return {"success": False, "error": f"Single talk site '{slug_clean}' not found."}

    try:
        with open(json_path, "r", encoding="utf-8") as f:
            data = json.load(f)

        events = data.get("events", [])
        first_talk = {}
        if events and events[0].get("talks"):
            first_talk = events[0]["talks"][0]

        media_dir = os.path.join(talk_dir, "media", slug_clean, "01")
        disk_slides = []
        if os.path.exists(media_dir):
            disk_slides = [
                f for f in sorted(os.listdir(media_dir))
                if any(f.lower().endswith(ext) for ext in SLIDE_EXTENSIONS)
                and not f.lower().startswith("recording.") and not f.lower().startswith("audio.")
            ]

        existing_slides = []
        if disk_slides:
            for s in disk_slides:
                existing_slides.append({
                    "path": f"media/{slug_clean}/01/{s}",
                    "filename": s,
                    "name": s,
                    "exists": True
                })
            first_talk["slides"] = [f"media/{slug_clean}/01/{s}" for s in disk_slides]
            first_talk["slideCount"] = len(disk_slides)
            first_talk["thumbnail"] = f"media/{slug_clean}/01/{disk_slides[0]}"
        else:
            slides = first_talk.get("slides", [])
            for s in slides:
                slide_file = os.path.join(talk_dir, s) if not os.path.isabs(s) else s
                fname = os.path.basename(s)
                exists = os.path.exists(slide_file)
                if exists:
                    existing_slides.append({
                        "path": s,
                        "filename": fname,
                        "name": fname,
                        "exists": True
                    })

        # Check audio recording
        has_audio = False
        audio_path = first_talk.get("audio", "")
        if audio_path:
            audio_file = os.path.join(talk_dir, audio_path) if not os.path.isabs(audio_path) else audio_path
            if os.path.exists(audio_file) and os.path.getsize(audio_file) > 0:
                has_audio = True
        elif os.path.exists(media_dir):
            for f in os.listdir(media_dir):
                lower_f = f.lower()
                if lower_f.startswith("recording.") or lower_f.startswith("audio."):
                    has_audio = True
                    audio_path = f"media/{slug_clean}/01/{f}"
                    first_talk["audio"] = audio_path
                    break
                elif any(lower_f.endswith(ext) for ext in AUDIO_EXTENSIONS):
                    base_f = os.path.splitext(f)[0]
                    if not base_f.isdigit() and not (base_f.startswith("slide_") and base_f[6:].isdigit()):
                        has_audio = True
                        audio_path = f"media/{slug_clean}/01/{f}"
                        first_talk["audio"] = audio_path
                        break

        first_talk["hasAudio"] = has_audio
        disk_size_bytes, _ = get_directory_size_bytes(talk_dir)

        return {
            "success": True,
            "talk": data,
            "talkSlug": slug_clean,
            "talkDir": f"talks/{slug_clean}",
            "diskSizeBytes": disk_size_bytes,
            "sizeFormatted": format_bytes_human(disk_size_bytes),
            "slideCount": len(existing_slides),
            "existingSlides": existing_slides,
            "hasAudio": has_audio,
            "audio": audio_path if has_audio else ""
        }
    except Exception as e:
        return {"success": False, "error": f"Failed to load single talk detail: {str(e)}"}


def compile_standalone_talk(base_dir, slug, payload=None):
    """
    Compiles a self-contained standalone single-talk micro-site inside talks/<slug>/.
    Copies css/styles.css and js/ (data.js, i18n.js, player.js, ui.js, app.js).
    Renders talks/<slug>/index.html with pre-configured theme attributes and legal/contact setup.
    """
    talks_dir = get_talks_dir(base_dir)
    talk_dir = os.path.join(talks_dir, slug)
    json_path = os.path.join(talk_dir, "data", "archive.json")

    if not os.path.exists(talk_dir) or not os.path.exists(json_path):
        return {"success": False, "error": f"Single talk directory '{slug}' not found."}

    with open(json_path, "r", encoding="utf-8") as f:
        archive_data = json.load(f)

    # Determine theme settings
    theme = archive_data.get("theme") or "standard"
    color_scheme = archive_data.get("colorScheme") or "red"
    if color_scheme.startswith("retro-"):
        theme = "retro"
        color_scheme = color_scheme.replace("retro-", "")
    if color_scheme in ("green", "retro-green"):
        color_scheme = "emerald"

    effective_theme = f"retro-{color_scheme}" if theme == "retro" else color_scheme
    theme_mode = archive_data.get("themeMode") or "dark"
    hide_from_search = bool(archive_data.get("hideFromSearchEngines", False))

    site_name = archive_data.get("siteName") or archive_data.get("archiveTitle") or slug
    escaped_site_name = html.escape(site_name)

    # Ensure subdirectories exist
    target_css_dir = os.path.join(talk_dir, "css")
    target_js_dir = os.path.join(talk_dir, "js")
    os.makedirs(target_css_dir, exist_ok=True)
    os.makedirs(target_js_dir, exist_ok=True)

    # Copy Core JS & CSS Assets
    app_dir = get_app_dir(base_dir)
    shutil.copy2(os.path.join(app_dir, "css", "styles.css"), os.path.join(target_css_dir, "styles.css"))
    for js_file in ["data.js", "i18n.js", "player.js", "ui.js", "app.js"]:
        src_js = os.path.join(app_dir, "js", js_file)
        if os.path.exists(src_js):
            shutil.copy2(src_js, os.path.join(target_js_dir, js_file))

    # Load single talk template
    tmpl_path = os.path.join(app_dir, "templates", "single_talk_template.html")
    if not os.path.exists(tmpl_path):
        return {"success": False, "error": "templates/single_talk_template.html not found."}

    with open(tmpl_path, "r", encoding="utf-8") as f:
        template_html = f.read()

    html_class = "theme-light" if theme_mode == "light" else "theme-dark"
    body_class = "theme-light single-talk-body player-open" if theme_mode == "light" else "theme-dark single-talk-body player-open"

    customized_html = re.sub(
        r'<html\s+[^>]*>',
        f'<html lang="en" class="{html_class}" data-theme="{effective_theme}" data-theme-style="{theme}" data-color="{color_scheme}" data-mode="{theme_mode}" data-theme-mode="{theme_mode}">',
        template_html
    ).replace(
        '<body class="theme-dark single-talk-body player-open">',
        f'<body class="{body_class}" data-theme="{effective_theme}" data-theme-style="{theme}" data-color="{color_scheme}" data-mode="{theme_mode}" data-theme-mode="{theme_mode}">'
    ).replace(
        "<title>PechaKucha Presentation</title>",
        f"<title>{escaped_site_name} - 20×20</title>"
    ).replace(
        "<title>20×20 Presentation</title>",
        f"<title>{escaped_site_name} - 20×20</title>"
    )

    if hide_from_search:
        customized_html = customized_html.replace(
            '<meta name="robots" content="index, follow" id="meta-robots">',
            '<meta name="robots" content="noindex, nofollow" id="meta-robots">'
        )
    else:
        customized_html = customized_html.replace(
            '<meta name="robots" content="noindex, nofollow" id="meta-robots">',
            '<meta name="robots" content="index, follow" id="meta-robots">'
        )

    with open(os.path.join(talk_dir, "index.html"), "w", encoding="utf-8") as f:
        f.write(customized_html)

    return {"success": True, "talkDir": talk_dir, "indexPath": os.path.join(talk_dir, "index.html")}


def save_talk_data(base_dir, payload):
    """
    Saves single talk configuration, talk metadata, compliance pages, UX, and publishing settings.
    Updates talks/<slug>/data/archive.json and re-compiles index.html.
    """
    slug = (payload.get("slug") or payload.get("talkSlug") or "").strip()
    if slug.endswith(".html"):
        slug = os.path.splitext(slug)[0]

    if not slug:
        return {"success": False, "error": "Missing talk slug."}

    talks_dir = get_talks_dir(base_dir)
    talk_dir = os.path.join(talks_dir, slug)
    json_path = os.path.join(talk_dir, "data", "archive.json")

    if not os.path.exists(talk_dir) or not os.path.exists(json_path):
        return {"success": False, "error": f"Single talk '{slug}' does not exist."}

    try:
        with open(json_path, "r", encoding="utf-8") as f:
            archive_data = json.load(f)
    except Exception as e:
        return {"success": False, "error": f"Failed to read existing talk data: {str(e)}"}

    # Ensure single talk marker
    archive_data["isSingleTalk"] = True

    # Update top-level identity & site settings
    if "siteName" in payload:
        archive_data["siteName"] = payload["siteName"]
    if "archiveTitle" in payload:
        archive_data["archiveTitle"] = payload["archiveTitle"]
    if "archiveDescription" in payload:
        archive_data["archiveDescription"] = payload["archiveDescription"]
    if "theme" in payload:
        archive_data["theme"] = payload["theme"]
    if "colorScheme" in payload:
        archive_data["colorScheme"] = payload["colorScheme"]
    if "themeMode" in payload:
        archive_data["themeMode"] = payload["themeMode"]
    if "languages" in payload:
        archive_data["languages"] = payload["languages"]
    if "defaultLanguage" in payload:
        archive_data["defaultLanguage"] = payload["defaultLanguage"]
    if "showMissingAudioIndicator" in payload:
        archive_data["showMissingAudioIndicator"] = bool(payload["showMissingAudioIndicator"])
    if "hideFromSearchEngines" in payload:
        archive_data["hideFromSearchEngines"] = bool(payload["hideFromSearchEngines"])

    # Content & Password Protection
    if "contentProtection" in payload:
        archive_data["contentProtection"] = payload["contentProtection"]
    if "passwordProtection" in payload:
        pwd_cfg = payload["passwordProtection"]
        if isinstance(pwd_cfg, dict):
            new_pwd = pwd_cfg.get("password")
            if new_pwd:
                pwd_cfg["passwordHash"] = compute_password_hash(new_pwd)
                pwd_cfg.pop("password", None)
            archive_data["passwordProtection"] = pwd_cfg

    # Contact Form Configuration
    if "contact" in payload:
        archive_data["contact"] = payload["contact"]

    # Impressum / Legal Notice
    if "impressum" in payload:
        archive_data["impressum"] = payload["impressum"]

    # Privacy Policy
    if "privacy" in payload:
        archive_data["privacy"] = payload["privacy"]

    # Remote Publishing Options
    if "publish" in payload:
        archive_data["publish"] = payload["publish"]

    # Update talk metadata
    talk_payload = payload.get("talk")
    events = archive_data.get("events", [])
    if not events:
        events = [{"id": slug, "title": payload.get("siteName", slug), "talks": []}]
        archive_data["events"] = events

    if not events[0].get("talks"):
        events[0]["talks"] = [{
            "id": f"{slug}_01",
            "eventId": slug,
            "slot": "01",
            "slideCount": 20,
            "slides": [f"media/{slug}/01/{i:02d}.png" for i in range(1, 21)],
            "thumbnail": f"media/{slug}/01/01.png"
        }]

    target_talk = events[0]["talks"][0]

    if talk_payload and isinstance(talk_payload, dict):
        if "speaker" in talk_payload:
            target_talk["speaker"] = talk_payload["speaker"]
        if "title" in talk_payload:
            target_talk["title"] = talk_payload["title"]
            archive_data["archiveTitle"] = talk_payload["title"]
        if "event" in talk_payload or "eventTitle" in talk_payload:
            ev_title = talk_payload.get("event") or talk_payload.get("eventTitle")
            target_talk["eventTitle"] = ev_title
            events[0]["title"] = ev_title
        if "date" in talk_payload:
            target_talk["date"] = talk_payload["date"]
            events[0]["date"] = talk_payload["date"]
        if "link" in talk_payload:
            target_talk["link"] = talk_payload["link"]
        if "delayMs" in talk_payload:
            target_talk["delayMs"] = int(talk_payload["delayMs"] or 0)
        if "description" in talk_payload:
            target_talk["description"] = talk_payload["description"]
            archive_data["archiveDescription"] = talk_payload["description"]
        if "slides" in talk_payload:
            target_talk["slides"] = talk_payload["slides"]
            target_talk["slideCount"] = len(talk_payload["slides"])
            archive_data["totalSlides"] = len(talk_payload["slides"])
        if "audio" in talk_payload:
            target_talk["audio"] = talk_payload["audio"]
            target_talk["hasAudio"] = bool(talk_payload["audio"])

    archive_data["totalEvents"] = 1
    archive_data["totalTalks"] = 1

    # Save data/archive.json
    os.makedirs(os.path.dirname(json_path), exist_ok=True)
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(archive_data, f, indent=2, ensure_ascii=False)

    # Re-compile standalone talk micro-site
    compile_res = compile_standalone_talk(base_dir, slug, archive_data)

    return {
        "success": True,
        "talkSlug": slug,
        "talkDir": f"talks/{slug}",
        "url": f"/talks/{slug}/index.html",
        "compileResult": compile_res
    }


def create_standalone_talk(base_dir, payload):
    """
    Creates a new single talk site inside talks/<slug>/.
    Initializes directory structure, data/archive.json, starter template assets, and compiles index.html.
    """
    slug_raw = payload.get("slug", payload.get("talkSlug", "")).strip()
    slug_clean = re.sub(r'[^a-zA-Z0-9_\-]', '_', slug_raw).strip("_")
    if not slug_clean:
        return {"success": False, "error": "Invalid talk slug specified."}

    talks_dir = get_talks_dir(base_dir)
    talk_dir = os.path.join(talks_dir, slug_clean)
    if os.path.exists(talk_dir):
        return {"success": False, "error": f"Talk site '{slug_clean}' already exists."}

    speaker = (payload.get("speaker") or "Speaker Name").strip()
    title = (payload.get("title") or "Presentation Title").strip()
    site_name = payload.get("siteName") or f"{speaker} — {title}"
    event_name = (payload.get("event") or payload.get("eventName") or "PechaKucha Event").strip()
    date_str = (payload.get("date") or "01.01.2026").strip()
    source_type = payload.get("source", "sample")

    os.makedirs(os.path.join(talk_dir, "data"), exist_ok=True)
    os.makedirs(os.path.join(talk_dir, "media", slug_clean, "01"), exist_ok=True)

    # Default slide paths
    slides = [f"media/{slug_clean}/01/{i:02d}.png" for i in range(1, 21)]
    media_dir = os.path.join(talk_dir, "media", slug_clean, "01")

    # If sample starter is requested, copy sample media from events/SAMPLE_TALK if available
    sample_src_media = os.path.join(get_events_dir(base_dir), "SAMPLE_TALK", "media", "SAMPLE_TALK", "01")
    if not os.path.exists(sample_src_media):
        sample_src_media = os.path.join(get_app_dir(base_dir), "events", "SAMPLE_TALK", "media", "SAMPLE_TALK", "01")
    has_audio = False
    if source_type == "sample" and os.path.exists(sample_src_media):
        for f in os.listdir(sample_src_media):
            src_f = os.path.join(sample_src_media, f)
            if os.path.isfile(src_f):
                shutil.copy2(src_f, os.path.join(media_dir, f))
        if os.path.exists(os.path.join(media_dir, "recording.mp3")):
            has_audio = True

    archive_data = {
        "version": "2.0.0",
        "isSingleTalk": True,
        "siteName": site_name,
        "archiveTitle": title,
        "archiveDescription": {
            "en": f"20 images × 20 seconds. {title} by {speaker}.",
            "de": f"20 Bilder × 20 Sekunden. {title} von {speaker}.",
            "fr": f"20 images × 20 secondes. {title} par {speaker}.",
            "es": f"20 imágenes × 20 segundos. {title} por {speaker}."
        },
        "theme": payload.get("theme", "standard"),
        "colorScheme": payload.get("colorScheme", "red"),
        "themeMode": payload.get("themeMode", "dark"),
        "languages": ["en", "de", "fr", "es"],
        "defaultLanguage": "en",
        "showMissingAudioIndicator": True,
        "hideFromSearchEngines": False,
        "contentProtection": {
            "enabled": False,
            "canvasRendering": True,
            "blobAudioStreaming": True,
            "preventContextMenu": True
        },
        "passwordProtection": {
            "enabled": False,
            "passwordHash": None,
            "passwordHint": None
        },
        "contact": {
            "enabled": True,
            "endpoint": "",
            "method": "POST",
            "headers": '{\n  "Content-Type": "application/json",\n  "Accept": "application/json"\n}',
            "fields": {
                "name": {"enabled": True, "required": True},
                "email": {"enabled": True, "required": True},
                "phone": {"enabled": True, "required": False},
                "topic": {"enabled": True, "required": True},
                "subject": {"enabled": True, "required": True},
                "message": {"enabled": True, "required": True}
            },
            "texts": {
                "en": {
                    "title": "Get in Touch",
                    "description": "Feel free to send a message or inquiry regarding this presentation.",
                    "submitButton": "Send Message",
                    "topics": "General Inquiry\nSpeaker Collaboration\nFeedback\nPress",
                    "successTitle": "Message Sent!",
                    "successMessage": "Thank you! Your message has been sent successfully.",
                    "sendAnotherButton": "Send Another Message"
                },
                "de": {
                    "title": "Kontaktieren Sie uns",
                    "description": "Haben Sie Fragen oder Feedback zu dieser Präsentation? Schreiben Sie uns!",
                    "submitButton": "Nachricht senden",
                    "topics": "Allgemeine Anfrage\nZusammenarbeit\nFeedback\nPresse",
                    "successTitle": "Vielen Dank!",
                    "successMessage": "Ihre Nachricht wurde erfolgreich übermittelt.",
                    "sendAnotherButton": "Weitere Nachricht senden"
                },
                "fr": {
                    "title": "Contactez-nous",
                    "description": "N'hésitez pas à nous envoyer un message concernant cette présentation.",
                    "submitButton": "Envoyer le message",
                    "topics": "Demande générale\nCollaboration\nCommentaires\nPresse",
                    "successTitle": "Message envoyé !",
                    "successMessage": "Merci ! Votre message a été envoyé avec succès.",
                    "sendAnotherButton": "Envoyer un autre message"
                },
                "es": {
                    "title": "Contáctenos",
                    "description": "Envíenos un mensaje o consulta sobre esta presentación.",
                    "submitButton": "Enviar mensaje",
                    "topics": "Consulta general\nColaboración\nComentarios\nPrensa",
                    "successTitle": "¡Mensaje enviado!",
                    "successMessage": "¡Gracias! Su mensaje ha sido enviado exitosamente.",
                    "sendAnotherButton": "Enviar otro mensaje"
                }
            }
        },
        "impressum": {
            "enabled": True,
            "name": speaker,
            "organization": "",
            "address": "",
            "email": "",
            "phone": "",
            "website": "",
            "texts": {
                "en": f"Legal Notice (§ 5 DDG)\n\nPublished by {speaker}.\nAll presentation materials and slides are subject to copyright.",
                "de": f"Impressum (§ 5 DDG)\n\nVeröffentlicht von {speaker}.\nAlle Präsentationsmaterialien und Folien unterliegen dem Urheberrecht.",
                "fr": f"Mentions Légales\n\nPublié par {speaker}.\nTous les éléments de présentation sont protégés par le droit d'auteur.",
                "es": f"Aviso Legal\n\nPublicado por {speaker}.\nTodos los materiales de la presentación están protegidos por derechos de autor."
            }
        },
        "privacy": {
            "enabled": True,
            "texts": {
                "en": "Privacy Policy (GDPR / DSGVO)\n\nThis presentation site does not track personal data, use tracking cookies, or sell information to third parties.",
                "de": "Datenschutzerklärung (DSGVO)\n\nDiese Präsentationsseite erfasst keine personenbezogenen Daten, verwendet keine Tracking-Cookies und gibt keine Daten an Dritte weiter.",
                "fr": "Politique de Confidentialité (RGPD)\n\nCe site de présentation ne collecte pas de données personnelles, n'utilise pas de cookies de suivi et ne transmet aucune information à des tiers.",
                "es": "Política de Privacidad (RGPD)\n\nEste sitio de presentación no rastrea datos personales, no utiliza cookies de seguimiento ni vende información a terceros."
            }
        },
        "publish": {
            "protocol": "sftp",
            "host": "",
            "port": 22,
            "username": "",
            "remoteDir": f"/var/www/talks/{slug_clean}/",
            "mode": "incremental",
            "scope": {"app": True, "data": True, "media": True},
            "dryRun": False
        },
        "totalEvents": 1,
        "totalTalks": 1,
        "totalSlides": 20,
        "events": [
            {
                "id": slug_clean,
                "title": event_name,
                "date": date_str,
                "location": "Presentation Studio",
                "talkCount": 1,
                "talks": [
                    {
                        "id": f"{slug_clean}_01",
                        "eventId": slug_clean,
                        "eventTitle": event_name,
                        "slot": "01",
                        "speaker": speaker,
                        "title": title,
                        "date": date_str,
                        "link": "",
                        "delayMs": 0,
                        "slideCount": 20,
                        "description": {
                            "en": f"20 images × 20 seconds. {title} by {speaker}.",
                            "de": f"20 Bilder × 20 Sekunden. {title} von {speaker}.",
                            "fr": f"20 images × 20 secondes. {title} par {speaker}.",
                            "es": f"20 imágenes × 20 segundos. {title} por {speaker}."
                        },
                        "slides": slides,
                        "thumbnail": f"media/{slug_clean}/01/01.png",
                        "hasAudio": has_audio,
                        "audio": f"media/{slug_clean}/01/recording.mp3" if has_audio else ""
                    }
                ]
            }
        ]
    }

    json_path = os.path.join(talk_dir, "data", "archive.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(archive_data, f, indent=2, ensure_ascii=False)

    compile_res = compile_standalone_talk(base_dir, slug_clean, archive_data)

    return {
        "success": True,
        "slug": slug_clean,
        "talkSlug": slug_clean,
        "url": f"/talks/{slug_clean}/index.html",
        "talkDir": f"talks/{slug_clean}",
        "compileResult": compile_res
    }


def compile_all_talks(base_dir):
    """
    Compiles all standalone single-talk micro-sites inside talks/<slug>/index.html.
    """
    talks_dir = get_talks_dir(base_dir)
    if not os.path.exists(talks_dir):
        return {"success": True, "compiled_count": 0}

    compiled_count = 0
    for entry in sorted(os.listdir(talks_dir)):
        talk_dir = os.path.join(talks_dir, entry)
        if not os.path.isdir(talk_dir) or entry.startswith("."):
            continue
        json_path = os.path.join(talk_dir, "data", "archive.json")
        if not os.path.exists(json_path):
            continue
        res = compile_standalone_talk(base_dir, entry)
        if res.get("success"):
            compiled_count += 1

    return {"success": True, "compiled_count": compiled_count}


def upload_talk_media(base_dir, payload):
    """
    Uploads/updates slide images and/or audio files for a single-talk site.
    Supports individual slide replace, bulk 20-slide upload, audio upload, and audio deletion.
    """
    slug = (payload.get("slug") or payload.get("talkSlug") or "").strip()
    if not slug:
        return {"success": False, "error": "Missing talk slug."}

    talks_dir = get_talks_dir(base_dir)
    talk_dir = os.path.join(talks_dir, slug)
    json_path = os.path.join(talk_dir, "data", "archive.json")
    media_dir = os.path.join(talk_dir, "media", slug, "01")

    if not os.path.exists(talk_dir) or not os.path.exists(json_path):
        return {"success": False, "error": f"Talk site '{slug}' not found."}

    os.makedirs(media_dir, exist_ok=True)

    with open(json_path, "r", encoding="utf-8") as f:
        archive_data = json.load(f)

    action = payload.get("action", "upload")

    def _decode_b64(raw):
        if not raw:
            return b""
        if "," in raw:
            raw = raw.split(",", 1)[1]
        return base64.b64decode(raw)

    # 1. Handle single slide upload / replacement
    if "slideData" in payload and payload.get("slideIndex"):
        idx = int(payload.get("slideIndex", 1))
        fname = payload.get("slideFilename") or f"{idx:02d}.png"
        ext = os.path.splitext(fname)[1].lower() or ".png"
        out_filename = f"{idx:02d}{ext}"
        out_path = os.path.join(media_dir, out_filename)
        # Remove any existing file with different ext for this index (e.g. 01.jpg if replacing with 01.png)
        for existing in os.listdir(media_dir):
            if existing.startswith(f"{idx:02d}.") and existing != out_filename:
                try:
                    os.remove(os.path.join(media_dir, existing))
                except Exception:
                    pass
        with open(out_path, "wb") as img_out:
            img_out.write(_decode_b64(payload["slideData"]))

    # 2. Handle bulk slides upload
    bulk_slides = payload.get("slides") or []
    if bulk_slides and isinstance(bulk_slides, list):
        for item in bulk_slides:
            idx = int(item.get("index") or 0)
            data_b64 = item.get("data") or ""
            fname = item.get("filename") or item.get("name") or (f"{idx:02d}.png" if idx else "01.png")
            ext = os.path.splitext(fname)[1].lower() or ".png"
            if not idx:
                m = re.search(r'(\d+)', fname)
                idx = int(m.group(1)) if m else 1
            out_filename = f"{idx:02d}{ext}"
            out_path = os.path.join(media_dir, out_filename)
            for existing in os.listdir(media_dir):
                if existing.startswith(f"{idx:02d}.") and existing != out_filename:
                    try:
                        os.remove(os.path.join(media_dir, existing))
                    except Exception:
                        pass
            if data_b64:
                with open(out_path, "wb") as img_out:
                    img_out.write(_decode_b64(data_b64))

    # 3. Handle single slide deletion
    if action == "delete_slide":
        idx = int(payload.get("slideIndex", 0))
        if idx:
            for existing in os.listdir(media_dir):
                if existing.startswith(f"{idx:02d}."):
                    try:
                        os.remove(os.path.join(media_dir, existing))
                    except Exception:
                        pass

    # 4. Handle clear all slides
    if action == "clear_slides":
        for existing in os.listdir(media_dir):
            if not existing.startswith("recording."):
                try:
                    os.remove(os.path.join(media_dir, existing))
                except Exception:
                    pass

    # 5. Handle audio upload
    if "audioData" in payload and payload["audioData"]:
        afname = payload.get("audioFilename") or "recording.mp3"
        aext = os.path.splitext(afname)[1].lower() or ".mp3"
        out_audio = f"recording{aext}"
        out_path = os.path.join(media_dir, out_audio)
        for existing in os.listdir(media_dir):
            if existing.startswith("recording.") and existing != out_audio:
                try:
                    os.remove(os.path.join(media_dir, existing))
                except Exception:
                    pass
        with open(out_path, "wb") as a_out:
            a_out.write(_decode_b64(payload["audioData"]))

    # 6. Handle audio deletion
    if action == "delete_audio" or payload.get("deleteAudio"):
        for existing in os.listdir(media_dir):
            if existing.startswith("recording."):
                try:
                    os.remove(os.path.join(media_dir, existing))
                except Exception:
                    pass

    # Discover and update slides and audio in archive_data
    discovered_slides = []
    has_audio = False
    audio_rel = ""
    for f in sorted(os.listdir(media_dir)):
        if f.startswith("."):
            continue
        ext = os.path.splitext(f)[1].lower()
        if f.startswith("recording.") and ext in AUDIO_EXTENSIONS:
            has_audio = True
            audio_rel = f"media/{slug}/01/{f}"
        elif ext in IMAGE_EXTENSIONS or ext in VIDEO_EXTENSIONS:
            discovered_slides.append(f"media/{slug}/01/{f}")

    events = archive_data.get("events") or []
    if not events:
        events = [{"id": slug, "title": "PechaKucha Event", "talks": [{}]}]
        archive_data["events"] = events
    if not events[0].get("talks"):
        events[0]["talks"] = [{}]

    target_talk = events[0]["talks"][0]
    target_talk["slides"] = discovered_slides
    target_talk["slideCount"] = len(discovered_slides)
    target_talk["thumbnail"] = discovered_slides[0] if discovered_slides else ""
    target_talk["hasAudio"] = has_audio
    target_talk["audio"] = audio_rel if has_audio else ""

    archive_data["totalSlides"] = len(discovered_slides)
    archive_data["totalEvents"] = 1
    archive_data["totalTalks"] = 1

    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(archive_data, f, indent=2, ensure_ascii=False)

    compile_standalone_talk(base_dir, slug, archive_data)

    detail = get_talk_detail(base_dir, slug)
    return {
        "success": True,
        "slug": slug,
        "detail": detail,
        "slides": discovered_slides,
        "hasAudio": has_audio,
        "audio": audio_rel
    }


def delete_talk_site(base_dir, slug):
    """
    Deletes a standalone single-talk site directory inside talks/<slug>/.
    """
    slug_clean = re.sub(r'[^a-zA-Z0-9_\-]', '', slug).strip()
    if not slug_clean:
        return {"success": False, "error": "Invalid talk slug."}
    talks_dir = get_talks_dir(base_dir)
    talk_dir = os.path.join(talks_dir, slug_clean)
    if not os.path.exists(talk_dir):
        return {"success": False, "error": f"Talk site '{slug_clean}' not found."}
    shutil.rmtree(talk_dir)
    return {"success": True, "slug": slug_clean}




