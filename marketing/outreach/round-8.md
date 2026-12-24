# Runden 8 bis 10: 47 neue Organizer für Januar (end-of-week sprint, 24.12.2026)

Für die growth runs ab **Do 7.1.2027** (Ende des Feiertagsstopps) und für den Owner. Nichts davon ist
verschickt. Alle Adressen am 24.12.2026 auf der eigenen Website des Organizers oder auf seinem Eintrag
im Stadtportal (stadt.muenchen.de/service/info/…) gelesen, keine geraten; Quelle steht bei jeder Mail.

## Warum diese Liste

Die Beta-Ziele bis 9.2. sind 20 Organizer, live sind 4. Bisher sagten 4 von 27 Erstkontakten Ja
(15 %), und zwar nur kleine, offene Formate: Singkreis, englisches Impro, Quiz- und Bingoabende eines
Clubs, eine Stadtteilwerkstatt. Große Clubs haben nicht geantwortet oder abgesagt (Harry Klein,
dipinto di blu, StuVe HM, Fachschaft Medizin). Deshalb besteht Runde 8 aus genau diesem Typ:

- offene Abende ohne Vorkenntnisse (Contact Jam, Swing-Schnupperabende, Nähwerkstatt, Kochtreff,
  Maker-Abend, Open Mic, Pubquiz, Práctica),
- Studierendenorchester und -chöre mit Konzerten im Januar/Februar (AOV 31.1., Abaco 1.2.,
  Accento und MiO 13.2., MünchenKlang 27.2.),
- Stadtteilkulturzentren außerhalb der Innenstadt (Messestadt, Trudering, Neuperlach, Pasing,
  Freimann, Moosach), wo junge Leute wenig mitbekommen,
- Runde 9: Debattierclub, ein Poetry Slam, ein studentisches Kino, zwei Galerien, das Lyrik
  Kabinett, zwei kleine Tanzschulen mit 5-€-Socials, ein offener Singabend,
- Runde 10: EineWeltHaus, eine Stadtbibliothek mit Brettspielabenden, zwei Buchläden und ein
  Plattenladen mit Lesungen und Konzerten, zwei englische Theatergruppen, Lothringer 13, Seidlvilla,
  youmocracy, ein Kletterverein, das Kulturzentrum 2411.

## Regeln (wie bisher)

- Senden nur über den Workflow "Outreach mail" (von partner@hyveup.de), eine Mail pro Lauf, Lauf
  abwarten; höchstens 6 pro growth run. One-Pager v1/v2 wie angegeben (abwechselnd, Fortsetzung von
  Runde 7, die mit v2 endete), `one_pager_lang=en` bei englischen Mails. Danach `sent-log.md`
  (Spalte "Visual") und `experiments.md` nachtragen.
- Vorher Gmail nach Antworten von der Domain prüfen; wer abgesagt hat, nie wieder.
- Ein Satz mit Datum, das beim Senden schon vorbei ist, wird gestrichen (nicht umgeschrieben).
- Satz "die Apps folgen in diesen Wochen": Sind die Apps am Sendetag in beiden Stores, wird daraus
  "die Apps gibt es seit Januar für iPhone und Android". Sonst bleibt er.
- Kein Deal, kein Freigetränk, keine Nutzerzahlen; Erlaubnisfrage im zweiten Absatz und am Ende.
- Nach einem Ja: `onboarding.md` A und D, die Termine von der eigenen Website in
  `scripts/partner-events/events.json`; ein kurzes Danke nach einem schlichten Ja darf der growth
  run selbst schicken (`replies.md`, "Thank-yous").

## So senden (ohne Abtippen)

`scripts/outreach-mail/round.js` liest die Mails aus dieser Datei und baut die Anfrage für den
Workflow, so geht genau der geprüfte Text raus. Erst `--mode test` (geht nur an den Owner), dann:

```bash
node scripts/outreach-mail/round.js marketing/outreach/round-8.md --list          # Tag, Art, Adresse
node scripts/outreach-mail/round.js marketing/outreach/round-8.md info@luise-kultur.de --mode send \
  | gh api repos/AsylDevs/hyveup/actions/workflows/outreach-mail.yml/dispatches --input -
# Nachfassen: --follow-up (ohne Anhang). Apps in beiden Stores: --apps-live
```

Einen Lauf nach dem anderen starten und abwarten (`concurrency` im Workflow). Wer eine Mail ändern
will, ändert sie hier in der Datei; `__tests__/outreach-round.test.ts` prüft danach Adressen
(nicht im Sent-Log, keine TUM, keine doppelt), Erlaubnisfrage, Signatur, keine Deals und den
Wechsel v1/v2.


## Sendeplan

| Tag (growth run) | Nachfassen | Erstkontakte (One-Pager) | Nachfassen fällig |
|---|---|---|---|
| Do 7.1. | HochX, Boulderwelt Ost, Einstein Kultur (Runde 7, Texte unten) | Kulturzentrum LUISE (v1), Vintage Club (World of Swing) (v2), Boogie-Bären München e.V. (v1) | Do 14.1. |
| Fr 8.1. | – | Lucky Punch Comedy Club (v2), Münchner Literaturbüro (Haidhauser Werkstatt) (v1), Die Färberei (KJR) (v2), Über den Tellerrand kochen München (v1), Haus der Eigenarbeit (HEi) (v2), Munich Maker Lab e.V. (v1) | Fr 15.1. |
| So 10.1. | – | Akademischer Orchesterverband München (AOV) (v2), Abaco-Orchester (LMU) (v1), Accento Orchester München e.V. (v2), Münchner internationales Orchester (MiO) (v1, en), Kultur-Etage Messestadt (v2) | So 17.1. |
| Mo 11.1. | – | Pasinger Fabrik (v1), Kulturzentrum Trudering (v2), KulturBunt Neuperlach (v1), Mohr-Villa Freimann (v2), Taubenschlag Bar (v1), Diazzo Press (v2) | Mo 18.1. |
| Di 12.1. | – | Romanistik-Chor München (v1), Camerata Vocale München e.V. (v2), Ensembles der Hochschule München (Studium Generale) (v1), Theresa Tango / Bailongo (v2), Bergson Kunstkraftwerk (v1), Kultur- und Bürgerhaus Pelkovenschlössl (v2) | Di 19.1. |
| Mi 13.1. | – | Debattierclub München e.V. (v1), Neuhausen Slammed! (v2), M23-Kino (LMU Medizin) (v1), Kunstraum München (v2), Stiftung Lyrik Kabinett (v1), DanceWithGeorge (v2) | Mi 20.1. |
| Do 14.1. | die drei Erstkontakte vom Do 7.1. (Texte unten) | Kizztalk Dance Academy (v1), Sing mit! München (v2), BBK München und Oberbayern (Galerie der Künstler*innen) (v1) | Do 21.1. |
| Do 21.1. | die drei Erstkontakte vom Do 14.1. | EineWeltHaus München (v2), Münchner Stadtbibliothek im Motorama (v1), glitch Buchladen (v2) | Do 28.1. |
| Fr 22.1. | – | Lothringer 13 Halle (v1), Seidlvilla (v2), Optimal Records (v1), Literatur Moths (v2), East & West Encounter (v1, en), Entity Theatre e.V. (v2, en) | Fr 29.1. |
| So 24.1. | – | youmocracy München (v1), Heavens Gate (IG Klettern) (v2), Kulturzentrum 2411 (v1) | So 31.1. |

Do 7.1. – Di 12.1. ist Runde 8 (26), Mi 13.1. und Do 14.1. Runde 9 (9), Do 21.1. – So 24.1. Runde 10 (12).
Höchstens 6 Mails pro growth run, Nachfassen mitgezählt: 15.–20.1. sind mit Nachfass-Mails voll, deshalb
startet Runde 10 erst am Do 21.1. Sa ist kein growth run. Rechnung: 47 Erstkontakte; bei der bisherigen Quote
(4 Ja aus 27) sind das etwa sieben neue Partner bis Anfang Februar, also 11 von 20 für das Beta-Ziel. Die Leads
ohne Adresse (unten) sind der Anfang von Runde 11.

## Nachfassen Runde 7 (Do 7.1.)

Erstmail am 17.12., ohne Anhang, je genau einmal. Vorher Gmail nach Antworten von den drei Domains durchsuchen.

### HochX · info@theater-hochx.de

**Betreff:** Re: Dürfen wir Ihren Spielplan auf hyve up zeigen?

```
Hallo liebes HochX-Team,

kurze Nachfrage zu meiner Mail vom 17. Dezember: Dürfen wir Ihren Spielplan auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Boulderwelt München Ost · kontakt@boulderwelt-muenchen-ost.de

**Betreff:** Re: Dürfen wir Ihre Events auf hyve up zeigen?

```
Hallo liebes Team der Boulderwelt,

kurze Nachfrage zu meiner Mail vom 17. Dezember: Dürfen wir Ihre Events auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Website, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Einstein Kultur · info@einsteinkultur.de

**Betreff:** Re: Dürfen wir Ihr Programm auf hyve up zeigen?

```
Hallo liebes Team von Einstein Kultur,

kurze Nachfrage zu meiner Mail vom 17. Dezember: Dürfen wir Ihr Programm auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

## Do 7.1.: Erstkontakte

### Kulturzentrum LUISE · info@luise-kultur.de · One-Pager v1

Quelle: luise-kultur.de/kontakt; Programm luise-kultur.de/programm (gelesen 24.12.2026)  
Hinweis: Viel Kinder- und Seniorenprogramm; wir würden nur die offenen Abende für Erwachsene zeigen.

**Betreff:** Dürfen wir Ihre offenen Abende auf hyve up zeigen?

```
Hallo liebes Team der LUISE,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre offenen Abende auf hyve up zeigen? Pop Up Contact Jam am 13. und 20. Januar, "Just Write!" am 14. Januar, die offene Näh-Repairwerkstatt: Das sind genau die Abende, an denen man allein hingehen kann und mit neuen Leuten ins Gespräch kommt. Junge Leute aus der Isarvorstadt finden sie nur selten.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Vintage Club (World of Swing) · info@worldofswing.com · One-Pager v2

Quelle: vintage-club.de (Startseite: Kontakt, Partys, Kurse; gelesen 24.12.2026)  
Hinweis: Rock That Swing Festival 4.–8.2. ist groß und international; im Mail nicht erwähnt.

**Betreff:** Dürfen wir Ihre Swing-Partys und Schnupperabende auf hyve up zeigen?

```
Hallo Bärbl, hallo Marcus,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Swing-Partys und Schnupperabende auf hyve up zeigen? Eine Swing-Party mit kostenlosem Crashkurs vorher, wie die Snowball Session am 2. Januar, ist für Leute, die neu in München sind, ein idealer erster Abend: man braucht keinen Partner und keine Vorkenntnisse.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Website.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Boogie-Bären München e.V. · office@boogie-baeren.de · One-Pager v1

Quelle: boogie-baeren.de (Startseite; gelesen 24.12.2026)  
Hinweis: Vereinsadresse Gneisenaustr. 16, Moosach.

**Betreff:** Dürfen wir Ihre Social Dances und Schnuppertrainings auf hyve up zeigen?

```
Hallo liebe Boogie-Bären,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Social Dances und Schnuppertrainings auf hyve up zeigen? Swing ist bei jungen Leuten gerade im Kommen, und dass Neue in den ersten drei Wochen des Trainings ab 11. Januar einfach mitmachen können, senkt die Hürde enorm. Genau so etwas suchen viele auf hyve up.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Website.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

## Fr 8.1.: Erstkontakte

### Lucky Punch Comedy Club · info@luckypunch-comedyclub.de · One-Pager v2

Quelle: luckypunch-comedyclub.de/privacy-policy (sichtbare Adresse; der mailto-Link dahinter zeigt auf support@standup-republic.com); Termine im Hoftheater auf hof.theater (gelesen 24.12.2026)  
Hinweis: Deckt auch das Open Mic im Hoftheater Sendling ab (info@hof.theater nicht extra anschreiben). Bounce an info@? Dann einmal an support@standup-republic.com.

**Betreff:** Dürfen wir Ihre Open Mics und Comedy-Abende auf hyve up zeigen?

```
Hallo liebes Lucky-Punch-Team,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Open Mics und Comedy-Abende auf hyve up zeigen? Open Mic und Impro-Jam, auf Deutsch und auf Englisch: Für Studierende ist das der günstigste gute Abend unter der Woche, und viele wissen nicht, dass es so etwas jede Woche gibt.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihren Tickets.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Shows zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Münchner Literaturbüro (Haidhauser Werkstatt) · post@muenchner-literaturbuero.de · One-Pager v1

Quelle: muenchner-literaturbuero.de/kontakt (post@ = allgemein, lesung@ = für Lesungen); Termine muenchner-literaturbuero.de/veranstaltungen (gelesen 24.12.2026)  
Hinweis: Milchstraße 4, Haidhausen.

**Betreff:** Dürfen wir Ihre Freitagslesungen auf hyve up zeigen?

```
Hallo liebes Team des Literaturbüros,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Freitagslesungen auf hyve up zeigen? Jeden Freitag freie Lesungen mit unveröffentlichten Texten und einem Publikum, das mitredet, und beim Offenen Abend wählt der Saal den Sieger: Das passt gut zu jungen Leuten, die selbst schreiben, und kostet sie nichts.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Lesungen zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Die Färberei (KJR) · diefaerberei@kjr-m.de · One-Pager v2

Quelle: stadt.muenchen.de/service/info/die-farberei/1081838/; Termine in-muenchen.de (Community Nähen, Offene Nähwerkstatt 2027; gelesen 24.12.2026)  
Hinweis: KJR wie Köşk, daher "ihr". Claude-Lorrain-Str. 25, Untergiesing.

**Betreff:** Dürfen wir eure Community-Nähen und offene Nähwerkstatt auf hyve up zeigen?

```
Hallo liebes Färberei-Team,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir eure Community-Nähen und offene Nähwerkstatt auf hyve up zeigen? Eine Nähwerkstatt, in die man ohne Vorkenntnisse mit eigenem Projekt kommt und unter 27 nur 5 € zahlt, passt genau zu unseren Leuten zwischen 18 und 30, die etwas mit den Händen machen wollen.

- Kostenlos, für 3 Jahre.
- Ihr müsst nichts tun: wir tragen die Termine selbst ein, mit dem Link zu eurer Website.
- Fotos sind willkommen, aber kein Muss. Ihr könnt es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir eure Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Über den Tellerrand kochen München · muenchen@ueberdentellerrand.org · One-Pager v1

Quelle: ueberdentellerrand.org/kontakt ("Standard-Kontakt" München); Kochtreff auf tickettailor.com/events/tellerrandkochenmuc (gelesen 24.12.2026)  
Hinweis: "jeden zweiten Donnerstag im Monat" ist mehrdeutig: vor dem Eintragen die Daten auf tickettailor prüfen.

**Betreff:** Dürfen wir Ihre Kochtreffs auf hyve up zeigen?

```
Hallo liebes Team von Über den Tellerrand München,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Kochtreffs auf hyve up zeigen? Beim Kochtreff im Einstein28 kocht und isst man an einem Donnerstagabend mit neuen Leuten. Genau so einen leichten Einstieg suchen viele, die neu in München sind.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihren Tickets.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Haus der Eigenarbeit (HEi) · welcome@hei-muenchen.de · One-Pager v2

Quelle: stadt.muenchen.de/service/info/haus-der-eigenarbeit/1082082/ (gelesen 24.12.2026)  
Hinweis: Wörthstr. 42, Haidhausen. Nur einzeln buchbare Termine eintragen.

**Betreff:** Dürfen wir Ihre Kurse und offenen Werkstattabende auf hyve up zeigen?

```
Hallo liebes HEi-Team,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Kurse und offenen Werkstattabende auf hyve up zeigen? An einem Abend mit Holz, Keramik oder Schmuck selbst etwas bauen: Solche Mitmach-Angebote fragen junge Leute bei uns oft nach, und in der App gibt es sie bisher kaum.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Kursseite.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Kurse zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Munich Maker Lab e.V. · vorstand@munichmakerlab.de · One-Pager v1

Quelle: wiki.munichmakerlab.de/wiki/List_of_Contacts (Vorstand pflegt den öffentlichen Kalender; info@ geht an die Diskussionsliste); Kurse tickets.munichmakerlab.de/mumalab/courses/ (gelesen 24.12.2026)  
Hinweis: Dachauer Str. 112h, Kreativquartier. Nicht an info@ (Mailingliste).

**Betreff:** Dürfen wir eure offenen Abende und Einführungskurse auf hyve up zeigen?

```
Hallo liebe Leute vom Munich Maker Lab,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir eure offenen Abende und Einführungskurse auf hyve up zeigen? Der offene Donnerstagabend, 3D-Druck-Einführung am 26. Januar, Synthesizer-Löten am 1. Februar: Für Studierende ist das ein kostenloser oder günstiger Einstieg ins Selbermachen mit Gleichgesinnten.

- Kostenlos, für 3 Jahre.
- Ihr müsst nichts tun: wir tragen die Termine selbst ein, mit dem Link zu eurem Kalender.
- Fotos sind willkommen, aber kein Muss. Ihr könnt es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir eure Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

## So 10.1.: Erstkontakte

### Akademischer Orchesterverband München (AOV) · info@aov-muenchen.de · One-Pager v2

Quelle: aov-muenchen.de/kontakt; Konzert aov-muenchen.de/2026/05/12/1-symphoniekonzert-2027/ (gelesen 24.12.2026)  
Hinweis: Auch 30.1. KUBIZ Unterhaching (außerhalb Münchens, nicht eintragen).

**Betreff:** Dürfen wir Ihre Konzerte auf hyve up zeigen?

```
Hallo liebes Team des AOV,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Konzerte auf hyve up zeigen? Beethovens Siebte am 31. Januar im Herkulessaal, gespielt von einem Studierendenorchester: Für viele junge Leute ist das der beste erste Klassikabend, wenn sie davon erfahren.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihren Tickets.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Konzerte zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Abaco-Orchester (LMU) · presse@abaco-orchester.de · One-Pager v1

Quelle: Pressemitteilung abaco-orchester.de/wp-content/uploads/2026/01/... (Presse, Katharina Bömers; sonst nur Formular); Konzerte abaco-orchester.de und in-muenchen.de (gelesen 24.12.2026)  
Hinweis: Presseadresse; falls keine Antwort, Nachfassen über dieselbe.

**Betreff:** Dürfen wir Ihre Konzerte auf hyve up zeigen?

```
Hallo liebes Abaco-Team,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Konzerte auf hyve up zeigen? Romeo und Julia und die Symphonic Dances am 1. Februar im Herkulessaal, dann "Symphonic Dance" am 20. Februar: Ein Studierendenorchester mit so einem Programm ist für unser Publikum ein naheliegender Abend.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihren Tickets.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Konzerte zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Accento Orchester München e.V. · info@accento-muenchen.de · One-Pager v2

Quelle: accento-muenchen.de/en/impressum/; Konzert accento-muenchen.de/konzerte/winterkonzert-2026/ (gelesen 24.12.2026)  
Hinweis: Eintritt 2027 noch offen; im Mail nicht erwähnt.

**Betreff:** Dürfen wir Ihre Konzerte auf hyve up zeigen?

```
Hallo liebes Accento-Team,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Konzerte auf hyve up zeigen? Ein Orchester aus Studierenden und Azubis, das am 13. Februar in St. Markus Smetanas "Má vlast" spielt, ist genau die Art Abend, die junge Leute in München öfter entdecken sollten.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Konzertseite.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Konzerte zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Münchner internationales Orchester (MiO) · info@mio-home.de · One-Pager v1, one_pager_lang=en

Quelle: MiO-Flyer (WS 2024/25, auf tum.de verlinkt); Konzert in-muenchen.de (13.02.2027, LMU Große Aula; gelesen 24.12.2026)  
Hinweis: Englisch (Flyer englisch), one-pager-en. Adresse aus einem Flyer von 2024.

**Betreff:** May we show your concerts on hyve up?

```
Hi MiO team,

I'm Assylbek, founder of hyve up: an app from Munich that shows young people (18–30) on a map what's on tonight. The web version is live at hyveup.de, the iPhone and Android apps follow in the next weeks.

My question: May we show your concerts on hyve up? An international orchestra playing in the LMU Große Aula on 13 February is exactly the kind of evening our users, many of them international students, would love to find.

- Free, for 3 years.
- Nothing to do for you: we add the dates ourselves, with the link to your website.
- Photos are welcome but not required. You can say stop at any time.

A short "yes" by reply is enough. A one-page summary is attached, more at https://hyveup.de/willkommen#veranstalter.

May we show your concerts?

Best,
Assylbek Bugybay
Founder, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Kultur-Etage Messestadt · kultur@messestadt.info · One-Pager v2

Quelle: stadt.muenchen.de/service/info/kulturetage-messestadt/1052344/; Termine in-muenchen.de (gelesen 24.12.2026)  
Hinweis: Erika-Cremer-Str. 8. Wenn am So 10.1. schon vorbei: Daten weglassen.

**Betreff:** Dürfen wir Ihre Konzerte und Abende auf hyve up zeigen?

```
Hallo liebes Team der Kultur-Etage,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Konzerte und Abende auf hyve up zeigen? Jazz mit dem Till Martin Trio am 15. Januar, Swing am 16., Blues am 23., jeweils für 10 bis 14 €: Solche Abende in Riem bekommen junge Leute im Münchner Osten sonst kaum mit.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

## Mo 11.1.: Erstkontakte

### Pasinger Fabrik · info@pasinger-fabrik.com · One-Pager v1

Quelle: stadt.muenchen.de/service/info/pasinger-fabrik/1059464/; Programm in-muenchen.de (gelesen 24.12.2026)  
Hinweis: August-Exter-Str. 1. Großes städtisches Haus; das Ebenböckhaus gehört dazu (nicht extra anschreiben).

**Betreff:** Dürfen wir Ihr Programm auf hyve up zeigen?

```
Hallo liebes Team der Pasinger Fabrik,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihr Programm auf hyve up zeigen? Freie Theatergruppen auf der Kleinen Bühne, Konzerte in der Wagenhalle: Für junge Leute im Münchner Westen ist das ein guter Grund, abends nicht in die Innenstadt zu fahren.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Kulturzentrum Trudering · info@kulturzentrum-trudering.de · One-Pager v2

Quelle: stadt.muenchen.de/service/info/kulturzentrum-trudering/1052342/ (gelesen 24.12.2026)  
Hinweis: Ob die Truderinger Lesebühne 2027 noch läuft, ist offen; deshalb im Mail allgemein gehalten.

**Betreff:** Dürfen wir Ihre Veranstaltungen auf hyve up zeigen?

```
Hallo liebes Team des Kulturzentrums Trudering,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Veranstaltungen auf hyve up zeigen? Lesebühne, Poetry Slam, Konzerte im Festsaal: Kleine Formate wie diese mögen unsere 18- bis 30-Jährigen, aber im Osten Münchens erfahren sie selten davon.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### KulturBunt Neuperlach · info@kulturbunt-neuperlach.de · One-Pager v1

Quelle: stadt.muenchen.de/service/info/kulturbunt-neuperlach/1059321/ (gelesen 24.12.2026)  
Hinweis: Programm 2027 nicht gesehen.

**Betreff:** Dürfen wir Ihre Veranstaltungen im Kulturhaus und im Pepper Theater auf hyve up zeigen?

```
Hallo liebes Team von KulturBunt,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Veranstaltungen im Kulturhaus und im Pepper Theater auf hyve up zeigen? Theater, Konzerte und Kabarett in Neuperlach: Gerade die vielen jungen Leute im Münchner Osten würden öfter hingehen, wenn sie es auf einer Karte vor sich sehen.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Mohr-Villa Freimann · treffpunkt@mohr-villa.de · One-Pager v2

Quelle: stadt.muenchen.de/service/info/mohrvilla/10102029/ (gelesen 24.12.2026)  
Hinweis: Situlistr. 73–75. Die Studentenstadt liegt in Freimann.

**Betreff:** Dürfen wir Ihre Veranstaltungen und offenen Werkstätten auf hyve up zeigen?

```
Hallo liebes Team der Mohr-Villa,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Veranstaltungen und offenen Werkstätten auf hyve up zeigen? Ein ehrenamtlich getragenes Kulturzentrum mit Theater im Gewölbesaal und offenen Werkstätten ist genau das, was junge Leute in Freimann und an der Studentenstadt nebenan suchen.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Taubenschlag Bar · taubenschlagbar@gmail.com · One-Pager v1

Quelle: taubenschlag-bar.de (sichtbare Adresse; der mailto-Link dahinter zeigt auf kontakt@taubenschlag-bar.de; gelesen 24.12.2026)  
Hinweis: Schulstr. 15. Bounce? Dann kontakt@taubenschlag-bar.de. Termine erst nach dem Ja lesen.

**Betreff:** Dürfen wir Ihre Pubquiz- und Schachabende auf hyve up zeigen?

```
Hallo liebes Taubenschlag-Team,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Pubquiz- und Schachabende auf hyve up zeigen? Pubquiz und offener Schachabend in einer Neuhauser Bar: zwei Formate, bei denen man ganz leicht neue Leute kennenlernt, und genau danach suchen viele auf hyve up.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Website.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Abende zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Diazzo Press · diazzopress@gmail.com · One-Pager v2

Quelle: diazzopress.com/siebdruck-workshops-münchen (gelesen 24.12.2026)  
Hinweis: Streitfeldstr. 33. Nur Samstage tagsüber, 120 €.

**Betreff:** Dürfen wir Ihre Siebdruck-Workshops auf hyve up zeigen?

```
Hallo liebes Diazzo-Press-Team,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Siebdruck-Workshops auf hyve up zeigen? Einen Tag lang eigene Motive per Siebdruck drucken, wie im Basic-Kurs am 16. Januar: Genau solche Kreativ-Workshops suchen junge Leute bei uns, als Geschenk oder für sich selbst.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Buchungsseite.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Workshops zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

## Di 12.1.: Erstkontakte

### Romanistik-Chor München · orga@romanistik-chor.de · One-Pager v1

Quelle: romanistik-chor.de (gelesen 24.12.2026)  
Hinweis: Keine Termine auf der Website; die Frage im Mail holt sie.

**Betreff:** Dürfen wir eure Konzerte auf hyve up zeigen?

```
Hallo liebe Leute vom Romanistik-Chor,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir eure Konzerte auf hyve up zeigen? Ein Chor, der romanische Musik singt und mit Chören in Italien, Frankreich und Spanien auftritt, spricht gerade internationale Studierende an. Wann ist euer nächstes Konzert?

- Kostenlos, für 3 Jahre.
- Ihr müsst nichts tun: wir tragen die Termine selbst ein, mit dem Link zu eurer Website.
- Fotos sind willkommen, aber kein Muss. Ihr könnt es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir eure Konzerte zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Camerata Vocale München e.V. · vorstand@cameratavocale-muenchen.de · One-Pager v2

Quelle: cameratavocale-muenchen.de/impressum/ (gelesen 24.12.2026)  
Hinweis: Vorstandsadresse, keine Termine 2027 gesehen.

**Betreff:** Dürfen wir Ihre Konzerte auf hyve up zeigen?

```
Hallo liebes Team der Camerata Vocale,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Konzerte auf hyve up zeigen? Ein junger Kammerchor aus Schwabing ist für Studierende eine schöne, günstige Alternative zum großen Konzerthaus, wenn sie davon wissen.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Website.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Konzerte zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Ensembles der Hochschule München (Studium Generale) · sek-fk13@hm.edu · One-Pager v1

Quelle: gs.hm.edu/studium_generale_aw/kultur_geschichte_und_musik/musik/musik.de.html (Sekretariat FK 13; gelesen 24.12.2026)  
Hinweis: Fakultätssekretariat, nicht StuVe HM (die hat abgesagt; andere Stelle). Bitte um Weiterleitung an die Ensembles.

**Betreff:** Dürfen wir Ihre Konzerte von Chor, Orchester und Big Band auf hyve up zeigen?

```
Sehr geehrte Damen und Herren,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Konzerte von Chor, Orchester und Big Band auf hyve up zeigen? Chor, Sinfonieorchester und Big Band der Hochschule München: Studierende spielen für Studierende, und genau die wollen wir mit hyve up erreichen.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Konzertseite.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Konzerte zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Theresa Tango / Bailongo · mail@theresa-tango.de · One-Pager v2

Quelle: theresa-tango.de/impressum-bailongo.html (geschrieben "mail [at] theresa-tango.de"); Práctica-Seite (gelesen 24.12.2026)  
Hinweis: Einzelne Lehrerin; Termine nach dem Ja auf der Website lesen.

**Betreff:** Dürfen wir Ihre Prácticas und Milongas auf hyve up zeigen?

```
Hallo Theresa,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Prácticas und Milongas auf hyve up zeigen? Eine fast wöchentliche Práctica in Haidhausen, bei der Tango-Neulinge ohne Druck üben können, ist für junge Leute ein schöner Einstieg, den sie selten finden.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Website.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Bergson Kunstkraftwerk · info@bergson.com · One-Pager v1

Quelle: bergson.com/en/home/contact-amp-directions (info@ allgemein; events@ ist für Vermietung; gelesen 24.12.2026)  
Hinweis: Größeres Haus; niedrige Priorität.

**Betreff:** Dürfen wir Ihre Pubquiz und Konzerte auf hyve up zeigen?

```
Hallo liebes Bergson-Team,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Pubquiz und Konzerte auf hyve up zeigen? Pubquiz im alten Kraftwerk in Aubing: besondere Location, lockeres Format. Die Termine sind oft schnell ausverkauft, umso mehr lohnt es sich für junge Leute, sie früh zu sehen.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihren Tickets.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Kultur- und Bürgerhaus Pelkovenschlössl · info@pelkovenschloessl.de · One-Pager v2

Quelle: stadt.muenchen.de/service/info/kultur-und-burgerhaus/1052328/ (gelesen 24.12.2026)  
Hinweis: Programm nicht gesehen; schwächster Kandidat dieser Runde.

**Betreff:** Dürfen wir Ihre Kulturabende auf hyve up zeigen?

```
Hallo liebes Team des Pelkovenschlössls,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Kulturabende auf hyve up zeigen? Kulturabende im Pelkovenschlössl und im Hacklhaus zeigen jungen Leuten in Moosach, was direkt vor ihrer Haustür passiert.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

## Mi 13.1.: Erstkontakte

### Debattierclub München e.V. · vorstand@debattierclub-muenchen.de · One-Pager v1

Quelle: debattierclub-muenchen.de/kontakt; Termine debattierclub-muenchen.de/mitmachen/ (gelesen 24.12.2026)  
Hinweis: KHG, Leopoldstr. 11. Erster Abend 2027 am Mi 13.1., 19:00: Mail morgens schicken oder den Tag weglassen.

**Betreff:** Dürfen wir eure offenen Debattierabende auf hyve up zeigen?

```
Hallo liebe Leute vom Debattierclub,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir eure offenen Debattierabende auf hyve up zeigen? Jeden Mittwoch kostenlos mitdebattieren, auf Deutsch oder Englisch, ohne Mitgliedschaft und mit Social danach: Das ist für Leute, die neu in München sind, ein idealer Abend, um ins Gespräch zu kommen.

- Kostenlos, für 3 Jahre.
- Ihr müsst nichts tun: wir tragen die Termine selbst ein, mit dem Link zu eurer Website.
- Fotos sind willkommen, aber kein Muss. Ihr könnt es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir eure Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Neuhausen Slammed! · neuhausenslammed@gmx.de · One-Pager v2

Quelle: kultur-im-trafo.de/events/neuhausen-slammed/ (gelesen 24.12.2026)  
Hinweis: Im Kultur im Trafo, Nymphenburger Str. 171a. Seite zeigt nur Termine 2025; ob die Reihe 2027 läuft, beantwortet das Ja. Bounce? Dann info@kultur-im-trafo.de (Impressum).

**Betreff:** Dürfen wir eure Slam-Abende auf hyve up zeigen?

```
Hallo Knud, hallo Mary,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir eure Slam-Abende auf hyve up zeigen? Ein Poetry Slam im eigenen Viertel für 8 €, jeden dritten Donnerstag, bei dem man sich auch selbst zum Auftreten melden kann: Das passt genau zu jungen Leuten, die gern schreiben oder einfach zuhören.

- Kostenlos, für 3 Jahre.
- Ihr müsst nichts tun: wir tragen die Termine selbst ein, mit dem Link zu eurer Veranstaltungsseite.
- Fotos sind willkommen, aber kein Muss. Ihr könnt es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir eure Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### M23-Kino (LMU Medizin) · m23kino@gmail.com · One-Pager v1

Quelle: lmu.de/med-mecumplus/de/teams/m23-kino/ueber-m23-kino/; Programm .../kinoprogramm/ (gelesen 24.12.2026)  
Hinweis: Walther-Straub-Hörsaal, Schillerstr. 53. Fragt, ob Gäste von außen willkommen sind (Seite: "alle Interessierten").

**Betreff:** Dürfen wir eure Filmabende auf hyve up zeigen?

```
Hallo liebes M23-Kino-Team,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir eure Filmabende auf hyve up zeigen? Film und danach eine offene Diskussion im Hörsaal, wie am 19. Januar mit "24 Wochen": So ein Abend ist für Studierende aller Fächer interessant, nicht nur für die Medizin.

- Kostenlos, für 3 Jahre.
- Ihr müsst nichts tun: wir tragen die Termine selbst ein, mit dem Link zu eurer Programmseite.
- Fotos sind willkommen, aber kein Muss. Ihr könnt es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir eure Filmabende zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Kunstraum München · info@kunstraum-muenchen.de · One-Pager v2

Quelle: kunstraum-muenchen.de/vorschau/ (gelesen 24.12.2026)  
Hinweis: Holzstr. 10 Rgb. Auch "colophon #11" am 3.2., 19:00.

**Betreff:** Dürfen wir Ihre Eröffnungen auf hyve up zeigen?

```
Hallo liebes Team des Kunstraums,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Eröffnungen auf hyve up zeigen? Eine Eröffnung an einem Mittwochabend in der Holzstraße, wie am 17. Februar, ist für junge Leute ein einfacher Einstieg in Gegenwartskunst, ganz ohne Vorwissen.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Vorschau.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Eröffnungen zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Stiftung Lyrik Kabinett · info@lyrik-kabinett.de · One-Pager v1

Quelle: lyrik-kabinett.de/service/kontakt/ (geschrieben "info (at) lyrik-kabinett.de"); Termine lyrik-kabinett.de/veranstaltungen/ (gelesen 24.12.2026)  
Hinweis: Amalienstr. 83a. Eintritt für Nicht-Mitglieder nicht gelesen.

**Betreff:** Dürfen wir Ihre Lesungen auf hyve up zeigen?

```
Hallo liebes Team des Lyrik Kabinetts,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Lesungen auf hyve up zeigen? Mitten im Uni-Viertel gibt es bei Ihnen Abende wie "Poetry in Motion" am 19. Januar und Lesungen in der Mittagspause. Viele Studierende gehen daran jeden Tag vorbei, ohne es zu wissen.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Lesungen zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### DanceWithGeorge · info@dancewithgeorge.com · One-Pager v2

Quelle: dancewithgeorge.com/en (gelesen 24.12.2026)  
Hinweis: Landwehrstr. 24, Hinterhof. Kleine Tanzschule (kommerziell).

**Betreff:** Dürfen wir Ihre Socials auf hyve up zeigen?

```
Hallo George, hallo liebes Team,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Socials auf hyve up zeigen? Für 5 € freitags beim Salsa- und Bachata-Social vorbeikommen, auch ohne Tanzpartner: Genau so etwas suchen junge Leute, die in München neue Leute kennenlernen wollen.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Website.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Socials zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

## Do 14.1.: Erstkontakte

### Kizztalk Dance Academy · info@kizztalk.de · One-Pager v1

Quelle: kizztalk.de/en/impressum; Social kizztalk.de/service-page/kizomba-urban-kiz-social (gelesen 24.12.2026)  
Hinweis: Arnulfstr. 195. Wochentag des Socials nicht gelesen.

**Betreff:** Dürfen wir Ihre Socials auf hyve up zeigen?

```
Hallo liebes Kizztalk-Team,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Socials auf hyve up zeigen? Ein Kizomba- und Urban-Kiz-Social für 5 € ist eine günstige Art, eine Tanzszene kennenzulernen, die in München noch klein ist und viele junge Leute neugierig macht.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Website.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Socials zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Sing mit! München · eva@singmit-muenchen.de · One-Pager v2

Quelle: singmit-muenchen.de (Startseite; einzige Adresse; gelesen 24.12.2026)  
Hinweis: Atelierhaus Baumstr. 8b. Bezahlter Kurs (14 €); vor allem das Kneipensingen eintragen.

**Betreff:** Dürfen wir Ihre offenen Singabende auf hyve up zeigen?

```
Hallo Eva,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre offenen Singabende auf hyve up zeigen? Mittwochs nach der Arbeit einfach mitsingen, ohne Vorsingen und mit kostenloser Probestunde, und dazu das Kneipensingen: Ein Singkreis ist bei uns schon dabei, und so etwas kommt bei jungen Leuten gut an.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Website.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### BBK München und Oberbayern (Galerie der Künstler*innen) · info@bbk-muc-obb.de · One-Pager v1

Quelle: bbk-muc-obb.de/galerie-der-kuenstler/kontakt (gelesen 24.12.2026)  
Hinweis: Keine Eröffnung Jan/Feb gelesen; schwächster Kandidat von Runde 9.

**Betreff:** Dürfen wir Ihre Eröffnungen auf hyve up zeigen?

```
Hallo liebes Team der Galerie der Künstler*innen,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Eröffnungen auf hyve up zeigen? Eröffnungsabende, bei denen man mit Münchner Künstlerinnen und Künstlern direkt ins Gespräch kommt, sind für junge Leute ein guter erster Galeriebesuch.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Eröffnungen zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

## Do 21.1.: Erstkontakte

### EineWeltHaus München · programm@einewelthaus.de · One-Pager v2

Quelle: einewelthaus.de/kontakt (Programm und Öffentlichkeitsarbeit); Termine einewelthaus.de/veranstaltungen/aktuelle-veranstaltungen/ (gelesen 24.12.2026)  
Hinweis: Schwanthalerstr. 80 Rgb. Viele Abende kommen von Gruppen im Haus (z. B. Rice Cookie Improv): nach dem Ja fragen, ob das Ja für deren Termine mitgilt.

**Betreff:** Dürfen wir Ihre Abende auf hyve up zeigen?

```
Hallo liebes Team vom EineWeltHaus,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Abende auf hyve up zeigen? Englische Stand-up-Comedy am 29. Januar, Impro-Abende, Benefizkonzerte bei freiem Eintritt: Für Studierende und junge Internationals ist das EineWeltHaus ein Geheimtipp, den sie auf einer Karte sofort entdecken würden.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Münchner Stadtbibliothek im Motorama · stb.motorama@muenchen.de · One-Pager v1

Quelle: muenchner-stadtbibliothek.de/stadtbibliothek-im-motorama (geschrieben "stb.motorama(at)muenchen.de"; gelesen 24.12.2026)  
Hinweis: Rosenheimer Str. 30–32. Gaming Tuesday ist ab 16, nicht eintragen. Städtische Stelle: Ja kann länger dauern.

**Betreff:** Dürfen wir Ihre Abendveranstaltungen auf hyve up zeigen?

```
Hallo liebes Team der Stadtbibliothek im Motorama,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Abendveranstaltungen auf hyve up zeigen? Ein Abend lang neue Brettspiele ausprobieren, wie beim Brettspiele-Platz am 11. Februar, oder das Queere Sprachcafé: Solche offenen Abende mitten in der Stadt suchen junge Leute, die neue Leute kennenlernen wollen.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### glitch Buchladen · servus@glitchbookstore.de · One-Pager v2

Quelle: glitchbookstore.de/kontakt; Termine glitchbookstore.de/veranstaltungen/liste/ (gelesen 24.12.2026)  
Hinweis: Barer Str. 70. Die Küfa-Lesung am 21.1. ist am Sendetag; deshalb ohne Datum.

**Betreff:** Dürfen wir eure Lesungen und Workshops auf hyve up zeigen?

```
Hallo liebes glitch-Team,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir eure Lesungen und Workshops auf hyve up zeigen? Lesungen mit gemeinsamem Essen in einem queerfeministischen Buchladen in der Maxvorstadt: Das ist ein Abend, an dem man leicht ins Gespräch kommt, und viele Studierende im Viertel kennen ihn noch nicht.

- Kostenlos, für 3 Jahre.
- Ihr müsst nichts tun: wir tragen die Termine selbst ein, mit dem Link zu eurer Veranstaltungsliste.
- Fotos sind willkommen, aber kein Muss. Ihr könnt es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir eure Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

## Fr 22.1.: Erstkontakte

### Lothringer 13 Halle · info@lothringer13.com · One-Pager v1

Quelle: stadt.muenchen.de/service/info/lothringer-13-halle/1049946/ (gelesen 24.12.2026)  
Hinweis: Städtisch (Kulturreferat). Eigene Website aus der Cloud nicht lesbar; Termine erst nach dem Ja.

**Betreff:** Dürfen wir Ihre Eröffnungen und Gespräche auf hyve up zeigen?

```
Hallo liebes Team der Lothringer 13 Halle,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Eröffnungen und Gespräche auf hyve up zeigen? Zeitgenössische Kunst bei freiem Eintritt mitten in Haidhausen: Für junge Leute ist eine Eröffnung bei Ihnen ein spontaner, guter Abend, wenn sie rechtzeitig davon erfahren.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Seidlvilla · info@seidlvilla.de · One-Pager v2

Quelle: stadt.muenchen.de/service/info/seidlvillaverein-ev/1052336/ und seidlvilla.de/programm (gelesen 24.12.2026)  
Hinweis: Nikolaiplatz 1b. Publikum eher älter; viele Abende von Gruppen im Haus.

**Betreff:** Dürfen wir Ihre Ausstellungen und Konzerte auf hyve up zeigen?

```
Hallo liebes Team der Seidlvilla,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Ausstellungen und Konzerte auf hyve up zeigen? Die Seidlvilla liegt ein paar Minuten von der Uni: Ausstellungen und Konzerte dort passen gut in die Zeit zwischen Vorlesung und Abend, nur wissen das die wenigsten Studierenden.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Optimal Records · info@optimal-records.de · One-Pager v1

Quelle: optimal-records.de (Startseite; Events optimal-records.de/category/event/; gelesen 24.12.2026)  
Hinweis: Kolosseumstr. 6. Events unregelmäßig, teils 8–12 €.

**Betreff:** Dürfen wir eure Konzerte und Lesungen im Laden auf hyve up zeigen?

```
Hallo liebes Optimal-Team,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir eure Konzerte und Lesungen im Laden auf hyve up zeigen? Konzerte und Lesungen mitten im Plattenladen: Intimer geht Live-Musik in München kaum, und genau so etwas suchen junge Leute, die nicht immer in dieselben Clubs wollen.

- Kostenlos, für 3 Jahre.
- Ihr müsst nichts tun: wir tragen die Termine selbst ein, mit dem Link zu eurer Eventseite.
- Fotos sind willkommen, aber kein Muss. Ihr könnt es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir eure Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Literatur Moths · moths@li-mo.com · One-Pager v2

Quelle: li-mo.com (Startseite; im Impressum auch info@li-mo.com; gelesen 24.12.2026)  
Hinweis: Rumfordstr. 48. Keine Termine 2027 gelesen.

**Betreff:** Dürfen wir Ihre Lesungen auf hyve up zeigen?

```
Hallo liebes Team von Literatur Moths,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Lesungen auf hyve up zeigen? Lesungen in einer kleinen Buchhandlung im Glockenbachviertel, Literatur zum Anfassen statt großer Saal: Das gefällt jungen Leuten, die gern lesen, aber selten zu Lesungen gehen.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Website.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Lesungen zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### East & West Encounter · eastwestencounter@gmail.com · One-Pager v1, one_pager_lang=en

Quelle: eastwestencounter.com/contact/ (gelesen 24.12.2026)  
Hinweis: Englisch, one-pager-en. 2027 noch ohne Termin und Ort.

**Betreff:** May we show your productions on hyve up?

```
Hi East & West Encounter team,

I'm Assylbek, founder of hyve up: an app from Munich that shows young people (18–30) on a map what's on tonight. The web version is live at hyveup.de, the iPhone and Android apps follow in the next weeks.

My question: May we show your productions on hyve up? English-language theatre in Munich, including what you announce as the first English staging of "Love Letters" in the city: exactly what the international students and young expats on our map are looking for.

- Free, for 3 years.
- Nothing to do for you: we add the dates ourselves, with the link to your website.
- Photos are welcome but not required. You can say stop at any time.

A short "yes" by reply is enough. A one-page summary is attached, more at https://hyveup.de/willkommen#veranstalter.

May we show your shows?

Best,
Assylbek Bugybay
Founder, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Entity Theatre e.V. · info@entitytheatre.com · One-Pager v2, one_pager_lang=en

Quelle: entitytheatre.com/about-us/impressum-legal-information (geschrieben "info at entitytheatre . com"; Kontaktseite nur Formular; gelesen 24.12.2026)  
Hinweis: Englisch, one-pager-en. Keine Termine Jan/Feb gelesen.

**Betreff:** May we show your plays and festival on hyve up?

```
Hi Entity Theatre team,

I'm Assylbek, founder of hyve up: an app from Munich that shows young people (18–30) on a map what's on tonight. The web version is live at hyveup.de, the iPhone and Android apps follow in the next weeks.

My question: May we show your plays and festival on hyve up? An English-speaking theatre club with plays, a 24-hour theatre festival and an academy is a great way for internationals in Munich to watch and to join in.

- Free, for 3 years.
- Nothing to do for you: we add the dates ourselves, with the link to your website.
- Photos are welcome but not required. You can say stop at any time.

A short "yes" by reply is enough. A one-page summary is attached, more at https://hyveup.de/willkommen#veranstalter.

May we show your shows?

Best,
Assylbek Bugybay
Founder, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

## So 24.1.: Erstkontakte

### youmocracy München · muenchen@youmocracy.de · One-Pager v1

Quelle: lmu.de/stuve/de/hochschulgruppen/ (offizielle Liste der LMU-Hochschulgruppen; eigene Website versteckt die Adresse; gelesen 24.12.2026)  
Hinweis: Ob die Abende öffentlich und regelmäßig sind, ist offen.

**Betreff:** Dürfen wir eure Diskussionsabende auf hyve up zeigen?

```
Hallo liebes youmocracy-Team in München,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir eure Diskussionsabende auf hyve up zeigen? Respektvoll über Politik streiten statt nur scrollen: Eure Diskussionsabende sind genau für junge Leute gemacht, und auf einer Karte mit Konzerten und Partys fallen sie auf.

- Kostenlos, für 3 Jahre.
- Ihr müsst nichts tun: wir tragen die Termine selbst ein, mit dem Link zu eurer Website.
- Fotos sind willkommen, aber kein Muss. Ihr könnt es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir eure Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Heavens Gate (IG Klettern) · info@heavensgate-muc.de · One-Pager v2

Quelle: heavensgate-muc.de/kontakt-anfahrt/; Klettertreff heavensgate-muc.de/kletterkurse/klettertreff/ (gelesen 24.12.2026)  
Hinweis: Speicherstr. 21, Ostbahnhof. Klettertreff nur für Leute, die schon sichern können.

**Betreff:** Dürfen wir Ihre Klettertreffs und Kurse auf hyve up zeigen?

```
Hallo liebes Team vom Heavens Gate,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Klettertreffs und Kurse auf hyve up zeigen? Montags und dienstags abends gemeinsam klettern, mit einem Trainer vom Verein: Für junge Leute nach dem Kletterkurs ist das der einfachste Weg, Leute zum Sichern zu finden.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrer Website.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Kulturzentrum 2411 · info@kultur2411.de · One-Pager v1

Quelle: stadt.muenchen.de/service/info/kulturzentrum-2411/1081154/ (gelesen 24.12.2026)  
Hinweis: Blodigstr. 4. Programm nicht gelesen; schwacher Kandidat.

**Betreff:** Dürfen wir Ihre Veranstaltungen auf hyve up zeigen?

```
Hallo liebes Team des Kulturzentrums 2411,

ich bin Assylbek, Gründer von hyve up: eine App aus München, die jungen Leuten (18–30) auf einer Karte zeigt, was heute los ist. Die Web-Version ist auf hyveup.de live, die Apps folgen in diesen Wochen.

Meine Frage: Dürfen wir Ihre Veranstaltungen auf hyve up zeigen? Kultur im Hasenbergl verdient mehr junges Publikum: Wir zeigen Ihre Abende den 18- bis 30-Jährigen in der ganzen Stadt, auf einer Karte neben Konzerten und Partys.

- Kostenlos, für 3 Jahre.
- Sie müssen nichts tun: wir tragen die Termine selbst ein, mit dem Link zu Ihrem Programm.
- Fotos sind willkommen, aber kein Muss. Sie können es jederzeit widerrufen.

Ein kurzes "Ja" per Antwort reicht. Eine Seite mit allem Wichtigen hängt an, mehr unter https://hyveup.de/willkommen#veranstalter.

Dürfen wir Ihre Termine zeigen?

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

## Nachfass-Texte (7 Tage später, ohne Anhang)

Nur an Organizer ohne jede Antwort (auch keine automatische). Betreff: "Re: " + Betreff der Erstmail.

### Do 14.1. · Kulturzentrum LUISE · info@luise-kultur.de

```
Hallo liebes Team der LUISE,

kurze Nachfrage zu meiner Mail vom 7. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Do 14.1. · Vintage Club (World of Swing) · info@worldofswing.com

```
Hallo Bärbl, hallo Marcus,

kurze Nachfrage zu meiner Mail vom 7. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Website, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Do 14.1. · Boogie-Bären München e.V. · office@boogie-baeren.de

```
Hallo liebe Boogie-Bären,

kurze Nachfrage zu meiner Mail vom 7. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Website, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Fr 15.1. · Lucky Punch Comedy Club · info@luckypunch-comedyclub.de

```
Hallo liebes Lucky-Punch-Team,

kurze Nachfrage zu meiner Mail vom 8. Januar: Dürfen wir Ihre Shows auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Tickets, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Fr 15.1. · Münchner Literaturbüro (Haidhauser Werkstatt) · post@muenchner-literaturbuero.de

```
Hallo liebes Team des Literaturbüros,

kurze Nachfrage zu meiner Mail vom 8. Januar: Dürfen wir Ihre Lesungen auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Fr 15.1. · Die Färberei (KJR) · diefaerberei@kjr-m.de

```
Hallo liebes Färberei-Team,

kurze Nachfrage zu meiner Mail vom 8. Januar: Dürfen wir eure Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken eure Website, und ihr könnt es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Fr 15.1. · Über den Tellerrand kochen München · muenchen@ueberdentellerrand.org

```
Hallo liebes Team von Über den Tellerrand München,

kurze Nachfrage zu meiner Mail vom 8. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Tickets, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Fr 15.1. · Haus der Eigenarbeit (HEi) · welcome@hei-muenchen.de

```
Hallo liebes HEi-Team,

kurze Nachfrage zu meiner Mail vom 8. Januar: Dürfen wir Ihre Kurse auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Kursseite, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Fr 15.1. · Munich Maker Lab e.V. · vorstand@munichmakerlab.de

```
Hallo liebe Leute vom Munich Maker Lab,

kurze Nachfrage zu meiner Mail vom 8. Januar: Dürfen wir eure Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken euren Kalender, und ihr könnt es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### So 17.1. · Akademischer Orchesterverband München (AOV) · info@aov-muenchen.de

```
Hallo liebes Team des AOV,

kurze Nachfrage zu meiner Mail vom 10. Januar: Dürfen wir Ihre Konzerte auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Tickets, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### So 17.1. · Abaco-Orchester (LMU) · presse@abaco-orchester.de

```
Hallo liebes Abaco-Team,

kurze Nachfrage zu meiner Mail vom 10. Januar: Dürfen wir Ihre Konzerte auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Tickets, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### So 17.1. · Accento Orchester München e.V. · info@accento-muenchen.de

```
Hallo liebes Accento-Team,

kurze Nachfrage zu meiner Mail vom 10. Januar: Dürfen wir Ihre Konzerte auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Konzertseite, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### So 17.1. · Münchner internationales Orchester (MiO) · info@mio-home.de

```
Hi MiO team,

a quick follow-up on my mail from 10 January: May we show your concerts on hyve up? Free for 3 years, we add everything ourselves with the link to your website, and you can say stop at any time.

If it doesn't fit right now, that's completely fine, and I won't write again. A short "yes" by reply is enough.

Best,
Assylbek Bugybay
Founder, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### So 17.1. · Kultur-Etage Messestadt · kultur@messestadt.info

```
Hallo liebes Team der Kultur-Etage,

kurze Nachfrage zu meiner Mail vom 10. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Mo 18.1. · Pasinger Fabrik · info@pasinger-fabrik.com

```
Hallo liebes Team der Pasinger Fabrik,

kurze Nachfrage zu meiner Mail vom 11. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Mo 18.1. · Kulturzentrum Trudering · info@kulturzentrum-trudering.de

```
Hallo liebes Team des Kulturzentrums Trudering,

kurze Nachfrage zu meiner Mail vom 11. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Mo 18.1. · KulturBunt Neuperlach · info@kulturbunt-neuperlach.de

```
Hallo liebes Team von KulturBunt,

kurze Nachfrage zu meiner Mail vom 11. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Mo 18.1. · Mohr-Villa Freimann · treffpunkt@mohr-villa.de

```
Hallo liebes Team der Mohr-Villa,

kurze Nachfrage zu meiner Mail vom 11. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Mo 18.1. · Taubenschlag Bar · taubenschlagbar@gmail.com

```
Hallo liebes Taubenschlag-Team,

kurze Nachfrage zu meiner Mail vom 11. Januar: Dürfen wir Ihre Abende auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Website, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Mo 18.1. · Diazzo Press · diazzopress@gmail.com

```
Hallo liebes Diazzo-Press-Team,

kurze Nachfrage zu meiner Mail vom 11. Januar: Dürfen wir Ihre Workshops auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Buchungsseite, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Di 19.1. · Romanistik-Chor München · orga@romanistik-chor.de

```
Hallo liebe Leute vom Romanistik-Chor,

kurze Nachfrage zu meiner Mail vom 12. Januar: Dürfen wir eure Konzerte auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken eure Website, und ihr könnt es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Di 19.1. · Camerata Vocale München e.V. · vorstand@cameratavocale-muenchen.de

```
Hallo liebes Team der Camerata Vocale,

kurze Nachfrage zu meiner Mail vom 12. Januar: Dürfen wir Ihre Konzerte auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Website, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Di 19.1. · Ensembles der Hochschule München (Studium Generale) · sek-fk13@hm.edu

```
Sehr geehrte Damen und Herren,

kurze Nachfrage zu meiner Mail vom 12. Januar: Dürfen wir Ihre Konzerte auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Konzertseite, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Di 19.1. · Theresa Tango / Bailongo · mail@theresa-tango.de

```
Hallo Theresa,

kurze Nachfrage zu meiner Mail vom 12. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Website, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Di 19.1. · Bergson Kunstkraftwerk · info@bergson.com

```
Hallo liebes Bergson-Team,

kurze Nachfrage zu meiner Mail vom 12. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Tickets, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Di 19.1. · Kultur- und Bürgerhaus Pelkovenschlössl · info@pelkovenschloessl.de

```
Hallo liebes Team des Pelkovenschlössls,

kurze Nachfrage zu meiner Mail vom 12. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Mi 20.1. · Debattierclub München e.V. · vorstand@debattierclub-muenchen.de

```
Hallo liebe Leute vom Debattierclub,

kurze Nachfrage zu meiner Mail vom 13. Januar: Dürfen wir eure Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken eure Website, und ihr könnt es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Mi 20.1. · Neuhausen Slammed! · neuhausenslammed@gmx.de

```
Hallo Knud, hallo Mary,

kurze Nachfrage zu meiner Mail vom 13. Januar: Dürfen wir eure Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken eure Veranstaltungsseite, und ihr könnt es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Mi 20.1. · M23-Kino (LMU Medizin) · m23kino@gmail.com

```
Hallo liebes M23-Kino-Team,

kurze Nachfrage zu meiner Mail vom 13. Januar: Dürfen wir eure Filmabende auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken eure Programmseite, und ihr könnt es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Mi 20.1. · Kunstraum München · info@kunstraum-muenchen.de

```
Hallo liebes Team des Kunstraums,

kurze Nachfrage zu meiner Mail vom 13. Januar: Dürfen wir Ihre Eröffnungen auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Vorschau, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Mi 20.1. · Stiftung Lyrik Kabinett · info@lyrik-kabinett.de

```
Hallo liebes Team des Lyrik Kabinetts,

kurze Nachfrage zu meiner Mail vom 13. Januar: Dürfen wir Ihre Lesungen auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Mi 20.1. · DanceWithGeorge · info@dancewithgeorge.com

```
Hallo George, hallo liebes Team,

kurze Nachfrage zu meiner Mail vom 13. Januar: Dürfen wir Ihre Socials auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Website, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Do 21.1. · Kizztalk Dance Academy · info@kizztalk.de

```
Hallo liebes Kizztalk-Team,

kurze Nachfrage zu meiner Mail vom 14. Januar: Dürfen wir Ihre Socials auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Website, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Do 21.1. · Sing mit! München · eva@singmit-muenchen.de

```
Hallo Eva,

kurze Nachfrage zu meiner Mail vom 14. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Website, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Do 21.1. · BBK München und Oberbayern (Galerie der Künstler*innen) · info@bbk-muc-obb.de

```
Hallo liebes Team der Galerie der Künstler*innen,

kurze Nachfrage zu meiner Mail vom 14. Januar: Dürfen wir Ihre Eröffnungen auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Do 28.1. · EineWeltHaus München · programm@einewelthaus.de

```
Hallo liebes Team vom EineWeltHaus,

kurze Nachfrage zu meiner Mail vom 21. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Do 28.1. · Münchner Stadtbibliothek im Motorama · stb.motorama@muenchen.de

```
Hallo liebes Team der Stadtbibliothek im Motorama,

kurze Nachfrage zu meiner Mail vom 21. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Do 28.1. · glitch Buchladen · servus@glitchbookstore.de

```
Hallo liebes glitch-Team,

kurze Nachfrage zu meiner Mail vom 21. Januar: Dürfen wir eure Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken eure Veranstaltungsliste, und ihr könnt es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Fr 29.1. · Lothringer 13 Halle · info@lothringer13.com

```
Hallo liebes Team der Lothringer 13 Halle,

kurze Nachfrage zu meiner Mail vom 22. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Fr 29.1. · Seidlvilla · info@seidlvilla.de

```
Hallo liebes Team der Seidlvilla,

kurze Nachfrage zu meiner Mail vom 22. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Fr 29.1. · Optimal Records · info@optimal-records.de

```
Hallo liebes Optimal-Team,

kurze Nachfrage zu meiner Mail vom 22. Januar: Dürfen wir eure Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken eure Eventseite, und ihr könnt es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Fr 29.1. · Literatur Moths · moths@li-mo.com

```
Hallo liebes Team von Literatur Moths,

kurze Nachfrage zu meiner Mail vom 22. Januar: Dürfen wir Ihre Lesungen auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Website, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Fr 29.1. · East & West Encounter · eastwestencounter@gmail.com

```
Hi East & West Encounter team,

a quick follow-up on my mail from 22 January: May we show your shows on hyve up? Free for 3 years, we add everything ourselves with the link to your website, and you can say stop at any time.

If it doesn't fit right now, that's completely fine, and I won't write again. A short "yes" by reply is enough.

Best,
Assylbek Bugybay
Founder, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### Fr 29.1. · Entity Theatre e.V. · info@entitytheatre.com

```
Hi Entity Theatre team,

a quick follow-up on my mail from 22 January: May we show your shows on hyve up? Free for 3 years, we add everything ourselves with the link to your website, and you can say stop at any time.

If it doesn't fit right now, that's completely fine, and I won't write again. A short "yes" by reply is enough.

Best,
Assylbek Bugybay
Founder, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### So 31.1. · youmocracy München · muenchen@youmocracy.de

```
Hallo liebes youmocracy-Team in München,

kurze Nachfrage zu meiner Mail vom 24. Januar: Dürfen wir eure Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken eure Website, und ihr könnt es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### So 31.1. · Heavens Gate (IG Klettern) · info@heavensgate-muc.de

```
Hallo liebes Team vom Heavens Gate,

kurze Nachfrage zu meiner Mail vom 24. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihre Website, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

### So 31.1. · Kulturzentrum 2411 · info@kultur2411.de

```
Hallo liebes Team des Kulturzentrums 2411,

kurze Nachfrage zu meiner Mail vom 24. Januar: Dürfen wir Ihre Termine auf hyve up zeigen? Kostenlos für 3 Jahre, wir tragen alles selbst ein und verlinken Ihr Programm, und Sie können es jederzeit beenden.

Falls es gerade nicht passt, ist das völlig in Ordnung, dann melde ich mich nicht mehr. Ein kurzes "Ja" per Antwort reicht.

Viele Grüße
Assylbek Bugybay
Gründer, hyve up
partner@hyveup.de · +49 1521 0689361
https://hyveup.de
```

## Runde 11: gefunden, aber noch ohne lesbare Adresse

Für einen Versuch ab Mo 25.1. (Suche mit `allowed_domains` auf die eigene Domain, dann deren
Impressum öffnen; das klappt aus der Cloud, siehe unten) oder per Instagram-DM durch den Owner.

| Organizer | Was | Warum noch nicht |
|---|---|---|
| Sinfonietta (Gesellschaft für studentisches Musizieren) | Studierendenorchester, Konzert Sa 23.1.2027 LMU Große Aula | Adresse nur als Bild im Impressum, sonst Formular |
| StOrch, Toneo München, Vokal Ensemble München | Studierenden-Ensembles (LMU-Liste) | Seiten nicht lesbar bzw. Adresse per Skript versteckt |
| Werkstattkino | Programmkino, Fraunhoferstr. 9 | Website aus der Cloud nicht erreichbar, nur Telefon |
| The Comedy Underground | Englisches Open Mic, dienstags | Nur Instagram (the.comedyunderground) |
| Stuss mit Spargel, Comedy für Freunde, Servus Comedy | Deutsche Open Mics in Giesing, Maxvorstadt, Schwabing | Nur Instagram/Facebook |
| Munich Sidequests | Quiz, Wanderungen, Workshops für 23–35 (englisch) | Nur Luma-Kontaktformular und Instagram |
| Munich Art Studio (Figure Drawing) | Aktzeichnen mit Modell, Amalienstr. 87, englisch | Nur Meetup-Nachrichten |
| English Drama Group LMU | Englisches Studierendentheater | Nur Instagram |
| TUM Jazzband | Jahreskonzert meist Anfang Februar | TUM wird nicht angeschrieben, solange der Owner das nicht aufhebt |
| Sendling Running Club | Sonntagslauf ab Gasteig HP8 | Nur Instagram/Strava |
| Sprachcafé im Schauburg-Labor-Café | Sprachcafé 2. und 4. Dienstag, Ramersdorf | Veranstalter unklar |
| youngcaritas München | Kleidertauschparty | Seite aus der Cloud gesperrt (robots.txt); nochmal versuchen |
| Kafe Kult | DIY-Konzerte, Oberföhring | Nur ein Mail-Link ohne sichtbare Adresse |
| Kunstverein München, Kunstpavillon | Ausstellungen mit Eröffnungen | Kontaktseiten nicht lesbar |
| Rice Cookie Improv | Englisches Impro, Show 14.1.2027 im EineWeltHaus | Adresse per Cloudflare versteckt; vielleicht über das EineWeltHaus erreicht |
| Labor e.V. "Bottom Up", Halle 6 (Kreativquartier) | Offene Formate | Noch nicht gesucht |
| LMU Kino | Studentisches Kino, mittwochs, Theresienstr. 37 | Keine eigene Website gefunden |
| Studierendeninitiativen der HM | Liste mit Kontakten: hm.edu/hochschule_muenchen/nachhaltigkeit_1/ordner2_1/studierendeninitiativen.en.html | Noch nicht durchgesehen |
| Bailemos Bachata, Platform München, Galerie Rüdiger Schöttle, Tram-Bar, Haifischbar | Bachata-Party im Kult, Kunst, Pubquiz | Noch nicht gesucht bzw. keine eigene Website |

## Bewusst weggelassen

- Lost Weekend (Open Stage montags): hat am 19.11. automatisch geantwortet, laut `sent-log.md` gestoppt.
- StuDnD (LMU): Adresse nur auf der StuVe-Liste, nicht auf einer eigenen Seite; Hep Cat Club: Adresse versteckt, keine Socials.
- Schon in `sent-log.md`, daher nicht neu: Giesinger Bahnhof, Bellevue di Monaco, Kulturhaus Milbertshofen, Einstein Kultur, Studierendenwerk Kultur.
- LMU Poker Club (wirkt wie Glücksspiel), German Chinese Students Club und Junge VHS (offen, ob öffentlich; nur persönliche Adresse).
- Kultur im Trafo: über Neuhausen Slammed erreicht (info@kultur-im-trafo.de nur, falls die Slam-Adresse nicht geht).

- Bezzer Quizzer: info@bezzerquizzer.de existiert, aber die Website nennt keine Quiz in München.
- GOROD: einzige Adresse ist die der Ukraine-Hilfe (support@gorod.de), nicht des Programms.
- Nachbarschaftstreff Blumenau (Spieletreff am Nachmittag), Symphonisches Ensemble München,
  Mohr-Villa-Chor, Junge Münchner Symphoniker: Publikum oder Termine passen nicht (die Symphoniker
  mit Operngala 18.7. und Serenade 1.8. eher im Mai anschreiben).
- Kreisjugendring-Freizeittreffs (Soundcafé, aubinger tenne …): vor allem für Jugendliche unter 18.
- Goldene Rakete: nur eine Rechnungsadresse. Casa del Tango: Website nicht erreichbar, Angaben von 2014.

## Wie die Adressen gefunden wurden (für die nächste Runde)

Normale Websuche liefert fast nur rausgegangen, in-muenchen und Meetup, und deren Seiten nennen keine
Adresse. Zwei Wege funktionieren aus der Cloud:

1. **Suche auf der eigenen Domain:** WebSearch mit `allowed_domains: ["<domain>"]` (z. B. "Impressum
   Kontakt") liefert Seiten der Organizer-Website, die WebFetch dann öffnen darf. So kamen Vintage
   Club, LUISE, Literaturbüro, AOV, Accento, MünchenKlang und andere zustande.
2. **Stadtportal:** stadt.muenchen.de/service/info/… hat für Kulturzentren, Werkstätten und
   Freizeitstätten Adresse und E-Mail.
