#!/usr/bin/env python3
"""
Custom Local Static Server with HTTP 206 Partial Content (Byte Range) Support
and Auto-Reloading PechaKucha Importer REST API endpoints.
"""

import os
import sys
import json
import urllib.parse
import importlib
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

BASE_DIR = getattr(sys, '_MEIPASS', os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SCRIPTS_DIR = os.path.join(BASE_DIR, "scripts")

if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

try:
    import scripts.workspace_config as ws_cfg
except ModuleNotFoundError:
    try:
        import workspace_config as ws_cfg
    except ModuleNotFoundError:
        ws_cfg = None


def get_workspace():
    """Returns the active WorkspaceConfig singleton instance."""
    if ws_cfg:
        return ws_cfg.get_workspace()
    return None


WORKSPACE = get_workspace()


def get_user_data_dir():
    ws = get_workspace()
    if ws:
        return ws.workspace_root
    custom = os.environ.get("SUITE_20X20_DATA_DIR")
    if custom and os.path.isdir(custom):
        return os.path.abspath(custom)
    if getattr(sys, "frozen", False):
        user_dir = os.path.expanduser("~/Documents/20x20-Suite")
        os.makedirs(user_dir, exist_ok=True)
        for folder in ("events", "sites", "talks", "import"):
            os.makedirs(os.path.join(user_dir, folder), exist_ok=True)
        return user_dir
    return BASE_DIR


def get_active_data_dir():
    ws = get_workspace()
    if ws:
        return ws.workspace_root
    return get_user_data_dir()


DATA_DIR = get_user_data_dir()

try:
    import scripts.importer_engine as engine
except ModuleNotFoundError:
    import importer_engine as engine

PORT = 8000
_ENGINE_MTIME = None


def get_engine():
    """Returns importer_engine, reloading in dev mode only when the source file changes."""
    global _ENGINE_MTIME
    if getattr(sys, "frozen", False):
        return engine
    try:
        eng_file = getattr(engine, "__file__", None)
        if eng_file and os.path.isfile(eng_file):
            mtime = os.path.getmtime(eng_file)
            if _ENGINE_MTIME is None:
                _ENGINE_MTIME = mtime
            elif mtime != _ENGINE_MTIME:
                importlib.reload(engine)
                _ENGINE_MTIME = mtime
    except Exception as e:
        print(f"Engine reload error: {e}")
    return engine


class FullServerHTTPRequestHandler(SimpleHTTPRequestHandler):
    """Handles Range requests for audio streaming AND Importer REST API."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def translate_path(self, path):
        clean_path = path.split('?', 1)[0].split('#', 1)[0]
        ws = get_workspace()
        if ws:
            if clean_path.startswith('/events/'):
                rel = clean_path[len('/events/'):]
                return os.path.join(ws.get_events_dir(), rel)
            elif clean_path == '/events':
                return ws.get_events_dir()

            elif clean_path.startswith('/sites/'):
                rel = clean_path[len('/sites/'):]
                return os.path.join(ws.get_sites_dir(), rel)
            elif clean_path == '/sites':
                return ws.get_sites_dir()

            elif clean_path.startswith('/archives/'):
                rel = clean_path[len('/archives/'):]
                return os.path.join(ws.get_sites_dir(), rel)
            elif clean_path == '/archives':
                return ws.get_sites_dir()

            elif clean_path.startswith('/talks/'):
                rel = clean_path[len('/talks/'):]
                return os.path.join(ws.get_talks_dir(), rel)
            elif clean_path == '/talks':
                return ws.get_talks_dir()

            elif clean_path.startswith('/import/'):
                rel = clean_path[len('/import/'):]
                return os.path.join(ws.get_import_dir(), rel)
            elif clean_path == '/import':
                return ws.get_import_dir()
        else:
            for prefix in ('/events/', '/sites/', '/talks/', '/import/', '/archives/'):
                if clean_path.startswith(prefix) or clean_path == prefix[:-1]:
                    rel = clean_path.lstrip('/')
                    return os.path.join(get_active_data_dir(), rel)
        return super().translate_path(path)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path.startswith("/archives/"):
            # Redirect legacy /archives/... requests to /sites/...
            new_path = "/sites/" + parsed.path[len("/archives/"):]
            if parsed.query:
                new_path += "?" + parsed.query
            self.send_response(301)
            self.send_header("Location", new_path)
            self.end_headers()
            return

        if parsed.path == "/api/workspace/get":
            ws = get_workspace()
            if ws:
                self._send_json(ws.get_summary())
            else:
                self._send_json({"success": False, "error": "Workspace manager unavailable"}, status=500)
            return

        elif parsed.path == "/api/list-import-folders":
            params = urllib.parse.parse_qs(parsed.query)
            custom_path = params.get("customPath", params.get("path", [""]))[0]
            eng = get_engine()
            ws = get_workspace()
            active_root = get_active_data_dir()
            folders = eng.list_import_directories(active_root, custom_path=custom_path or None)
            active_import_dir = custom_path or (ws.get_import_dir() if ws else os.path.join(active_root, "import"))
            self._send_json({
                "success": True,
                "folders": folders,
                "importDir": active_import_dir,
                "workspaceRoot": active_root
            })
            return
        elif parsed.path == "/api/list-events":
            eng = get_engine()
            events = eng.list_available_events(get_active_data_dir())
            self._send_json({"success": True, "events": events})
            return
        elif parsed.path == "/api/get-event":
            params = urllib.parse.parse_qs(parsed.query)
            event_id = params.get("eventId", params.get("id", [""]))[0]
            eng = get_engine()
            result = eng.get_event_detail(get_active_data_dir(), event_id)
            self._send_json(result)
            return
        elif parsed.path in ("/api/list-existing-sites", "/api/list-existing-archives"):
            eng = get_engine()
            sites = eng.list_existing_sites(get_active_data_dir())
            self._send_json({"success": True, "sites": sites, "archives": sites})
            return
        elif parsed.path == "/api/list-talks":
            eng = get_engine()
            talks = eng.list_existing_talks(get_active_data_dir())
            self._send_json({"success": True, "talks": talks})
            return
        elif parsed.path == "/api/get-talk-detail":
            params = urllib.parse.parse_qs(parsed.query)
            slug = params.get("slug", params.get("talkSlug", [""]))[0]
            eng = get_engine()
            result = eng.get_talk_detail(get_active_data_dir(), slug)
            self._send_json(result)
            return
        elif parsed.path == "/api/scan-import":
            params = urllib.parse.parse_qs(parsed.query)
            target = params.get("target", [""])[0]
            eng = get_engine()
            result = eng.scan_import_target(get_active_data_dir(), target)
            self._send_json(result)
            return

        elif parsed.path in ("/api/check-site-exists", "/api/check-archive-exists"):
            params = urllib.parse.parse_qs(parsed.query)
            filename = params.get("filename", params.get("slug", [""]))[0]
            eng = get_engine()
            result = eng.check_site_exists(get_active_data_dir(), filename)
            self._send_json({"success": True, **result})
            return
        elif parsed.path in ("/api/get-site-detail", "/api/get-archive-detail"):
            params = urllib.parse.parse_qs(parsed.query)
            slug = params.get("slug", params.get("siteSlug", params.get("archiveSlug", [""])))[0]
            eng = get_engine()
            result = eng.get_site_detail(get_active_data_dir(), slug)
            self._send_json(result)
            return

        elif parsed.path == "/api/detect-languages" or parsed.path == "/api/detect-progress":
            params = urllib.parse.parse_qs(parsed.query)
            job_id = params.get("jobId", [""])[0]
            try:
                try:
                    import scripts.language_detector as detector
                except ModuleNotFoundError:
                    import language_detector as detector
                result = detector.get_detection_job_progress(job_id)
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Failed to get detection progress: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/publish/status" or parsed.path == "/api/publish-progress":
            params = urllib.parse.parse_qs(parsed.query)
            job_id = params.get("jobId", [""])[0]
            try:
                try:
                    import scripts.sftp_publisher as publisher
                except ModuleNotFoundError:
                    import sftp_publisher as publisher
                result = publisher.get_sync_job_progress(job_id)
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Failed to get publish status: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/publish/debug-log":
            try:
                try:
                    import scripts.sftp_publisher as publisher
                except ModuleNotFoundError:
                    import sftp_publisher as publisher
                clean_jobs = {jid: {k: v for k, v in j.items() if not k.startswith("_")} for jid, j in publisher._PUBLISH_JOBS.items()}
                self._send_json({"success": True, "jobs": clean_jobs})
            except Exception as e:
                self._send_json({"error": str(e)}, status=500)
            return

        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/workspace/set":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length) if length > 0 else b"{}"
            try:
                data = json.loads(body.decode("utf-8")) if body else {}
                ws = get_workspace()
                if not ws:
                    self._send_json({"success": False, "error": "Workspace manager unavailable"}, status=500)
                    return
                summary = ws.update(
                    workspace_root=data.get("workspace_root"),
                    import_dir=data.get("import_dir"),
                    events_dir=data.get("events_dir"),
                    sites_dir=data.get("sites_dir"),
                    talks_dir=data.get("talks_dir")
                )
                self._send_json(summary)
            except Exception as e:
                self._send_json({"success": False, "error": f"Failed to update workspace: {str(e)}"}, status=400)
            return

        elif parsed.path == "/api/workspace/browse":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length) if length > 0 else b"{}"
            try:
                data = json.loads(body.decode("utf-8")) if body else {}
                ws = get_workspace()
                if not ws:
                    self._send_json({"success": False, "error": "Workspace manager unavailable"}, status=500)
                    return
                target_type = data.get("target", "workspace")
                if target_type == "import":
                    initial = ws.get_import_dir()
                elif target_type == "events":
                    initial = ws.get_events_dir()
                elif target_type == "sites":
                    initial = ws.get_sites_dir()
                elif target_type == "talks":
                    initial = ws.get_talks_dir()
                else:
                    initial = data.get("initialDir") or ws.workspace_root

                prompt = data.get("prompt")
                if not prompt:
                    if target_type == "import":
                        prompt = "Select Import / Source Media Directory"
                    elif target_type == "events":
                        prompt = "Select Events Directory"
                    elif target_type == "sites":
                        prompt = "Select Sites Directory"
                    elif target_type == "talks":
                        prompt = "Select Talks Directory"
                    else:
                        prompt = "Select Master Workspace Directory"

                result = ws.browse_native_dialog(initial, prompt=prompt)
                self._send_json(result)
            except Exception as e:
                self._send_json({"success": False, "error": f"Failed to open native dialog: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/workspace/open-folder":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length) if length > 0 else b"{}"
            try:
                data = json.loads(body.decode("utf-8")) if body else {}
                ws = get_workspace()
                if not ws:
                    self._send_json({"success": False, "error": "Workspace manager unavailable"}, status=500)
                    return
                target_type = data.get("target", "workspace")
                custom_path = data.get("custom_path")
                result = ws.open_folder(target_type=target_type, custom_path=custom_path)
                self._send_json(result)
            except Exception as e:
                self._send_json({"success": False, "error": f"Failed to open folder: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/publish/test-connection":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                try:
                    import scripts.sftp_publisher as publisher
                except ModuleNotFoundError:
                    import sftp_publisher as publisher
                result = publisher.test_sftp_connection(
                    host=data.get("host", ""),
                    port=data.get("port", 22),
                    username=data.get("username", ""),
                    password=data.get("password", ""),
                    key_path=data.get("keyPath", ""),
                    remote_path=data.get("remotePath", ""),
                    protocol=data.get("protocol", "sftp")
                )
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Failed to test connection: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/publish/sync":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                try:
                    import scripts.sftp_publisher as publisher
                except ModuleNotFoundError:
                    import sftp_publisher as publisher
                result = publisher.start_sync_job(
                    base_dir=get_active_data_dir(),
                    archive_slug=data.get("archiveSlug", ""),
                    host=data.get("host", ""),
                    port=data.get("port", 22),
                    username=data.get("username", ""),
                    password=data.get("password", ""),
                    key_path=data.get("keyPath", ""),
                    remote_path=data.get("remotePath", ""),
                    options=data.get("options", {})
                )
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Failed to start sync: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/publish/cancel":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                job_id = data.get("jobId", "")
                try:
                    import scripts.sftp_publisher as publisher
                except ModuleNotFoundError:
                    import sftp_publisher as publisher
                result = publisher.cancel_sync_job(job_id)
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Failed to cancel sync: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/detect-languages":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                try:
                    import scripts.language_detector as detector
                except ModuleNotFoundError:
                    import language_detector as detector
                result = detector.start_batch_detection_job(get_active_data_dir(), data)
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Failed to start detection: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/cancel-detect-languages":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                job_id = data.get("jobId", "")
                try:
                    import scripts.language_detector as detector
                except ModuleNotFoundError:
                    import language_detector as detector
                result = detector.cancel_detection_job(job_id)
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Failed to cancel detection: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/auto-translate":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                text = data.get("text", "")
                src_lang = data.get("sourceLang", "en")
                target_langs = data.get("targetLangs", ["de", "en", "fr", "es"])
                eng = get_engine()
                translations = eng.auto_translate_text_multi(text, src_lang, target_langs)
                self._send_json({"success": True, "sourceLang": src_lang, "translations": translations})
            except Exception as e:
                self._send_json({"error": f"Failed to translate: {str(e)}"}, status=500)
            return

        elif parsed.path in ("/api/check-site-exists", "/api/check-archive-exists"):
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                filename = data.get("fileName", data.get("siteSlug", data.get("slug", data.get("archiveSlug", ""))))
                eng = get_engine()
                result = eng.check_site_exists(get_active_data_dir(), filename)
                self._send_json({"success": True, **result})
            except Exception as e:
                self._send_json({"error": f"Invalid payload: {str(e)}"}, status=400)
            return

        elif parsed.path in ("/api/get-site-detail", "/api/get-archive-detail"):
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                slug = data.get("slug", data.get("siteSlug", data.get("archiveSlug", "")))
                eng = get_engine()
                result = eng.get_site_detail(get_active_data_dir(), slug)
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Invalid payload: {str(e)}"}, status=400)
            return

        elif parsed.path in ("/api/save-site", "/api/save-archive"):
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                eng = get_engine()
                result = eng.save_site_data(get_active_data_dir(), data)
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Failed to save site: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/save-event":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                eng = get_engine()
                result = eng.save_event_data(get_active_data_dir(), data)
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Failed to save event: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/scan-import":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                target = data.get("target", "")
                eng = get_engine()
                result = eng.scan_import_target(get_active_data_dir(), target)
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Invalid JSON payload: {str(e)}"}, status=400)
            return

        elif parsed.path in ("/api/create-site", "/api/create-archive"):
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                action = data.get("action", "")
                if action.startswith("publish-"):
                    import importlib
                    try:
                        import scripts.sftp_publisher as publisher
                        importlib.reload(publisher)
                    except ModuleNotFoundError:
                        import sftp_publisher as publisher
                        importlib.reload(publisher)

                    if action == "publish-sync":
                        result = publisher.start_sync_job(
                            base_dir=get_active_data_dir(),
                            archive_slug=data.get("siteSlug", data.get("archiveSlug", data.get("slug", ""))),
                            host=data.get("host", ""),
                            port=data.get("port", 22),
                            username=data.get("username", ""),
                            password=data.get("password", ""),
                            key_path=data.get("keyPath", ""),
                            remote_path=data.get("remotePath", ""),
                            options=data.get("options", {})
                        )
                        self._send_json(result)
                        return
                    elif action == "publish-status":
                        result = publisher.get_sync_job_progress(data.get("jobId", ""))
                        self._send_json(result)
                        return
                    elif action == "publish-test-connection":
                        result = publisher.test_sftp_connection(
                            host=data.get("host", ""),
                            port=data.get("port"),
                            username=data.get("username", ""),
                            password=data.get("password", ""),
                            key_path=data.get("keyPath", ""),
                            remote_path=data.get("remotePath", ""),
                            protocol=data.get("protocol", "sftp")
                        )
                        self._send_json(result)
                        return
                    elif action == "publish-cancel":
                        result = publisher.cancel_sync_job(data.get("jobId", ""))
                        self._send_json(result)
                        return
                    elif action == "publish-sanity-check":
                        result = publisher.run_publish_sanity_check(
                            base_dir=get_active_data_dir(),
                            archive_slug=data.get("siteSlug", data.get("archiveSlug", data.get("slug", "")))
                        )
                        self._send_json(result)
                        return

                eng = get_engine()
                result = eng.create_standalone_site(get_active_data_dir(), data)
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Failed to process request: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/save-talk":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                eng = get_engine()
                result = eng.save_talk_data(get_active_data_dir(), data)
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Failed to save talk: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/create-talk":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                action = data.get("action", "")
                if action.startswith("publish-"):
                    import importlib
                    try:
                        import scripts.sftp_publisher as publisher
                        importlib.reload(publisher)
                    except ModuleNotFoundError:
                        import sftp_publisher as publisher
                        importlib.reload(publisher)

                    if action == "publish-sync":
                        result = publisher.start_sync_job(
                            base_dir=get_active_data_dir(),
                            archive_slug=data.get("talkSlug", data.get("slug", "")),
                            host=data.get("host", ""),
                            port=data.get("port", 22),
                            username=data.get("username", ""),
                            password=data.get("password", ""),
                            key_path=data.get("keyPath", ""),
                            remote_path=data.get("remotePath", ""),
                            options=data.get("options", {})
                        )
                        self._send_json(result)
                        return
                    elif action == "publish-status":
                        result = publisher.get_sync_job_progress(data.get("jobId", ""))
                        self._send_json(result)
                        return
                    elif action == "publish-test-connection":
                        result = publisher.test_sftp_connection(
                            host=data.get("host", ""),
                            port=data.get("port"),
                            username=data.get("username", ""),
                            password=data.get("password", ""),
                            key_path=data.get("keyPath", ""),
                            remote_path=data.get("remotePath", ""),
                            protocol=data.get("protocol", "sftp")
                        )
                        self._send_json(result)
                        return
                    elif action == "publish-cancel":
                        result = publisher.cancel_sync_job(data.get("jobId", ""))
                        self._send_json(result)
                        return
                    elif action == "publish-sanity-check":
                        result = publisher.run_publish_sanity_check(
                            base_dir=get_active_data_dir(),
                            archive_slug=data.get("talkSlug", data.get("slug", ""))
                        )
                        self._send_json(result)
                        return

                eng = get_engine()
                result = eng.create_standalone_talk(get_active_data_dir(), data)
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Failed to process talk request: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/upload-talk-media":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                eng = get_engine()
                result = eng.upload_talk_media(get_active_data_dir(), data)
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Failed to upload talk media: {str(e)}"}, status=500)
            return

        elif parsed.path == "/api/delete-talk":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            try:
                data = json.loads(body.decode("utf-8"))
                slug = data.get("slug", data.get("talkSlug", ""))
                eng = get_engine()
                result = eng.delete_talk_site(get_active_data_dir(), slug)
                self._send_json(result)
            except Exception as e:
                self._send_json({"error": f"Failed to delete talk: {str(e)}"}, status=500)
            return

        self.send_error(404, "Endpoint Not Found")

    def _send_json(self, data, status=200):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        self.end_headers()
        self.wfile.write(body)

    def send_head(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            parts = self.path.split('?')
            if not parts[0].endswith('/'):
                self.send_response(301)
                new_parts = (parts[0] + '/',) + tuple(parts[1:])
                new_url = '?'.join(new_parts)
                self.send_header("Location", new_url)
                self.end_headers()
                return None
            for index in "index.html", "index.htm":
                index_path = os.path.join(path, index)
                if os.path.exists(index_path):
                    path = index_path
                    break

        ctype = self.guess_type(path)
        try:
            f = open(path, 'rb')
        except OSError:
            self.send_error(404, "File not found")
            return None

        fs = os.fstat(f.fileno())
        total_length = fs[6]

        range_header = self.headers.get('Range')
        if range_header:
            try:
                range_match = range_header.strip().lower()
                if range_match.startswith("bytes="):
                    byte_range = range_match[6:].split('-')
                    start = int(byte_range[0]) if byte_range[0] else 0
                    end = int(byte_range[1]) if len(byte_range) > 1 and byte_range[1] else total_length - 1

                    if start >= total_length:
                        self.send_response(416, "Requested Range Not Satisfiable")
                        self.send_header("Content-Range", f"bytes */{total_length}")
                        self.end_headers()
                        f.close()
                        return None

                    end = min(end, total_length - 1)
                    content_length = end - start + 1

                    self.send_response(206, "Partial Content")
                    self.send_header("Content-Type", ctype)
                    self.send_header("Accept-Ranges", "bytes")
                    self.send_header("Content-Range", f"bytes {start}-{end}/{total_length}")
                    self.send_header("Content-Length", str(content_length))
                    self.send_header("Last-Modified", self.date_time_string(fs.st_mtime))
                    self.end_headers()

                    f.seek(start)
                    return self._RangeWrapper(f, content_length)
            except Exception as e:
                print(f"Error handling Range header: {e}")

        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(total_length))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        self.send_header("Last-Modified", self.date_time_string(fs.st_mtime))
        self.end_headers()
        return f

    class _RangeWrapper:
        def __init__(self, file_obj, length):
            self.file_obj = file_obj
            self.bytes_left = length

        def read(self, size=-1):
            if self.bytes_left <= 0:
                return b''
            if size < 0 or size > self.bytes_left:
                size = self.bytes_left
            data = self.file_obj.read(size)
            self.bytes_left -= len(data)
            return data

        def close(self):
            self.file_obj.close()


class ReusableHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def run(port=PORT):
    current_port = port
    max_attempts = 20
    httpd = None

    for attempt in range(max_attempts):
        try:
            server_address = ('', current_port)
            httpd = ReusableHTTPServer(server_address, FullServerHTTPRequestHandler)
            break
        except OSError as e:
            if "Address already in use" in str(e) or e.errno in (48, 98):
                print(f"Port {current_port} is in use, trying port {current_port + 1}...")
                current_port += 1
            else:
                raise e

    if not httpd:
        print(f"Error: Could not bind to any port between {port} and {current_port}.")
        sys.exit(1)

    print(f"\n=======================================================")
    print(f"  20×20 Suite Server Running at: http://localhost:{current_port}")
    print(f"=======================================================")
    print(f"  * 20×20 Suite Hub:         http://localhost:{current_port}/index.html")
    print(f"  * Event Manager:           http://localhost:{current_port}/eventManager.html")
    print(f"  * Site Manager:            http://localhost:{current_port}/manager.html")
    print(f"  * Legacy Archive Importer: http://localhost:{current_port}/importer.html")
    print(f"  * Live Stage Player:       http://localhost:{current_port}/eventPlayer.html")
    print(f"=======================================================\n")

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
        sys.exit(0)


if __name__ == '__main__':
    port = PORT
    if len(sys.argv) > 1:
        arg = sys.argv[1]
        if arg in ('-h', '--help'):
            print("Usage: python3 scripts/serve.py [PORT]")
            print("Default port is 8000. If occupied, auto-selects the next free port.")
            sys.exit(0)
        try:
            port = int(arg)
        except ValueError:
            print(f"Invalid port: {arg}, using default {PORT}")
    run(port)
