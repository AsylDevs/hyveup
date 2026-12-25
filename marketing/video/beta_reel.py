"""Render the beta Reel "hyve up ist live" (post 23, Mon 11 Jan 2027 18:00; marketing/beta/announcement.md §3).

    EXPO_OFFLINE=1 npx expo export -p web --output-dir dist
    python3 marketing/video/app_screens.py 2027-01-11     # real partner events, as on 11 Jan
    python3 marketing/video/beta_reel.py                  # public/social/beta-2027-01-11.mp4 + cover

1080×1920, 30 fps, no sound, about 19 s: cover style a (the app in a phone, covers.py) · three app
scenes with the partners' real events · "Kostenlos. Jetzt in der Beta." · end card (store CTA).

Changed from the script in announcement.md (decided 25 Dec): no voucher scene and no deals in the
caption, because no partner offers a deal yet (outreach is permission-first since 4 Dec); the
event page scene says "merken, Freunden schicken" instead. CTA: 'beta' (both stores) by default;
set CTA = 'android' if only Google Play is public on 5 Jan, or 'waitlist' for the web.
"""
import pathlib
import subprocess
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from render import BG, F, LOGO, WHITE, W, H, FPS, ease, scene_frame, text_center  # noqa: E402
from covers import STYLES, SCREENS  # noqa: E402
from roundup import end_frame  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
OUT = ROOT / 'public' / 'social'
NAME = 'beta-2027-01-11'
DAY = '2027-01-11'
CTA = 'beta'
YELLOW = (255, 214, 10)

HOOK = {'style': 'app', 'screen': f'{DAY}/liste.jpg', 'hook': ['Neu', 'hyve up', 'ist live', 'Jetzt in der Beta']}
# (screen, headline, sub line, seconds)
SCENES = [
    ('liste', 'Was heute in\nMünchen geht', 'Heute, morgen, am Wochenende', 3.6),
    ('entdecke', 'Echte Events,\nein Wisch', 'Konzerte, Partys, Kultur unserer Partner', 3.4),
    ('event', 'Merken und\nFreunden schicken', 'Damit du es Samstag noch findest', 3.6),
]
HOOK_LEN, CLAIM_LEN, END_LEN = 2.6, 2.8, 2.6


def claim_frame(t):
    img = BG.copy().convert('RGBA')
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i, line in enumerate(['München only.', 'Kostenlos.']):
        k = ease((t - i * 0.3) / 0.35)
        text_center(d, 640 + i * 150 + int(30 * (1 - k)), line, F('black', 120), alpha=int(255 * k))
    k = ease((t - 0.7) / 0.35)
    a = int(255 * k)
    label = 'Jetzt in der Beta'
    font = F('black', 84)
    lw = d.textlength(label, font=font)
    d.rounded_rectangle(((W - lw) / 2 - 50, 1000, (W + lw) / 2 + 50, 1140), 70, fill=YELLOW + (a,))
    d.text(((W - lw) / 2, 1022), label, font=font, fill=(30, 0, 80, a))
    return Image.alpha_composite(img, layer).convert('RGB')


def render():
    logo = Image.open(LOGO).convert('RGBA')
    parts = [(HOOK_LEN, lambda t: STYLES['app'](HOOK, t))]
    for screen, title, sub, length in SCENES:
        img = Image.open(SCREENS / DAY / f'{screen}.jpg').convert('RGB')
        parts.append((length, lambda t, img=img, a=title, b=sub, n=length: scene_frame(img, a, b, n, t)))
    parts.append((CLAIM_LEN, claim_frame))
    parts.append((END_LEN, lambda t: end_frame(logo, t, 'Sag uns, was fehlt: Kommentar oder DM', CTA)))
    OUT.mkdir(parents=True, exist_ok=True)
    out = OUT / f'{NAME}.mp4'
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
           '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium',
           '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    prev = None
    for p, (length, fn) in enumerate(parts):
        for f in range(round(length * FPS)):
            frame = fn(f / FPS)
            if prev is not None and f < 5:
                frame = Image.blend(prev, frame, (f + 1) / 6)
            if p == 0 and f == round(2.2 * FPS):
                frame.save(OUT / f'{NAME}-cover.jpg', quality=88)
            ff.stdin.write(frame.tobytes())
            last = frame
        prev = last
    ff.stdin.close()
    ff.wait()
    print(out.relative_to(ROOT), f'{out.stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    render()
