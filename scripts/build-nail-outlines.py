"""Extract each design's own nail outline, so the hero can build geometry that
matches the shape the design was drawn on instead of stretching it onto the
single ballerina GLB."""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
from nail_mask import nail_mask

ROWS = 72

def outline(src):
    mask, _ = nail_mask(src)
    ys = np.flatnonzero(mask.any(axis=1)); xs = np.flatnonzero(mask.any(axis=0))
    sub = mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    h, w = sub.shape

    left, right = [], []
    for j in range(ROWS):
        # sample a thin band so single-pixel noise can't spike an edge
        lo = int(round(j / (ROWS - 1) * (h - 1)))
        band = sub[max(0, lo - 1):min(h, lo + 2)]
        cols = np.flatnonzero(band.any(axis=0))
        if len(cols) == 0:                       # degenerate cap row
            mid = (left[-1] + right[-1]) / 2 if left else 0.5
            left.append(mid); right.append(mid)
        else:
            left.append(cols.min() / (w - 1)); right.append(cols.max() / (w - 1))
    # Light smoothing: the raster edge is jagged at the caps and a notch there
    # shows up as a faceted tip on the built mesh.
    k = np.array([0.25, 0.5, 0.25])
    for _ in range(2):
        left = np.convolve(np.pad(left, 1, mode='edge'), k, 'valid')
        right = np.convolve(np.pad(right, 1, mode='edge'), k, 'valid')
    return [round(v, 4) for v in left], [round(v, 4) for v in right], w / h

if __name__ == '__main__':
    out = {}
    for src, dst in json.load(open(sys.argv[1])):
        tex = os.path.basename(dst)
        l, r, aspect = outline(src)
        out[tex.replace('.png', '')] = dict(left=l, right=r, aspect=round(aspect, 4))
        print('%-26s aspect %.4f  widest %.3f at %d%%' %
              (tex, aspect, max(np.array(r) - np.array(l)),
               int(np.argmax(np.array(r) - np.array(l)) / (ROWS - 1) * 100)))
    json.dump(out, open(sys.argv[2], 'w'), indent=1)
    print('wrote', sys.argv[2])
