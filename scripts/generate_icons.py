#!/usr/bin/env python3
"""
Generate multi-platform application icons for 20×20 Suite:
- assets/icon.png (512x512)
- assets/icon.ico (Windows multi-resolution ICO)
- assets/icon.icns (macOS ICNS bundle via iconutil)
"""

import os
import sys
import subprocess
import shutil
from PIL import Image, ImageDraw, ImageFont, ImageFilter

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(BASE_DIR, "assets")
os.makedirs(ASSETS_DIR, exist_ok=True)

SIZE = 1024

def create_master_icon():
    # Create 1024x1024 master image with transparent background
    img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Rounded Squircle dimensions (Apple HIG style)
    margin = 48
    box = (margin, margin, SIZE - margin, SIZE - margin)
    radius = 210

    # Draw soft shadow behind squircle
    shadow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    s_draw = ImageDraw.Draw(shadow)
    s_draw.rounded_rectangle((margin, margin + 20, SIZE - margin, SIZE - margin + 20), radius=radius, fill=(0, 0, 0, 90))
    shadow = shadow.filter(ImageFilter.GaussianBlur(28))
    img.alpha_composite(shadow)

    # Draw gradient background for the icon plate
    # Rich deep crimson/ruby gradient: #e63946 -> #b91c1c
    plate = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    p_draw = ImageDraw.Draw(plate)
    p_draw.rounded_rectangle(box, radius=radius, fill=(230, 57, 70, 255))

    # Add gradient overlay
    for y in range(margin, SIZE - margin):
        ratio = (y - margin) / (SIZE - 2 * margin)
        # Gradient from bright red (235, 60, 75) down to deep crimson (160, 20, 35)
        r = int(235 * (1 - ratio) + 160 * ratio)
        g = int(60 * (1 - ratio) + 20 * ratio)
        b = int(75 * (1 - ratio) + 35 * ratio)
        p_draw.line([(margin, y), (SIZE - margin, y)], fill=(r, g, b, 255))

    # Re-mask to rounded rectangle
    mask = Image.new("L", (SIZE, SIZE), 0)
    m_draw = ImageDraw.Draw(mask)
    m_draw.rounded_rectangle(box, radius=radius, fill=255)
    plate.putalpha(mask)

    # Subtle inner border/highlight
    p_draw = ImageDraw.Draw(plate)
    p_draw.rounded_rectangle(box, radius=radius, outline=(255, 255, 255, 60), width=4)

    img.alpha_composite(plate)

    # Draw the "20×20" badge inside
    # Find system font or fallback
    font_paths = [
        "/System/Library/Fonts/SFPro-Heavy.otf",
        "/System/Library/Fonts/SFPro-Bold.otf",
        "/System/Library/Fonts/SFCompact-Bold.otf",
        "/Library/Fonts/Arial Bold.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
    ]
    font = None
    for fp in font_paths:
        if os.path.exists(fp):
            try:
                font = ImageFont.truetype(fp, 260)
                break
            except Exception:
                continue

    if not font:
        font = ImageFont.load_default()

    text = "20×20"
    t_draw = ImageDraw.Draw(img)
    bbox = t_draw.textbbox((0, 0), text, font=font)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]

    text_x = (SIZE - text_w) // 2
    text_y = (SIZE - text_h) // 2 - 25

    # Text shadow
    t_draw.text((text_x, text_y + 8), text, font=font, fill=(0, 0, 0, 70))
    # Text main
    t_draw.text((text_x, text_y), text, font=font, fill=(255, 255, 255, 255))

    # Subtle sub-label: "SUITE"
    sub_font = None
    for fp in font_paths:
        if os.path.exists(fp):
            try:
                sub_font = ImageFont.truetype(fp, 68)
                break
            except Exception:
                continue

    if sub_font:
        sub_text = "S U I T E"
        sbox = t_draw.textbbox((0, 0), sub_text, font=sub_font)
        sub_w = sbox[2] - sbox[0]
        sub_x = (SIZE - sub_w) // 2
        sub_y = text_y + text_h + 35
        t_draw.text((sub_x, sub_y + 3), sub_text, font=sub_font, fill=(0, 0, 0, 60))
        t_draw.text((sub_x, sub_y), sub_text, font=sub_font, fill=(255, 255, 255, 220))

    return img


def generate_all_icons():
    master = create_master_icon()

    # 1. assets/icon.png (512x512)
    png_path = os.path.join(ASSETS_DIR, "icon.png")
    master_512 = master.resize((512, 512), Image.Resampling.LANCZOS)
    master_512.save(png_path, format="PNG")
    print(f"Saved: {png_path}")

    # Also root icon for linux desktop shortcuts
    master_512.save(os.path.join(BASE_DIR, "icon.png"), format="PNG")

    # 2. assets/icon.ico (Windows multi-resolution)
    ico_path = os.path.join(ASSETS_DIR, "icon.ico")
    sizes = [(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)]
    master.save(ico_path, format="ICO", sizes=sizes)
    print(f"Saved: {ico_path}")

    # 3. assets/icon.icns (macOS ICNS bundle)
    icns_path = os.path.join(ASSETS_DIR, "icon.icns")
    if sys.platform == "darwin" and shutil.which("iconutil"):
        iconset_dir = os.path.join(ASSETS_DIR, "icon.iconset")
        os.makedirs(iconset_dir, exist_ok=True)
        specs = [
            (16, "icon_16x16.png"),
            (32, "icon_16x16@2x.png"),
            (32, "icon_32x32.png"),
            (64, "icon_32x32@2x.png"),
            (128, "icon_128x128.png"),
            (256, "icon_128x128@2x.png"),
            (256, "icon_256x256.png"),
            (512, "icon_256x256@2x.png"),
            (512, "icon_512x512.png"),
            (1024, "icon_512x512@2x.png"),
        ]
        for sz, fname in specs:
            resized = master.resize((sz, sz), Image.Resampling.LANCZOS)
            resized.save(os.path.join(iconset_dir, fname), "PNG")

        cmd = ["iconutil", "-c", "icns", iconset_dir, "-o", icns_path]
        subprocess.run(cmd, check=True)
        shutil.rmtree(iconset_dir)
        print(f"Saved: {icns_path}")
    else:
        # Fallback to direct pillow ICNS or copy
        try:
            master.save(icns_path, format="ICNS")
            print(f"Saved via Pillow: {icns_path}")
        except Exception as e:
            print(f"Note: ICNS generation skipped: {e}")


if __name__ == "__main__":
    generate_all_icons()
