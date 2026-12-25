"""Render the Thursday roundup Reel "Was geht am Wochenende?" (format A of marketing/content/plan.md).

    pip install fonttools brotli --break-system-packages   # once, to read the Rubik .woff2 files
    python3 marketing/video/roundup.py 2026-11-05          # writes public/social/roundup-<date>.mp4 + cover

1080×1920, 30 fps, H.264, no sound (add a sound in the app if posting by hand). About 21 s:
hook (2.6 s) · five event cards (3.2 s each) · end card (2.4 s).

Event cards are text only on purpose: venue photos and flyers need the venue's written OK
(content plan, "Rules that keep the account safe").

The hook (opening, and its frame at 2.2 s is the cover) has a cover style per post: 'style' in the
ROUNDUPS entry, see covers.py ('munich' = drawn Munich skyline, 'type' = one huge word on a strong
colour). Since 24 Dec 2026 (owner) every Reel's cover must differ from the last 4 posts in picture
AND layout; no 'photo' style (party/concert/dancing with the dark overlay) for new posts. Check with
`python3 marketing/social/covers_overview.py` before queuing.
Add a new weekend by adding an entry to ROUNDUPS; check every event the Wednesday before posting.
"""
import pathlib
import subprocess
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from render import BG, F, PHOTOS, LOGO, VIOLET, WHITE, W, H, FPS, cover, ease, text_center  # noqa: E402
from covers import STYLES  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
OUT = ROOT / 'public' / 'social'
LILAC = (225, 210, 255)
YELLOW = (255, 214, 10)

# date of the post -> hook photo, hook lines, five events (day, what, where, when, price, free?)
ROUNDUPS = {
    '2026-11-05': {
        'photo': 'dancing.jpg',
        'hook': ['5 Dinge für dein', 'Wochenende', 'in München', '(Nr. 4 ist gratis)'],
        'events': [
            ('SA 7.11.', 'Katzenclub Festival', 'Feierwerk · Hansastraße 39',
             'ab 17:30 · Dark Wave & Post-Punk', 'ab 48 €', False),
            ('SA 7.11.', 'Eine Techno-Sinfonie', 'Bergson Kunstkraftwerk',
             '18 & 20 Uhr · Jazzrausch Bigband', 'Tickets online', False),
            ('SO 8.11.', 'Krishna: Religion,\nKunst & Popkultur', 'Museum Fünf Kontinente',
             'letzter Tag · 9:30–17:30', '6 € · erm. 5 €', False),
            ('FR + SA', 'Flohmarkt\nOlympiapark', 'Olympiapark · U3 Olympiazentrum',
             'Fr + Sa · 7–16 Uhr · Vintage & Trödel', 'Eintritt frei', True),
            ('SO 8.11.', 'Mina Richman live', 'Milla · Glockenbachviertel',
             'Pop · "Different Flavours of Being Happy"', 'ab 26 €', False),
        ],
    },
    '2026-11-12': {
        'photo': 'concert.jpg',
        'hook': ['Noch nichts vor?', 'Diese 5 Events', 'lohnen sich', '(Nr. 3 ist gratis)'],
        'events': [
            ('FR 13.11.', 'Papa Roach', 'Olympiahalle · Olympiapark',
             '19 Uhr · mit Landmvrks & Sleep Theory', 'nur noch wenige Tickets', False),
            ('SA 14.11.', '90s Super Show', 'Olympiahalle · Olympiapark',
             'ab 17 Uhr · Vengaboys, Loona, Oli.P', 'Tickets online', False),
            ('FR – SO', 'Münchner\nBücherschau', 'Haus der Kunst · Westflügel',
             'täglich 8–22 Uhr · über 10.000 Bücher', 'Eintritt frei', True),
            ('SA 14.11.', 'Hi! Spencer live', 'Backstage Halle',
             '20 Uhr · Indie-Punk · "Immernie"-Tour', 'ab 39 €', False),
            ('SO 15.11.', 'Fatoumata\nDiawara', 'Muffathalle · Haidhausen',
             '20 Uhr · Afro-Pop & Jazz aus Mali', 'ab 48 €', False),
        ],
    },
    # Roundup #3 (post 7 of the content plan). Events checked 6 Nov in public listings; Sunday
    # 22 Nov is Totensonntag (stiller Tag: no parties, the Christkindlmarkt is closed), so the
    # Sunday picks are an exhibition and a seated jazz concert. Re-check Wed 18 Nov.
    '2026-11-19': {
        'photo': 'concert.jpg',
        'hook': ['Glühwein-Start', '+ 4 Ideen fürs', 'Wochenende', '(Nr. 1 ist gratis)'],
        'events': [
            ('FR 20.11.', 'Christkindlmarkt\nEröffnung', 'Marienplatz · 138 Stände',
             '17 Uhr Christbaum-Beleuchtung', 'Eintritt frei', True),
            ('FR 20.11.', 'Beast in Black', 'Zenith · Lilienthalallee 29',
             '19 Uhr · Metal · mit Sonata Arctica', 'Tickets online', False),
            ('SA 21.11.', 'Jazzrausch\nBigband: Euphoria', 'Bergson Kunstkraftwerk · Barbastelle',
             '19 Uhr · Album-Release im Club', 'Tickets online', False),
            ('SA + SO', 'Eisbach\nTreasures', 'Haus der Kunst',
             'Fundstücke aus dem Eisbach · bis 7.2.', 'Tickets vor Ort', False),
            ('SO 22.11.', 'Lakecia Benjamin', 'Bergson · Elektra Tonquartier',
             '18:30 · Jazz · "We Dream"', 'Tickets online', False),
        ],
    },
    # Roundup #4 (post 10 of the content plan), first Advent weekend 27–29 Nov. Events from the
    # mvp.de concert listing on 8 Nov (prices "ab", no start times or sold-out flags there, so the
    # cards show the genre instead of a time); Tollwood from posts 5 and 9 (24.11.–23.12., free).
    # Re-check Wed 25 Nov: start times, sold out, and a Sunday pick if one turns up.
    '2026-11-26': {
        'photo': 'party.jpg',
        'hook': ['Erstes', 'Advents-', 'wochenende:', '5 Ideen (2x gratis)'],
        'events': [
            ('FR 27.11.', 'NIVO', 'Sugar Shack · Werksviertel',
             'Pop · "Fade Away"-Tour · 20 Uhr', '18 €', False),
            ('FR 27.11.', 'Niklas Dee', 'Backstage Halle',
             'Electro · "Keiner kennt mich"-Tour · 20 Uhr', 'ab 30 €', False),
            ('FR – SO', 'Tollwood\nWinterfestival', 'Theresienwiese · U4/U5',
             'erstes Wochenende · Kultur meist gratis', 'Eintritt frei', True),
            ('FR + SA', 'Dicht &\nErgreifend', 'Kesselhaus · Lilienthalallee 29',
             'Bairischer Rap · 20 Uhr', 'ab 59 €', False),
            ('SO 29.11.', 'Adventsmusik', 'Rathausbalkon · Marienplatz',
             'erster Advent · live vom Balkon', 'ab 17:15 · 0 €', True),
        ],
    },
    # Roundup #5 (post 12 of marketing/content/december.md), second Advent weekend 4–6 Dec.
    # Picked early on Sat 28 Nov (growth run) from the mvp.de concert listing (prices "ab", no
    # start times or sold-out flags there, so the cards show the genre); Tollwood from posts 5
    # and 9 (24.11.–23.12., free). Re-checked Wed 2 Dec on in-muenchen.de, mvp.de and muenchen.de:
    # all on, none sold out or cancelled; start times added; no partner event yet.
    '2026-12-03': {
        'photo': 'concert.jpg',
        'hook': ['2. Advent:', '5 Ideen, nur', 'eine davon', 'mit Glühwein'],
        'events': [
            ('SA 5.12.', 'HALLER', 'Backstage · Reitknechtstraße',
             '20 Uhr · Pop · live in München', 'ab 35 €', False),
            ('SA 5.12.', 'Chloe Slater', 'Rote Sonne · Maximiliansplatz',
             '19:30 Uhr · Indie-Rock · "Riot Youth"', 'ab 29 €', False),
            ('SA 5.12.', 'Ikokuya', 'Feierwerk · Orangehouse',
             '20:30 Uhr · J-Pop-Covers live', 'ab 9 €', False),
            ('SO 6.12.', 'Tonic Walter', 'Muffathalle · Haidhausen',
             '20 Uhr · Electro · "II"-Tour', 'ab 39 €', False),
            ('FR – SO', 'Tollwood\nWinterfestival', 'Theresienwiese · U4/U5',
             'Sa + So ab 11 Uhr · mit Glühwein', 'Eintritt frei', True),
        ],
    },
    # Roundup #6 (post 15 of marketing/content/december.md), picked early on 28 Nov from the
    # mvp.de München concert listing (from=120/160) and technoairlines.com (Rote Sonne, 9 Nov).
    # No start times on the listing except the club night; re-check on Wed 9 Dec.
    '2026-12-10': {
        'photo': 'party.jpg',
        'hook': ['Noch 1 Woche Uni,', 'dann Ferien.', 'Das Wochenende', 'davor: 5 Ideen'],
        'events': [
            ('FR 11.12.', 'Sustain!', 'Rote Sonne · Maximiliansplatz',
             'ab 23 Uhr · Techno mit QBZ & GEST', 'Tickets online', False),
            ('FR 11.12.', 'Megaloh, Umse\n& Lakmann', 'Backstage Halle',
             '20 Uhr · Deutschrap, drei an einem Abend', 'ab 50 €', False),
            ('SA 12.12.', 'Mambo Kurt', 'STROM · Lindwurmstraße',
             '20 Uhr · Party-Hits auf der Heimorgel', 'ab 29 €', False),
            ('SO 13.12.', 'viko & penglord', 'Ampere · Muffatwerk',
             '20 Uhr · "Aquarium"-Tour 2026', 'ab 38 €', False),
            ('SO 13.12.', 'Krampuslauf', 'Frauenplatz bis Altes Rathaus',
             '15 Uhr · über 300 Krampusse & Perchten', '0 €', True),
        ],
    },
    # Roundup #7 (post 17 of the December plan), last weekend before Christmas 18–20 Dec, picked
    # early on 28 Nov from the mvp.de concert listing and muenchen.de. Re-check Wed 16 Dec.
    '2026-12-17': {
        'photo': 'concert.jpg',
        'hook': ['Letzte Chance', 'vor Weihnachten:', '5 Events am', 'Wochenende'],
        'events': [
            ('FR 18.12.', 'Indie Friday', 'Substanz · Ruppertstraße 28',
             'Indie-Disco mit wechselnden DJs', 'ab 18:30 Uhr', False),
            ('SA 19.12.', 'Blackout Problems', 'Muffathalle · Haidhausen',
             '20 Uhr · Jahresabschluss-Show', 'ab 39 €', False),
            ('SO 20.12.', 'Mola', 'Muffathalle · Haidhausen',
             '20 Uhr · "Weihnachten Brutal"', 'ab 43 €', False),
            ('SO 20.12.', 'Pink Christmas', 'Stephansplatz · Glockenbachviertel',
             'letzter Tag · Travestieshow', '14–22 Uhr', False),
            ('FR – SO', 'Tollwood\nWinterfestival', 'Theresienwiese · U4/U5',
             'letztes Wochenende · bis 23.12.', 'Eintritt frei', True),
        ],
    },
    # Format D ("München-Hacks für Studis"), post 5 of the content plan. Same cards; its own
    # file name and save line. Facts checked 3 Nov on muenchen.de, re-checked 15 Nov (Eisbach card
    # softened: the wave's autumn 2026 status could not be confirmed).
    '2026-11-15': {
        'file': 'studi-gratis-2026-11-15',
        'photo': 'party.jpg',
        'hook': ['Studi in München', 'und pleite?', 'Diese 5 Sachen', 'kosten (fast) nix'],
        'save': 'Speichern fürs Monatsende',
        'events': [
            ('JEDEN TAG', 'Englischer Garten\n+ Eisbach', 'Monopteros · Haus der Kunst',
             'Mit Glück siehst du Surfer · U3/U6 Universität', '0 €', True),
            ('JEDEN ABEND', 'Sonnenuntergang\nOlympiaberg', 'Olympiapark · U3 Olympiazentrum',
             'Mitte Nov. gegen 16:35 · Blick auf die Stadt', '0 €', True),
            ('DI – SO', 'NS-Dokumentations-\nzentrum', 'Max-Mannheimer-Platz · U2 Königsplatz',
             'Dauer- & Wechselausstellung', 'Eintritt frei', True),
            ('SONNTAGS', 'Museum für 1 €', 'Pinakotheken · Brandhorst · Glyptothek',
             'Dauerausstellungen · meist 10–18 Uhr', '1 €', False),
            ('AB 24.11.', 'Tollwood\nWinterfestival', 'Theresienwiese · U4/U5',
             'Markt der Ideen · 90 % der Kultur gratis', 'Eintritt frei', True),
        ],
    },
    # Format D, post 9 of the content plan ("Weihnachtsmärkte, die nicht der Marienplatz sind").
    # Dates checked 5 Nov (in-muenchen.de, haidhauser-weihnachtsmarkt.de, muc-blog.com); re-check
    # the Monday before (23 Nov). The pill shows hours, not a price: only Tollwood states free entry.
    '2026-11-24': {
        'file': 'weihnachtsmaerkte-2026-11-24',
        'photo': 'party.jpg',
        'hook': ['Marienplatz', 'ist voll.', 'Geh lieber hierhin', '5 Weihnachtsmärkte'],
        'save': 'Speichern für den ersten Glühwein-Abend',
        'events': [
            ('BIS 23.12.', 'Tollwood\nWinterfestival', 'Theresienwiese · U4/U5',
             'Markt der Ideen · Kultur meist gratis', 'Eintritt frei', True),
            ('BIS 23.12.', 'Mittelalter-\nmarkt', 'Wittelsbacherplatz · U Odeonsplatz',
             'Adventsspektakel · Programm am Wochenende', 'tägl. 11–21 Uhr', False),
            ('BIS 20.12.', 'Pink\nChristmas', 'Stephansplatz · Glockenbachviertel',
             'queerer Markt · DJ ab 18 Uhr', 'ab 16 Uhr', False),
            ('BIS 24.12.', 'Haidhauser\nWeihnachtsmarkt', 'Weißenburger Platz · S Rosenheimer Pl.',
             'Kunsthandwerk rund um den Brunnen', 'tägl. 11–21 Uhr', False),
            ('MI – SO', 'Chinesischer\nTurm', 'Englischer Garten · bis 23.12.',
             'Markt unter der Pagode im Park', 'ab 11:30 Uhr', False),
        ],
    },
    # Format D, post 20 of marketing/content/december.md ("Silvester in München: von 0 € bis
    # 40 €"). Checked 10 Nov: Tollwood party from 19:00, 38,50 € (erm. 33 €) per in-muenchen.de,
    # no fireworks on the grounds; viewpoints from mitvergnuegen.com (2025); rules card from the
    # city's 2025/26 page (2026/27 not out yet). Re-check Wed 23 Dec, re-render if anything changed.
    '2026-12-28': {
        'file': 'silvester-2026-12-28',
        # New cover (owner, 24 Dec: no more repeated photo covers): style c, fireworks over the
        # Munich skyline, text top left. Facts, cards, caption and time unchanged.
        'style': 'munich',
        'palette': 'night',
        'hook': ['Silvester', 'in München', 'ohne 200 €-Gala', '5 Tipps ab 0 €'],
        'save': 'Speichern für den 31.',
        'events': [
            ('DO 31.12.', 'Tollwood\nSilvesterparty', 'Theresienwiese · U4/U5',
             'ab 19 Uhr · Live-Musik · Mitternachtswalzer', '38,50 € · erm. 33 €', False),
            ('UM 0:00', 'Olympiaberg', 'Olympiapark · U3 Olympiazentrum',
             'Feuerwerk über der ganzen Stadt', '0 €', True),
            ('UM 0:00', 'Friedensengel', 'Bogenhausen · über der Isar',
             'Blick über Maximilianstraße & Altstadt', '0 €', True),
            ('UM 0:00', 'Monopteros', 'Englischer Garten · U3/U6 Universität',
             'kein Feuerwerk am Chinesischen Turm', '0 €', True),
            ('GUT ZU WISSEN', 'Feuerwerks-\nverbot', 'Marienplatz · Stachus · Viktualienmarkt',
             'Böller im Mittleren Ring verboten', '21–2 Uhr', False),
        ],
    },
    # Roundup #9, post 22 of marketing/content/january-february.md, the first Reel with the beta end
    # card. Prepared 25 Dec (end-of-week sprint), partner events first: Glockenbachwerkstatt and
    # Substanz from scripts/partner-events/events.json (their own programme pages); Eiszauber from
    # muenchen.de (13.11.2026-10.1.2027, daily 10:30-22, 8/10/12/14 EUR by slot, rental extra);
    # Sunday 1 EUR at Pinakothek der Moderne and Museum Brandhorst (pinakothek.de, Sun 10-18).
    # Re-check all five on Tue 5 Jan (hold in the queue file).
    '2027-01-07': {
        'style': 'type',
        'palette': 'coral',
        'big': '2027',
        'hook': ['Das erste Wochenende', 'Hier geht was.', '5 Ideen ab 0 €'],
        'events': [
            ('FR 8.1.', 'Arcane Allies\nx Ubu.zip', 'Glockenbachwerkstatt · Blumenstr. 7',
             'ab 20 Uhr · Konzertabend', 'VVK 15 € · AK 17 €', False),
            ('FR 8.1.', 'Monkey Pepper\nSession', 'Glockenbachwerkstatt · Blumenstr. 7',
             'ab 21:30 · Konzert & offene Session', 'Eintritt frei', True),
            ('FR + SA', 'Indie & Y2K\nim Substanz', 'Substanz · Ruppertstraße 28',
             'ab 18:30 · Fr Seaside · Sa 2000\'s Dampfer', 'Pizza & Drinks', False),
            ('BIS SO 10.1.', 'Eiszauber\nam Stachus', 'Karlsplatz · letztes Wochenende',
             'täglich 10:30–22 Uhr · Leihschuhe vor Ort', '8–14 €', False),
            ('SO 10.1.', 'Museums-\nsonntag', 'Pinakothek der Moderne · Brandhorst',
             '10–18 Uhr · Kunst, Design, Architektur', '1 €', True),
        ],
    },
    # Format D, post 13 of marketing/content/december.md ("Winter in München unter 10 €"). Checked
    # 17 Nov on muenchen.de: Eiszauber 13.11.–10.1., slot 10:30–13 Uhr 8 € (rental extra);
    # Christkindlmarkt page: Adventsmusik from the Rathausbalkon Sun–Thu from 17:15; Krampuslauf
    # Sun 13.12. 15–17 Uhr, free; Tollwood free entry (checked 15 Nov). Re-check Fri 4 Dec.
    '2026-12-06': {
        'file': 'winter-unter-10-2026-12-06',
        'photo': 'party.jpg',
        'hook': ['Winter in München', 'mit nur 10 €?', 'Bitte schön:', 'alle 5 für 8 €'],
        'save': 'Speichern fürs Monatsende',
        'events': [
            ('TÄGLICH', 'Eiszauber\nam Stachus', 'Karlsplatz · bis 10. Januar',
             '10:30–13 Uhr · Schlittschuhe extra', '8 €', False),
            ('BIS 23.12.', 'Tollwood\nWinterfestival', 'Theresienwiese · U4/U5',
             'Markt der Ideen · Kultur meist gratis', 'Eintritt frei', True),
            ('SO – DO', 'Adventsmusik\nvom Rathaus', 'Marienplatz · Rathausbalkon',
             'ab 17:15 Uhr · eine halbe Stunde', '0 €', True),
            ('SO 13.12.', 'Krampuslauf', 'Frauenplatz bis Altes Rathaus',
             '15 Uhr · über 300 Krampusse & Perchten', '0 €', True),
            ('TÄGLICH', 'Schlosspark\nNymphenburg', 'Tram 17 · Schloss Nymphenburg',
             'Winterspaziergang am Kanal · 6–18 Uhr', '0 €', True),
        ],
    },
    # Format D, post 18 of marketing/content/december.md ("Über die Feiertage in München?"),
    # picked early on 28 Nov. muenchen.de (28 Nov): Eiszauber 13.11.-10.1., daily from 10:30 incl.
    # 24-26 and 31 Dec, 10:30-13 Uhr 8 €; Tollwood until 23.12., free; 1-euro Sundays (checked
    # 15 Nov); stille Tage page: Heiligabend from 14:00 no dance events. Re-checked Sun 20 Dec:
    # all unchanged except the Alte Pinakothek (pinakothek.de: Sundays 4 € until 5 Apr 2027),
    # so card 4 names the Pinakothek der Moderne and Brandhorst (1 €) instead of "Pinakotheken".
    '2026-12-20': {
        'file': 'feiertage-2026-12-20',
        'photo': 'party.jpg',
        'hook': ['Du bleibst über', 'Weihnachten', 'in München?', 'Dann merk dir das'],
        'save': 'Schick\'s deinem Mitbewohner',
        'events': [
            ('TÄGLICH', 'Eiszauber\nam Stachus', 'Karlsplatz · bis 10. Januar',
             'ab 10:30 · auch am 24., 25. & 26.12.', 'ab 8 €', False),
            ('BIS MI 23.12.', 'Tollwood\nWinterfestival', 'Theresienwiese · U4/U5',
             'die letzten Tage · Markt der Ideen', 'Eintritt frei', True),
            ('JEDEN TAG', 'Winterspaziergang\nan der Isar', 'Flaucher · Englischer Garten',
             'gegen das Weihnachtsessen-Koma', '0 €', True),
            ('SO 27.12.', 'Museum für 1 €', 'Pinakothek der Moderne · Brandhorst',
             'auch Glyptothek · Dauerausstellungen', '1 €', False),
            ('GUT ZU WISSEN', 'Tanzverbot\nan Heiligabend', 'ganz Bayern · stiller Tag',
             '24.12. ab 14 Uhr keine Partys', '14–24 Uhr', False),
        ],
    },
    # Roundup #8 (post 19 of marketing/content/december.md), Wed 23 Dec instead of Thursday
    # (Heiligabend). Only 25-27 Dec. From the mvp.de "Weihnachten" listing (24.-26.12., read
    # 28 Nov, no start times shown) and muenchen.de (Eiszauber). Re-checked Tue 22 Dec: all four
    # still listed on mvp.de (party listing read 17 Dec, no ausverkauft/abgesagt), start times from
    # mvp.de (Isarphilharmonie 19:30, Open Mic 18:00) and in-muenchen.de (Bluekilla 20:00); Deelit
    # shows none. Eiszauber holiday hours confirmed 20 Dec.
    '2026-12-23': {
        'photo': 'concert.jpg',
        'hook': ['Weihnachtsessen', 'überstanden?', 'Hier geht\'s', 'danach weiter'],
        'save': 'Speichern für den 26.',
        'events': [
            ('FR 25.12.', 'Liebe braucht\nkeine Ferien', 'Isarphilharmonie · Gasteig HP8',
             '19:30 Uhr · auch Sa 26.12.', 'ab 56 €', False),
            ('SA 26.12.', 'Deelit\nX-Mas Party', '794 studio',
             'Party am zweiten Feiertag', 'ab 18 €', False),
            ('SA 26.12.', 'Bluekilla', 'Milla · Glockenbachviertel',
             '20 Uhr · Ska zum Feiertag', 'ab 30 €', False),
            ('SA 26.12.', 'Comedy Open Mic', 'Hoftheater München',
             '18 Uhr · LUCKY PUNCH Stand-ups', 'ab 10 €', False),
            ('FR – SO', 'Eiszauber\nam Stachus', 'Karlsplatz · auch an den Feiertagen',
             'ab 10:30 · Abendslot 19:30–22 Uhr', 'ab 8 €', False),
        ],
    },
}

HOOK_LEN, CARD_LEN, END_LEN = 2.6, 3.2, 2.4


def hook_frame(photo, lines, t):
    """Style 'photo', the old look (dark overlay, centred white text, yellow label). Used by every
    post until 23 Dec 2026; don't use it again (owner, 24 Dec)."""
    img = cover(photo, W, H, 1.12 - 0.08 * t / HOOK_LEN).convert('RGBA')
    img = Image.alpha_composite(img, Image.new('RGBA', (W, H), (10, 0, 30, 130)))
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i, line in enumerate(lines):
        k = ease((t - 0.1 - i * 0.35) / 0.3)
        if k <= 0:
            continue
        a = int(255 * k)
        y = 560 + i * 140 + int(40 * (1 - k))
        last = i == len(lines) - 1
        font = F('bold', 72) if last else F('black', 104)
        if last:
            lw = d.textlength(line, font=font)
            d.rounded_rectangle(((W - lw) / 2 - 30, y + 10, (W + lw) / 2 + 30, y + 112), 34,
                                fill=YELLOW + (a,))
            d.text(((W - lw) / 2, y + 18), line, font=font, fill=(30, 0, 80, a))
        else:
            text_center(d, y, line, font, alpha=a)
    return Image.alpha_composite(img, layer).convert('RGB')


def card_frame(n, ev, t):
    day, what, where, when, price, free = ev
    img = BG.copy().convert('RGBA')
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    k = ease(t / 0.4)
    a = int(255 * k)
    dy = int(40 * (1 - k))
    # Big number, top left of the safe zone.
    d.text((90, 260 + dy), f'{n}', font=F('black', 220), fill=(255, 255, 255, int(70 * k)))
    d.text((90, 520 + dy), '/ 5', font=F('bold', 48), fill=LILAC + (a,))
    # Day pill.
    font = F('bold', 54)
    lw = d.textlength(day, font=font)
    d.rounded_rectangle((90, 640 + dy, 90 + lw + 60, 740 + dy), 50, fill=WHITE + (a,))
    d.text((120, 655 + dy), day, font=font, fill=VIOLET + (a,))
    # Title.
    y = 790
    for line in what.split('\n'):
        d.text((90, y + dy), line, font=F('black', 92), fill=WHITE + (a,))
        y += 108
    k2 = ease((t - 0.25) / 0.4)
    a2 = int(255 * k2)
    d.text((90, y + 30), where, font=F('medium', 48), fill=LILAC + (a2,))
    d.text((90, y + 100), when, font=F('medium', 44), fill=LILAC + (a2,))
    # Price, gratis in yellow.
    k3 = ease((t - 0.5) / 0.35)
    a3 = int(255 * k3)
    font = F('black', 64)
    lw = d.textlength(price, font=font)
    fill = YELLOW if free else WHITE
    d.rounded_rectangle((90, y + 200, 90 + lw + 70, y + 310), 55, fill=fill + (a3,))
    d.text((125, y + 215), price, font=font, fill=(30, 0, 80, a3) if free else VIOLET + (a3,))
    return Image.alpha_composite(img, layer).convert('RGB')


# End card call to action. Until the apps are public every Reel points to the waitlist; from the
# beta (Thu 7 Jan 2027, marketing/content/january-february.md) to the stores. A ROUNDUPS entry can
# set 'cta' to 'waitlist', 'beta' (both stores) or 'android' (only Google Play is out yet);
# without it, posts dated from BETA_START get 'beta'. Check on Tue 5 Jan that both links work.
BETA_START = '2027-01-07'
CTAS = {
    'waitlist': (('Alle Events + Deals', 'auf einer Karte'), 'hyveup.de/willkommen'),
    'beta': (('Jetzt in der Beta:', 'hyve up laden'), 'App Store & Google Play'),
    'android': (('Jetzt in der Beta', 'für Android:'), 'bei Google Play'),
}


def cta_for(date, spec):
    return spec.get('cta') or ('beta' if date >= BETA_START else 'waitlist')


def end_frame(logo, t, save='Speichern, damit du\'s Samstag noch findest', cta='waitlist'):
    img = BG.copy().convert('RGBA')
    k = ease(t / 0.4)
    size = int(400 * (0.85 + 0.15 * k))
    lg = logo.resize((size, int(size * logo.height / logo.width)), Image.LANCZOS)
    lg.putalpha(lg.getchannel('A').point(lambda v: int(v * k)))
    img.alpha_composite(lg, ((W - lg.width) // 2, 500 + (400 - size) // 2))
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    a = int(255 * ease((t - 0.3) / 0.4))
    (line1, line2), label = CTAS[cta]
    text_center(d, 1000, line1, F('bold', 62), alpha=a)
    text_center(d, 1080, line2, F('bold', 62), alpha=a)
    a3 = int(255 * ease((t - 0.6) / 0.4))
    font = F('bold', 50)
    lw = d.textlength(label, font=font)
    d.rounded_rectangle(((W - lw) / 2 - 40, 1220, (W + lw) / 2 + 40, 1330), 55, fill=WHITE + (a3,))
    d.text(((W - lw) / 2, 1245), label, font=font, fill=VIOLET + (a3,))
    text_center(d, 1370, save, F('medium', 40),
                fill=LILAC, alpha=a3)
    return Image.alpha_composite(img, layer).convert('RGB')


def render(date):
    spec = ROUNDUPS[date]
    logo = Image.open(LOGO).convert('RGBA')
    style = spec.get('style', 'photo')
    if style == 'photo':
        photo = Image.open(PHOTOS / spec['photo']).convert('RGB')
        parts = [(HOOK_LEN, lambda t: hook_frame(photo, spec['hook'], t))]
    else:
        parts = [(HOOK_LEN, lambda t: STYLES[style](spec, t))]
    for i, ev in enumerate(spec['events']):
        parts.append((CARD_LEN, lambda t, i=i, ev=ev: card_frame(i + 1, ev, t)))
    parts.append((END_LEN, lambda t: end_frame(logo, t, spec.get('save', 'Speichern, damit du\'s Samstag noch findest'),
                                                   cta_for(date, spec))))
    OUT.mkdir(parents=True, exist_ok=True)
    name = spec.get('file', f'roundup-{date}')
    out = OUT / f'{name}.mp4'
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
                frame.save(OUT / f'{name}-cover.jpg', quality=88)
            ff.stdin.write(frame.tobytes())
            last = frame
        prev = last
    ff.stdin.close()
    ff.wait()
    print(out.relative_to(ROOT), f'{out.stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    for d in sys.argv[1:] or list(ROUNDUPS):
        render(d)
