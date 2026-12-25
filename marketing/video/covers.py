"""Cover styles for the Reels: the opening (hook) of each Reel, whose frame at 2.2 s is the cover.

Owner, 24 Dec 2026: "it always uses the same covers". Every new Reel must look clearly different
from the last 4 posts in picture AND layout. Each style here has its own background, colours, text
position and size; hyve up stays recognisable through the logo, the violet and Rubik, not through a
repeated photo. A ROUNDUPS entry in roundup.py picks one with 'style' (and its options):

  'munich'  style c: original drawing of the Munich skyline at night (Frauenkirche, Neues Rathaus,
            Olympiaturm, the Isar), text top left. 'scene': 'fireworks' or 'snow'.
  'type'    style b: no picture, one huge word/number/price on a strong colour, kicker above, label
            below. 'big': the huge word; 'palette': one of TYPE_PALETTES (change it every post).
  'photo'   the old look (roundup.hook_frame). Don't use it again.

Still to build (marketing/social/experiments.md): a (app screens), d (topic motif), e (owner photos).

Everything is drawn in code: no photos from the web, no brands, nothing pretending to be a real
photo. Instagram's profile grid shows the middle 3:4 of the 9:16 frame (y 240-1680): keep the text
there. Preview a style without rendering a video: `python3 marketing/video/covers.py`.
"""
import math
import pathlib
import random
import sys

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from render import F, LOGO, VIOLET, WHITE, W, H, ease, gradient  # noqa: E402

GRID_TOP, GRID_BOTTOM = 240, 1680  # what the 3:4 profile grid shows
GOLD = (255, 214, 10)
PINK = (255, 92, 170)
LILAC = (205, 180, 255)
CYAN = (110, 230, 255)

_LOGO = None


def logo(width):
    global _LOGO
    if _LOGO is None:
        _LOGO = Image.open(LOGO).convert('RGBA')
    return _LOGO.resize((width, int(width * _LOGO.height / _LOGO.width)), Image.LANCZOS)


def fit(d, text, key, size, max_w):
    """Largest font size <= size at which text fits max_w."""
    while size > 40 and d.textlength(text, font=F(key, size)) > max_w:
        size -= 4
    return F(key, size)


# ---------------------------------------------------------------- style c: Munich at night

NIGHT = {
    'night': {'sky': ((14, 6, 52), (70, 18, 150)), 'back': (44, 18, 104), 'front': (16, 6, 44),
              'water': ((24, 8, 70), (8, 2, 26)), 'pill': GOLD, 'pill_text': (30, 0, 80)},
    'dusk': {'sky': ((30, 10, 90), (200, 70, 140)), 'back': (90, 30, 120), 'front': (34, 8, 62),
             'water': ((60, 16, 100), (20, 4, 40)), 'pill': WHITE, 'pill_text': VIOLET},
}


def _skyline(seed=7):
    """Two silhouette layers (back: houses with lit windows; front: the landmarks), drawn once."""
    rnd = random.Random(seed)
    back = []
    x = -20
    while x < W:
        w = rnd.randint(60, 130)
        h = rnd.randint(140, 300)
        back.append((x, 1560 - h, x + w, 1560))
        x += w - 4
    return back, rnd


BACK, _RND = _skyline()
WINDOWS = [(x0 + _RND.randint(12, max(13, x1 - x0 - 24)), _RND.randint(y0 + 20, 1530))
           for (x0, y0, x1, _y1) in BACK for _ in range(3)]


def draw_landmarks(d, col):
    ground = 1560
    # Olympiaturm (left): thin shaft, the round platform, the antenna.
    cx = 170
    d.polygon([(cx - 26, ground), (cx + 26, ground), (cx + 11, 900), (cx - 11, 900)], fill=col)
    d.ellipse((cx - 58, 860, cx + 58, 920), fill=col)
    d.rectangle((cx - 44, 830, cx + 44, 870), fill=col)
    d.rectangle((cx - 4, 700, cx + 4, 832), fill=col)
    # Olympic roof hint: a low wavy tent line.
    d.polygon([(40, ground), (90, 1440), (200, 1480), (300, 1420), (380, ground)], fill=col)
    # Frauenkirche (centre-right): long nave with a steep roof, two towers with the round domes.
    d.polygon([(470, ground), (470, 1360), (560, 1250), (770, 1250), (850, 1360), (850, ground)],
              fill=col)
    for tx in (560, 690):
        d.rectangle((tx, 1010, tx + 80, ground), fill=col)
        d.ellipse((tx - 8, 925, tx + 88, 1050), fill=col)            # the "Welsche Haube"
        d.ellipse((tx + 22, 890, tx + 58, 940), fill=col)            # lantern
        d.rectangle((tx + 37, 850, tx + 43, 895), fill=col)          # spike
    # Neues Rathaus (right): gothic tower with a pointed top.
    rx = 930
    d.rectangle((860, 1290, 1080, ground), fill=col)
    d.rectangle((rx - 32, 1080, rx + 32, ground), fill=col)
    d.polygon([(rx - 40, 1090), (rx + 40, 1090), (rx, 930)], fill=col)
    d.rectangle((rx - 3, 890, rx + 3, 935), fill=col)
    for sx in (870, 1050):
        d.polygon([(sx - 12, 1300), (sx + 12, 1300), (sx, 1230)], fill=col)


def _burst(layer, cx, cy, radius, colour, k, n=34, seed=0):
    """One firework: n trails flying out, fading at the end. k in 0..1 is its age."""
    if k <= 0 or k >= 1:
        return
    d = ImageDraw.Draw(layer)
    rnd = random.Random(seed)
    r = radius * ease(k / 0.7)
    fall = 60 * k * k
    alpha = int(255 * (1 - max(0, (k - 0.55) / 0.45)))
    for i in range(n):
        a = 2 * math.pi * i / n + rnd.uniform(-0.05, 0.05)
        rr = r * rnd.uniform(0.85, 1.05)
        x, y = cx + math.cos(a) * rr, cy + math.sin(a) * rr + fall
        x0, y0 = cx + math.cos(a) * rr * 0.6, cy + math.sin(a) * rr * 0.6 + fall * 0.6
        d.line((x0, y0, x, y), fill=colour + (int(alpha * 0.55),), width=5)
        d.ellipse((x - 7, y - 7, x + 7, y + 7), fill=colour + (alpha,))
        if i % 3 == 0:  # sparkles behind the head
            sx, sy = cx + math.cos(a) * rr * 0.8, cy + math.sin(a) * rr * 0.8 + fall * 0.8
            d.ellipse((sx - 3, sy - 3, sx + 3, sy + 3), fill=(255, 255, 255, alpha))


# (start s, x, y, radius, colour): bursts between the text and the roofs, 3-4 lit at the 2.2 s cover.
FIREWORKS = [(-0.4, 300, 1060, 230, LILAC), (0.0, 820, 1010, 240, PINK), (0.5, 520, 1080, 250, GOLD),
             (1.0, 900, 1150, 200, CYAN), (1.3, 250, 1030, 220, PINK), (1.55, 690, 990, 220, GOLD)]
BURST_LEN = 1.9
RISE = 0.45


def fireworks_layer(t):
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i, (start, x, y, radius, colour) in enumerate(FIREWORKS):
        rise = (t - start) / RISE
        if 0 < rise < 1:  # the rocket going up
            ry = 1560 - (1560 - y) * ease(rise)
            d.line((x, ry, x, ry + 90), fill=colour + (160,), width=4)
            d.ellipse((x - 5, ry - 5, x + 5, ry + 5), fill=(255, 255, 255, 230))
        _burst(layer, x, y, radius, colour, (t - start - RISE) / BURST_LEN, seed=i)
    glow = layer.filter(ImageFilter.GaussianBlur(14))
    return Image.alpha_composite(glow, layer)


def snow_layer(t, seed=3):
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    rnd = random.Random(seed)
    for _ in range(140):
        x0, y0, s, sp = rnd.uniform(0, W), rnd.uniform(0, H), rnd.uniform(3, 9), rnd.uniform(60, 160)
        y = (y0 + sp * t) % H
        x = x0 + 18 * math.sin(t * 1.3 + y0)
        d.ellipse((x - s, y - s, x + s, y + s), fill=(255, 255, 255, 200))
    return layer


def munich_background(t, palette='night', scene='fireworks'):
    p = NIGHT[palette]
    img = gradient(W, H, *p['sky']).convert('RGBA')
    d = ImageDraw.Draw(img)
    rnd = random.Random(11)
    for _ in range(70):  # stars
        x, y = rnd.uniform(0, W), rnd.uniform(0, 1200)
        tw = 0.5 + 0.5 * math.sin(t * 3 + x)
        s = rnd.choice((1.5, 2, 3))
        d.ellipse((x - s, y - s, x + s, y + s), fill=(255, 255, 255, int(90 + 120 * tw)))
    sky = fireworks_layer(t) if scene == 'fireworks' else snow_layer(t)
    img = Image.alpha_composite(img, sky)
    d = ImageDraw.Draw(img)
    for box in BACK:
        d.rectangle(box, fill=p['back'])
    for (x, y) in WINDOWS:
        d.rectangle((x, y, x + 10, y + 14), fill=(255, 205, 90))
    draw_landmarks(d, p['front'])
    # The Isar: dark water with the lights reflected as wobbling dashes.
    water = gradient(W, H - 1560, *p['water'])
    img.paste(water, (0, 1560))
    d = ImageDraw.Draw(img)
    rnd = random.Random(5)
    for i in range(46):
        y = rnd.uniform(1580, 1900)
        x = rnd.uniform(0, W) + 14 * math.sin(t * 2 + i)
        c = rnd.choice((GOLD, PINK, LILAC, CYAN))
        d.line((x, y, x + rnd.uniform(30, 90), y), fill=c + (120,), width=3)
    if scene == 'snow':
        img = Image.alpha_composite(img, snow_layer(t + 7, seed=9))
    return img


def text_top_left(img, lines, t, p):
    """First line huge, second large, third medium, last one in a pill: top left, slides in."""
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x0, y = 80, 290
    sizes = [('black', 200), ('black', 116), ('bold', 66)]
    for i, line in enumerate(lines):
        k = ease((t - 0.05 - i * 0.28) / 0.35)
        if k <= 0:
            continue
        a = int(255 * k)
        dx = int(-70 * (1 - k))
        if i == len(lines) - 1:
            font = fit(d, line, 'black', 70, W - 2 * x0 - 80)
            lw = d.textlength(line, font=font)
            d.rounded_rectangle((x0 + dx, y + 20, x0 + dx + lw + 70, y + 126), 53,
                                fill=p['pill'] + (a,))
            d.text((x0 + dx + 35, y + 31), line, font=font, fill=p['pill_text'] + (a,))
            continue
        key, size = sizes[min(i, 2)]
        font = fit(d, line, key, size, W - 2 * x0)
        fill = WHITE if i < 2 else LILAC
        # Soft shadow so the text stays readable over a burst.
        d.text((x0 + dx + 4, y + 6), line, font=font, fill=(10, 0, 30, int(a * 0.6)))
        d.text((x0 + dx, y), line, font=font, fill=fill + (a,))
        y += int(font.size * 1.08)
    return Image.alpha_composite(img, layer)


def munich_frame(spec, t):
    p = NIGHT[spec.get('palette', 'night')]
    img = munich_background(t, spec.get('palette', 'night'), spec.get('scene', 'fireworks'))
    lg = logo(124)  # on the Isar, inside the part the profile grid shows (ends above y 1680)
    img.alpha_composite(lg, ((W - lg.width) // 2, 1548))
    return text_top_left(img, spec['hook'], t, p).convert('RGB')


# ---------------------------------------------------------------- style b: bold type

# (background, big word, small text, label background, label text). Change it every post.
TYPE_PALETTES = {
    'yellow': ((255, 214, 10), VIOLET, (40, 4, 110), VIOLET, WHITE),
    'coral': ((255, 94, 77), WHITE, (60, 0, 30), (255, 230, 120), (60, 0, 30)),
    'mint': ((60, 220, 170), (20, 10, 70), (20, 10, 70), VIOLET, WHITE),
    'pink': ((255, 120, 200), (40, 4, 110), (40, 4, 110), WHITE, VIOLET),
    'ink': ((20, 10, 50), (255, 214, 10), WHITE, VIOLET, WHITE),
}


def type_frame(spec, t):
    bg, big_c, small_c, label_bg, label_c = TYPE_PALETTES[spec.get('palette', 'yellow')]
    img = Image.new('RGBA', (W, H), bg + (255,))
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    kicker, *rest = spec['hook']
    label = rest[-1] if rest else ''
    middle = rest[:-1]
    x0 = 70
    # Kicker, top left.
    k = ease((t - 0.05) / 0.35)
    font = fit(d, kicker, 'bold', 76, W - 2 * x0)
    d.text((x0, 330 - int(30 * (1 - k))), kicker, font=font, fill=small_c + (int(255 * k),))
    # The big word: as large as fits, slams in (scales down from 1.25).
    big = spec['big']
    k = ease((t - 0.25) / 0.45)
    if k > 0:
        size = 560
        while size > 120 and d.textlength(big, font=F('black', size)) > W - 2 * x0 + 20:
            size -= 10
        font = F('black', int(size * (1.25 - 0.25 * k)))
        bb = d.textbbox((0, 0), big, font=font)
        bx = x0 - bb[0]
        by = 920 - (bb[1] + bb[3]) // 2
        d.text((bx, by), big, font=font, fill=big_c + (int(255 * k),))
    # Lines under the big word, then the label.
    y = 1180
    for i, line in enumerate(middle):
        k = ease((t - 0.6 - i * 0.2) / 0.35)
        font = fit(d, line, 'black', 96, W - 2 * x0)
        d.text((x0, y + int(30 * (1 - k))), line, font=font, fill=small_c + (int(255 * k),))
        y += int(font.size * 1.1)
    if label:
        k = ease((t - 0.9) / 0.35)
        font = fit(d, label, 'black', 64, W - 2 * x0 - 80)
        lw = d.textlength(label, font=font)
        a = int(255 * k)
        d.rounded_rectangle((x0, y + 30, x0 + lw + 70, y + 136), 53, fill=label_bg + (a,))
        d.text((x0 + 35, y + 42), label, font=font, fill=label_c + (a,))
    img = Image.alpha_composite(img, layer)
    lg = logo(170)
    # The logo is white: put it on a small violet tab unless the background is dark already.
    if sum(bg) > 300:
        tab = Image.new('RGBA', (lg.width + 50, lg.height + 36), (0, 0, 0, 0))
        ImageDraw.Draw(tab).rounded_rectangle((0, 0, tab.width - 1, tab.height - 1), 26,
                                              fill=VIOLET + (255,))
        tab.alpha_composite(lg, (25, 18))
        lg = tab
    img.alpha_composite(lg, (W - lg.width - 70, 150))
    return img.convert('RGB')


STYLES = {'munich': munich_frame, 'type': type_frame}

# Samples for review, not posts (python3 marketing/video/covers.py writes them to
# marketing/social/cover-styles/). Texts are placeholders without events or dates.
SAMPLES = {
    'c-munich-fireworks': {'style': 'munich', 'scene': 'fireworks',
                           'hook': ['Silvester', 'in München', 'ohne 200 €-Gala', '5 Tipps ab 0 €']},
    'c-munich-snow': {'style': 'munich', 'scene': 'snow', 'palette': 'dusk',
                      'hook': ['Januar', 'in München', 'was geht, wenn\'s kalt ist?', '5 Ideen']},
    'b-type-coral': {'style': 'type', 'palette': 'coral', 'big': '0 €',
                     'hook': ['Wochenende in München', 'für Studis', '5 Ideen']},
    'b-type-mint': {'style': 'type', 'palette': 'mint', 'big': 'FR–SO',
                    'hook': ['Was geht in München?', 'dein Wochenende', '5 Events']},
}

if __name__ == '__main__':
    out = pathlib.Path(__file__).resolve().parent.parent / 'social' / 'cover-styles'
    out.mkdir(exist_ok=True)
    for name, spec in SAMPLES.items():
        STYLES[spec['style']](spec, 2.2).save(out / f'{name}.jpg', quality=85)
        print(out / f'{name}.jpg')
