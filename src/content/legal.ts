/**
 * Impressum, Datenschutzerklärung and Nutzungsbedingungen shown on `/info/[page]`.
 *
 * Written for the app as it is built today (first draft 2026-10-11; Impressum and Datenschutz
 * without placeholders since 2026-11-26, when hyveup.de runs on real accounts). The tests fail on
 * a new [eckige Klammer] placeholder in those two pages. When a new service is added (analytics,
 * error reporting, push, Google/Apple sign-in), add its section here first. Have a lawyer check the
 * final text before the public launch (checklist: `marketing/legal/README.md`).
 */

export type LegalSection = { heading?: string; paragraphs: string[] };
export type LegalPage = { title: string; updated: string; sections: LegalSection[] };

/**
 * Who runs hyve up, filled in by the owner. One place, so all pages stay consistent.
 * Before the company is founded the founder runs the app as a private person: set `name` and
 * `representative` to the full name and leave `legalForm`, `register` and `vatId` empty; the
 * pages then leave out "Vertreten durch", the register entry and the VAT ID by themselves.
 * After founding (UG/GmbH): company name, legal form, managing director, register and VAT ID.
 */
export const company = {
  name: 'Assylbek Bugybay',
  /** e.g. 'UG (haftungsbeschränkt)'; empty while not founded. */
  legalForm: '',
  street: 'Apianstraße 7',
  city: '85774 Unterföhring',
  /** Person responsible for the content; the founder until a managing director exists. */
  representative: 'Assylbek Bugybay',
  email: 'kontakt@hyveup.de',
  phone: '+49 1521 0689361',
  /** e.g. 'Amtsgericht München, HRB 123456'; empty while not registered. */
  register: '',
  /** USt-IdNr.; empty if there is none. */
  vatId: '',
};

/**
 * Version of the Nutzungsbedingungen people accept at sign-up; saved with the account (sign-up
 * metadata `terms_version`), so we can tell later which text someone agreed to. Change it whenever
 * the terms change in substance (and give 15 days' notice to organizers, see section 2).
 */
export const termsVersion = '2026-10';

const displayName = company.legalForm ? `${company.name} ${company.legalForm}` : company.name;
const address = `${displayName}\n${company.street}\n${company.city}\nDeutschland`;

const impressum: LegalPage = {
  title: 'Impressum',
  updated: 'Stand: Oktober 2026',
  sections: [
    {
      heading: 'Angaben gemäß § 5 DDG',
      paragraphs: company.legalForm ? [address, `Vertreten durch: ${company.representative}`] : [address],
    },
    { heading: 'Kontakt', paragraphs: [`E-Mail: ${company.email}\nTelefon: ${company.phone}`] },
    ...(company.register
      ? [{ heading: 'Registereintrag', paragraphs: [`Eintragung im Handelsregister.\nRegistergericht und Registernummer: ${company.register}`] }]
      : []),
    ...(company.vatId ? [{ heading: 'Umsatzsteuer-ID', paragraphs: [`Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: ${company.vatId}`] }] : []),
    {
      heading: 'Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV',
      paragraphs: [`${company.representative}\n${company.street}\n${company.city}`],
    },
    {
      heading: 'Inhalte von Veranstaltern',
      paragraphs: [
        'Events, Bilder, Beschreibungen und Deals werden von den jeweiligen Veranstaltern eingestellt. Für diese Inhalte ist der jeweilige Veranstalter verantwortlich. Wenn uns ein rechtswidriger Inhalt gemeldet wird, prüfen wir ihn umgehend und entfernen ihn gegebenenfalls.',
        `Rechtswidrige Inhalte kannst du uns jederzeit an ${company.email} melden.`,
      ],
    },
    {
      heading: 'Verbraucherstreitbeilegung',
      paragraphs: [
        'Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.',
      ],
    },
  ],
};

const datenschutz: LegalPage = {
  title: 'Datenschutz',
  updated: 'Stand: 20. Dezember 2026',
  sections: [
    {
      paragraphs: [
        'Mit hyve up findest du Events in München und sicherst dir Deals bei Veranstaltern. Hier erklären wir, welche Daten wir dafür verarbeiten, warum und welche Rechte du hast. Kurz gesagt: Wir erheben nur, was die App zum Funktionieren braucht, speichern deine Kontodaten in der EU (Frankfurt) und verkaufen keine Daten.',
      ],
    },
    {
      heading: '1. Verantwortlicher',
      paragraphs: [`${address}\nE-Mail: ${company.email}`, 'Einen Datenschutzbeauftragten haben wir nicht benannt, weil wir dazu nicht verpflichtet sind. Bei Fragen zum Datenschutz schreib uns einfach an die oben genannte Adresse.'],
    },
    {
      heading: '2. Website und Hosting',
      paragraphs: [
        'Die Web-Version von hyve up wird bei Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA, gehostet. Beim Aufruf verarbeitet Vercel technisch notwendige Daten wie IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, Browser und Betriebssystem (Server-Logfiles), um die Seite auszuliefern und vor Angriffen zu schützen.',
        'Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (unser berechtigtes Interesse an einer sicheren und stabilen Bereitstellung). Vercel ist unter dem EU-US Data Privacy Framework zertifiziert; zusätzlich haben wir mit Vercel einen Auftragsverarbeitungsvertrag (Art. 28 DSGVO) mit den Standardvertragsklauseln der EU-Kommission abgeschlossen.',
        'Schriftarten (Rubik) und Bilder werden von unserem eigenen Server ausgeliefert. Es werden keine Google Fonts von Google-Servern geladen.',
      ],
    },
    {
      heading: '3. Konto und Registrierung',
      paragraphs: [
        'Für ein Nutzerkonto verarbeiten wir: E-Mail-Adresse, Passwort (nur verschlüsselt als Hash), Vorname, Geburtsdatum, Stadt sowie freiwillig Nachname, Benutzername, eine Profilbeschreibung und ein Profilbild. Für ein Unternehmenskonto zusätzlich: Name des Unternehmens, Telefonnummer und Adresse.',
        'Zur Bestätigung deiner E-Mail-Adresse und zum Zurücksetzen des Passworts schicken wir dir einen 6-stelligen Code per E-Mail.',
        'Mit dem Konto speichern wir, welche Fassung der Nutzungsbedingungen du bei der Registrierung akzeptiert hast, und wann.',
        'Das Geburtsdatum nutzen wir, um sicherzustellen, dass du das Mindestalter von 16 Jahren erreicht hast; die App prüft das bei der Registrierung. Dein Benutzername, Name, Profilbild und deine Beschreibung sind für andere Nutzer sichtbar; E-Mail-Adresse, Geburtsdatum und Telefonnummer nicht.',
        'Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung der App nach unseren Nutzungsbedingungen, zu finden in der App unter Profil → Nutzungsbedingungen).',
      ],
    },
    {
      heading: '4. Events, Likes und Deals',
      paragraphs: [
        'Wenn du ein Event likest oder einen Deal sicherst, speichern wir das mit deinem Konto, damit du es wiederfindest und jeder Deal pro Person nur einmal genutzt wird. Veranstalter sehen nur zusammengefasste Zahlen (zum Beispiel wie oft ein Event gespeichert oder ein Deal gesichert wurde), nicht wer das war. Wie oft die Seite eines Events aufgerufen wurde, zählen wir nur als Zahl pro Tag, ohne Konto, IP-Adresse oder Gerätekennung; auch das kann keiner Person zugeordnet werden.',
        'Veranstalter, die Events einstellen, veröffentlichen die Angaben zum Event, zum Veranstalter und die hochgeladenen Bilder. Diese Inhalte sind für alle Nutzer sichtbar.',
        'Unternehmenskonten prüfen wir vor der Verifizierung anhand der angegebenen Daten. Damit das schnell geht, schickt uns die App die Angaben eines neuen Unternehmenskontos (Name, Ansprechperson, E-Mail, Telefon, Adresse) per E-Mail an unser eigenes Postfach (über Brevo, Abschnitt 6). Rechtsgrundlage ist jeweils Art. 6 Abs. 1 lit. b DSGVO.',
        'Wenn du ein Event oder einen Veranstalter über „Melden“ meldest, speichern wir die Meldung (was du meldest, den Grund, deine Beschreibung und den Zeitpunkt) mit deinem Konto, damit wir sie prüfen und dir per E-Mail antworten können. Damit wir schnell reagieren, schickt uns die App jede neue Meldung zusammen mit deinem Namen und deiner E-Mail-Adresse per E-Mail an unser eigenes Postfach (über Brevo, Abschnitt 6). Der Veranstalter erfährt nicht, wer gemeldet hat. Rechtsgrundlage ist Art. 6 Abs. 1 lit. c DSGVO in Verbindung mit Art. 16 des Digital Services Act und Art. 6 Abs. 1 lit. f DSGVO (eine sichere Plattform). Meldungen löschen wir sechs Monate nach unserer Entscheidung; löschst du vorher dein Konto, bleibt die Meldung ohne Verbindung zu dir bis dahin erhalten.',
        'Events, die du ausblendest, und Veranstalter, die du blockierst, speichern wir mit deinem Konto, damit sie dir auch auf anderen Geräten nicht mehr angezeigt werden. Niemand außer dir sieht diese Liste, auch der Veranstalter nicht. Du kannst sie unter Profil → „Ausgeblendet & blockiert“ jederzeit aufheben. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.',
        'E-Mails, die du an eine unserer Adressen @hyveup.de schreibst (zum Beispiel kontakt@hyveup.de), leitet Forward Email (Forward Email LLC, Delaware, USA) an unser Postfach bei Google Gmail weiter. Dabei werden deine E-Mail-Adresse, der Inhalt der E-Mail und technische Verbindungsdaten verarbeitet; Forward Email speichert die weitergeleiteten E-Mails nicht dauerhaft. Unsere Antworten verschicken wir über Brevo. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO, wenn es um dein Konto oder eine Zusammenarbeit geht, sonst Art. 6 Abs. 1 lit. f DSGVO (unser berechtigtes Interesse, Anfragen zu beantworten).',
      ],
    },
    {
      heading: '5. Supabase (Datenbank und Anmeldung)',
      paragraphs: [
        'Konten, Events, Likes, Deals und hochgeladene Bilder speichern wir bei Supabase Inc., 970 Toa Payoh North #07-04, Singapur 318992, in einem Rechenzentrum in Frankfurt am Main (EU). Supabase verarbeitet die Daten in unserem Auftrag (Art. 28 DSGVO). Dafür haben wir mit Supabase einen Auftragsverarbeitungsvertrag abgeschlossen; für mögliche Zugriffe aus Drittländern gelten die Standardvertragsklauseln der EU-Kommission.',
        'Fehlerberichte: Stürzt ein Bildschirm der App ab oder tritt ein unerwarteter Programmfehler auf, sendet die App einen kurzen Bericht an dieselbe Datenbank: die Fehlermeldung und die Stelle im Programmcode, die aufgerufene Seite der App (ohne Suchparameter), Plattform (Web, iOS oder Android), App-Version und ob jemand angemeldet war. E-Mail-Adressen, längere Zahlen und Zugangsschlüssel entfernt die App vorher. Wir speichern dabei weder dein Konto noch deine IP-Adresse oder eine Gerätekennung und können einen Bericht keiner Person zuordnen. In der App für iOS und Android merkt sich die App außerdem auf deinem Gerät, ob sie gerade geöffnet ist, welche Seite zuletzt zu sehen war und welche App-Version läuft; wurde sie beim letzten Mal im Vordergrund unerwartet beendet (etwa durch einen Absturz), sendet sie beim nächsten Start einen solchen Bericht mit dieser Seite und Version. Wir nutzen die Berichte nur, um Fehler zu finden und zu beheben, und löschen sie nach 14 Tagen. Rechtsgrundlage ist unser berechtigtes Interesse an einer funktionierenden App (Art. 6 Abs. 1 lit. f DSGVO).',
        'Nutzungsstatistik: Um zu verstehen, an welcher Stelle Menschen die App wieder verlassen, zählt die App einige feste Schritte (App geöffnet, Einführung abgeschlossen, Event angesehen, Event gemerkt, Registrierung begonnen, Daten eingegeben, Code angefordert und Registrierung abgeschlossen, Voucher gesichert, Event erstellt) in derselben Datenbank, jeden Schritt höchstens einmal pro Besuch. Gespeichert werden nur der Schritt, die Plattform, ob jemand angemeldet war, und eine zufällige Besuchsnummer, die die App bei jedem Start neu erzeugt und nur im Arbeitsspeicher hält; sie wird nicht auf deinem Gerät gespeichert und ist beim nächsten Start eine andere. Wir speichern dabei weder dein Konto noch deine IP-Adresse, eine Gerätekennung oder welches Event du angesehen hast, setzen keine Cookies und nutzen keinen Analysedienst eines anderen Anbieters. Wir sehen nur Summen und löschen die Einträge nach 180 Tagen. Rechtsgrundlage ist unser berechtigtes Interesse, die App zu verbessern (Art. 6 Abs. 1 lit. f DSGVO).',
      ],
    },
    {
      heading: '6. E-Mail-Versand',
      paragraphs: [
        'Bestätigungscodes und Benachrichtigungen (zum Beispiel über die Verifizierung deines Unternehmenskontos) verschicken wir über Brevo (Sendinblue SAS, 9-17 rue Salneuve, 75017 Paris, Frankreich) als Auftragsverarbeiter. Dabei werden deine E-Mail-Adresse und der Inhalt der E-Mail verarbeitet. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.',
      ],
    },
    {
      heading: '7. Warteliste',
      paragraphs: [
        'Auf unserer Website (hyveup.de/willkommen) kannst du dich auf die Warteliste setzen. Dafür verarbeiten wir deine E-Mail-Adresse, ob du ausgehst oder Events veranstaltest, bei Veranstaltern den Namen der Location oder Gruppe, die Fassung des Einwilligungstextes sowie Zeitpunkt der Anmeldung und der Bestätigung.',
        'Nach dem Absenden schicken wir dir eine E-Mail mit einem Bestätigungslink (Double-Opt-in). Erst wenn du darauf klickst, bist du auf der Liste. Dann schreiben wir dir zum Start von hyve up in München und zur Beta, sonst nichts. Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO, § 7 Abs. 2 UWG). Die Daten liegen bei Supabase in Frankfurt (Abschnitt 5), die E-Mails verschicken wir über Brevo (Abschnitt 6).',
        'Du kannst dich jederzeit über den Link „Abmelden“ in jeder E-Mail oder per E-Mail an uns abmelden; dann löschen wir deinen Eintrag sofort. Nicht bestätigte Anmeldungen löschen wir nach 30 Tagen, alle übrigen spätestens sechs Monate nach dem Start der App.',
      ],
    },
    {
      heading: '8. Standort',
      paragraphs: [
        'Bei der Registrierung kannst du „Aktuellen Standort verwenden“ wählen. Nur wenn du das tust und die Standortfreigabe erlaubst, ermittelt dein Gerät deine Position und daraus die Stadt. Die genaue Position wird nicht an uns übertragen und nicht gespeichert; wir speichern nur die Stadt in deinem Profil. Für die Umwandlung in einen Stadtnamen nutzt dein Gerät den Dienst des Betriebssystems (Apple bzw. Google).',
        'Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Du kannst die Standortfreigabe jederzeit in den Einstellungen deines Geräts widerrufen und die Stadt im Profil ändern.',
      ],
    },
    {
      heading: '9. Karte und Adresssuche',
      paragraphs: [
        'In der Web-Version laden wir die Kartenausschnitte von OpenFreeMap (betrieben von der Hyperknot Software Kft., Ungarn). Dabei wird technisch bedingt deine IP-Adresse an den Kartenserver übertragen; nach eigenen Angaben speichert OpenFreeMap sie nicht in seinen Zugriffsprotokollen und löscht Fehlerprotokolle nach 7 Tagen. Die Kartendaten stammen von OpenStreetMap (© OpenStreetMap-Mitwirkende).',
        'In der iOS-App wird die Karte mit Apple Maps (Apple Inc.), in der Android-App mit Google Maps (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland) angezeigt. Dabei erhalten Apple bzw. Google deine IP-Adresse und den angezeigten Kartenausschnitt.',
        'Wenn du beim Erstellen eines Events eine Adresse eingibst, schicken wir den eingegebenen Text an die Adresssuche Photon der komoot GmbH, Kienberger Allee 4, 12529 Schönefeld, damit wir dir passende Orte mit Koordinaten vorschlagen können. Dabei wird technisch bedingt deine IP-Adresse übertragen; dein Name oder dein Konto werden nicht mitgeschickt. Auch diese Ortsdaten stammen von OpenStreetMap.',
        'Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (unser berechtigtes Interesse, Events auf einer Karte zu zeigen, was der Kern der App ist, und ihren Ort dafür richtig zu bestimmen).',
      ],
    },
    {
      heading: '10. Speicherung auf deinem Gerät',
      paragraphs: [
        'Die App speichert auf deinem Gerät (im Browser im „Local Storage“) deine Anmeldung, deine Filter, Likes und gesicherten Deals sowie die Events, die du ausgeblendet, und die Veranstalter, die du blockiert hast, damit sie beim nächsten Öffnen noch da sind, und in der App für iOS und Android einen kurzen Vermerk, ob sie gerade geöffnet ist (siehe Fehlerberichte in Abschnitt 5). Während du dich registrierst, merkt sie sich außerdem deine E-Mail-Adresse, bis du den Bestätigungscode eingegeben hast, höchstens aber 24 Stunden, damit du nach einem Wechsel in dein Postfach weitermachen kannst. Das ist für die von dir gewünschte Funktion unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG). Beim Abmelden werden die persönlichen Daten vom Gerät gelöscht. Was du ohne Anmeldung speicherst, ausblendest oder blockierst, bleibt auf dem Gerät und wird bei der nächsten Anmeldung oder Registrierung in dein Konto übernommen.',
        'Erinnerungen: In der iOS- und Android-App kannst du Mitteilungen erlauben (gefragt wird, wenn du zum ersten Mal ein Event speicherst). Dann erinnert dich die App an deine gespeicherten Events, in der Regel drei Stunden vor Beginn. Diese Erinnerungen plant dein Gerät selbst; dafür werden keine Daten an uns oder einen Push-Dienst übertragen. Du kannst Mitteilungen jederzeit in den Einstellungen deines Geräts ausschalten; beim Abmelden werden die Erinnerungen gelöscht.',
        'Wir verwenden keine Cookies oder Tracking-Tools für Werbung oder Analyse.',
      ],
    },
    {
      heading: '11. Kontakt per E-Mail',
      paragraphs: [
        'Wenn du uns schreibst, verarbeiten wir deine Nachricht und deine Kontaktdaten, um dein Anliegen zu beantworten (Art. 6 Abs. 1 lit. b oder f DSGVO). Wir löschen sie, wenn das Anliegen erledigt ist und keine Aufbewahrungspflichten bestehen.',
      ],
    },
    {
      heading: '12. Speicherdauer und Löschung',
      paragraphs: [
        'Wir speichern deine Daten, solange dein Konto besteht. Du kannst dein Konto jederzeit selbst löschen (in der App unter Profil → „Konto löschen“) oder uns per E-Mail darum bitten. Dann löschen wir dein Profil, deine Likes, gesicherten Deals, ausgeblendeten Events und Blockierungen, deine eigenen Events mit ihren Bildern und bei Unternehmenskonten das Veranstalterprofil, soweit keine gesetzlichen Aufbewahrungspflichten entgegenstehen. Server-Logfiles speichern wir nicht selbst; bei unseren Dienstleistern werden sie nach kurzer Zeit automatisch gelöscht (bei Vercel nach einer Stunde, bei Supabase nach einem Tag).',
      ],
    },
    {
      heading: '13. Mindestalter',
      paragraphs: ['hyve up richtet sich an Personen ab 16 Jahren. Wenn du jünger bist, nutze die App bitte nicht.'],
    },
    {
      heading: '14. Deine Rechte',
      paragraphs: [
        'Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21). Eine Einwilligung kannst du jederzeit mit Wirkung für die Zukunft widerrufen (Art. 7 Abs. 3). Schreib uns dafür einfach eine E-Mail.',
        'Du kannst dich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO). Für uns zuständig ist das Bayerische Landesamt für Datenschutzaufsicht (BayLDA), Promenade 18, 91522 Ansbach.',
      ],
    },
    {
      heading: '15. Änderungen',
      paragraphs: [
        'Wenn sich die App oder die eingesetzten Dienste ändern, passen wir diese Erklärung an. Es gilt die jeweils in der App veröffentlichte Fassung.',
      ],
    },
  ],
};

/**
 * Nutzungsbedingungen (growth run 2026-10-12). Written for a free platform that connects guests and
 * organizers: German civil law (§§ 305 ff. BGB), the Digital Services Act (Art. 14, 16, 17: rules for
 * content moderation, notice-and-action, statement of reasons) and, for organizers, the P2B
 * Regulation (EU) 2019/1150 (grounds for restriction, 15 days' notice of changes, ranking).
 * Points to check are in [eckigen Klammern]; checklist in `marketing/legal/README.md`.
 */
const nutzungsbedingungen: LegalPage = {
  title: 'Nutzungsbedingungen',
  updated: 'Entwurf, Stand Oktober 2026',
  sections: [
    {
      paragraphs: [
        `Diese Nutzungsbedingungen gelten für die App und die Web-Version von hyve up, betrieben von ${displayName}, ${company.street}, ${company.city} („wir“). Kurz gesagt: hyve up ist kostenlos, Veranstalter sind für ihre Events und Deals selbst verantwortlich, und wer sich nicht an die Regeln hält, kann gesperrt werden.`,
      ],
    },
    {
      heading: '1. Was hyve up ist',
      paragraphs: [
        'hyve up zeigt Events in München auf einer Karte und in einem Feed. Veranstalter (Clubs, Bars, Locations, Workshop-Anbieter, Hochschulgruppen und andere) stellen ihre Events und Deals selbst ein. Nutzer können Events entdecken, speichern und Deals sichern.',
        'Wir vermitteln nur. Wir sind nicht Veranstalter der Events, verkaufen keine Tickets und werden nicht Vertragspartner, wenn du ein Event besuchst oder einen Deal einlöst. Dieser Vertrag kommt nur zwischen dir und dem Veranstalter zustande.',
      ],
    },
    {
      heading: '2. Konto',
      paragraphs: [
        'Für das Speichern von Events, das Sichern von Deals und das Einstellen von Events brauchst du ein Konto. Mit der Registrierung kommt ein kostenloser Nutzungsvertrag nach diesen Bedingungen zustande. Du musst mindestens 16 Jahre alt sein.',
        'Deine Angaben müssen wahr sein. Halte dein Passwort geheim und gib dein Konto nicht an andere weiter. Pro Person ist ein Nutzerkonto erlaubt. Wenn du vermutest, dass jemand dein Konto nutzt, ändere dein Passwort und schreib uns.',
        'Unternehmenskonten sind für Veranstalter, die gewerblich oder als Organisation handeln (zum Beispiel Vereine und Hochschulgruppen). Wir prüfen die Angaben und verifizieren das Konto; nur verifizierte Veranstalter erhalten den Haken. Events und Deals kannst du schon vor der Verifizierung veröffentlichen.',
        'Wir können künftig verlangen, dass Unternehmenskonten erst nach der Verifizierung veröffentlichen. Darüber informieren wir dich mindestens 15 Tage vorher (Abschnitt 11). Bis dahin veröffentlichte Events bleiben sichtbar, solange sie diesen Bedingungen entsprechen.',
      ],
    },
    {
      heading: '3. Regeln für alle',
      paragraphs: [
        'Bei hyve up sind nicht erlaubt: rechtswidrige Inhalte, Hassrede, Beleidigungen, Bedrohungen, Belästigung, Gewaltverherrlichung, pornografische Inhalte, Spam, irreführende oder gefälschte Angaben, Inhalte, an denen du keine Rechte hast, und Werbung, die nichts mit einem Event zu tun hat.',
        'Ebenfalls nicht erlaubt: Deals mehrfach mit verschiedenen Konten sichern, Codes weiterverkaufen, die App automatisiert auslesen (Scraping) oder ihre Sicherheit angreifen.',
      ],
    },
    {
      heading: '4. Regeln für Veranstalter',
      paragraphs: [
        'Als Veranstalter bist du für deine Events, Bilder, Texte und Deals verantwortlich. Du sicherst zu, dass die Angaben stimmen (Datum, Ort, Preise, Einlassregeln), dass du die Rechte an hochgeladenen Bildern und Videos hast und dass abgebildete Personen einverstanden sind.',
        'Preise gibst du als Endpreise inklusive Umsatzsteuer und Gebühren an. Ändert sich ein Event oder fällt es aus, passt du es in hyve up an oder löschst es.',
        'Du hältst die Gesetze ein, insbesondere das Jugendschutzgesetz. Deals mit alkoholischen Getränken dürfen nur an Personen ab dem gesetzlichen Mindestalter eingelöst werden (Bier, Wein und Sekt ab 16, Spirituosen und spirituosenhaltige Getränke ab 18); das Alter prüfst du beim Einlösen.',
        'Du räumst uns das einfache, unentgeltliche Recht ein, deine Event-Inhalte in der App, auf unserer Website und in Beiträgen, die auf Events in hyve up hinweisen (zum Beispiel Wochenübersichten auf Instagram oder TikTok), zu zeigen, solange das Event in hyve up veröffentlicht ist. Du kannst dem für Social-Media-Beiträge jederzeit per E-Mail widersprechen.',
      ],
    },
    {
      heading: '5. Deals und Voucher',
      paragraphs: [
        'Deals (zum Beispiel ein Freigetränk oder 2 für 1) werden vom Veranstalter angeboten und eingelöst. Jeder Deal kann pro Person einmal gesichert werden; dafür brauchst du ein Konto. Den Code zeigen wir dir, sobald du den Deal gesichert hast. Ob und wie lange ein Deal gilt, legt der Veranstalter fest; die Bedingungen stehen beim Deal.',
        'Der Veranstalter muss einen gesicherten Deal einlösen, solange er gilt und der Vorrat reicht, wenn die Bedingungen erfüllt sind. Ansprüche aus einem Deal bestehen nur gegenüber dem Veranstalter, nicht gegenüber uns. Deals sind nicht übertragbar und können nicht in Geld ausgezahlt werden.',
      ],
    },
    {
      heading: '6. Reihenfolge der Events',
      paragraphs: [
        'Auf der Karte zeigen wir alle Events im sichtbaren Kartenausschnitt, die zu deinen Filtern (Kategorie, Datum, Preis) passen. In Listen und im Feed sortieren wir nach Datum und Uhrzeit des Events. Für Platzierungen wird nicht bezahlt. Wenn wir die Reihenfolge ändern (zum Beispiel nach Entfernung, redaktionelle Highlights oder bezahlte Platzierungen, die wir als Anzeige kennzeichnen), ergänzen wir diesen Abschnitt vorher.',
      ],
    },
    {
      heading: '7. Inhalte melden und Moderation',
      paragraphs: [
        `Wenn du einen Inhalt für rechtswidrig oder regelwidrig hältst, melde ihn uns in der App über „Melden“ (die Fahne oben auf der Seite des Events oder Veranstalters) oder an ${company.email}. Dabei kannst du das Event für dich ausblenden oder den Veranstalter blockieren; das kannst du jederzeit auf derselben Seite oder unter Profil → „Ausgeblendet & blockiert“ rückgängig machen. Nenne dabei möglichst den Link oder den Namen des Events, warum der Inhalt aus deiner Sicht rechtswidrig ist, und deinen Namen und deine E-Mail-Adresse (außer bei bestimmten Straftaten, bei denen du anonym bleiben darfst). Wir prüfen jede Meldung zeitnah, sorgfältig und unvoreingenommen und sagen dir, wie wir entschieden haben.`,
        'Wir prüfen Inhalte von Menschen, nicht automatisiert. Je nach Schwere eines Verstoßes können wir einen Inhalt ausblenden oder löschen, einen Deal deaktivieren, die Verifizierung entziehen oder ein Konto vorübergehend oder dauerhaft sperren. Wir berücksichtigen dabei die Rechte und berechtigten Interessen aller Beteiligten, auch die Meinungsfreiheit.',
        'Wenn wir einen deiner Inhalte einschränken oder dein Konto sperren, teilen wir dir das mit einer Begründung mit (außer bei offensichtlichem Spam oder wenn eine Behörde es verbietet). Du kannst innerhalb von sechs Monaten per E-Mail widersprechen; wir prüfen die Entscheidung dann erneut. Außerdem kannst du dich an eine zertifizierte außergerichtliche Streitbeilegungsstelle wenden oder den Rechtsweg beschreiten.',
        `Kontaktstelle für Behörden und Nutzer nach Art. 11 und 12 des Digital Services Act: ${company.email} (Deutsch oder Englisch).`,
      ],
    },
    {
      heading: '8. Kündigung und Sperrung',
      paragraphs: [
        'Du kannst dein Konto jederzeit ohne Frist löschen: in der App unter Profil → „Konto löschen“. Damit endet der Nutzungsvertrag. Was dabei gelöscht wird, steht in der Datenschutzerklärung.',
        'Wir können den Vertrag mit einer Frist von 30 Tagen kündigen; bei Unternehmenskonten teilen wir die Gründe mit. Bei schweren oder wiederholten Verstößen gegen diese Bedingungen oder gegen Gesetze dürfen wir ein Konto auch sofort sperren oder kündigen; Abschnitt 7 gilt entsprechend.',
      ],
    },
    {
      heading: '9. Verfügbarkeit',
      paragraphs: [
        'hyve up ist ein kostenloses Angebot im Aufbau. Wir bemühen uns um einen störungsfreien Betrieb, können aber keine ständige Verfügbarkeit zusagen. Wir dürfen Funktionen ändern oder einstellen, wenn es dafür einen guten Grund gibt (zum Beispiel Sicherheit, technische Entwicklung oder gesetzliche Vorgaben). Wesentliche Änderungen kündigen wir rechtzeitig an.',
      ],
    },
    {
      heading: '10. Haftung',
      paragraphs: [
        'Wir haften unbeschränkt bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder Gesundheit und nach dem Produkthaftungsgesetz. Bei leichter Fahrlässigkeit haften wir nur, wenn wir eine wesentliche Vertragspflicht verletzen (eine Pflicht, deren Erfüllung die Nutzung von hyve up erst möglich macht und auf die du vertrauen darfst), und dann begrenzt auf den typischen, vorhersehbaren Schaden.',
        'Für Events und Deals sowie für die Inhalte der Veranstalter sind die Veranstalter verantwortlich. Wir prüfen diese Inhalte nicht vorab, entfernen aber rechtswidrige Inhalte, sobald wir davon erfahren.',
        'Veranstalter stellen uns von Ansprüchen Dritter frei, die auf ihren Inhalten oder Deals beruhen und die sie zu vertreten haben, einschließlich angemessener Kosten der Rechtsverteidigung.',
      ],
    },
    {
      heading: '11. Änderungen dieser Bedingungen',
      paragraphs: [
        'Wir können diese Bedingungen ändern, wenn sich die App, die Rechtslage oder unser Angebot ändert. Änderungen teilen wir dir mindestens 15 Tage vorher per E-Mail oder in der App mit. Wenn du nicht einverstanden bist, kannst du dein Konto bis dahin löschen; die Änderung gilt, wenn du nach Ablauf der Frist weiter ein Konto hast. Auf diese Folge weisen wir in der Mitteilung hin. Die kostenlose Grundnutzung (Events einstellen, Deals anbieten) machen wir nicht ohne deine ausdrückliche Zustimmung kostenpflichtig.',
      ],
    },
    {
      heading: '12. Schlussbestimmungen',
      paragraphs: [
        'Es gilt deutsches Recht unter Ausschluss des UN-Kaufrechts. Wenn du Verbraucher bist, bleiben die zwingenden Schutzvorschriften des Landes, in dem du lebst, unberührt. Ist der Veranstalter Kaufmann, ist Gerichtsstand München.',
        'Sollte eine Bestimmung unwirksam sein, bleibt der Rest wirksam. Wir nehmen nicht an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teil.',
      ],
    },
  ],
};

export const legalPages = { impressum, datenschutz, nutzungsbedingungen } as const;
export type LegalPageId = keyof typeof legalPages;
