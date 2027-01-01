#!/usr/bin/env python3
"""
20×20 Suite — Workspace & Content Directory Configuration Manager.
Strictly separates application code and templates from user data.
Manages persistent configuration for:
  - workspace_root: Default master directory for all content.
  - import_dir: Location of incoming presentation folders to import.
  - events_dir: Location of multi-talk event folders.
  - sites_dir: Location of standalone compiled catalog sites.
  - talks_dir: Location of single-talk micro-sites.
"""

import os
import sys
import json
import subprocess
import threading

# Base directory of the application assets (read-only when frozen in PyInstaller)
APP_DIR = getattr(sys, '_MEIPASS', os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Global reference to active pywebview window for native dialogs
_WEBVIEW_WINDOW = None
_WINDOW_LOCK = threading.Lock()
_DIALOG_LOCK = threading.Lock()


def _is_single_site_dir(path):
    """Returns True if `path` itself is a single compiled site folder (contains data/archive.json)."""
    return bool(path and os.path.isdir(path) and os.path.isfile(os.path.join(path, "data", "archive.json")))


def _dir_directly_contains_sites(path):
    """Returns True if `path` directly contains compiled site subfolders (<slug>/data/archive.json)."""
    if not path or not os.path.isdir(path):
        return False
    try:
        for item in os.listdir(path):
            item_path = os.path.join(path, item)
            if os.path.isdir(item_path) and os.path.isfile(os.path.join(item_path, "data", "archive.json")):
                return True
    except Exception:
        pass
    return False


def set_webview_window(window):
    """Stores the active pywebview window instance for native folder dialogs."""
    global _WEBVIEW_WINDOW
    with _WINDOW_LOCK:
        _WEBVIEW_WINDOW = window


def get_webview_window():
    """Returns the active pywebview window instance if running in desktop mode."""
    with _WINDOW_LOCK:
        return _WEBVIEW_WINDOW


def get_settings_file_path():
    """Determines the standard OS path for persistent user settings."""
    custom = os.environ.get("SUITE_20X20_CONFIG_FILE")
    if custom:
        return os.path.abspath(custom)

    if sys.platform == "darwin":
        base = os.path.expanduser("~/Library/Application Support/20x20-Suite")
    elif sys.platform.startswith("win"):
        appdata = os.environ.get("APPDATA", os.path.expanduser("~"))
        base = os.path.join(appdata, "20x20-Suite")
    else:
        config_home = os.environ.get("XDG_CONFIG_HOME", os.path.expanduser("~/.config"))
        base = os.path.join(config_home, "20x20-suite")

    os.makedirs(base, exist_ok=True)
    return os.path.join(base, "settings.json")


def get_webview_storage_dir():
    """Returns a persistent writable directory for WebView localStorage and IndexedDB."""
    settings_dir = os.path.dirname(get_settings_file_path())
    storage_dir = os.path.join(settings_dir, "webview_storage")
    os.makedirs(storage_dir, exist_ok=True)
    return storage_dir


def get_default_workspace_root():
    """Determines the sensible default workspace root directory."""
    # 1. Environment variable override
    env_root = os.environ.get("SUITE_20X20_WORKSPACE") or os.environ.get("SUITE_20X20_DATA_DIR")
    if env_root and os.path.isdir(env_root):
        return os.path.abspath(env_root)

    # 2. Frozen desktop app: default to ~/Documents/20x20-Suite
    if getattr(sys, "frozen", False):
        user_dir = os.path.expanduser("~/Documents/20x20-Suite")
        return os.path.abspath(user_dir)

    # 3. Development / repo mode: if current repo contains events/ or sites/, use repo root
    repo_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    if os.path.exists(os.path.join(repo_root, "sites")) or os.path.exists(os.path.join(repo_root, "events")):
        return repo_root

    user_dir = os.path.expanduser("~/Documents/20x20-Suite")
    return os.path.abspath(user_dir)


class WorkspaceConfig:
    """Manages active content paths and persistent configuration."""

    def __init__(self, config_path=None):
        self.config_path = config_path or get_settings_file_path()
        self._lock = threading.Lock()
        self.workspace_root = get_default_workspace_root()
        self.custom_import_dir = None
        self.custom_events_dir = None
        self.custom_sites_dir = None
        self.custom_talks_dir = None
        self.load()

    def load(self):
        """Loads configuration from persistent JSON file and environment."""
        with self._lock:
            if os.path.isfile(self.config_path):
                try:
                    with open(self.config_path, "r", encoding="utf-8") as f:
                        data = json.load(f)
                    ws_root = data.get("workspace_root")
                    if ws_root and os.path.isdir(ws_root):
                        self.workspace_root = os.path.abspath(ws_root)
                    self.custom_import_dir = data.get("import_dir")
                    self.custom_events_dir = data.get("events_dir")
                    self.custom_sites_dir = data.get("sites_dir")
                    self.custom_talks_dir = data.get("talks_dir")
                except Exception as e:
                    print(f"Warning: Failed to load workspace settings from {self.config_path}: {e}")

            # Environment variable overrides
            if os.environ.get("SUITE_20X20_WORKSPACE"):
                self.workspace_root = os.path.abspath(os.environ["SUITE_20X20_WORKSPACE"])
            if os.environ.get("SUITE_20X20_IMPORT_DIR"):
                self.custom_import_dir = os.path.abspath(os.environ["SUITE_20X20_IMPORT_DIR"])
            if os.environ.get("SUITE_20X20_EVENTS_DIR"):
                self.custom_events_dir = os.path.abspath(os.environ["SUITE_20X20_EVENTS_DIR"])
            if os.environ.get("SUITE_20X20_SITES_DIR"):
                self.custom_sites_dir = os.path.abspath(os.environ["SUITE_20X20_SITES_DIR"])
            if os.environ.get("SUITE_20X20_TALKS_DIR"):
                self.custom_talks_dir = os.path.abspath(os.environ["SUITE_20X20_TALKS_DIR"])

            # Ensure all active directories exist
            self.ensure_directories()

    def save(self):
        """Saves current configuration to persistent JSON file."""
        with self._lock:
            data = {
                "workspace_root": self.workspace_root,
                "import_dir": self.custom_import_dir,
                "events_dir": self.custom_events_dir,
                "sites_dir": self.custom_sites_dir,
                "talks_dir": self.custom_talks_dir,
            }
            try:
                os.makedirs(os.path.dirname(self.config_path), exist_ok=True)
                with open(self.config_path, "w", encoding="utf-8") as f:
                    json.dump(data, f, indent=2)
                return True
            except Exception as e:
                print(f"Error saving workspace settings to {self.config_path}: {e}")
                return False

    def update(self, workspace_root=None, import_dir=None, events_dir=None, sites_dir=None, talks_dir=None):
        """Updates workspace paths and saves changes."""
        notice = None

        def _clean_override(path):
            if path is None:
                return None
            s = path.strip() if isinstance(path, str) else ""
            if not s:
                return None
            p = os.path.abspath(os.path.expanduser(s))
            os.makedirs(p, exist_ok=True)
            return p

        has_explicit_sites = isinstance(sites_dir, str) and bool(sites_dir.strip())

        if workspace_root:
            clean_root = os.path.abspath(os.path.expanduser(workspace_root.strip()))
            if not has_explicit_sites and _is_single_site_dir(clean_root):
                # User picked a single site directory as Master Workspace -> map its parent as Sites Directory
                parent_sites = os.path.dirname(clean_root)
                self.custom_sites_dir = parent_sites
                sites_dir = None  # prevent blank sites_dir from clearing the auto-detected override
                notice = f"Detected a single site folder — automatically set Sites Directory to {parent_sites}."
            elif (
                not has_explicit_sites
                and _dir_directly_contains_sites(clean_root)
                and not _dir_directly_contains_sites(os.path.join(clean_root, "sites"))
            ):
                # User picked a sites/ collection folder as Master Workspace -> map directly as Sites Directory
                # without creating empty sites/, events/, talks/, import/ subfolders inside it
                self.custom_sites_dir = clean_root
                sites_dir = None  # prevent blank sites_dir from clearing the auto-detected override
                notice = f"Detected compiled sites directly inside {clean_root} — automatically set as Sites Directory."
            else:
                os.makedirs(clean_root, exist_ok=True)
                self.workspace_root = clean_root

        if import_dir is not None:
            self.custom_import_dir = _clean_override(import_dir)
        if events_dir is not None:
            self.custom_events_dir = _clean_override(events_dir)
        if sites_dir is not None:
            cleaned_sites = _clean_override(sites_dir)
            if cleaned_sites and _is_single_site_dir(cleaned_sites):
                parent_sites = os.path.dirname(cleaned_sites)
                self.custom_sites_dir = parent_sites
                notice = f"Detected a single site folder — automatically set Sites Directory to {parent_sites}."
            else:
                self.custom_sites_dir = cleaned_sites
        if talks_dir is not None:
            self.custom_talks_dir = _clean_override(talks_dir)

        self.ensure_directories()
        self.save()
        summary = self.get_summary()
        if notice:
            summary["notice"] = notice
        return summary

    def get_import_dir(self):
        return self.custom_import_dir or os.path.join(self.workspace_root, "import")

    def get_events_dir(self):
        return self.custom_events_dir or os.path.join(self.workspace_root, "events")

    def get_sites_dir(self):
        p = self.custom_sites_dir or os.path.join(self.workspace_root, "sites")
        # Backwards compatibility: if sites/ doesn't exist but archives/ does in workspace_root
        if not os.path.exists(p) and not self.custom_sites_dir:
            legacy = os.path.join(self.workspace_root, "archives")
            if os.path.exists(legacy):
                return legacy
        return p

    def get_talks_dir(self):
        return self.custom_talks_dir or os.path.join(self.workspace_root, "talks")

    def ensure_directories(self):
        """Ensures all 4 content directories exist on disk."""
        for d in (self.get_import_dir(), self.get_events_dir(), self.get_sites_dir(), self.get_talks_dir()):
            try:
                os.makedirs(d, exist_ok=True)
            except Exception as e:
                print(f"Warning: Could not create content directory {d}: {e}")

    def get_summary(self):
        """Returns structured dictionary of active paths and detected content stats."""
        import_dir = self.get_import_dir()
        events_dir = self.get_events_dir()
        sites_dir = self.get_sites_dir()
        talks_dir = self.get_talks_dir()

        # Count detected items in each folder
        def _count_dirs(path, exclude=(".git", "__pycache__")):
            if not os.path.isdir(path):
                return 0
            try:
                return sum(1 for item in os.listdir(path) if os.path.isdir(os.path.join(path, item)) and item not in exclude)
            except Exception:
                return 0

        # Also check archives if sites_dir is empty
        sites_count = _count_dirs(sites_dir)
        if sites_count == 0 and os.path.isdir(os.path.join(self.workspace_root, "archives")):
            sites_count = _count_dirs(os.path.join(self.workspace_root, "archives"))

        events_count = _count_dirs(events_dir)
        talks_count = _count_dirs(talks_dir)
        import_count = _count_dirs(import_dir)

        is_desktop = get_webview_window() is not None

        return {
            "success": True,
            "workspace_root": self.workspace_root,
            "workspace_name": os.path.basename(self.workspace_root) or self.workspace_root,
            "import_dir": import_dir,
            "events_dir": events_dir,
            "sites_dir": sites_dir,
            "talks_dir": talks_dir,
            "overrides": {
                "import_dir": self.custom_import_dir,
                "events_dir": self.custom_events_dir,
                "sites_dir": self.custom_sites_dir,
                "talks_dir": self.custom_talks_dir,
            },
            "stats": {
                "sites_count": sites_count,
                "events_count": events_count,
                "talks_count": talks_count,
                "import_count": import_count,
            },
            "is_desktop": is_desktop,
            "config_path": self.config_path,
        }

    def open_folder(self, target_type="workspace", custom_path=None):
        """Opens the specified directory in the native OS file explorer."""
        if custom_path and os.path.exists(custom_path):
            path = os.path.abspath(custom_path)
        elif target_type == "import":
            path = self.get_import_dir()
        elif target_type == "events":
            path = self.get_events_dir()
        elif target_type == "sites":
            path = self.get_sites_dir()
        elif target_type == "talks":
            path = self.get_talks_dir()
        else:
            path = self.workspace_root

        if not os.path.exists(path):
            os.makedirs(path, exist_ok=True)

        try:
            if sys.platform == "darwin":
                subprocess.run(["open", path], check=False)
            elif sys.platform.startswith("win"):
                os.startfile(path)
            else:
                subprocess.run(["xdg-open", path], check=False)
            return {"success": True, "opened_path": path}
        except Exception as e:
            return {"success": False, "error": f"Failed to open folder: {str(e)}", "path": path}

    def _browse_linux_portal_dialog(self, start_dir, dialog_title, is_desktop=False):
        """
        Opens a Linux folder chooser that works reliably under Wayland/Hyprland (Omarchy)
        without spawning hidden GTK3 modal dialogs that lock the main window.
        Order: zenity -> kdialog -> Gtk.FileChooserNative (xdg-desktop-portal on GTK main loop).
        """
        # 1. Subprocess portal dialogs (never block or freeze pywebview's GTK main loop)
        try:
            if subprocess.run(["which", "zenity"], capture_output=True).returncode == 0:
                res = subprocess.run(
                    ["zenity", "--file-selection", "--directory", f"--title={dialog_title}", f"--filename={start_dir}/"],
                    capture_output=True, text=True, timeout=180, check=False
                )
                out = res.stdout.strip()
                if res.returncode == 0 and out and os.path.isdir(out):
                    return {"success": True, "selected_path": os.path.abspath(out), "is_desktop": is_desktop}
                elif res.returncode == 1:
                    return {"success": False, "cancelled": True, "is_desktop": is_desktop}
            elif subprocess.run(["which", "kdialog"], capture_output=True).returncode == 0:
                res = subprocess.run(
                    ["kdialog", "--getexistingdirectory", start_dir, "--title", dialog_title],
                    capture_output=True, text=True, timeout=180, check=False
                )
                out = res.stdout.strip()
                if res.returncode == 0 and out and os.path.isdir(out):
                    return {"success": True, "selected_path": os.path.abspath(out), "is_desktop": is_desktop}
                elif res.returncode == 1:
                    return {"success": False, "cancelled": True, "is_desktop": is_desktop}
        except subprocess.TimeoutExpired:
            return {"success": False, "cancelled": True, "is_desktop": is_desktop, "error": "Dialog timed out"}
        except Exception as e:
            print(f"Linux subprocess folder dialog failed: {e}")

        # 2. Gtk.FileChooserNative via GLib.idle_add (delegates to xdg-desktop-portal on Wayland/Hyprland)
        if is_desktop:
            try:
                import gi
                gi.require_version("Gtk", "3.0")
                from gi.repository import Gtk, GLib

                done = threading.Event()
                holder = {"path": None, "cancelled": False, "error": None, "dialog": None}

                def _open_native():
                    try:
                        parent = None
                        toplevels = Gtk.Window.list_toplevels()
                        for w in toplevels:
                            if w.get_visible():
                                parent = w
                                break
                        if parent:
                            try:
                                parent.present()
                            except Exception:
                                pass

                        dialog = Gtk.FileChooserNative.new(
                            dialog_title,
                            parent,
                            Gtk.FileChooserAction.SELECT_FOLDER,
                            "Select",
                            "Cancel",
                        )
                        dialog.set_modal(True)
                        if os.path.isdir(start_dir):
                            dialog.set_current_folder(start_dir)
                        holder["dialog"] = dialog

                        def _on_response(dlg, response_id):
                            try:
                                if response_id == Gtk.ResponseType.ACCEPT:
                                    chosen = dlg.get_filename()
                                    if chosen and os.path.isdir(chosen):
                                        holder["path"] = os.path.abspath(chosen)
                                else:
                                    holder["cancelled"] = True
                            finally:
                                try:
                                    dlg.destroy()
                                except Exception:
                                    pass
                                done.set()

                        dialog.connect("response", _on_response)
                        dialog.show()
                    except Exception as err:
                        holder["error"] = str(err)
                        done.set()
                    return False

                GLib.idle_add(_open_native)
                finished = done.wait(timeout=180)
                if not finished:
                    # Cleanly close timed-out dialog on GTK main thread so the window never stays locked
                    def _cleanup():
                        dlg = holder.get("dialog")
                        if dlg:
                            try:
                                dlg.hide()
                                dlg.destroy()
                            except Exception:
                                pass
                        return False
                    GLib.idle_add(_cleanup)
                    return {"success": False, "cancelled": True, "is_desktop": True, "error": "Dialog timed out"}

                if holder["path"]:
                    return {"success": True, "selected_path": holder["path"], "is_desktop": True}
                if holder["cancelled"]:
                    return {"success": False, "cancelled": True, "is_desktop": True}
            except Exception as e:
                print(f"Gtk.FileChooserNative dialog failed: {e}")

        return None

    def browse_native_dialog(self, initial_dir=None, prompt=None):
        """Triggers native OS folder dialog via pywebview if available, or OS fallback (osascript, PowerShell, portal/zenity)."""
        if not _DIALOG_LOCK.acquire(blocking=False):
            return {
                "success": False,
                "busy": True,
                "is_desktop": get_webview_window() is not None,
                "error": "A folder dialog is already open. Check behind the window or enter the path manually."
            }

        try:
            start_dir = initial_dir or self.workspace_root
            if not os.path.isdir(start_dir):
                start_dir = os.path.expanduser("~")

            dialog_title = prompt or "Select 20×20 Suite Content Directory"
            window = get_webview_window()
            is_desktop = window is not None

            # On Linux (especially Wayland / Hyprland / Omarchy), prefer portal-backed dialogs
            # over pywebview's raw Gtk.FileChooserDialog which can spawn hidden and lock input.
            if sys.platform.startswith("linux"):
                linux_res = self._browse_linux_portal_dialog(start_dir, dialog_title, is_desktop=is_desktop)
                if linux_res is not None:
                    return linux_res

            # 1. Desktop mode (pywebview window: macOS Cocoa, Windows WinForms, or Linux fallback)
            if window:
                try:
                    import webview
                    selected = window.create_file_dialog(
                        dialog_type=webview.FOLDER_DIALOG,
                        directory=start_dir,
                        allow_multiple=False
                    )
                    if selected:
                        if isinstance(selected, (list, tuple)) and len(selected) > 0:
                            chosen = selected[0]
                        elif isinstance(selected, str):
                            chosen = selected
                        else:
                            chosen = None
                        if chosen and os.path.isdir(chosen):
                            return {"success": True, "selected_path": os.path.abspath(chosen), "is_desktop": True}
                    return {"success": False, "cancelled": True, "is_desktop": True}
                except Exception as e:
                    print(f"pywebview folder dialog error: {e}")

            # 2. Local OS native folder dialog fallback (when running in web browser against local server)
            try:
                if sys.platform == "darwin":
                    # macOS osascript folder chooser
                    safe_start = start_dir.replace('"', '\\"')
                    safe_title = dialog_title.replace('"', '\\"')
                    script = f'''
                    try
                        set defLoc to POSIX file "{safe_start}"
                        set chosen to POSIX path of (choose folder with prompt "{safe_title}" default location defLoc)
                        return chosen
                    on error number -128
                        return "__CANCELLED__"
                    end try
                    '''
                    res = subprocess.run(["osascript", "-e", script], capture_output=True, text=True, timeout=180, check=False)
                    out = res.stdout.strip()
                    if out == "__CANCELLED__":
                        return {"success": False, "cancelled": True, "is_desktop": False}
                    elif out and os.path.isdir(out):
                        return {"success": True, "selected_path": os.path.abspath(out), "is_desktop": False}
                elif sys.platform.startswith("win"):
                    # Windows PowerShell FolderBrowserDialog
                    safe_title = dialog_title.replace("'", "''")
                    safe_start = start_dir.replace("'", "''")
                    ps_script = f"""
                    [System.Reflection.Assembly]::LoadWithPartialName('System.Windows.Forms') | Out-Null
                    $f = New-Object System.Windows.Forms.FolderBrowserDialog
                    $f.SelectedPath = '{safe_start}'
                    $f.Description = '{safe_title}'
                    if ($f.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {{
                        Write-Output $f.SelectedPath
                    }} else {{
                        Write-Output '__CANCELLED__'
                    }}
                    """
                    res = subprocess.run(["powershell", "-NoProfile", "-Command", ps_script], capture_output=True, text=True, timeout=180, check=False)
                    out = res.stdout.strip()
                    if out == "__CANCELLED__":
                        return {"success": False, "cancelled": True, "is_desktop": False}
                    elif out and os.path.isdir(out):
                        return {"success": True, "selected_path": os.path.abspath(out), "is_desktop": False}
            except subprocess.TimeoutExpired:
                return {"success": False, "cancelled": True, "is_desktop": False, "error": "Dialog timed out"}
            except Exception as e:
                print(f"Native OS dialog fallback failed: {e}")

            # 3. Tkinter fallback if available
            try:
                import tkinter as tk
                from tkinter import filedialog
                root = tk.Tk()
                root.withdraw()
                root.attributes("-topmost", True)
                chosen = filedialog.askdirectory(initialdir=start_dir, title=dialog_title)
                root.destroy()
                if chosen and os.path.isdir(chosen):
                    return {"success": True, "selected_path": os.path.abspath(chosen), "is_desktop": False}
                elif chosen == "":
                    return {"success": False, "cancelled": True, "is_desktop": False}
            except Exception:
                pass

            return {
                "success": False,
                "is_desktop": is_desktop,
                "requires_prompt": True,
                "error": "No native GUI dialog available; enter path manually.",
                "current_dir": start_dir
            }
        finally:
            _DIALOG_LOCK.release()


# Global singleton instance
_WORKSPACE_INSTANCE = None
_INSTANCE_LOCK = threading.Lock()


def get_workspace():
    """Returns the global WorkspaceConfig singleton instance."""
    global _WORKSPACE_INSTANCE
    with _INSTANCE_LOCK:
        if _WORKSPACE_INSTANCE is None:
            _WORKSPACE_INSTANCE = WorkspaceConfig()
        return _WORKSPACE_INSTANCE
