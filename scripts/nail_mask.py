"""Shared silhouette extraction for the hero nail renders.

The source renders arrive in two flavours: transparent cut-outs, and opaque
images sitting on a flat backdrop (usually black) with a soft glow around the
nail. Both are reduced to the same clean boolean mask here so the texture and
outline builders stay in step.
"""
import numpy as np
from PIL import Image
from scipy import ndimage


def _otsu(values):
    """Threshold that best separates the nail from backdrop-plus-glow."""
    hist, edges = np.histogram(values, bins=256)
    centres = (edges[:-1] + edges[1:]) / 2
    weight = np.cumsum(hist)
    total = weight[-1]
    if total == 0:
        return float(values.mean())
    mean = np.cumsum(hist * centres)
    back = weight
    fore = total - weight
    valid = (back > 0) & (fore > 0)
    if not valid.any():
        return float(values.mean())
    between = np.zeros_like(centres, dtype=float)
    between[valid] = ((mean[-1] * back[valid] / total - mean[valid]) ** 2) / (
        back[valid] * fore[valid])
    return float(centres[int(np.argmax(between))])


def nail_mask(path):
    """Return (mask, rgb) for one render, mask True over the nail only."""
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im)
    rgb = a[..., :3].astype(np.uint8)
    alpha = a[..., 3]

    if (alpha < 128).mean() > 0.02:
        # A real cut-out: the supplied alpha already is the silhouette.
        raw = alpha > 128
    else:
        # Opaque render on a flat backdrop. Distance from the corner colour
        # separates nail from backdrop; Otsu puts the cut below the glow.
        h, w = rgb.shape[:2]
        c = max(4, min(h, w) // 20)
        corners = np.concatenate([
            rgb[:c, :c].reshape(-1, 3), rgb[:c, -c:].reshape(-1, 3),
            rgb[-c:, :c].reshape(-1, 3), rgb[-c:, -c:].reshape(-1, 3)])
        backdrop = np.median(corners, axis=0)
        distance = np.linalg.norm(rgb.astype(np.float32) - backdrop, axis=2)
        raw = distance > _otsu(distance.ravel())
        # The glow is a thin halo; opening drops it without eating the nail.
        raw = ndimage.binary_opening(raw, structure=np.ones((5, 5), bool))

    labels, count = ndimage.label(raw, structure=np.ones((3, 3), int))
    if count == 0:
        raise RuntimeError(f'no nail silhouette found in {path}')
    sizes = np.bincount(labels.ravel())
    sizes[0] = 0
    return ndimage.binary_fill_holes(labels == sizes.argmax()), rgb
