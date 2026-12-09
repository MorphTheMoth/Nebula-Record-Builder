#!/usr/bin/env python3
"""Download monster/enemy manual icon images to data/monsters and trim blank spaces.

Sources: https://raw.githubusercontent.com/AutumnVN/ssassets/main/export/assets/assetbundles/<dir>/<filename>.webp
Output:  data/monsters/<filename>.webp  (trimmed)

Usage:
  python3 scripts/fetch-monsters.py              # download all monster icons, trim
  python3 scripts/fetch-monsters.py --no-trim    # download only
  python3 scripts/fetch-monsters.py --force      # re-download even if file exists
"""
import argparse
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parent
SSDATA_MANUAL = SCRIPT_DIR / ".ssdata-work" / "EN" / "bin" / "MonsterManual.json"
REMOTE_MANUAL = "https://raw.githubusercontent.com/AutumnVN/StellaSoraData/main/EN/bin/MonsterManual.json"
OUT_DIR = ROOT / "data" / "monsters"
BASE_ASSETS = "https://raw.githubusercontent.com/AutumnVN/ssassets/main/"

DEFAULT_THRESHOLD = 10


def download(url, dest: Path, timeout=30):
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": "nebula-fetch-monsters/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = resp.read()
        dest.write_bytes(data)
        return len(data)


def trim_image(path: Path, threshold=DEFAULT_THRESHOLD, verbose=False):
    """Crop near-transparent borders (alpha <= threshold)."""
    try:
        from PIL import Image
    except ImportError:
        print("Pillow not installed: pip install Pillow", file=sys.stderr)
        return None

    try:
        im = Image.open(path).convert("RGBA")
    except Exception as exc:
        print(f"  trim failed {path.name}: {exc}", file=sys.stderr)
        return None

    w, h = im.size
    alpha = im.split()[3]
    mask = alpha.point(lambda p: 255 if p > threshold else 0)
    bbox = mask.getbbox()

    if not bbox:
        return (w, h, w, h, False)

    left, upper, right, lower = bbox
    new_w, new_h = right - left, lower - upper
    if left == 0 and upper == 0 and right == w and lower == h:
        return (w, h, w, h, False)
    if new_w < 10 or new_h < 10:
        return (w, h, w, h, False)

    trimmed = im.crop(bbox)
    try:
        trimmed.save(path, "WEBP", quality=90, method=4)
    except Exception:
        trimmed.save(path, "PNG")

    if verbose:
        print(f"  {path.name}: {w}x{h} -> {new_w}x{new_h} (trimmed)")
    return (w, h, new_w, new_h, True)


def load_monster_icons():
    if SSDATA_MANUAL.exists():
        data = json.loads(SSDATA_MANUAL.read_text(encoding="utf-8"))
    else:
        req = urllib.request.Request(REMOTE_MANUAL, headers={"User-Agent": "nebula-fetch-monsters/1.0"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))

    icons = {}
    for entry in data.values():
        icon_path = entry.get("Icon")
        if not icon_path or not isinstance(icon_path, str):
            continue
        parts = [p for p in icon_path.strip("/").split("/") if p]
        if not parts:
            continue
        filename = parts.pop()
        if filename in icons:
            continue
        dir_part = "/".join(p.lower() for p in parts)
        rel = f"export/assets/assetbundles/{dir_part + '/' if dir_part else ''}{filename}.webp"
        icons[filename] = BASE_ASSETS + rel
    return sorted(icons.items())


def main():
    ap = argparse.ArgumentParser(description="Download and trim monster icon images")
    ap.add_argument("--no-trim", action="store_true", help="skip trimming step")
    ap.add_argument("--threshold", type=int, default=DEFAULT_THRESHOLD, help="alpha threshold for trim (0-255, default 10)")
    ap.add_argument("--force", action="store_true", help="re-download even if file exists")
    ap.add_argument("--verbose", action="store_true")
    args = ap.parse_args()

    icons = load_monster_icons()
    print(f"Monster icons: {len(icons)} | threshold={args.threshold} | out={OUT_DIR}")
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    downloaded = 0
    trimmed = 0
    failed = 0

    for filename, url in icons:
        dest = OUT_DIR / f"{filename}.webp"
        if dest.exists() and not args.force:
            continue
        try:
            download(url, dest)
            downloaded += 1
        except urllib.error.HTTPError as e:
            if args.verbose:
                print(f"  HTTP {e.code} for {filename}")
            failed += 1
            continue
        except Exception as e:
            if args.verbose:
                print(f"  error {filename}: {e}")
            failed += 1
            continue

        if not args.no_trim:
            res = trim_image(dest, threshold=args.threshold, verbose=args.verbose)
            if res and res[4]:
                trimmed += 1

    print(f"Done. downloaded={downloaded}, trimmed={trimmed}, failed={failed}")


if __name__ == "__main__":
    main()
