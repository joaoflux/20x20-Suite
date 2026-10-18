#!/usr/bin/env bash
# 20×20 Suite launcher for Arch Linux & Omarchy (Hyprland / Wayland)
set -e

# Prefer Wayland backend when in a Wayland session (standard on Omarchy / Hyprland)
if [ -n "$WAYLAND_DISPLAY" ] && [ -z "$GDK_BACKEND" ]; then
    export GDK_BACKEND="wayland,x11"
fi

APP_DIR="/opt/20x20-suite"

if [ ! -d "$APP_DIR" ]; then
    echo "Error: 20x20 Suite application directory not found at $APP_DIR" >&2
    exit 1
fi

exec "$APP_DIR/20x20-Suite" "$@"
