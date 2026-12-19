#!/usr/bin/env python3
"""Prepare a photo for the wishlist: resize it, strip its EXIF data (including location)
and save it as site/images/<item-id>.jpg.

Usage:
    python3 scripts/image.py <original-photo> <item-id>

Needs Pillow (pip install pillow). For .heic photos from an iPhone: pip install pillow-heif.
"""

import sys
from pathlib import Path

from PIL import Image, ImageOps

MAX_SIDE = 900
QUALITY = 82
OUT_DIR = Path(__file__).resolve().parent.parent / "site" / "images"


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    src, item_id = Path(sys.argv[1]), sys.argv[2]
    if src.suffix.lower() in {".heic", ".heif"}:
        from pillow_heif import register_heif_opener
        register_heif_opener()

    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im)  # apply the phone's rotation before dropping EXIF
        im.thumbnail((MAX_SIDE, MAX_SIDE))
        out = OUT_DIR / f"{item_id}.jpg"
        # Save pixels only: no EXIF, so no location or phone model.
        im.convert("RGB").save(out, "JPEG", quality=QUALITY, optimize=True, progressive=True)

    print(f"{out.relative_to(OUT_DIR.parent.parent)}  {im.size[0]}x{im.size[1]}  {out.stat().st_size // 1024} KB")
    print(f'In the list JSON: "image": "images/{item_id}.jpg"')


if __name__ == "__main__":
    main()
