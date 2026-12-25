"""Render the last 9 Reel covers as Instagram's profile grid shows them (middle 3:4, newest top
left) into marketing/social/covers-overview.jpg. Look at it before queuing a Reel: the new cover
must stand out from its neighbours (owner, 24 Dec 2026). Queued posts count as posted.

    python3 marketing/social/covers_overview.py
"""
import json
import pathlib

from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
PUBLIC = ROOT / 'public' / 'social'
NOT_POSTED = {'2026-12-10-roundup-6'}  # never went out (marketing/social/experiments.md)
TILE_W, TILE_H, GAP = 360, 480, 6


def main():
    posts = []
    for f in (HERE / 'queue').glob('*.json'):
        if f.stem in NOT_POSTED:
            continue
        q = json.loads(f.read_text())
        if q.get('cover'):
            posts.append((q['publishAt'], q['cover']))
    posts = sorted(posts, reverse=True)[:9]
    out = Image.new('RGB', (3 * TILE_W + 2 * GAP, 3 * TILE_H + 2 * GAP), 'white')
    for i, (_, cover) in enumerate(posts):
        im = Image.open(PUBLIC / cover).convert('RGB')
        h = im.width * 4 // 3
        top = (im.height - h) // 2
        im = im.crop((0, top, im.width, top + h)).resize((TILE_W, TILE_H), Image.LANCZOS)
        out.paste(im, ((i % 3) * (TILE_W + GAP), (i // 3) * (TILE_H + GAP)))
    path = HERE / 'covers-overview.jpg'
    out.save(path, quality=85)
    print(path.relative_to(ROOT), [c for _, c in posts])


if __name__ == '__main__':
    main()
