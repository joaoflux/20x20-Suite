#!/usr/bin/env python3
"""
20×20 Suite — Native Desktop Application Launcher.
Wraps the local HTTP server, API endpoints, and web applications in a native OS window
(macOS WebKit, Windows Edge WebView2, Linux WebKitGTK) via pywebview.
"""

import os
import sys
import time
import socket
import threading
import urllib.request
import webbrowser

# Determine base application directory (supports running in PyInstaller frozen bundle)
if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
    BASE_DIR = sys._MEIPASS
else:
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))

SCRIPTS_DIR = os.path.join(BASE_DIR, "scripts")

if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

import scripts.serve as serve


def find_free_port(start_port=8000, max_attempts=50):
    """Finds an available TCP port on localhost."""
    for port in range(start_port, start_port + max_attempts):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    return start_port


def wait_for_server(url, timeout=10.0):
    """Polls the local server until it responds to HTTP requests."""
    start = time.time()
    while time.time() - start < timeout:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "20x20-Suite-Launcher"})
            with urllib.request.urlopen(req, timeout=1.0) as resp:
                if resp.status == 200:
                    return True
        except Exception:
            time.sleep(0.1)
    return False


def start_server_thread(port):
    """Starts the HTTP server on a background daemon thread."""
    server_address = ("127.0.0.1", port)
    httpd = serve.ReusableHTTPServer(server_address, serve.FullServerHTTPRequestHandler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, thread


def main():
    # Check for CLI workspace argument
    if "--workspace" in sys.argv:
        try:
            idx = sys.argv.index("--workspace")
            if idx + 1 < len(sys.argv):
                ws_path = sys.argv[idx + 1]
                try:
                    import scripts.workspace_config as ws_cfg
                    ws_cfg.get_workspace().update(workspace_root=ws_path)
                    print(f"Workspace root set via CLI to: {ws_path}")
                except Exception as e:
                    print(f"Warning: Failed to set workspace CLI arg: {e}")
        except Exception:
            pass

    port = find_free_port(8000)
    server_url = f"http://127.0.0.1:{port}/index.html"

    # Start local server
    httpd, server_thread = start_server_thread(port)

    # Ensure server is active before opening window
    if not wait_for_server(server_url):
        print(f"Warning: Server at {server_url} did not respond within timeout, opening anyway.")

    print(f"20×20 Suite running at: {server_url}")

    # Check for CLI flags: --server-only or --browser
    if "--server-only" in sys.argv:
        print("Running in server-only mode. Press Ctrl+C to terminate.")
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            httpd.shutdown()
            sys.exit(0)

    if "--browser" in sys.argv:
        webbrowser.open(server_url)
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            httpd.shutdown()
            sys.exit(0)

    # Launch native desktop window via pywebview
    try:
        # Configure Linux application ID and Wayland compatibility
        if sys.platform.startswith("linux"):
            if "WAYLAND_DISPLAY" in os.environ and "GDK_BACKEND" not in os.environ:
                os.environ["GDK_BACKEND"] = "wayland,x11"
            try:
                from gi.repository import GLib
                GLib.set_prgname("20x20-Suite")
                GLib.set_application_name("20×20 Suite")
            except Exception:
                pass

        import webview

        def on_closed():
            try:
                import scripts.workspace_config as ws_cfg
                ws_cfg.set_webview_window(None)
            except Exception:
                pass
            try:
                httpd.shutdown()
            except Exception:
                pass

        # Create window
        window = webview.create_window(
            title="20×20 Suite",
            url=server_url,
            width=1280,
            height=820,
            min_size=(960, 640),
            text_select=True,
            confirm_close=False
        )
        try:
            import scripts.workspace_config as ws_cfg
            ws_cfg.set_webview_window(window)
        except Exception:
            pass

        window.events.closed += on_closed

        # Use persistent WebView storage so localStorage works reliably on WebKitGTK (Linux), macOS, and Windows
        storage_path = None
        try:
            import scripts.workspace_config as ws_cfg
            storage_path = ws_cfg.get_webview_storage_dir()
        except Exception:
            pass

        start_kwargs = {
            "debug": ("--debug" in sys.argv),
            "private_mode": False,
        }
        if storage_path:
            start_kwargs["storage_path"] = storage_path

        # Start GUI loop (WebKit on macOS, Edge Chromium on Windows, WebKitGTK on Linux)
        try:
            webview.start(**start_kwargs)
        except TypeError:
            webview.start(debug=("--debug" in sys.argv))

    except ImportError:
        print("Note: 'pywebview' is not installed in this environment. Falling back to default web browser.")
        webbrowser.open(server_url)
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            httpd.shutdown()
            sys.exit(0)


if __name__ == "__main__":
    main()
