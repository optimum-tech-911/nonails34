"""Turn the raw cut-out renders into web-ready nail textures.

Each source PNG is an RGBA cut-out whose transparent pixels still carry the
render's original backdrop. The hero's mesh stretches the whole texture across
the nail's UV island, so the image must be cropped to *exactly* the silhouette
bounding box -- any margin gets painted onto the nail's curved sidewalls.

The rectangle's corners still fall outside the silhouette, so those are filled
with a smooth continuation of the nearest nail colour (nearest-pixel fill, then
blurred) rather than a hard Voronoi bleed, which reads as streaks on the mesh.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
from nail_mask import nail_mask

def process(src, dst):
    mask, rgb = nail_mask(src)
    H, W = rgb.shape[:2]

    ys, xs = np.nonzero(mask)
    x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())

    _, idx = ndimage.distance_transform_edt(~mask, return_indices=True)
    near = rgb[idx[0], idx[1]].astype(np.float32)
    sigma = max(2.0, 0.02 * W)
    smooth = np.stack([ndimage.gaussian_filter(near[..., c], sigma) for c in range(3)], -1)
    filled = np.where(mask[..., None], rgb, smooth).round().clip(0, 255).astype(np.uint8)

    out = Image.fromarray(filled[y0:y1 + 1, x0:x1 + 1])
    out.save(dst, optimize=True)
    return dict(out_size=list(out.size), kb=round(os.path.getsize(dst) / 1024))

if __name__ == '__main__':
    pairs = json.load(open(sys.argv[1]))
    for src, dst in pairs:
        r = process(src, dst)
        print('%-26s %-10s %skB' % (os.path.basename(dst),
                                    'x'.join(map(str, r['out_size'])), r['kb']))
