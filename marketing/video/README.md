# First promo video (TikTok / Instagram Reels)

21 s, vertical 1080×1920, 30 fps, H.264, no sound. Three versions that differ only in the hook
(first 3 s), so the owner can post one and test the others later (or use one as a paid-free
"Trial Reel" on Instagram).

| File | Hook (on screen) | Photo |
| --- | --- | --- |
| `out/promo-A.mp4` | „Freitag, 22 Uhr. Und du hast noch keinen Plan?“ | party |
| `out/promo-B.mp4` | „Was geht am Wochenende in München?“ | dancing |
| `out/promo-C.mp4` | „Stop. Bevor du wieder zuhause bleibst …“ | concert |

`out/cover-<A|B|C>.jpg` is the hook frame, for the cover picture.

## Storyboard (all versions)

| Time | Scene | Text |
| --- | --- | --- |
| 0–3 s | Event photo, slow zoom, hook lines pop in one by one | see table above |
| 3–6.6 s | App: Entdecke feed | „Alles, was heute in München geht“ · Partys, Konzerte, Workshops |
| 6.6–10 s | App: list (Heute / Popular) | „Heute, morgen, am Wochenende“ · Finde Events in deiner Nähe |
| 10–13.8 s | App: voucher sheet | „Deals sichern, Code zeigen“ · Gratis-Extras bei Partner-Locations |
| 13.8–17 s | App: organizer page (Club N!) | „Deine Lieblingslocations“ · Alle Events einer Location |
| 17–21 s | End card, logo | „Alle Events + Deals auf einer Karte“ · hyveup.de/willkommen · Bald in München |

The text stays inside the TikTok/Reels safe zone (nothing important in the bottom ~350 px or the
right edge, where the app puts buttons and the caption).

## Before posting (owner)

1. **Sound:** add a trending sound inside TikTok/Instagram (their library is licensed for the
   platform; music added outside the app is not). Cut points are at 3 s, 6.6 s, 10 s, 13.8 s, 17 s.
2. **Photos:** the event photos come from the Figma design. Check where they are from (stock
   licence) before using them in public posts; if unsure, replace them with own clips (same
   storyboard) or render again with other photos (`HOOKS` in `render.py`).
3. **Demo data:** the screens show the sample events (Club N!, dates in January 2025). That is
   fine for "bald in München"; re-render with real partner events once they exist.
4. **Alcohol:** the voucher screen says „Freigetränk“ (no drink shown, no drinking). Keep the
   caption neutral; no "Saufen" jokes (see `marketing/content/plan.md`, safety rules).

## Caption (German, both platforms)

> Freitagabend und keiner weiß, was geht? 🐝 hyve up zeigt dir alle Events in München auf einer
> Karte, mit Deals von Clubs, Bars und Workshops. Bald live: trag dich jetzt auf die Warteliste ein
> (Link in Bio). Welches Event darf nicht fehlen? 👇
> #münchen #muenchen #münchenevents #wochenendeinmünchen #studentenmünchen #hyveup

Link in bio: `https://hyveup.de/willkommen?utm_source=tiktok` (or `utm_source=instagram`).
Best slot from the content plan: Thursday 18–20 Uhr, or as "Post 0" before the plan starts on 5 Nov.

## Render again

```bash
EXPO_OFFLINE=1 npx expo export -p web --output-dir dist
python3 marketing/store/capture.py                       # app screens into marketing/store/raw/
pip install fonttools brotli --break-system-packages     # once (Rubik is stored as .woff2)
python3 marketing/video/render.py            # all three, or e.g. `render.py B`; about 75 s each
```

Texts, timings and photos are at the top of `render.py`.
