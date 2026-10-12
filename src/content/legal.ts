/**
 * Impressum and Datenschutzerklärung shown on `/info/[page]`.
 *
 * DRAFT (growth run 2026-10-11): written for the app as it is built today. Everything in
 * [eckigen Klammern] is a placeholder or a point to check. When a new service is added (analytics,
 * error reporting, push, Google/Apple sign-in), add its section here first. Have a lawyer check the
 * final text before the public launch (checklist: `marketing/legal/README.md`).
 */

export type LegalSection = { heading?: string; paragraphs: string[] };
export type LegalPage = { title: string; updated: string; sections: LegalSection[] };

/**
 * Who runs hyve up, filled in by the owner. One place, so both pages stay consistent.
 * Before the company is founded the founder runs the app as a private person: set `name` and
 * `representative` to the full name and leave `legalForm`, `register` and `vatId` empty; the
 * pages then leave out "Vertreten durch", the register entry and the VAT ID by themselves.
 * After founding (UG/GmbH): company name, legal form, managing director, register and VAT ID.
 */
export const company = {
  name: '[Vor- und Nachname]',
  /** e.g. 'UG (haftungsbeschränkt)'; empty while not founded. */
  legalForm: '',
  street: '[Straße und Hausnummer]',
  city: '[PLZ] München',
  /** Person responsible for the content; the founder until a managing director exists. */
  representative: '[Vor- und Nachname]',
  email: '[kontakt@domain]',
  phone: '[Telefonnummer]',
  /** e.g. 'Amtsgericht München, HRB 123456'; empty while not registered. */
  register: '',
  /** USt-IdNr.; empty if there is none. */
  vatId: '',
};

const displayName = company.legalForm ? `${company.name} ${company.legalForm}` : company.name;
const address = `${displayName}\n${company.street}\n${company.city}\nDeutschland`;

const impressum: LegalPage = {
  title: 'Impressum',
  updated: 'Entwurf, Stand Oktober 2026',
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
  updated: 'Entwurf, Stand Oktober 2026',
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
        'Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (unser berechtigtes Interesse an einer sicheren und stabilen Bereitstellung). Vercel ist unter dem EU-US Data Privacy Framework zertifiziert; zusätzlich haben wir einen Auftragsverarbeitungsvertrag mit Standardvertragsklauseln abgeschlossen. [Prüfen: AVV/DPA von Vercel akzeptiert?]',
        'Schriftarten (Rubik) und Bilder werden von unserem eigenen Server ausgeliefert. Es werden keine Google Fonts von Google-Servern geladen.',
      ],
    },
    {
      heading: '3. Konto und Registrierung',
      paragraphs: [
        'Für ein Nutzerkonto verarbeiten wir: E-Mail-Adresse, Passwort (nur verschlüsselt als Hash), Vor- und Nachname, Benutzername, Geburtsdatum, Stadt sowie freiwillig eine Profilbeschreibung und ein Profilbild. Für ein Unternehmenskonto zusätzlich: Name des Unternehmens, Telefonnummer und Adresse.',
        'Zur Bestätigung deiner E-Mail-Adresse und zum Zurücksetzen des Passworts schicken wir dir einen 6-stelligen Code per E-Mail.',
        'Das Geburtsdatum nutzen wir, um sicherzustellen, dass du das Mindestalter erreicht hast und um dir passende Events zu zeigen. Dein Benutzername, Name, Profilbild und deine Beschreibung sind für andere Nutzer sichtbar; E-Mail-Adresse, Geburtsdatum und Telefonnummer nicht.',
        'Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung der App nach unseren Nutzungsbedingungen).',
      ],
    },
    {
      heading: '4. Events, Likes und Deals',
      paragraphs: [
        'Wenn du ein Event likest oder einen Deal sicherst, speichern wir das mit deinem Konto, damit du es wiederfindest und jeder Deal pro Person nur einmal genutzt wird. Veranstalter sehen nur zusammengefasste Zahlen (zum Beispiel wie oft ein Event gespeichert oder ein Deal gesichert wurde), nicht wer das war.',
        'Veranstalter, die Events einstellen, veröffentlichen die Angaben zum Event, zum Veranstalter und die hochgeladenen Bilder. Diese Inhalte sind für alle Nutzer sichtbar.',
        'Unternehmenskonten prüfen wir vor der Verifizierung anhand der angegebenen Daten. Rechtsgrundlage ist jeweils Art. 6 Abs. 1 lit. b DSGVO.',
      ],
    },
    {
      heading: '5. Supabase (Datenbank und Anmeldung)',
      paragraphs: [
        'Konten, Events, Likes, Deals und hochgeladene Bilder speichern wir bei Supabase Inc., 970 Toa Payoh North #07-04, Singapur 318992, in einem Rechenzentrum in Frankfurt am Main (EU). Supabase verarbeitet die Daten in unserem Auftrag (Art. 28 DSGVO). Für mögliche Zugriffe aus Drittländern gelten die Standardvertragsklauseln der EU-Kommission. [Prüfen: Supabase-DPA abgeschlossen?]',
      ],
    },
    {
      heading: '6. E-Mail-Versand',
      paragraphs: [
        'Bestätigungscodes und Benachrichtigungen (zum Beispiel über die Verifizierung deines Unternehmenskontos) verschicken wir über [Anbieter, z. B. Brevo, Sendinblue SAS, 106 boulevard Haussmann, 75008 Paris, Frankreich] als Auftragsverarbeiter. Dabei werden deine E-Mail-Adresse und der Inhalt der E-Mail verarbeitet. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.',
      ],
    },
    {
      heading: '7. Standort',
      paragraphs: [
        'Bei der Registrierung kannst du „Aktuellen Standort verwenden“ wählen. Nur wenn du das tust und die Standortfreigabe erlaubst, ermittelt dein Gerät deine Position und daraus die Stadt. Die genaue Position wird nicht an uns übertragen und nicht gespeichert; wir speichern nur die Stadt in deinem Profil. Für die Umwandlung in einen Stadtnamen nutzt dein Gerät den Dienst des Betriebssystems (Apple bzw. Google).',
        'Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Du kannst die Standortfreigabe jederzeit in den Einstellungen deines Geräts widerrufen und die Stadt im Profil ändern.',
      ],
    },
    {
      heading: '8. Karte',
      paragraphs: [
        'In der Web-Version laden wir die Kartenausschnitte von OpenFreeMap (betrieben von Zsolt Ero, [Sitz prüfen]). Dabei wird technisch bedingt deine IP-Adresse an den Kartenserver übertragen. Die Kartendaten stammen von OpenStreetMap (© OpenStreetMap-Mitwirkende).',
        'In der iOS-App wird die Karte mit Apple Maps (Apple Inc.), in der Android-App mit Google Maps (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland) angezeigt. Dabei erhalten Apple bzw. Google deine IP-Adresse und den angezeigten Kartenausschnitt.',
        'Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (unser berechtigtes Interesse, Events auf einer Karte zu zeigen, was der Kern der App ist).',
      ],
    },
    {
      heading: '9. Speicherung auf deinem Gerät',
      paragraphs: [
        'Die App speichert auf deinem Gerät (im Browser im „Local Storage“) deine Anmeldung, deine Filter, Likes und gesicherten Deals, damit sie beim nächsten Öffnen noch da sind. Das ist für die von dir gewünschte Funktion unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG). Beim Abmelden werden die persönlichen Daten vom Gerät gelöscht.',
        'Wir verwenden keine Cookies oder Tracking-Tools für Werbung oder Analyse.',
      ],
    },
    {
      heading: '10. Kontakt per E-Mail',
      paragraphs: [
        'Wenn du uns schreibst, verarbeiten wir deine Nachricht und deine Kontaktdaten, um dein Anliegen zu beantworten (Art. 6 Abs. 1 lit. b oder f DSGVO). Wir löschen sie, wenn das Anliegen erledigt ist und keine Aufbewahrungspflichten bestehen.',
      ],
    },
    {
      heading: '11. Speicherdauer und Löschung',
      paragraphs: [
        'Wir speichern deine Daten, solange dein Konto besteht. Du kannst dein Konto jederzeit selbst löschen (in der App unter Profil → „Konto löschen“) oder uns per E-Mail darum bitten. Dann löschen wir dein Profil, deine Likes, gesicherten Deals, deine eigenen Events mit ihren Bildern und bei Unternehmenskonten das Veranstalterprofil, soweit keine gesetzlichen Aufbewahrungspflichten entgegenstehen. Server-Logfiles werden nach [30] Tagen gelöscht. [Prüfen: Log-Aufbewahrung bei Vercel und Supabase.]',
      ],
    },
    {
      heading: '12. Mindestalter',
      paragraphs: ['hyve up richtet sich an Personen ab 16 Jahren. Wenn du jünger bist, nutze die App bitte nicht.'],
    },
    {
      heading: '13. Deine Rechte',
      paragraphs: [
        'Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21). Eine Einwilligung kannst du jederzeit mit Wirkung für die Zukunft widerrufen (Art. 7 Abs. 3). Schreib uns dafür einfach eine E-Mail.',
        'Du kannst dich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO). Für uns zuständig ist das Bayerische Landesamt für Datenschutzaufsicht (BayLDA), Promenade 18, 91522 Ansbach.',
      ],
    },
    {
      heading: '14. Änderungen',
      paragraphs: [
        'Wenn sich die App oder die eingesetzten Dienste ändern, passen wir diese Erklärung an. Es gilt die jeweils in der App veröffentlichte Fassung.',
      ],
    },
  ],
};

export const legalPages = { impressum, datenschutz } as const;
export type LegalPageId = keyof typeof legalPages;
