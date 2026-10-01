#!/usr/bin/env python3
"""
PechaKucha Spoken Audio Language Detector.
Uses Whisper neural speech recognition to identify spoken languages directly from audio recordings.
Runs 100% locally and offline.
"""

import os
import sys
import json
import time
import uuid
import threading

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VENV39_PYTHON = os.path.join(BASE_DIR, ".venv39", "bin", "python")

LANG_CODE_TO_NAME = {
    'de': 'German',
    'en': 'English',
    'fr': 'French',
    'es': 'Spanish',
    'it': 'Italian',
    'ja': 'Japanese',
    'nl': 'Dutch',
    'pt': 'Portuguese',
    'ru': 'Russian',
    'pl': 'Polish',
    'sv': 'Swedish',
    'da': 'Danish',
    'no': 'Norwegian',
    'fi': 'Finnish',
    'zh': 'Chinese',
    'ko': 'Korean',
    'tr': 'Turkish',
    'ar': 'Arabic',
    'he': 'Hebrew',
    'el': 'Greek',
    'cs': 'Czech',
    'hu': 'Hungarian',
    'ro': 'Romanian',
    'uk': 'Ukrainian',
    'ca': 'Catalan',
    'eu': 'Basque',
    'gl': 'Galician',
    'id': 'Indonesian',
    'vi': 'Vietnamese',
    'th': 'Thai',
    'hi': 'Hindi'
}

# Global model instance cache (stored on sys to persist across hot-reloads)
if not hasattr(sys, "_PK_WHISPER_MODEL"):
    sys._PK_WHISPER_MODEL = None
if not hasattr(sys, "_PK_MODEL_LOCK"):
    sys._PK_MODEL_LOCK = threading.Lock()

_WHISPER_MODEL = sys._PK_WHISPER_MODEL
_MODEL_LOCK = sys._PK_MODEL_LOCK

# Background job tracker (stored on sys to persist across hot-reloads)
if not hasattr(sys, "_PK_DETECTION_JOBS"):
    sys._PK_DETECTION_JOBS = {}
if not hasattr(sys, "_PK_JOBS_LOCK"):
    sys._PK_JOBS_LOCK = threading.Lock()

DETECTION_JOBS = sys._PK_DETECTION_JOBS
JOBS_LOCK = sys._PK_JOBS_LOCK


def get_model(model_size="tiny"):
    """Loads and caches the Whisper model in memory."""
    global _WHISPER_MODEL
    with _MODEL_LOCK:
        if _WHISPER_MODEL is None and sys._PK_WHISPER_MODEL is not None:
            _WHISPER_MODEL = sys._PK_WHISPER_MODEL
        if _WHISPER_MODEL is None:
            try:
                from faster_whisper import WhisperModel
                _WHISPER_MODEL = WhisperModel(model_size, device="cpu", compute_type="int8", local_files_only=False)
                sys._PK_WHISPER_MODEL = _WHISPER_MODEL
            except Exception as e:
                print(f"[LanguageDetector] Error loading in-process model: {e}")
                return None
        return _WHISPER_MODEL


def detect_single_audio_file(audio_path, model_size="tiny"):
    """
    Detects the spoken language of a single audio file.
    Returns dict with language, code, confidence, snippet, or None if failed.
    """
    if not audio_path or not os.path.exists(audio_path):
        return {
            "success": False,
            "error": "Audio file not found",
            "language": "",
            "code": "",
            "confidence": 0.0,
            "snippet": ""
        }

    try:
        model = get_model(model_size)
        if model is None:
            # Fallback to subprocess if current python interpreter lacks faster_whisper
            return _detect_via_subprocess(audio_path, model_size)

        segments, info = model.transcribe(audio_path, beam_size=1)
        snippets = []
        for i, s in enumerate(segments):
            snippets.append(s.text.strip())
            if i >= 2:
                break

        lang_code = info.language
        lang_prob = info.language_probability

        # Handle rare edge case where intro music / room noise defaults to low-confidence Welsh
        if lang_code in ('cy', 'la') and info.all_language_probs:
            sorted_probs = sorted(info.all_language_probs, key=lambda x: x[1], reverse=True)
            # Find highest non-noise candidate
            for c_code, c_prob in sorted_probs:
                if c_code in ('en', 'de', 'fr', 'es', 'it', 'ja', 'nl', 'pt', 'ru', 'pl'):
                    lang_code = c_code
                    lang_prob = c_prob
                    break

        lang_name = LANG_CODE_TO_NAME.get(lang_code, lang_code.capitalize())
        snippet_text = " ".join(snippets)

        return {
            "success": True,
            "language": lang_name,
            "code": lang_code,
            "confidence": round(float(lang_prob), 3),
            "snippet": snippet_text
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "language": "",
            "code": "",
            "confidence": 0.0,
            "snippet": ""
        }


def _extract_json_from_output(text):
    """Extracts JSON object from text that may contain compiler or MKL warnings."""
    if not text:
        return None
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        candidate = text[start:end + 1]
        try:
            return json.loads(candidate)
        except Exception:
            pass
    return None


def _detect_via_subprocess(audio_path, model_size="tiny"):
    """Subprocess runner using .venv39 python."""
    import subprocess
    py_bin = VENV39_PYTHON if os.path.exists(VENV39_PYTHON) else sys.executable
    script_path = os.path.abspath(__file__)
    env = os.environ.copy()
    env["PYTHONWARNINGS"] = "ignore"
    env["MKL_SERVICE_FORCE_INTEL"] = "1"

    cmd = [py_bin, script_path, "--single", audio_path, "--model", model_size]
    res = subprocess.run(cmd, capture_output=True, text=True, env=env)
    parsed = _extract_json_from_output(res.stdout)
    if parsed:
        return parsed
    return {
        "success": False,
        "error": res.stderr.strip() or res.stdout.strip() or "Detection failed",
        "language": "",
        "code": "",
        "confidence": 0.0,
        "snippet": ""
    }


def start_batch_detection_job(base_dir, payload):
    """
    Starts an asynchronous batch detection job.
    Payload can contain:
      - slug: Archive slug (e.g. "pkberlin-archive")
      - events: Raw events array from importer/editor
      - scope: "only_missing" (default) or "all"
      - modelSize: "tiny" (default) or "base"
    """
    job_id = f"job-{uuid.uuid4().hex[:10]}"
    slug = (payload.get("slug", payload.get("siteSlug", payload.get("archiveSlug", ""))) or "").strip()
    if slug.endswith(".html"):
        slug = os.path.splitext(slug)[0]

    events_input = payload.get("events", None)
    scope = payload.get("scope", "only_missing")
    model_size = payload.get("modelSize", "tiny")

    # Resolve target directory and events list
    archive_dir = None
    if slug:
        archive_dir = os.path.join(base_dir, "sites", slug)
        if not os.path.exists(archive_dir):
            archive_dir = os.path.join(base_dir, "archives", slug)
        if events_input is None:
            json_path = os.path.join(archive_dir, "data", "archive.json")
            if os.path.exists(json_path):
                try:
                    with open(json_path, "r", encoding="utf-8") as f:
                        arc_data = json.load(f)
                        events_input = arc_data.get("events", [])
                except Exception as e:
                    return {"success": False, "error": f"Failed to read archive.json: {e}"}

    if not events_input:
        return {"success": False, "error": "No events or talks provided for detection."}

    # Flatten talks to process
    talk_items = []
    for ev_idx, ev in enumerate(events_input):
        ev_id = ev.get("id", f"EV_{ev_idx+1}")
        for t_idx, talk in enumerate(ev.get("talks", [])):
            cur_lang = (talk.get("language") or "").strip()
            # If scope is only_missing, skip talks that already have a valid language set
            if scope == "only_missing" and cur_lang and cur_lang.lower() not in ("unknown", "unspecified", "undefined", ""):
                continue

            slot = talk.get("slot", "01")
            rel_audio = talk.get("audio", "")
            orig_path = talk.get("talkPath", "")
            audio_full_path = None

            # 1. Check relative audio inside archive directory
            if archive_dir and rel_audio:
                candidate = os.path.join(archive_dir, rel_audio)
                if os.path.exists(candidate) and os.path.getsize(candidate) > 0:
                    audio_full_path = candidate

            # 2. Check if rel_audio is relative to base_dir
            if not audio_full_path and rel_audio:
                candidate = os.path.join(base_dir, rel_audio.lstrip("/\\"))
                if os.path.exists(candidate) and os.path.getsize(candidate) > 0:
                    audio_full_path = candidate

            # 3. Check standard media folder inside archive: archives/<slug>/media/<ev_id>/<slot>/
            if not audio_full_path and archive_dir:
                talk_media_dir = os.path.join(archive_dir, "media", ev_id, slot)
                if os.path.isdir(talk_media_dir):
                    from scripts.importer_engine import find_audio_file
                    found_aud = find_audio_file(talk_media_dir)
                    if found_aud:
                        audio_full_path = os.path.join(talk_media_dir, found_aud)

            # 4. Check import directory if talkPath or event folder is present
            if not audio_full_path:
                import_dir = os.path.join(base_dir, "import")
                if orig_path:
                    if rel_audio:
                        candidate_audio = os.path.join(import_dir, orig_path, rel_audio)
                        if os.path.exists(candidate_audio) and os.path.getsize(candidate_audio) > 0:
                            audio_full_path = candidate_audio
                    if not audio_full_path:
                        candidate_dir = os.path.join(import_dir, orig_path)
                        if os.path.isdir(candidate_dir):
                            from scripts.importer_engine import find_audio_file
                            found_aud = find_audio_file(candidate_dir)
                            if found_aud:
                                audio_full_path = os.path.join(candidate_dir, found_aud)
                if not audio_full_path and ev.get("folder"):
                    ev_folder = ev.get("folder")
                    candidate_dir = os.path.join(import_dir, ev_folder, slot)
                    if os.path.isdir(candidate_dir):
                        from scripts.importer_engine import find_audio_file
                        found_aud = find_audio_file(candidate_dir)
                        if found_aud:
                            audio_full_path = os.path.join(candidate_dir, found_aud)

            talk_items.append({
                "eventId": ev_id,
                "eventIndex": ev_idx,
                "talkIndex": t_idx,
                "talkId": talk.get("id", f"{ev_id}_{t_idx+1}"),
                "slot": slot,
                "speaker": talk.get("speaker", "Unknown Speaker"),
                "title": talk.get("title", "Untitled"),
                "currentLanguage": cur_lang,
                "audioPath": audio_full_path
            })

    total_count = len(talk_items)

    with JOBS_LOCK:
        DETECTION_JOBS[job_id] = {
            "jobId": job_id,
            "status": "running",
            "slug": slug,
            "scope": scope,
            "total": total_count,
            "processed": 0,
            "percent": 0 if total_count > 0 else 100,
            "currentTalk": None,
            "startTime": time.time(),
            "endTime": None,
            "results": [],
            "summary": {},
            "error": None
        }

    # Launch background worker
    thread = threading.Thread(
        target=_run_detection_worker,
        args=(job_id, talk_items, model_size),
        daemon=True
    )
    thread.start()

    return {
        "success": True,
        "jobId": job_id,
        "total": total_count,
        "message": f"Detection started for {total_count} talks."
    }


def _run_detection_worker(job_id, talk_items, model_size):
    """Worker loop processing talk language detection."""
    results = []
    summary = {}

    try:
        model = get_model(model_size)

        for i, item in enumerate(talk_items):
            # Update current status
            with JOBS_LOCK:
                if job_id not in DETECTION_JOBS:
                    return  # Cancelled
                job_entry = DETECTION_JOBS[job_id]
                if job_entry["status"] == "cancelled":
                    return

                job_entry["processed"] = i
                job_entry["percent"] = int((i / max(1, len(talk_items))) * 100)
                job_entry["currentTalk"] = {
                    "speaker": item["speaker"],
                    "title": item["title"],
                    "slot": item["slot"],
                    "eventId": item["eventId"]
                }

            # Perform detection
            audio_path = item.get("audioPath")
            detected_res = None
            if audio_path and os.path.exists(audio_path):
                detected_res = detect_single_audio_file(audio_path, model_size)
            else:
                detected_res = {
                    "success": False,
                    "error": "No audio file found",
                    "language": "",
                    "code": "",
                    "confidence": 0.0,
                    "snippet": ""
                }

            has_audio_file = bool(audio_path and os.path.exists(audio_path))
            final_lang = detected_res.get("language") if detected_res.get("success") else ""
            conf_val = float(detected_res.get("confidence", 0.0))
            is_inconclusive = bool(has_audio_file and (not detected_res.get("success") or conf_val < 0.75 or not final_lang))

            res_item = {
                "eventId": item["eventId"],
                "eventIndex": item["eventIndex"],
                "talkIndex": item["talkIndex"],
                "talkId": item["talkId"],
                "slot": item["slot"],
                "speaker": item["speaker"],
                "title": item["title"],
                "previousLanguage": item["currentLanguage"],
                "detectedLanguage": final_lang,
                "languageCode": detected_res.get("code", ""),
                "confidence": conf_val,
                "isInconclusive": is_inconclusive,
                "snippet": detected_res.get("snippet", ""),
                "success": detected_res.get("success", False),
                "hasAudio": has_audio_file
            }
            results.append(res_item)

            if final_lang:
                summary[final_lang] = summary.get(final_lang, 0) + 1
            if is_inconclusive:
                summary["_inconclusive"] = summary.get("_inconclusive", 0) + 1

        # Mark done
        with JOBS_LOCK:
            if job_id in DETECTION_JOBS:
                DETECTION_JOBS[job_id]["status"] = "done"
                DETECTION_JOBS[job_id]["processed"] = len(talk_items)
                DETECTION_JOBS[job_id]["percent"] = 100
                DETECTION_JOBS[job_id]["currentTalk"] = None
                DETECTION_JOBS[job_id]["endTime"] = time.time()
                DETECTION_JOBS[job_id]["results"] = results
                DETECTION_JOBS[job_id]["summary"] = summary

    except Exception as e:
        with JOBS_LOCK:
            if job_id in DETECTION_JOBS:
                DETECTION_JOBS[job_id]["status"] = "error"
                DETECTION_JOBS[job_id]["error"] = str(e)


def get_detection_job_progress(job_id):
    """Returns live progress of a detection job."""
    with JOBS_LOCK:
        job = DETECTION_JOBS.get(job_id)
        if not job:
            return {"success": False, "error": f"Job '{job_id}' not found."}
        return {
            "success": True,
            **job
        }


def cancel_detection_job(job_id):
    """Cancels an ongoing job."""
    with JOBS_LOCK:
        job = DETECTION_JOBS.get(job_id)
        if job:
            job["status"] = "cancelled"
            return {"success": True, "message": "Job cancelled."}
        return {"success": False, "error": "Job not found."}


if __name__ == "__main__":
    # CLI mode for single file testing
    import argparse
    parser = argparse.ArgumentParser(description="Whisper Audio Language Detector")
    parser.add_argument("--single", help="Path to single audio file")
    parser.add_argument("--model", default="tiny", help="Model size: tiny, base")
    args = parser.parse_args()

    if args.single:
        res = detect_single_audio_file(args.single, model_size=args.model)
        print(json.dumps(res))
    else:
        print("Usage: python language_detector.py --single <path_to_audio.mp3>")
