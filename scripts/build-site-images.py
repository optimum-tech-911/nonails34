"""Convert the showcase photography into web-ready WebP.

The source renders are ~2 MB PNGs each. As lossless PNG they would make the
gallery unusable on mobile, and PNG is the wrong format for photographs
anyway. WebP at q82 keeps them crisp in the lightbox at roughly a tenth of
the weight. Native pixel dimensions are preserved so the lightbox stays sharp.

Usage: python3 scripts/build-site-images.py
"""
import os
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'images for the website')
OUT = os.path.join(SRC, 'web')

# source filename -> published slug
RENAMES = {
    'ChatGPT Image 28 juil. 2026, 22_10_24 (1).png':  'stiletto-noir-strass',
    'ChatGPT Image 28 juil. 2026, 22_10_24 (2).png':  'perle-nacree',
    'ChatGPT Image 28 juil. 2026, 22_10_24 (3).png':  'marguerites-pastel',
    'ChatGPT Image 28 juil. 2026, 22_10_25 (4).png':  'french-fuchsia',
    'ChatGPT Image 28 juil. 2026, 22_10_26 (5).png':  'cameleon-prune',
    'ChatGPT Image 28 juil. 2026, 22_10_26 (6).png':  'feuille-or-turquoise',
    'ChatGPT Image 28 juil. 2026, 22_10_27 (7).png':  'emeraude-cuivre',
    'ChatGPT Image 28 juil. 2026, 22_10_28 (8).png':  'manga-sur-mesure',
    'ChatGPT Image 28 juil. 2026, 22_10_28 (9).png':  'noel-pain-epices',
    'ChatGPT Image 28 juil. 2026, 22_10_29 (10).png': 'lagon-fleur-3d',
    'ChatGPT Image 6 juil. 2026, 13_50_56 (1).png':   'mains-editorial',
    'ChatGPT Image 6 juil. 2026, 13_50_56 (2).png':   'french-moderne',
    'ChatGPT Image 6 juil. 2026, 13_50_56 (3).png':   'nude-lumineux',
    'ChatGPT Image 6 juil. 2026, 13_50_57 (4).png':   'marbre-blanc',
    'ChatGPT Image 6 juil. 2026, 13_50_57 (5).png':   'chrome-miroir',
    'ChatGPT Image 6 juil. 2026, 13_50_57 (6).png':   'lignes-libres',
    'ChatGPT Image 6 juil. 2026, 13_50_58 (7).png':   'nude-amande',
    'ChatGPT Image 6 juil. 2026, 13_50_58 (8).png':   'details-dores',
    'ChatGPT Image 6 juil. 2026, 13_50_58 (9).png':   'en-cabine',
    'ChatGPT Image 6 juil. 2026, 13_50_59 (10).png':  'materiel-studio',
}

QUALITY = 82

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    before = after = 0
    for source, slug in sorted(RENAMES.items(), key=lambda kv: kv[1]):
        src_path = os.path.join(SRC, source)
        if not os.path.exists(src_path):
            print(f'  MISSING {source}')
            continue
        dst_path = os.path.join(OUT, f'{slug}.webp')
        image = Image.open(src_path).convert('RGB')
        image.save(dst_path, 'WEBP', quality=QUALITY, method=6)
        a, b = os.path.getsize(src_path), os.path.getsize(dst_path)
        before += a
        after += b
        print('%-24s %-11s %5.1fMB -> %5.0fkB' % (slug, 'x'.join(map(str, image.size)),
                                                  a / 1e6, b / 1024))
    print('\ntotal %.1f MB -> %.1f MB  (%.0f%% smaller)'
          % (before / 1e6, after / 1e6, (1 - after / before) * 100))
