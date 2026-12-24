> **Owner-Entscheidung 04.12.2026: Jede Organizer-Mail fragt vor allem um Erlaubnis.**
> Kern jeder Erstkontakt- und Nachfass-Mail ist eine Frage: *"Dürfen wir Ihre Events auf hyve up
> zeigen?"* (englisch: *"May we show your events on hyve up?"*). Ein kurzes "Ja" per Antwort reicht;
> wir tragen alles selbst ein, kostenlos, jederzeit widerrufbar. Nichts anderes wird verlangt:
> keine Konto-Anmeldung, keine Deals, keine Zahlen, Fotos nur optional. Deshalb fällt die Zeile
> "Wer gleich loslegen möchte: https://hyveup.de/veranstalter (Konto in 2 Minuten …)" aus allen
> Vorlagen weg (Runden-Dateien, `day-2.md`, `emails.md`, diese Datei): vor dem Senden streichen.
> Die Frage steht früh in der Mail (spätestens im zweiten Absatz) und als letzter Satz noch einmal.
> Anmeldung (`onboarding.md`) erst anbieten, wenn der Organizer selbst fragt oder Ja gesagt hat.

# Organizer outreach kit

Status: 18.10.2026 (growth run): ready to send. For the owner; nothing here has been sent to anyone.
On 18.10. the e-mails, the DM and the one-pager got the founding-partner offer (free until at least
the end of 2027), the phone number, and links to https://hyveup.de/willkommen#veranstalter, where
organizers can read the offer and put themselves on the waitlist.

| File | What | For |
| --- | --- | --- |
| `one-pager.pdf` (source `one-pager.html`) | One A4 page in German: what hyve up is, the offer, how it works, contact | Attach to e-mails, show on the phone, print for visits |
| `one-pager-en.pdf` (source `one-pager-en.html`, `render.py --lang en`) | The same page in English (2026-11-30) | English mails and replies; the workflow attaches it with `inputs[one_pager_lang]=en` |
| `experiments.md` (+ `visuals/`) | The visuals experiment: a second one-pager design (v2, German and English), how to send it and the results per design | Every run that sends first contacts |
| `first-10.md` | The first 10 e-mails written out in full, each with a November event, the channel, a deal idea and what to check first; a send plan for 2–6 Nov | Copy, check one line, send (from 28.10.2026) |
| `next-10.md` | Round 2: ten more e-mails written out in full (Alte Utting, Silberfabrik, Link & Bikini, Entkorkte Kunst, Jazzbar Vogler, Kongressbar, Palais, Backstage, ISARNOISE, Fachschaft MPI), November events where found, a send plan for 9–13 Nov next to the round-1 follow-ups | Copy, check one line, send (from 9.11.2026) |
| `round-3.md` | Round 3: the last ten of the list. Mails for ArtSpace, STROM, Rote Sonne, Neuraum, Harry Klein and two Fachschaften; the three bars as visits (30-second opener, mail for the day after); events for late Nov/Dec where found, a send plan for 23–27 Nov | Copy, check one line, send or walk in (from 23.11.2026) |
| `emails.md` | German templates: club, bar, student group, one follow-up, a short Instagram DM | Copy, personalise one sentence, send yourself |
| Partner-Tracker ([private claude.ai page](https://claude.ai/artifact/2zUeRuABZBEaVeRCbgGbgU), source `tracker.html`) | The 30 organizers as cards: status, dates, channel, notes; flags follow-ups that are due | Keep track while sending, from 25.10.2026 |
| `replies.md` | Fertige Antworten auf die häufigsten Rückfragen und Einwände (Nutzerzahlen, Kosten später, "wir sind schon bei Rausgegangen", Code an der Tür, Datenschutz …), ein Leitfaden für das 10-Minuten-Telefonat und für einen Besuch vor Ort | From the first reply (01.11.2026) |
| `onboarding.md` (+ `partner-numbers.sql`) | After a "Ja" (rewritten 1 Dec for the current offer): reply in German and English, entering their events in Verwaltung → Veranstalter without an account, photo consent, welcome mail (DE/EN); deals and numbers only on request | From the first yes |
| `organizers.md` | 30 München organizers (clubs, bars, student groups, workshop studios) with priority, public website, one current event where it could be checked, a deal idea and a status column | Who to contact first, in which order |
| `organizers-2.md` | List 2: 30 more organizers (bars with quiz/karaoke/open mic, comedy and culture spaces, workshops, student groups), ten with a dated December hook, a send plan for 30 Nov – 4 Dec and a personal first line for each | The backup if fewer than 5 of list 1 say yes by 30 Nov (from 30.11.2026) |
| `round-4.md` | Round 4: list 2's first ten written out in full (four in English: Shamrock, Bake This, Medium Rare, ESN MESA) plus four student groups asking about January and the summer semester; send plan 30 Nov – 4 Dec | Copy, check one line, send (from 30.11.2026) |
| `round-5.md` | Round 5: the rest of list 2 (UniKult LMU, fastfood theater, Unterfahrt, three pottery studios, Kulturhaus Milbertshofen, Heppel & Ettlich, Studiobühne DM, three bars as visits); send plan 10–14 Dec after round 4 | Waits for the new hyveup.de sender |
| `round-8.md` | Rounds 8 to 10 (2026-12-24): 47 new organizers (open evenings, student orchestras and choirs, neighbourhood culture centres, slam, galleries, bookshops, dance socials, English theatre) with addresses read on their own sites, every first mail and follow-up written out, send plan Thu 7 – Sun 24 Jan, round 11 leads; send with `scripts/outreach-mail/round.js` | Growth runs from 7.1.2027 |
| `restart.md` | Restart from the hyveup.de mailbox: new signature, a follow-up that explains the new address, the order for the first three sending days, dated sentences re-checked on 27.11. | When the mailbox is set up (planned 2.12.2026) |

## The offer (owner, 2026-11-20; one-pager updated 2026-11-29)

The main ask is **permission to post their events and materials on hyve up, free for 3 years**
("3 Jahre kostenlos"). We enter the events ourselves from their website or Instagram; photos and
videos are welcome but optional. **No deals or free drinks and no numbers or statistics promises**
in any mail, DM or the one-pager: if a prepared mail in the round files still mentions a deal,
voucher, "Freigetränk", "Gründungspartner bis Ende 2027" or numbers, the sending run rewrites that
sentence before sending. `one-pager.pdf` says this since 2026-11-29 (rendered with
`--sender partner@hyveup.de`).

Older offer (Oct – 19 Nov 2026, kept for the replies to earlier mails): free listing until the end
of 2027 for the first 30 founding partners, a deal of their choice, voucher numbers.

## Decisions for the owner before the first send

- [x] **How long is "kostenlos"?** Decided 2026-10-16: founding partners (the first 30) get free
  listing until at least the end of 2027. The owner wants traction first and doesn't mind the
  length; it is a strong hook and costs nothing now. Later partners: "in der Startphase". The
  Nutzungsbedingungen allow price changes with notice. Done 2026-10-18: in `emails.md`,
  `one-pager.html` (and its PDF) and, since 17.10., the landing page.
- **Who redeems the code at the door?** The deal works on trust today (staff look at the code on
  the guest's phone). Fine for a pilot; say so honestly if asked.
- **Phone number in the signature:** it is already public in the Impressum, so it is in (18.10.).
- **Sender address:** since 2026-11-28 all organizer mails go out from **partner@hyveup.de**.
  The runs send through the workflow **Outreach mail** (`.github/workflows/outreach-mail.yml`,
  `scripts/outreach-mail/send.js`): one recipient per run, plain text, optional one-pager PDF,
  a blind copy to partner@ (so it shows up in the owner's Gmail), mode `test` to the owner only;
  it refuses TUM addresses and anyone the sent log marks as declined or replied, with one
  exception: a short thank-you after a plain yes (`thank_you`, see the end of `replies.md`). The Gmail
  connector can't send as partner@ (tested 2026-11-28: it always sends as asylbekbug@gmail.com),
  so runs never use it for outreach. The owner sends by hand from Gmail ("Send mail as", through
  Brevo's SMTP relay with the SMTP key "Gmail"); replies are
  forwarded to asylbekbug@gmail.com by Forward Email, free plan, configured only by DNS at INWX).
  kontakt@hyveup.de is the public address (Impressum, store listing, feedback). Mails sent before
  28.11. came from asylbekbug@gmail.com; follow-ups to those use the text in `restart.md`.

## How to run it (suggested)

1. Start with 10 warm targets: places you or friends go to, student groups you know.
2. Per organizer: find one current event on their Instagram, write the personal sentence, send
   the matching template with the PDF. Max ~10 a day, each written individually.
3. Prefer channels that are clearly fine: their contact form, a phone call, an Instagram DM, or
   walking in on a quiet afternoon with the printed one-pager. Bars especially respond better in
   person.
4. One follow-up after 5–7 days, then stop. Note every answer in the Partner-Tracker (set the status; the date fills
   itself). It shows which follow-ups are due.
5. When someone says yes: follow `onboarding.md` (reply, enter events in Verwaltung → Veranstalter, welcome mail,
   weekly numbers).

## Legal (not legal advice)

In Germany, an unsolicited advertising e-mail to a business needs at least its *presumed* consent
(§ 7 Abs. 2 Nr. 2 UWG). A free offer that clearly fits the organizer's business, sent individually
to the address they publish for inquiries, with a concrete reference to one of their events, is the
defensible end of that; a mass mailing is not. If unsure, use the contact form, a DM or a call
first and send the e-mail after they say "schick mal was". Never use bought lists or a
newsletter tool for this, and stop at once when someone says no.

## Pitch lines (from `marketing/competitors.md`)

1. Karte statt Feed: was heute in deiner Nähe los ist, auf einen Blick.
2. Deals, die Gäste bringen, und zeigen, wie viele über hyve up kamen.
3. Für 18–30 in München: Studis und junge Berufstätige, nicht Touristen.
4. Kostenlos für unsere ersten 30 Partner bis mindestens Ende 2027, wir stellen die ersten Events
   für Sie ein.

If an organizer mentions Rausgegangen or Resident Advisor: we don't replace them, we add a
map-and-deals channel for a young audience; cross-posting is welcome.
