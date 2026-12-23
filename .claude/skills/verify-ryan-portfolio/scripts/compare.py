#!/usr/bin/env python3
"""Pixel-compare two verify runs' snapshot screenshots.
Usage: compare.py <run-dir-before> <run-dir-after>
Exits 1 if any *-page.png pair differs; writes *-diff.png next to the 'after' image."""
import sys, pathlib
from PIL import Image, ImageChops

before, after = map(pathlib.Path, sys.argv[1:3])
bad = 0
pairs = sorted(before.glob("*-page.png"))
if not pairs:
    sys.exit(f"no *-page.png in {before}; run `verify drive snapshot` first")
for b in pairs:
    a = after / b.name
    if not a.exists():
        print(f"MISSING {a}"); bad += 1; continue
    ib, ia = Image.open(b).convert("RGB"), Image.open(a).convert("RGB")
    if ib.size != ia.size:
        print(f"DIFF {b.name}: size {ib.size} -> {ia.size}"); bad += 1; continue
    diff = ImageChops.difference(ib, ia)
    box = diff.getbbox()
    if box is None:
        print(f"SAME {b.name}")
    else:
        n = sum(1 for p in diff.getdata() if p != (0, 0, 0))
        diff.point(lambda v: 255 if v else 0).save(after / b.name.replace("-page.png", "-diff.png"))
        print(f"DIFF {b.name}: {n} pixels in box {box}"); bad += 1
sys.exit(1 if bad else 0)
