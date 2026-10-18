# 20×20 Suite on Arch Linux & Omarchy

This directory contains the packaging configuration for Arch Linux and Arch-based distributions such as **Omarchy** (Hyprland / Wayland).

---

## 1. Installation from Pre-built GitHub Release Package

Every release on GitHub automatically includes a native Arch package:
`20x20-suite-<version>-1-x86_64.pkg.tar.zst`

### Install directly via pacman:
```bash
sudo pacman -U https://github.com/joaoflux/20x20-Suite/releases/latest/download/20x20-suite-1.1.0-1-x86_64.pkg.tar.zst
```
*(Or download the `.pkg.tar.zst` file from the Releases page and run `sudo pacman -U 20x20-suite-*.pkg.tar.zst`)*

---

## 2. Building from Source on Arch / Omarchy

To build the package locally:
```bash
cd packaging/arch
makepkg -si
```
This builds the application and installs it via `pacman`.

---

## 3. Desktop & Launcher Integration

The package installs:
- `/usr/bin/20x20-suite`: Wrapper script with automatic Wayland / Hyprland detection.
- `/usr/share/applications/20x20-suite.desktop`: XDG desktop entry for Omarchy's app launcher (Walker, Rofi, Fuzzel).
- `/usr/share/icons/hicolor/512x512/apps/20x20-suite.png`: HiDPI application icon.

---

## 4. Omarchy / Hyprland Window Rules (Optional)

If you use Omarchy's default **Hyprland** window manager, you can customize how 20×20 Suite opens in `~/.config/hypr/hyprland.conf`:

```ini
# Floating window with default size and centered
windowrulev2 = float, class:^(20x20-Suite)$
windowrulev2 = size 1280 820, class:^(20x20-Suite)$
windowrulev2 = center, class:^(20x20-Suite)$

# Or assign to a dedicated workspace (e.g. workspace 4)
# windowrulev2 = workspace 4, class:^(20x20-Suite)$
```
Because the application sets `StartupWMClass=20x20-Suite` and registers its `GLib.prgname`, Hyprland matches `class:^(20x20-Suite)$` with 100% accuracy.
