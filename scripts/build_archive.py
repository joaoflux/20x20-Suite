#!/usr/bin/env python3
"""
PechaKucha Archive Catalog Builder
Scans archive directories and generates a structured data/archive.json file.
"""

import os
import json
import re

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
OUTPUT_FILE = os.path.join(DATA_DIR, "archive.json")

IMAGE_EXTENSIONS = (".png", ".jpg", ".jpeg", ".gif", ".webp", ".PNG", ".JPG", ".JPEG")
AUDIO_EXTENSIONS = (".mp3", ".ogg", ".m4a", ".wav", ".aac")


def parse_delay(cfg, talk_path):
    """Extracts delay in milliseconds from config or _delay.js."""
    delay_val = 0
    raw_delay = cfg.get("delay_in", cfg.get("delay", "0"))
    
    if isinstance(raw_delay, str) and ":" in raw_delay:
        parts = raw_delay.split(":")
        try:
            delay_val = (int(parts[0]) * 3600 + int(parts[1]) * 60 + int(parts[2])) * 1000
        except Exception:
            delay_val = 0
    elif isinstance(raw_delay, (int, float)):
        delay_val = int(raw_delay)
    elif isinstance(raw_delay, str) and raw_delay.strip().isdigit():
        delay_val = int(raw_delay.strip())

    # Check _delay.js override
    delay_js = os.path.join(talk_path, "_delay.js")
    if os.path.exists(delay_js):
        try:
            with open(delay_js, "r", encoding="utf-8", errors="ignore") as f:
                for line in f:
                    if "delay_in" in line:
                        v = line.split("=")[1].replace(";", "").replace('"', "").replace("'", "").strip()
                        if v.isdigit():
                            delay_val = int(v)
        except Exception as e:
            print(f"Warning reading {delay_js}: {e}")

    return delay_val


def get_ordered_slides(talk_path):
    """Finds the 20 numbered slides for a talk."""
    all_files = sorted(os.listdir(talk_path))
    slides = []

    for num in range(1, 21):
        num_str_2d = f"{num:02d}"
        num_str_1d = f"{num}"

        found = None
        # Try 01.jpg, 01.png, etc.
        for f in all_files:
            name, ext = os.path.splitext(f)
            if ext in IMAGE_EXTENSIONS:
                if name == num_str_2d or name == num_str_1d or name.startswith(f"{num_str_2d}_") or name.startswith(f"{num_str_2d}-") or name.startswith(f"{num_str_2d}."):
                    found = os.path.relpath(os.path.join(talk_path, f), BASE_DIR)
                    break

        if not found:
            # Fallback regex search
            for f in all_files:
                name, ext = os.path.splitext(f)
                if ext in IMAGE_EXTENSIONS and re.match(rf"^0?{num}(\D|$)", name):
                    found = os.path.relpath(os.path.join(talk_path, f), BASE_DIR)
                    break

        if found:
            slides.append(found)

    return slides


def get_audio_track(talk_path):
    """Finds primary audio track (recording.mp3 preferred)."""
    mp3_path = os.path.join(talk_path, "recording.mp3")
    ogg_path = os.path.join(talk_path, "recording.ogg")

    if os.path.exists(mp3_path):
        return os.path.relpath(mp3_path, BASE_DIR)
    if os.path.exists(ogg_path):
        return os.path.relpath(ogg_path, BASE_DIR)

    # Check any audio file in folder
    for f in sorted(os.listdir(talk_path)):
        if f.lower().endswith(AUDIO_EXTENSIONS) and not f.startswith("."):
            return os.path.relpath(os.path.join(talk_path, f), BASE_DIR)

    return None


def get_notes(talk_path):
    """Extracts presenter notes from cheat/*.html if present."""
    cheat_dir = os.path.join(talk_path, "cheat")
    if not os.path.exists(cheat_dir):
        return []

    notes = []
    has_any_note = False
    for num in range(1, 21):
        num_str = f"{num:02d}.html"
        nfile = os.path.join(cheat_dir, num_str)
        if os.path.exists(nfile):
            try:
                with open(nfile, "r", encoding="utf-8", errors="ignore") as f:
                    content = f.read().strip()
                    notes.append(content)
                    if content:
                        has_any_note = True
            except Exception:
                notes.append("")
        else:
            notes.append("")

    return notes if has_any_note else []


def build_archive():
    os.makedirs(DATA_DIR, exist_ok=True)

    events_metadata = [
        {"folder": "legacy app/AKL_15", "id": "AKL_15", "title": "AKL #15", "date": "09.10.2020", "location": "Online / Zoom"},
        {"folder": "legacy app/AKL_16", "id": "AKL_16", "title": "AKL #16", "date": "13.11.2020", "location": "Online / Zoom"},
        {"folder": "legacy app/SAMPLE_EVENT", "id": "SAMPLE_EVENT", "title": "Sample Event", "date": "06.09.2019", "location": "Demo Venue"},
        {"folder": "legacy app/SAMPLE_TALK", "id": "SAMPLE_TALK", "title": "Single Talk Showcase", "date": "01.01.1970", "location": "Demo Studio"}
    ]

    archive_data = {
        "title": "PechaKucha Archive",
        "description": "Interactive Archive and Live Player for PechaKucha 20x20 presentations",
        "generatedAt": "2026-08-17",
        "totalEvents": 0,
        "totalTalks": 0,
        "events": []
    }

    total_talks_count = 0

    for ev_meta in events_metadata:
        ev_dir = os.path.join(BASE_DIR, ev_meta["folder"])
        if not os.path.exists(ev_dir):
            continue

        # Read top-level event _config.json if available
        ev_cfg_path = os.path.join(ev_dir, "_config.json")
        ev_cfg = {}
        if os.path.exists(ev_cfg_path):
            try:
                with open(ev_cfg_path, "r", encoding="utf-8") as f:
                    ev_cfg = json.load(f)
            except Exception as e:
                print(f"Error loading {ev_cfg_path}: {e}")

        event_title = ev_cfg.get("event") or ev_meta["title"]
        event_date = ev_cfg.get("date") or ev_meta["date"]
        event_place = ev_cfg.get("place") or ev_meta["location"]

        event_entry = {
            "id": ev_meta["id"],
            "title": event_title,
            "date": event_date,
            "location": event_place,
            "talks": []
        }

        # Check if this is a single talk folder or an event containing talk subfolders
        if ev_meta["id"] == "SAMPLE_TALK":
            talk_items = [("01", ev_dir)]
        else:
            talk_items = []
            for item in sorted(os.listdir(ev_dir)):
                item_path = os.path.join(ev_dir, item)
                if os.path.isdir(item_path) and not item.startswith(".") and item not in ["_global-resources", "assets"]:
                    talk_items.append((item, item_path))

        for slot, talk_path in talk_items:
            cfg_path = os.path.join(talk_path, "_config.json")
            cfg = {}
            if os.path.exists(cfg_path):
                try:
                    with open(cfg_path, "r", encoding="utf-8") as f:
                        cfg = json.load(f)
                except Exception as e:
                    print(f"Error reading {cfg_path}: {e}")

            slides = get_ordered_slides(talk_path)
            audio = get_audio_track(talk_path)
            notes = get_notes(talk_path)
            delay_ms = parse_delay(cfg, talk_path)

            speaker = cfg.get("speaker", "Unknown Speaker").strip()
            title = cfg.get("title", f"Presentation {slot}").strip()
            date = cfg.get("date", event_date).strip()
            link = cfg.get("link", "").strip()

            talk_id = f"{ev_meta['id']}_{slot}"
            first_slide_thumb = slides[0] if len(slides) > 0 else None

            talk_entry = {
                "id": talk_id,
                "eventId": ev_meta["id"],
                "eventTitle": event_title,
                "slot": slot,
                "speaker": speaker,
                "title": title,
                "date": date,
                "link": link,
                "delayMs": delay_ms,
                "slideCount": len(slides),
                "slides": slides,
                "thumbnail": first_slide_thumb,
                "hasAudio": audio is not None,
                "audio": audio,
                "hasNotes": len(notes) > 0,
                "notes": notes
            }

            event_entry["talks"].append(talk_entry)
            total_talks_count += 1

        archive_data["events"].append(event_entry)

    archive_data["totalEvents"] = len(archive_data["events"])
    archive_data["totalTalks"] = total_talks_count

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(archive_data, f, indent=2, ensure_ascii=False)

    print(f"Successfully generated {OUTPUT_FILE}")
    print(f"Total events: {archive_data['totalEvents']}, Total talks: {archive_data['totalTalks']}")


if __name__ == "__main__":
    build_archive()
