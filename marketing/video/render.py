"""Render the first hyve up promo video (22 s, 1080×1920, 30 fps, H.264, no sound) in three hook variants.

    EXPO_OFFLINE=1 npx expo export -p web --output-dir dist
    python3 marketing/store/capture.py         # raw app screens (marketing/store/raw/, not committed)
    pip install fonttools brotli --break-system-packages   # once, to read the Rubik .woff2 files
    python3 marketing/video/render.py [A B C]  # writes marketing/video/out/promo-<variant>.mp4 + cover

Only the hook (first 3 s) differs between the variants; texts live in HOOKS and SCENES (German, "du").
There is no music on purpose: add a trending sound inside TikTok/Instagram (licensed there), see
marketing/video/README.md.
"""
import math
import pathlib
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
RAW = ROOT / 'marketing' / 'store' / 'raw' / 'android'
PHOTOS = ROOT / 'assets' / 'images' / 'events'
LOGO = ROOT / 'marketing' / 'landing' / 'img' / 'logo-white.png'
FONTS = ROOT / 'marketing' / 'landing' / 'fonts'
OUT = HERE / 'out'

W, H, FPS = 1080, 1920, 30
VIOLET = (98, 12, 246)
DEEP = (40, 4, 110)
WHITE = (255, 255, 255)

# Hook variants: (photo, lines). Lines appear one after another, the last one in the accent pill.
HOOKS = {
    'A': ('party.jpg', ['Freitag, 22 Uhr.', 'Und du hast', 'noch keinen Plan?']),
    'B': ('dancing.jpg', ['Was geht am', 'Wochenende in', 'München?']),
    'C': ('concert.jpg', ['Stop.', 'Bevor du wieder', 'zuhause bleibst …']),
}
HOOK_LEN = 3.0

# App scenes: (raw screen, headline, sub line, seconds).
SCENES = [
    ('feed', 'Alles, was heute\nin München geht', 'Partys, Konzerte, Workshops', 3.6),
    ('list', 'Heute, morgen,\nam Wochenende', 'Finde Events in deiner Nähe', 3.4),
    ('voucher', 'Deals sichern,\nCode zeigen', 'Gratis-Extras bei Partner-Locations', 3.8),
    ('organizer', 'Deine Lieblings-\nlocations', 'Alle Events einer Location', 3.2),
]
END_LEN = 4.0


def fonts():
    """Rubik is only in the repo as .woff2; Pillow needs .ttf, so convert into a temp folder."""
    from fontTools.ttLib import TTFont
    tmp = pathlib.Path(tempfile.mkdtemp())
    paths = {}
    for key, name in [('medium', '500medium'), ('bold', '700bold'), ('black', '800extrabold')]:
        f = TTFont(FONTS / f'rubik-{name}.woff2')
        f.flavor = None
        paths[key] = tmp / f'{name}.ttf'
        f.save(paths[key])
    return lambda key, size: ImageFont.truetype(str(paths[key]), size)


F = fonts()


def ease(t):
    t = max(0.0, min(1.0, t))
    return 1 - (1 - t) ** 3


def cover(img, w, h, zoom=1.0, dx=0.0):
    """Scale img to fill w×h (times zoom), centred, shifted by dx (fraction of the overflow)."""
    s = max(w / img.width, h / img.height) * zoom
    im = img.resize((math.ceil(img.width * s), math.ceil(img.height * s)), Image.LANCZOS)
    x = (im.width - w) / 2 * (1 + dx)
    y = (im.height - h) / 2
    return im.crop((int(x), int(y), int(x) + w, int(y) + h))


def rounded(img, r):
    mask = Image.new('L', img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, img.width - 1, img.height - 1), r, fill=255)
    out = img.convert('RGBA')
    out.putalpha(mask)
    return out


def gradient(w, h, top, bottom):
    g = Image.new('RGB', (1, h))
    for y in range(h):
        k = y / (h - 1)
        g.putpixel((0, y), tuple(int(top[i] + (bottom[i] - top[i]) * k) for i in range(3)))
    return g.resize((w, h))


BG = gradient(W, H, VIOLET, DEEP)


def text_center(d, y, s, font, fill=WHITE, alpha=255):
    lw = d.textlength(s, font=font)
    d.text(((W - lw) / 2, y), s, font=font, fill=fill + (alpha,))


def hook_frame(photo, lines, t):
    zoom = 1.12 - 0.08 * (t / HOOK_LEN)  # slow push-out
    img = cover(photo, W, H, zoom).convert('RGBA')
    shade = Image.new('RGBA', (W, H), (10, 0, 30, 120))
    img = Image.alpha_composite(img, shade)
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    font = F('black', 104)
    y0 = 640
    for i, line in enumerate(lines):
        k = ease((t - 0.15 - i * 0.55) / 0.35)
        if k <= 0:
            continue
        a = int(255 * k)
        y = y0 + i * 150 + int(40 * (1 - k))
        if i == len(lines) - 1:
            lw = d.textlength(line, font=font)
            pad = 30
            d.rounded_rectangle(((W - lw) / 2 - pad, y - 12, (W + lw) / 2 + pad, y + 128), 34,
                                fill=VIOLET + (a,))
        text_center(d, y, line, font, alpha=a)
    return Image.alpha_composite(img, layer).convert('RGB')


def scene_frame(screen, title, sub, length, t):
    img = BG.copy().convert('RGBA')
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    k = ease(t / 0.45)
    a = int(255 * k)
    for i, line in enumerate(title.split('\n')):
        text_center(d, 250 + i * 112 + int(30 * (1 - k)), line, F('black', 96), alpha=a)
    k2 = ease((t - 0.25) / 0.4)
    text_center(d, 500, sub, F('medium', 46), fill=(225, 210, 255), alpha=int(255 * k2))
    img = Image.alpha_composite(img, layer)
    # Phone: slides up from below and grows very slightly while the scene runs.
    k3 = ease((t - 0.05) / 0.6)
    ph = int(1180 * (1 + 0.025 * t / length))
    pw = int(ph * screen.width / screen.height)
    phone = rounded(screen.resize((pw, ph), Image.LANCZOS), 52)
    x = (W - pw) // 2
    y = 640 + int(700 * (1 - k3))
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((x + 10, y + 30, x + pw + 10, y + ph + 30), 52,
                                             fill=(10, 0, 40, 130))
    img = Image.alpha_composite(img, shadow.filter(ImageFilter.GaussianBlur(30)))
    img.alpha_composite(phone, (x, y))
    return img.convert('RGB')


def end_frame(logo, t):
    img = BG.copy().convert('RGBA')
    k = ease(t / 0.5)
    size = int(460 * (0.85 + 0.15 * k))
    lg = logo.resize((size, int(size * logo.height / logo.width)), Image.LANCZOS)
    lg.putalpha(lg.getchannel('A').point(lambda v: int(v * k)))
    img.alpha_composite(lg, ((W - lg.width) // 2, 480 + (460 - size) // 2))
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    k2 = ease((t - 0.4) / 0.4)
    text_center(d, 1060, 'Alle Events + Deals', F('bold', 62), alpha=int(255 * k2))
    text_center(d, 1140, 'auf einer Karte', F('bold', 62), alpha=int(255 * k2))
    k3 = ease((t - 0.9) / 0.4)
    a3 = int(255 * k3)
    font = F('bold', 50)
    label = 'hyveup.de/willkommen'
    lw = d.textlength(label, font=font)
    d.rounded_rectangle(((W - lw) / 2 - 40, 1290, (W + lw) / 2 + 40, 1400), 55, fill=WHITE + (a3,))
    d.text(((W - lw) / 2, 1315), label, font=font, fill=VIOLET + (a3,))
    text_center(d, 1440, 'Bald in München · jetzt auf die Warteliste', F('medium', 40),
                fill=(225, 210, 255), alpha=a3)
    return Image.alpha_composite(img, layer).convert('RGB')


def timeline(variant):
    photo_name, lines = HOOKS[variant]
    photo = Image.open(PHOTOS / photo_name).convert('RGB')
    parts = [(HOOK_LEN, lambda t: hook_frame(photo, lines, t))]
    for screen, title, sub, length in SCENES:
        img = Image.open(RAW / f'{screen}.png').convert('RGB')
        parts.append((length, lambda t, img=img, a=title, b=sub, n=length: scene_frame(img, a, b, n, t)))
    logo = Image.open(LOGO)  # logo with the wordmark.convert('RGBA')
    parts.append((END_LEN, lambda t: end_frame(logo, t)))
    return parts


def render(variant):
    OUT.mkdir(exist_ok=True)
    out = OUT / f'promo-{variant}.mp4'
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
           '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium',
           '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    parts = timeline(variant)
    prev = None
    for i, (length, fn) in enumerate(parts):
        n = round(length * FPS)
        for f in range(n):
            frame = fn(f / FPS)
            # 6-frame crossfade from the previous part's last frame.
            if prev is not None and f < 6:
                frame = Image.blend(prev, frame, (f + 1) / 7)
            if i == 0 and f == round(1.9 * FPS):
                frame.save(OUT / f'cover-{variant}.jpg', quality=88)
            ff.stdin.write(frame.tobytes())
            last = frame
        prev = last
    ff.stdin.close()
    ff.wait()
    print(out.relative_to(ROOT), f'{out.stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    for v in sys.argv[1:] or list(HOOKS):
        render(v)
