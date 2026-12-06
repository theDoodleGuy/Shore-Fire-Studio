#!/usr/bin/env python3
"""Make fast WebP copies of the Work reel screenshots.

Run after adding or replacing a screenshot in assets/work/:
    python3 tools/optimise-images.py

Each NAME-d.jpg (desktop, 1200x750) gets NAME-d-480/800/1200.webp.
Each NAME-m.jpg (phone, 420x840) gets NAME-m-210/420.webp.
The original .jpg stays as the fallback for very old browsers.
Needs Pillow: pip install pillow
"""
from pathlib import Path
from PIL import Image

WORK = Path(__file__).resolve().parent.parent / 'assets' / 'work'
WIDTHS = {'-d': (480, 800, 1200), '-m': (210, 420)}

for jpg in sorted(WORK.glob('*.jpg')):
    kind = next((k for k in WIDTHS if jpg.stem.endswith(k)), None)
    if not kind:
        continue
    src = Image.open(jpg).convert('RGB')
    for w in WIDTHS[kind]:
        out = jpg.with_name(f'{jpg.stem}-{w}.webp')
        h = round(src.height * w / src.width)
        src.resize((w, h), Image.LANCZOS).save(out, 'WEBP', quality=78, method=6)
        print(f'{out.name}: {out.stat().st_size // 1024} KB')
