# Partner-Onboarding: wenn ein Veranstalter "Ja" sagt

Status: 26.10.2026 (growth run): ready to use. For the owner; nothing here has been sent to anyone.
The outreach kit ends with "when someone says yes"; this file is what happens next, from the first
reply to the weekly numbers. Templates are German ("Sie" for clubs and bars; for student groups
switch to "ihr", as in `emails.md`). Fill the `[eckigen Klammern]`.

| Step | What | When |
| --- | --- | --- |
| 1 | Reply to the "Ja" (template A) with the Steckbrief (B) and the consent sentence (C) | Same day |
| 2 | Set up the company account (D): they do it in 3 minutes, or you do it with their code | When B and C are back |
| 3 | Mark the account as verified, enter their events and the deal (E, F) | Same day |
| 4 | Welcome e-mail with their link and the note for door staff (G, H) | When the first event is live |
| 5 | Weekly numbers every Monday (I, query in `partner-numbers.sql`) | From the first full week |

Set the status in the Partner-Tracker to "Zugesagt" at step 1 and "Live" at step 4.

## Decisions made for you (overrule if you like)

- **Account:** each partner gets its own company account in its own name and e-mail, never a
  shared hyve up account. Then the numbers on their profile are theirs, they accept the terms
  themselves (or confirm them in writing, C), and they can take over any time with "Passwort
  vergessen". Default is way 2 (you set it up), because "zero work" is the offer.
- **Rights:** we only use photos and texts after the written "Ja, einverstanden" (C). Instagram
  posts are not free to reuse just because they are public.
- **Verification:** verify after checking their Impressum or website shows the same name and
  address; that takes two minutes and is what the purple check promises.
- **Numbers:** weekly, Monday, by e-mail (or WhatsApp if that's how they talk to you), only real
  numbers from the database, also when they are small. No views: the app does not count them yet.

---

## A. Antwort auf ein "Ja"

**Betreff:** Willkommen als Gründungspartner bei hyve up

Hallo [Vorname],

super, dass [Name] dabei ist! Damit Sie keine Arbeit haben, stelle ich Ihre Events selbst ein.
Dafür brauche ich einmalig ein paar Dinge, am einfachsten als Antwort auf diese Mail:

1. Ihr Logo und 3–5 Fotos (Location, Stimmung; gern einfach die aus Ihrem Instagram)
2. Ihre nächsten Termine (oder einfach: "nehmen Sie die Posts von @[handle]")
3. Ihren Deal, z. B. ein Freigetränk bis 23 Uhr (Vorschläge unten)
4. Eine Ansprechperson mit Telefonnummer für Rückfragen

Und ein kurzer Satz zur Bestätigung, den Sie einfach in Ihre Antwort kopieren:

> [Satz C einfügen]

Für Ihr Konto gibt es zwei Wege, Sie wählen:

- **Ich richte es ein:** Sie bekommen gleich einen 6-stelligen Code von "hyve up
  <noreply@hyveup.de>" an [E-Mail-Adresse] und schicken ihn mir (Antwort, SMS oder kurzer Anruf).
  Den Rest mache ich.
- **Sie richten es selbst ein (3 Minuten):** https://hyveup.de → "Neu hier? Registrieren!" → "Unternehmen".

Als Gründungspartner bleibt das alles kostenlos, bis mindestens Ende 2027.

Viele Grüße
Assylbek Bugybay
hyve up · https://hyveup.de · +49 1521 0689361

---

## B. Partner-Steckbrief (was wir pro Partner brauchen)

Copy this into the tracker's notes or a note on your phone and tick it off. Everything maps 1:1 to
fields in the app (Erstelle and Profil bearbeiten).

**Konto (einmalig)**

- [ ] Name, wie er in der App stehen soll (max. 120 Zeichen)
- [ ] Geschäftliche E-Mail-Adresse (wird das Login)
- [ ] Telefonnummer und Adresse (öffentlich auf ihrer Veranstalterseite)
- [ ] Logo (quadratisch wirkt am besten, wird auf 512 px zugeschnitten)
- [ ] Impressum/Website geprüft: Name und Adresse stimmen → verifizieren
- [ ] Bestätigung C liegt schriftlich vor (Mail oder DM, Screenshot in den Notizen)

**Pro Event**

| App-Feld | Woher | Hinweis |
| --- | --- | --- |
| Titel | Name der Party / des Events | kurz, ohne Datum |
| Beschreibung | Instagram-Caption, gekürzt | Line-up, Musik, Dresscode, Einlass ab |
| Datum, Zeit | Post oder Website | Ende nach Mitternacht geht ("Endet am nächsten Tag") |
| Zielgruppe + Preis | Abendkasse / VVK | z. B. "Studierende · 8 €", "Alle · frei" |
| Adresse | Website | aus den Vorschlägen wählen, damit der Pin stimmt |
| Kategorie | | meist Party, Musik, Kultur, Kulinarik, Bildung oder Sport |
| Website | Ticketlink oder Website | erscheint auf der Eventseite als Link (seit 26.11.); ohne https:// geht auch |
| Fotos | ihre Fotos (nur nach C) | keine Fotos mit erkennbaren Minderjährigen |
| Deal | Abschnitt F | |

## C. Bestätigungssatz (Rechte und Nutzungsbedingungen)

> Ja, hyve up darf in unserem Namen ein Veranstalterkonto für [Name] anlegen und unsere Events,
> Fotos, Texte und unser Logo in der App und in Posts von hyve up zeigen. Wir haben die Rechte an
> den Bildern, und abgebildete Personen sind einverstanden. Die Nutzungsbedingungen
> (https://hyveup.de/info/nutzungsbedingungen) haben wir gelesen.

Why: the Nutzungsbedingungen (section 4) make the organizer responsible for rights to images and
for correct details. When you post for them, this sentence is what shows they agreed. Keep the
reply. "Posts von hyve up" covers the Thursday roundups and Reels in `marketing/content/plan.md`.

## D. Konto einrichten

**Weg 1: Sie richten es selbst ein** (send them this)

1. https://hyveup.de öffnen (oder die App, sobald sie im Store ist) → beim Login "Neu hier? Registrieren!".
2. "Unternehmen" wählen, Name der Organisation, Telefon und Adresse eintragen.
3. E-Mail-Adresse und Passwort festlegen, den 6-stelligen Code aus der Mail eingeben.
4. Fertig. Ich schalte Ihr Konto frei und trage die ersten Events ein, wenn Sie möchten.

**Weg 2: You set it up** (default)

1. Open https://hyveup.de in a private browser window → "Neu hier? Registrieren!" → Unternehmen.
2. Their name, phone, address; their e-mail; a strong password you keep in your password manager.
3. They forward the code; enter it. Done: you are logged in as them.
4. Profil → pencil → logo. Then enter their events (Erstelle) and log out.
5. When they want to take over: "Passwort vergessen" with their e-mail, and the password is theirs.

**Verify** (both ways): Supabase → Table Editor → `organizers` → their row →
`verification_status` = `verified` → Save. The purple check appears on their page and events.
Then send them a short "Ihr Konto ist verifiziert" (one line in G).

## E. Events eintragen: Faustregeln

- Enter 2–4 weeks ahead, at most ~8 events per partner at once, so the map doesn't look like one
  venue. Recurring nights: one event per date.
- Description: 2–4 sentences, what makes the night special first. No all-caps, no emoji walls.
- Past events disappear by themselves; changed dates: open the event → pencil.
- Prefer their own photos; the sample photos are only for demo events.

## F. Deal-Vorschläge

What works: small, easy for the door to check, a reason to come early.

| Typ | Titel | Einlösbedingung (Beispiel) |
| --- | --- | --- |
| Club | Freigetränk bis 23 Uhr | "Ein Softdrink oder Bier pro Person, bei Einlass bis 23:00 Uhr. Bier ab 16, Spirituosen ab 18." |
| Club | Freier Eintritt bis 23 Uhr | "Für eine Person, bei Einlass bis 23:00 Uhr, solange Kapazität frei ist." |
| Bar | 2 für 1 auf den ersten Drink | "Zwei gleiche Getränke zum Preis von einem, einmal pro Person und Abend." |
| Studi-Gruppe | 2 € Rabatt an der Abendkasse | "Gegen Vorzeigen des Codes, einmal pro Person." |
| Workshop | 10 % auf den ersten Kurs | "Bei Buchung vor Ort oder per E-Mail mit Code." |

- **Jugendschutz:** alcohol deals always with the age line (beer, wine, sparkling from 16; spirits
  and mixed drinks with spirits from 18). The door checks age as usual.
- **Code:** short and easy to read out, e.g. `HYVE-CLUBN`. Guests only see it after "Voucher
  sichern"; that tap is what counts as a claim.
- Limit "solange der Vorrat reicht" is fine; write it into the Einlösbedingung.

## G. Willkommens-Mail (wenn das erste Event live ist)

**Betreff:** [Name] ist live auf hyve up

Hallo [Vorname],

Ihre Seite ist online: [https://hyveup.de/organizer/<id>] (Ihr erstes Event: [Titel, Datum]).
[Ihr Konto ist außerdem verifiziert, daher der lila Haken.]

So funktioniert der Deal an der Tür: Gäste tippen in der App auf "Voucher sichern" und zeigen
Ihnen den Code [CODE] auf dem Handy. Ein Hinweis für Ihr Team ist unten angehängt, gern
ausdrucken oder in die Team-Gruppe schicken.

Ab nächster Woche bekommen Sie montags eine kurze Mail mit Ihren Zahlen: wie oft Ihre Events
gemerkt und wie viele Voucher gesichert wurden. Die Gesamtzahlen sehen Sie auch selbst in der App
auf Ihrem Profil.

Wenn wir Ihr Event in unseren Posts zeigen, markieren wir @[handle]. Über einen Repost oder eine
Story mit "Freigetränk mit hyve up" freuen wir uns, Pflicht ist das nicht.

Viele Grüße
Assylbek

## H. Hinweis für das Team an der Tür / an der Bar

> **hyve up Deal: [Deal-Titel]**
>
> Gäste zeigen in der App hyve up den Code **[CODE]** beim Event "[Titel]".
> Gilt: [Einlösbedingung]. Einmal pro Person.
> Alkohol nur mit Altersnachweis wie sonst auch (Bier ab 16, Spirituosen ab 18).
> Bitte kurz mitzählen (Strichliste reicht), dann wissen wir beide, was der Deal bringt.
> Fragen: Assylbek, +49 1521 0689361

## I. Wöchentliche Zahlen (montags)

How to get them: Supabase → SQL Editor → paste `partner-numbers.sql` → Run. One row per partner
for last week (Mon–Sun): events that week, new "gemerkt", new vouchers, and the totals. It only
reads, it changes nothing.

**E-Mail**

**Betreff:** Ihre hyve-up-Woche [19.10.–25.10.]

Hallo [Vorname],

Ihre Zahlen von letzter Woche:

- [3] Events auf der Karte
- [12]× gemerkt (insgesamt [40])
- [5] Voucher gesichert (insgesamt [9])

[Ein Satz dazu, z. B.: "Der Freitag lief am besten." / "Haben Sie an der Tür mitgezählt, wie
viele davon wirklich da waren?"]

[Ein Vorschlag, z. B.: "Für den 7.11. könnten wir den Deal auf 'freier Eintritt bis 23 Uhr'
ändern, das wird bei Clubs am häufigsten gesichert."]

Viele Grüße
Assylbek

**WhatsApp / DM (kurz)**

> Hi [Vorname], eure hyve-up-Woche: [3] Events, [12]× gemerkt, [5] Voucher. [Ein Satz.] Schönen
> Montag! Assylbek

Rules:

- Real numbers only, never rounded up. Small numbers are fine in Phase 1; say so honestly
  ("wir starten gerade, die Zahlen wachsen mit jedem Partner").
- Zero for two weeks: suggest one change (better photo, earlier deal, other nights) instead of
  sending the zeros again.
- Ask once a month how many vouchers they actually saw at the door, and note it in the tracker:
  claimed vs. redeemed is the number for the pitch deck.

## J. Wenn ein Partner aufhören will

Thank them, delete or hide their future events the same day (event → pencil → "Event löschen"), and
offer to delete the account (Profil → "Konto löschen" while logged in as them, or they do it).
Note the reason in the tracker; it is the most useful feedback there is.
