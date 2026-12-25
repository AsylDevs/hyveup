# Content plan, part 3: the quiet beta and Fasching (weeks 10–15)

Status: 28.11.2026 (growth run). Continues `december.md` (ends Sun 3 Jan) up to the end of the
quiet beta (checkpoint Fri 5 Feb, Fasching until Tue 9 Feb). Same five formats as `plan.md` (A
Thursday roundup, B Deal-Drop, C Spot-Check, D Studi-Hacks, E build in public), same rules ("Rules
that keep the account safe" in `plan.md`), same route (Reels queued in `marketing/social/queue/`,
posted by GitHub Actions after a merge into `main`). Posts are German ("du"); notes are English.
The beta's own texts (waitlist e-mail, beta Reel, stories, Telegram, partner kit) are in
`marketing/beta/announcement.md`; this file plans the posts around them. Nothing is posted.

## What changes in January

- **The call to action changes on Thu 7 Jan.** Until then every post ends on the waitlist
  (`hyveup.de/willkommen`). From 7 Jan the end card and caption say **"Jetzt in der Beta: hyve up
  im App Store und bei Google Play (Link in Bio)"**, but only once both store links work (Tue 5 Jan
  check in `marketing/beta/README.md`). If only Android is out: "Jetzt für Android, iPhone folgt".
  `roundup.py` does this by itself for posts dated from 7 Jan (`cta`: `beta`, or `android`).
- **Partners first, now with real deals.** From 7 Jan card 1 of every roundup is a partner event
  with its deal, if one exists. A roundup with a partner deal is "Werbung" only if the partner
  pays or gives us something; free listings are not, so no label (check `plan.md` rules again if
  a partner offers money).
- **Goal:** installs and first vouchers (beta targets: 300 installs, 50 vouchers, `docs/STRATEGY.md`).
  Every Reel shows one thing the app does (the map, a deal, saving an event), not only events.
- **Two Reels a week is enough.** Thursday roundup plus one more (Deal-Drop, Studi-Hack or a
  founder post). The owner is busy with calls and partners; no daily posting.

- **New covers on every Reel (owner, 24 Dec; a must).** No more party / concert / dancing photo
  with the dark overlay and centred text: every cover differs from the last 4 posts in picture AND
  layout, and the Reel's opening changes with it (the cover is its frame at 2.2 s). Styles live in
  `marketing/video/covers.py` and are picked per post with `'style'` in `roundup.py`. Plan (change
  it if a style looks tired; check `marketing/social/covers_overview.py` before queuing):

  | Post | Cover style |
  |---|---|
  | 20 Silvester (Mon 28 Dec) | c Munich illustration, fireworks over the skyline (done 25 Dec) |
  | 22 Roundup #9 (Thu 7 Jan) | b Bold type, e.g. "2027" or "0 €" on coral / yellow |
  | 23 Beta Reel (Mon 11 Jan) | a App: the list with the partners' real events in a phone (built and rendered 25 Dec, `beta_reel.py`; queued with a hold until 5 Jan) |
  | 24 Roundup #10 (Thu 14 Jan) | d Topic motif (built 25 Dec): mic for a stage/slam roundup, vinyl for parties, ticket for cheap nights |
  | 26 Roundup #11 (Thu 21 Jan) | c Munich illustration, snow / dusk palette |
  | 27 Roundup #12 (Thu 28 Jan) | b Bold type in another colour, or d with a Fasching mask |
  | 28 Fasching tips (Thu 4 Feb) | d Fasching mask, or e an owner photo if there is one |

  Owner photos go in `marketing/content/assets/owner-photos/` (style e); use new ones first.

## Dates that shape the plan (checked 28 Nov on muenchen.de)

| Date | What | Consequence |
|---|---|---|
| until Sun 10 Jan | Münchner Eiszauber, Karlsplatz (Stachus), daily from 10:30, 8–14 € by slot | Last card in the 7 Jan roundup ("letztes Wochenende") |
| Thu 7 Jan | Apps public (quiet beta) | New end card from this Reel on |
| Mon 11 Jan | Beta announcement (waitlist e-mail, Reel at 18:00, Telegram) | The beta Reel (`announcement.md` §3) is the week's second post |
| Sat 16 Jan | LMU Uni-Ball, Große Aula, from 18:30, 89 € / erm. 59 €, tickets online from 16 Dec (unikult.lmu.de) | Card in the 14 Jan roundup (outreach round 5 asks UniKult first) |
| Sat 23 Jan | fastfood theater Improcup 2027 starts, Schlachthof, 20:00 (in-muenchen.de) | Card in the 21 Jan roundup |
| Sun 31 Jan | Faschingsumzug der Damischen Ritter, 13:13, Isartor → Rosental → Kaufingerstraße, then stage at Marienplatz, free (muenchen.de) | Fasching teaser in the 28 Jan roundup |
| Fri 5 Feb | Last day of lectures; beta checkpoint | Founder post "4 Wochen Beta" (format E) |
| Sun 7 – Tue 9 Feb | "München narrisch": street Fasching in the pedestrian zone (Neuhauser/Kaufingerstraße), stages at Marienplatz and Stachus, daily from 12:00 (2026 times; 2027 programme not out yet), free | Fasching roundup on Thu 4 Feb |
| Tue 9 Feb | Tanz der Marktweiber, Viktualienmarkt (stage at the Maibaum), 10:00–19:00, the dance at 11:00, free | Card in the Fasching roundup |
| from Mon 8 Feb | Exams and semester break | After Fasching: Studi-Hacks for the exam weeks, fewer party posts |

## The posts

### Week 10 (4.–10.1.): Apps go public

**Post 22 · Thu 7 Jan · A · Roundup #9 "Neues Jahr, neue Spots: 5 Ideen fürs Wochenende"**
- Hook: **"Das erste Wochenende 2027. Hier geht was."**
- Cards: partner event(s) first, Eiszauber's last weekend (until Sun 10 Jan), three events from the
  listings. First Reel with the beta end card. Pick on Tue 5 Jan (the growth run that also checks
  the store links).
- Prepared 25 Dec (end-of-week sprint): rendered and queued with a hold
  (`queue/2027-01-07-roundup-9.json`): Glockenbachwerkstatt (Arcane Allies, Monkey Pepper Session),
  Substanz (Fr Seaside / Sa 2000's Dampfer), Eiszauber's last weekend, Museumssonntag (1 € at the
  Pinakothek der Moderne and Museum Brandhorst). On 5 Jan only re-check, switch the CTA if needed,
  re-render.

### Week 11 (11.–17.1.): Tell the circle

**Post 23 · Mon 11 Jan 18:00 · Beta Reel** (script, caption and stories: `announcement.md` §3;
rendered on Tue 5 Jan).

**Post 24 · Thu 14 Jan · A · Roundup #10 "Semester-Endspurt: 5 Abende vor den Prüfungen"**
- Cards: partner event(s), LMU Uni-Ball (Sat 16 Jan, if UniKult agrees to the listing or at least
  the card stays factual: date, place, price), three events. Pick on Tue 12 Jan.

### Week 12 (18.–24.1.): Show the app

**Post 25 · Sun 17 Jan or Tue 19 Jan · C · "So funktioniert ein hyve-up-Deal in 15 Sekunden"**
- Screen recording on a phone (owner, 15 s): open the map → tap an event → "Voucher sichern" →
  the code. Text only on screen, no voice needed. Caption: which partner deal is live this week.
  Needs a live partner deal; otherwise skip and post a Studi-Hack.

**Post 26 · Thu 21 Jan · A · Roundup #11**, with the Improcup's first night (Sat 23 Jan) if still
on sale. Pick on Tue 19 Jan. Same week: the Deal-Drop (format B) for the partner with the best
deal, as the beta run sheet says.

### Week 13 (25.–31.1.): Reviews and the Fasching teaser

**Post 27 · Thu 28 Jan · A · Roundup #12 "Fasching geht los: Umzug am Sonntag + 4 Ideen"**
- Card 1 after partners: Faschingsumzug der Damischen Ritter, Sun 31 Jan, 13:13 at the Isartor,
  free. Pick on Tue 26 Jan.

### Week 14 (1.–7.2.): Last week of lectures, checkpoint

**Post 28 · Thu 4 Feb · D · "Fasching in München: 5 Tipps, 4 davon gratis"**
- Hook: **"Fasching in München, ohne 30 € für einen Ball."**
- Cards: München narrisch (So 7. – Di 9.2., Fußgängerzone, from 12:00, free), Tanz der
  Marktweiber (Di 9.2., 11 Uhr, Viktualienmarkt, free), one Faschingsparty in a club (from the
  listings or a partner), the Damische Ritter/Narrhalla stage programme if published, and a practical
  "Gut zu wissen" card (getting there by U-Bahn, anything the city announces for 2027), facts
  checked then.
  Pick and render on Mon 1 Feb (run sheet), re-check the 2027 stage times then.

**Post 29 · Fri 5 Feb or Sun 7 Feb · E · "4 Wochen Beta: das haben wir gelernt"** (owner on
camera, by hand): real numbers from the scorecard only, one thing users loved, one thing we fix,
"Danke an die ersten [n] Partner". Never invent numbers.

### Week 15 (8.–14.2.): Fasching, then exams

Rosenmontag (8 Feb) and Faschingsdienstag (9 Feb) get Stories only (poll "Gehst du zum
Viktualienmarkt?", a repost of partner Fasching nights). No Reel: people are out, not scrolling.

**Post 30 · Thu 11 Feb · D · "Prüfungsphase: 5 Orte zum Lernen, die nicht die Bib sind"**
- Ideas to check then: cafés with long hours and Wi-Fi, the Stabi/UB opening hours in the exam
  weeks, a quiet partner bar in the afternoon, Englischer Garten walk as the break. Facts from the
  libraries' own pages only. Pick on Tue 9 Feb.

## Re-checks and picks for the growth runs

| Run | What |
|---|---|
| Tue 5 Jan | Store links work? Switch the end card; render the beta Reel; pick and render Roundup #9 |
| Tue 12 Jan | Pick and render Roundup #10 (Uni-Ball card: ticket sale and price on unikult.lmu.de) |
| Tue 19 Jan | Pick and render Roundup #11 (Improcup on sale?); Deal-Drop if a partner deal is live |
| Tue 26 Jan | Pick and render Roundup #12 (Damische Ritter route and time on muenchen.de) |
| Mon 1 Feb | Pick and render post 28 (München narrisch 2027 stage times, Tanz der Marktweiber, a club night) |
| Tue 9 Feb | Pick and render post 30 (library hours in the exam weeks) |

## Open points for the owner

- The Instagram token: if it was renewed in December (see `december.md`), nothing to do; the
  Monday check would show a failure otherwise.
- Post 25 (screen recording of a deal) and post 29 (founder post) need you; the rest the runs
  render.

## Sources (read 28 Nov 2026)

- München narrisch 2027 (7.–9.2., Fußgängerzone, Bühnen Marienplatz und Stachus, frei):
  https://www.muenchen.de/veranstaltungen/muenchen-narrisch-2027
- Tanz der Marktweiber 2027 (Di 9.2., 10–19 Uhr, Auftritt 11 Uhr, Viktualienmarkt, frei):
  https://www.muenchen.de/veranstaltungen/party/faschingsparty/tanz-der-marktweiber-2027
- Faschingsumzug der Damischen Ritter 2027 (So 31.1., 13:13, Isartor → Kaufingerstraße, frei):
  https://www.muenchen.de/veranstaltungen/faschingsumzug-der-damischen-ritter-2027
- Eiszauber until 10.1.2027: https://www.muenchen.de/veranstaltungen/freizeit/weihnachtsmarkt-christkindlmarkt/muenchner-eiszauber
- Uni-Ball 16.1.2027: https://www.unikult.lmu.de/uni-ball/
- Improcup 2027: https://www.in-muenchen.de/events/fastfood-theater-improcup-2027.html
