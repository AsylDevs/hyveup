"""Cover styles for the Reels: the opening (hook) of each Reel, whose frame at 2.2 s is the cover.

Owner, 24 Dec 2026: "it always uses the same covers". Every new Reel must look clearly different
from the last 4 posts in picture AND layout. Each style here has its own background, colours, text
position and size; hyve up stays recognisable through the logo, the violet and Rubik, not through a
repeated photo. A ROUNDUPS entry in roundup.py picks one with 'style' (and its options):

  'munich'  style c: original drawing of the Munich skyline at night (Frauenkirche, Neues Rathaus,
            Olympiaturm, the Isar), text top left. 'scene': 'fireworks' or 'snow'.
  'type'    style b: no picture, one huge word/number/price on a strong colour, kicker above, label
            below. 'big': the huge word; 'palette': one of TYPE_PALETTES (change it every post).
  'app'     style a: a real app screen with the partners' real events (captured by app_screens.py)
            in a phone on light lilac, the text in a violet sticker at the bottom left.
            'screen': path of the capture below marketing/video/screens/ (e.g. '2027-01-11/liste.jpg').
  'motif'   style d: one big drawn object in the middle on sun rays, kicker above, headline and
            pill below, centred. 'motif': one of MOTIFS ('mic', 'vinyl', 'ticket', 'mask', 'skate');
            'palette': one of MOTIF_PALETTES.
  'photo'   the old look (roundup.hook_frame). Don't use it again.

Still to build (marketing/social/experiments.md): e (owner photos).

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


# ---------------------------------------------------------------- style a: the app in a phone

SCREENS = pathlib.Path(__file__).resolve().parent / 'screens'
LAVENDER = (239, 231, 255)
DEEP_INK = (30, 0, 80)
_SCREEN_CACHE = {}


def _screen(path):
    if path not in _SCREEN_CACHE:
        _SCREEN_CACHE[path] = Image.open(SCREENS / path).convert('RGB')
    return _SCREEN_CACHE[path]


def phone(screen, width):
    """The screen in a simple black phone body (rounded, thin bezel), RGBA."""
    bezel = max(14, width // 36)
    sw = width - 2 * bezel
    sh = int(sw * screen.height / screen.width)
    body = Image.new('RGBA', (width, sh + 2 * bezel), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    r = width // 7
    d.rounded_rectangle((0, 0, width - 1, sh + 2 * bezel - 1), r, fill=(18, 12, 30, 255))
    sc = screen.resize((sw, sh), Image.LANCZOS).convert('RGBA')
    mask = Image.new('L', (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, sw - 1, sh - 1), r - bezel, fill=255)
    body.paste(sc, (bezel, bezel), mask)
    # The camera island.
    iw = width // 4
    d.rounded_rectangle(((width - iw) // 2, bezel + 16, (width + iw) // 2, bezel + 16 + iw // 4), iw // 8,
                        fill=(0, 0, 0, 255))
    return body


def app_frame(spec, t):
    img = Image.new('RGBA', (W, H), LAVENDER + (255,))
    d = ImageDraw.Draw(img)
    for gy in range(0, H, 54):  # a light dot grid, like a map's paper
        for gx in range(27, W, 54):
            d.ellipse((gx - 3, gy - 3, gx + 3, gy + 3), fill=(214, 200, 255, 255))
    # Phone: slides up, slightly tilted, and the screen keeps a slow push-in.
    k = ease((t - 0.0) / 0.6)
    body = phone(_screen(spec['screen']), int(640 * (1 + 0.02 * t)))
    body = body.rotate(-5, resample=Image.BICUBIC, expand=True)
    shadow = Image.new('RGBA', body.size, (0, 0, 0, 0))
    shadow.putalpha(body.getchannel('A').point(lambda v: int(v * 0.35)))
    shadow = shadow.filter(ImageFilter.GaussianBlur(28))
    x = (W - body.width) // 2 + 120
    y = 440 + int(900 * (1 - k))
    img.alpha_composite(shadow, (x + 24, y + 40))
    img.alpha_composite(body, (x, y))
    # Kicker tag top left.
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    kicker, *lines = spec['hook']
    label = lines[-1] if len(lines) > 1 else ''
    lines = lines[:-1] if label else lines
    ka = int(255 * ease((t - 0.25) / 0.3))
    font = fit(d, kicker, 'black', 58, 520)
    kw = d.textlength(kicker, font=font)
    d.rounded_rectangle((70, 270, 70 + kw + 56, 370), 50, fill=GOLD + (ka,))
    d.text((98, 283), kicker, font=font, fill=DEEP_INK + (ka,))
    # The violet sticker at the bottom left, slightly turned the other way.
    ks = ease((t - 0.45) / 0.35)
    if ks > 0:
        st = Image.new('RGBA', (760, 470), (0, 0, 0, 0))
        sd = ImageDraw.Draw(st)
        sd.rounded_rectangle((0, 0, 759, 469), 44, fill=VIOLET + (255,))
        yy = 40
        for i, line in enumerate(lines):
            f = fit(sd, line, 'black', 112 if i == 0 else 84, 680)
            sd.text((40, yy), line, font=f, fill=WHITE + (255,))
            yy += int(f.size * 1.1)
        if label:
            f = fit(sd, label, 'black', 58, 600)
            lw = sd.textlength(label, font=f)
            sd.rounded_rectangle((40, yy + 18, 40 + lw + 60, yy + 112), 47, fill=WHITE + (255,))
            sd.text((70, yy + 28), label, font=f, fill=VIOLET + (255,))
            yy += 130
        st = st.crop((0, 0, 760, min(470, yy + 40)))
        st = st.rotate(3, resample=Image.BICUBIC, expand=True)
        scale = 0.8 + 0.2 * ks
        st = st.resize((int(st.width * scale), int(st.height * scale)), Image.LANCZOS)
        st.putalpha(st.getchannel('A').point(lambda v: int(v * ks)))
        layer.alpha_composite(st, (60, 1650 - st.height))
    img = Image.alpha_composite(img, layer)
    lg = logo(120)
    tab = Image.new('RGBA', (lg.width + 44, lg.height + 32), (0, 0, 0, 0))
    ImageDraw.Draw(tab).rounded_rectangle((0, 0, tab.width - 1, tab.height - 1), 24, fill=VIOLET + (255,))
    tab.alpha_composite(lg, (22, 16))
    img.alpha_composite(tab, (W - tab.width - 60, 250))  # inside the grid's 3:4
    return img.convert('RGB')


# ---------------------------------------------------------------- style d: one big topic motif

# (background, rays, object main, object accent, text, pill, pill text). Change it every post.
MOTIF_PALETTES = {
    'violet': ((98, 12, 246), (120, 50, 255), (255, 214, 10), (255, 92, 170), WHITE, (255, 214, 10), DEEP_INK),
    'yellow': ((255, 214, 10), (255, 228, 90), (98, 12, 246), (255, 92, 170), DEEP_INK, (98, 12, 246), WHITE),
    'teal': ((0, 150, 140), (20, 175, 160), (255, 240, 220), (255, 94, 77), WHITE, (255, 94, 77), WHITE),
    'pink': ((255, 120, 200), (255, 150, 215), (40, 4, 110), (255, 214, 10), DEEP_INK, (40, 4, 110), WHITE),
}


def _mic(d, main, acc):
    d.rounded_rectangle((-70, -60, 70, 230), 30, fill=main)                       # handle
    d.rectangle((-82, 40, 82, 70), fill=acc)                                        # ring
    d.ellipse((-150, -330, 150, -30), fill=acc)                                     # head
    for i in range(-130, 140, 36):                                                  # grille
        d.line((i, -310, i, -50), fill=main, width=8)
    d.line((-150, -180, 150, -180), fill=main, width=8)
    d.rounded_rectangle((-26, 230, 26, 340), 12, fill=main)                         # cable start


def _vinyl(d, main, acc):
    d.ellipse((-330, -330, 330, 330), fill=(20, 10, 30))
    for r in range(110, 330, 26):
        d.ellipse((-r, -r, r, r), outline=(60, 50, 80), width=3)
    d.ellipse((-105, -105, 105, 105), fill=acc)
    d.ellipse((-14, -14, 14, 14), fill=(20, 10, 30))
    d.arc((-280, -280, 280, 280), 200, 240, fill=(120, 110, 150), width=10)        # shine


def _ticket(d, main, acc):
    d.rounded_rectangle((-340, -190, 340, 190), 30, fill=main)
    for cy in (-190, 190):                                                          # notches
        d.ellipse((110 - 36, cy - 36, 110 + 36, cy + 36), fill=(0, 0, 0, 0))
    for yy in range(-150, 160, 34):                                                 # perforation
        d.rectangle((106, yy, 114, yy + 16), fill=acc)
    d.rounded_rectangle((-290, -130, 60, -70), 14, fill=acc)
    d.rounded_rectangle((-290, -30, 20, 10), 12, fill=acc)
    d.rounded_rectangle((-290, 50, -40, 90), 12, fill=acc)
    d.ellipse((165, -60, 285, 60), outline=acc, width=14)                           # stamp


def _mask(d, main, acc):
    # A Fasching eye mask: two rounded lobes with eye holes, a stick and feathers.
    d.polygon([(-330, -60), (-260, -150), (-80, -150), (0, -90), (80, -150), (260, -150), (330, -60),
               (280, 90), (120, 120), (0, 60), (-120, 120), (-280, 90)], fill=main)
    d.ellipse((-230, -90, -80, 30), fill=(0, 0, 0, 0))
    d.ellipse((80, -90, 230, 30), fill=(0, 0, 0, 0))
    for i, a in enumerate((-35, -10, 15)):
        x = 250 + i * 40
        d.ellipse((x - 40, -420 + i * 30, x + 40, -140), fill=acc)
    d.line((300, 60, 380, 360), fill=main, width=22)


def _skate(d, main, acc):
    # An ice skate: boot, laces, blade.
    d.polygon([(-220, -300), (-40, -300), (-20, -40), (260, 20), (290, 150), (-240, 150)], fill=main)
    for yy in range(-250, -40, 50):
        d.line((-60, yy, -10, yy + 20), fill=acc, width=10)
    d.rectangle((-200, 150, -170, 230), fill=(200, 200, 210))
    d.rectangle((200, 150, 230, 230), fill=(200, 200, 210))
    d.rounded_rectangle((-300, 225, 330, 255), 15, fill=(220, 225, 235))


MOTIFS = {'mic': _mic, 'vinyl': _vinyl, 'ticket': _ticket, 'mask': _mask, 'skate': _skate}


def motif_frame(spec, t):
    bg, rays, main, acc, text_c, pill, pill_text = MOTIF_PALETTES[spec.get('palette', 'violet')]
    img = Image.new('RGBA', (W, H), bg + (255,))
    d = ImageDraw.Draw(img)
    cx, cy = W // 2, 900
    turn = 6 * t  # the rays turn slowly
    for i in range(18):
        a0 = math.radians(i * 20 + turn)
        a1 = math.radians(i * 20 + 10 + turn)
        d.polygon([(cx, cy), (cx + 2000 * math.cos(a0), cy + 2000 * math.sin(a0)),
                   (cx + 2000 * math.cos(a1), cy + 2000 * math.sin(a1))], fill=rays + (255,))
    # The object: drawn at 2x on its own layer, pops in, then rocks gently.
    obj = Image.new('RGBA', (900, 900), (0, 0, 0, 0))
    od = ImageDraw.Draw(obj)
    od.ellipse((40, 40, 860, 860), fill=bg + (255,))  # a calm disc behind it
    sub = Image.new('RGBA', (900, 900), (0, 0, 0, 0))

    class Shift:  # draw with the origin in the middle of the layer
        def __init__(self, dd):
            self.dd = dd

        def __getattr__(self, name):
            fn = getattr(self.dd, name)

            def call(xy, *a, **kw):
                if isinstance(xy, list):
                    xy = [(x + 450, y + 450) for x, y in xy]
                else:
                    xy = tuple(v + 450 for v in xy)
                for key in ('fill', 'outline'):
                    if key in kw and kw[key] is not None and len(kw[key]) == 3:
                        kw[key] = kw[key] + (255,)
                return fn(xy, *a, **kw)
            return call

    MOTIFS[spec['motif']](Shift(ImageDraw.Draw(sub)), main, acc)
    obj.alpha_composite(sub)
    k = ease((t - 0.05) / 0.5)
    scale = 0.9 * (0.4 + 0.6 * k) * (1 + 0.04 * math.sin(t * 2.4))
    angle = -8 + 6 * math.sin(t * 1.7)
    o = obj.resize((int(900 * scale), int(900 * scale)), Image.LANCZOS).rotate(angle, resample=Image.BICUBIC,
                                                                            expand=True)
    o.putalpha(o.getchannel('A').point(lambda v: int(v * min(1, k * 1.5))))
    img.alpha_composite(o, (cx - o.width // 2, cy - o.height // 2))
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    kicker, *lines = spec['hook']
    label = lines[-1] if len(lines) > 1 else ''
    lines = lines[:-1] if label else lines
    a = int(255 * ease((t - 0.1) / 0.3))
    font = fit(d, kicker, 'black', 84, W - 160)
    kw = d.textlength(kicker, font=font)
    d.text(((W - kw) / 2, 410), kicker, font=font, fill=text_c + (a,))
    y = 1330
    for i, line in enumerate(lines):
        k2 = ease((t - 0.45 - i * 0.2) / 0.35)
        font = fit(d, line, 'black', 110, W - 140)
        lw = d.textlength(line, font=font)
        d.text(((W - lw) / 2 + 4, y + 6 + int(30 * (1 - k2))), line, font=font, fill=(0, 0, 0, int(60 * k2)))
        d.text(((W - lw) / 2, y + int(30 * (1 - k2))), line, font=font, fill=text_c + (int(255 * k2),))
        y += int(font.size * 1.08)
    if label:
        k3 = ease((t - 0.85) / 0.35)
        a3 = int(255 * k3)
        font = fit(d, label, 'black', 62, W - 260)
        lw = d.textlength(label, font=font)
        d.rounded_rectangle(((W - lw) / 2 - 40, y + 14, (W + lw) / 2 + 40, y + 116), 51, fill=pill + (a3,))
        d.text(((W - lw) / 2, y + 26), label, font=font, fill=pill_text + (a3,))
    img = Image.alpha_composite(img, layer)
    lg = logo(150)
    if sum(bg) > 500:  # the white logo on a violet tab on light colours
        tab = Image.new('RGBA', (lg.width + 40, lg.height + 28), (0, 0, 0, 0))
        ImageDraw.Draw(tab).rounded_rectangle((0, 0, tab.width - 1, tab.height - 1), 24, fill=VIOLET + (255,))
        tab.alpha_composite(lg, (20, 14))
        lg = tab
    img.alpha_composite(lg, ((W - lg.width) // 2, 245))  # inside the grid's 3:4
    return img.convert('RGB')


STYLES = {'munich': munich_frame, 'type': type_frame, 'app': app_frame, 'motif': motif_frame}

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
    'a-app-liste': {'style': 'app', 'screen': '2027-01-11/liste.jpg',
                    'hook': ['Neu', 'hyve up', 'ist live', 'Jetzt in der Beta']},
    'd-motif-mic': {'style': 'motif', 'motif': 'mic', 'palette': 'violet',
                    'hook': ['Bühne frei', 'Open Mic, Slam', '& Karaoke', '5 Abende']},
    'd-motif-vinyl': {'style': 'motif', 'motif': 'vinyl', 'palette': 'yellow',
                      'hook': ['Freitag, 22 Uhr', 'Wo läuft', 'deine Musik?', '5 Partys']},
    'd-motif-mask': {'style': 'motif', 'motif': 'mask', 'palette': 'teal',
                     'hook': ['Fasching', 'in München', 'ohne Plan?', '5 Tipps']},
    'd-motif-ticket': {'style': 'motif', 'motif': 'ticket', 'palette': 'pink',
                       'hook': ['Unter 10 €', 'Dein Wochenende', 'für wenig Geld', '5 Ideen']},
    'd-motif-skate': {'style': 'motif', 'motif': 'skate', 'palette': 'violet',
                      'hook': ['Letzte Chance', 'Eislaufen', 'am Stachus', '5 Ideen']},
}

if __name__ == '__main__':
    out = pathlib.Path(__file__).resolve().parent.parent / 'social' / 'cover-styles'
    out.mkdir(exist_ok=True)
    for name, spec in SAMPLES.items():
        STYLES[spec['style']](spec, 2.2).save(out / f'{name}.jpg', quality=85)
        print(out / f'{name}.jpg')
