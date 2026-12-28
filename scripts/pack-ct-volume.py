#!/usr/bin/env python3
"""Turns the Visible Human CT slices into the small bone volume the CT scene loads.

Input : datasets/visible-human-ct/raw/cvmNNNNf.png      (16-bit, value = HU + 1024)
        datasets/visible-human-ct/headers/cvmNNNNf.txt  (scanner header, for the pixel size)
Output: public/scenes/ct-bones.bin   gzip of X*Y*Z bytes, x fastest, then y (up), then z
        public/scenes/ct-bones.json  dimensions, scale and credit

Each byte is a density: 0 = not bone, else HU = huBase + byte * huStep. Everything softer
than HU_MIN (skin, muscle, organs) is written as 0, so the file holds bone only.

Needs numpy and Pillow.   Usage: python3 scripts/pack-ct-volume.py
"""
import glob
import gzip
import json
import os
import re

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'datasets', 'visible-human-ct')
OUT = os.path.join(ROOT, 'public', 'scenes')

LENGTH = 576            # voxels along the body: six 96-voxel chunks
SLICE_MM = 3.0          # every third 1 mm slice
W, H = 176, 120         # working slice size in voxels, cropped at the end
HEIGHT = 96             # one chunk
OVERSAMPLE = 4          # samples per voxel side, averaged
RAW_OFFSET = 1024       # raw value - RAW_OFFSET = Hounsfield units
HU_MIN = 176            # softest density kept
HU_STEP = 6
FOV_LIMIT_MM = 232      # the scanner brightens the rim of its 480 mm field of view

# The feet were scanned after the body was repositioned. This in-plane shift (x, y voxels)
# gives the best match between the last slice before and the first slice after the move.
FEET_FIRST_SLICE = 2659
FEET_SHIFT = (-2, 11)


def header_value(text, name):
    return float(re.search(re.escape(name) + r'\.*:\s*(-?[\d.]+)', text)[1])


def load_slices(mm):
    files = sorted(glob.glob(os.path.join(SRC, 'raw', 'cvm*f.png')))
    if not files:
        raise SystemExit(f'No slices in {SRC}/raw')
    slices = np.zeros((len(files), H, W), np.float32)
    yy, xx = np.mgrid[0:H, 0:W]
    radius = np.hypot(xx + 0.5 - W / 2, yy + 0.5 - H / 2) * mm
    for i, path in enumerate(files):
        number = re.search(r'cvm(\d+)f', path)[1]
        with open(os.path.join(SRC, 'headers', f'cvm{number}f.txt'), 'rb') as f:
            head = f.read().decode('latin1')
        px = header_value(head, 'Image pixel size - X')
        anterior = header_value(head, 'Center A coord of plane image')  # mm the view was moved up
        img = Image.fromarray(np.array(Image.open(path)).astype(np.float32), mode='F')
        step = mm / OVERSAMPLE / px
        x0 = 256 - W / 2 * mm / px
        y0 = 256 - (H / 2 * mm - anterior) / px
        big = img.transform((W * OVERSAMPLE, H * OVERSAMPLE), Image.AFFINE, (step, 0, x0, 0, step, y0), Image.BILINEAR)
        s = np.array(big).reshape(H, OVERSAMPLE, W, OVERSAMPLE).mean((1, 3))
        if px > 0.9:
            s[radius > FOV_LIMIT_MM] = 0
        if int(number) >= FEET_FIRST_SLICE:
            s = np.roll(s, (FEET_SHIFT[1], FEET_SHIFT[0]), (0, 1))
        slices[i] = s
    return slices


def components(mask):
    """6-connected components of a 3D mask: (labels, count)."""
    m = np.pad(mask, 1)
    labels = np.zeros(m.shape, np.int32)
    n = 0
    for start in map(tuple, np.argwhere(m)):
        if labels[start]:
            continue
        n += 1
        labels[start] = n
        stack = [start]
        while stack:
            a, b, c = stack.pop()
            for q in ((a + 1, b, c), (a - 1, b, c), (a, b + 1, c), (a, b - 1, c), (a, b, c + 1), (a, b, c - 1)):
                if m[q] and not labels[q]:
                    labels[q] = n
                    stack.append(q)
    return labels[1:-1, 1:-1, 1:-1], n


def main():
    slices = load_slices(mm := 1878.0 / LENGTH)

    # Resample along the body so voxels are cubes.
    at = np.clip((np.arange(LENGTH) + 0.5) * mm / SLICE_MM - 0.5, 0, len(slices) - 1)
    lo = np.floor(at).astype(int)
    hi = np.minimum(lo + 1, len(slices) - 1)
    t = (at - lo)[:, None, None]
    hu = slices[lo] * (1 - t) + slices[hi] * t - RAW_OFFSET

    # Drop specks, the scanner table and the two blocks lying by the knees. The blocks are the
    # only large pieces without any dense voxels: real bones all have a hard outer layer.
    labels, n = components(hu >= HU_MIN)
    size = np.bincount(labels.ravel(), minlength=n + 1)
    dense = np.bincount(labels.ravel(), weights=(hu >= 700).ravel(), minlength=n + 1)
    keep = (size >= 40) & (dense >= 0.05 * size)
    keep[0] = False
    for k in np.argsort(size[1:])[::-1][:8] + 1:
        print(f'  piece of {size[k]:6d} voxels, {100 * dense[k] / size[k]:4.1f}% dense: {"kept" if keep[k] else "dropped"}')
    hu[~keep[labels]] = -RAW_OFFSET

    solid = hu >= HU_MIN
    ys = np.where(solid.any((0, 2)))[0]
    xs = np.where(solid.any((0, 1)))[0]
    print(f'  bone spans x {xs[0]}..{xs[-1]}, y {ys[0]}..{ys[-1]}')
    if ys[-1] - ys[0] + 1 > HEIGHT:
        raise SystemExit('Taller than one chunk')
    hu = hu[:, :ys[-1] + 1, xs[0]:xs[-1] + 1]          # lowest bone rests on the floor
    hu = hu[:, ::-1, :][:, :HEIGHT, :]                 # image rows run downwards; y runs up

    base = HU_MIN - HU_STEP
    vol = np.where(hu >= HU_MIN, np.clip(np.floor((hu - base) / HU_STEP), 1, 255), 0).astype(np.uint8)
    os.makedirs(OUT, exist_ok=True)
    packed = gzip.compress(vol.tobytes(), 9, mtime=0)
    with open(os.path.join(OUT, 'ct-bones.bin'), 'wb') as f:
        f.write(packed)
    meta = {
        'size': [int(vol.shape[2]), int(vol.shape[1]), int(vol.shape[0])],
        'mmPerVoxel': round(mm, 3),
        'huBase': base,
        'huStep': HU_STEP,
        'huMin': HU_MIN,
        'source': 'Visible Human Project, male, CT after freezing, every 3rd 1 mm slice',
        'credit': 'Courtesy of the U.S. National Library of Medicine',
        'note': 'Processed copy; may not reflect the most current data available from NLM.',
    }
    with open(os.path.join(OUT, 'ct-bones.json'), 'w') as f:
        json.dump(meta, f, indent=2)
        f.write('\n')
    print(f'  {meta["size"]} voxels, {int((vol > 0).sum()):,} bone, {len(packed) / 1024:.0f} KB')


if __name__ == '__main__':
    main()
