import type { ImageSourcePropType } from 'react-native';

export type CategoryId =
  | 'bildung'
  | 'business'
  | 'familie'
  | 'gesundheit'
  | 'kinder'
  | 'kultur'
  | 'kulinarik'
  | 'musik'
  | 'party'
  | 'soziales'
  | 'sport'
  | 'technik'
  | 'wirtschaft'
  | 'outdoor'
  | 'festival';

export const categories: { id: CategoryId; label: string }[] = [
  { id: 'bildung', label: 'Bildung' },
  { id: 'business', label: 'Business' },
  { id: 'familie', label: 'Familie' },
  { id: 'gesundheit', label: 'Gesundheit' },
  { id: 'kinder', label: 'Kinder' },
  { id: 'kultur', label: 'Kultur' },
  { id: 'kulinarik', label: 'Kulinarik' },
  { id: 'musik', label: 'Musik' },
  { id: 'party', label: 'Party' },
  { id: 'soziales', label: 'Soziales' },
  { id: 'sport', label: 'Sport' },
  { id: 'technik', label: 'Technik' },
  { id: 'wirtschaft', label: 'Wirtschaft' },
  { id: 'outdoor', label: 'Outdoor' },
  { id: 'festival', label: 'Festival' },
];

export type DealType = 'drink' | 'food' | 'gift' | 'ticket' | 'discount' | 'snack';

export type Deal = {
  type: DealType;
  title: string;
  description: string;
  /**
   * The code to show at the venue. The backend only sends it to the event's creator and to people
   * who tapped "Voucher sichern"; everyone else sees the deal without it.
   */
  code?: string;
  terms: string;
};

/** The event without its voucher code (what people see before "Voucher sichern"). */
export function withoutDealCode<T extends { deal?: Deal }>(event: T): T {
  if (!event.deal?.code) return event;
  const deal = { ...event.deal };
  delete deal.code;
  return { ...event, deal };
}

export type Organizer = {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  /** Shows the purple check next to the name on the organizer profile. */
  verified?: boolean;
  /** Round logo; organizers without one show their initials. */
  logo?: ImageSourcePropType;
  /**
   * Added by the hyve up team for an organizer without an account (Verwaltung → Veranstalter):
   * every team member may change its events, not only the one who entered them.
   */
  teamManaged?: boolean;
};

/** The "Feed" item of an event: a picture (also shown in the event page's gallery) or a video. */
export type FeedMedia = { kind: 'image'; source: ImageSourcePropType } | { kind: 'video'; uri: string };

export type HyveEvent = {
  id: string;
  title: string;
  tagline: string;
  description: string;
  category: CategoryId;
  /** ISO date, e.g. 2025-01-25 */
  date: string;
  start: string;
  end: string;
  venue: string;
  district: string;
  city: string;
  address: string;
  coordinate: { latitude: number; longitude: number };
  prices: { label: string; amount: number }[];
  deal?: Deal;
  /** Ticket shop or the organizer's page for this event (http/https; "Website" in Erstelle). */
  website?: string;
  organizer: Organizer;
  images: ImageSourcePropType[];
  /** What the Entdecke feed shows instead of the cover: an extra picture or a short video ("Feed" in Erstelle). */
  feed?: FeedMedia;
  likes: number;
  /** Account id of the person who created the event in the app; missing for the sample events. */
  createdBy?: string;
  popular?: boolean;
  eventOfTheDay?: boolean;
};

const nClub: Organizer = {
  id: 'n-club',
  name: 'Club N!',
  phone: '0731 345678',
  email: 'info@club-n.de',
  address: 'Tanzstraße 24, 89075 München',
  verified: true,
  logo: require('../../assets/images/events/club-n.jpg'),
};

const creativeHub: Organizer = {
  id: 'creative-hub',
  name: 'Creative Hub',
  phone: '089 2154870',
  email: 'hallo@creative-hub.de',
  address: 'Türkenstraße 21, 80799 München',
  verified: true,
};

const pulseLoft: Organizer = {
  id: 'pulse-loft',
  name: 'Pulse Loft',
  phone: '089 4471290',
  email: 'info@pulse-loft.de',
  address: 'Müllerstraße 7, 80469 München',
};

export const organizers: Organizer[] = [nClub, creativeHub, pulseLoft];

/** Original 1080×1080 photos from the Figma file. */
const img = {
  party: require('../../assets/images/events/party.jpg'),
  concert: require('../../assets/images/events/concert.jpg'),
  workshop: require('../../assets/images/events/workshop.jpg'),
  dancing: require('../../assets/images/events/dancing.jpg'),
};

export const eventImages = img;

const drinkDeal: Deal = {
  type: 'drink',
  title: 'Freigetränk',
  description: 'Bestelle ein Getränk und erhalte ein weiteres gratis!',
  code: 'drink up',
  terms: 'Gib den Code beim Kauf deines ersten Drinks an und sichere dir deinen Gratis-Voucher!',
};

const partyDescription =
  'Seid ihr bereit für die beste Party der Stadt? DJ NMC bringt die Beats, die euch zum Tanzen bringen! Erlebt eine Nacht voller Energie, guter Vibes und unvergesslicher Momente. Sei dabei und mach dich bereit, wenn wir die Lautstärke aufdrehen und die Tanzfläche zum Leben erwecken!';

const workshopDescription =
  'Gemeinsam basteln, malen und gestalten: Im Creative Hub probierst du neue Techniken aus, lernst Gleichgesinnte kennen und nimmst dein eigenes Kunstwerk mit nach Hause. Alle Materialien sind inklusive.';

export const events: HyveEvent[] = [
  {
    id: 'the-party',
    title: 'The Party',
    tagline: 'Fun Action and more. It will be an unforgettable night!',
    description: partyDescription,
    category: 'party',
    date: '2025-01-25',
    start: '22:00',
    end: '04:00',
    venue: 'Club N',
    district: 'Schwabing',
    city: 'München',
    address: 'Tanzstraße 9, 80802 München',
    coordinate: { latitude: 48.1597, longitude: 11.5858 },
    prices: [
      { label: 'Studierende', amount: 5 },
      { label: 'Normal', amount: 7 },
    ],
    deal: drinkDeal,
    organizer: nClub,
    images: [img.party, img.dancing, img.concert],
    likes: 412,
    popular: true,
    eventOfTheDay: true,
  },
  {
    id: 'the-workshop',
    title: 'The Workshop',
    tagline: 'Kreativ werden und neue Leute kennenlernen.',
    description: workshopDescription,
    category: 'bildung',
    date: '2025-01-25',
    start: '09:00',
    end: '12:00',
    venue: 'Creative Hub',
    district: 'Maxvorstadt',
    city: 'München',
    address: 'Türkenstraße 21, 80799 München',
    coordinate: { latitude: 48.1501, longitude: 11.5772 },
    prices: [{ label: 'Ticket', amount: 10 }],
    deal: { ...drinkDeal },
    organizer: creativeHub,
    images: [img.workshop],
    likes: 128,
    popular: true,
  },
  {
    id: 'the-concert',
    title: 'The Concert',
    tagline: 'Live-Musik unter freiem Himmel.',
    description:
      'Lichtshow, Feuerwerk und die besten Acts der Stadt: Das Konzert-Highlight des Winters. Sichere dir jetzt dein Ticket und erlebe einen Abend voller Musik.',
    category: 'musik',
    date: '2025-01-26',
    start: '19:30',
    end: '23:30',
    venue: 'Olympiapark',
    district: 'Milbertshofen',
    city: 'München',
    address: 'Spiridon-Louis-Ring 21, 80809 München',
    coordinate: { latitude: 48.1755, longitude: 11.5518 },
    prices: [
      { label: 'Studierende', amount: 25 },
      { label: 'Normal', amount: 35 },
    ],
    deal: {
      type: 'food',
      title: 'Gratis Snack',
      description: 'Zu jedem Ticket gibt es einen Snack deiner Wahl gratis dazu.',
      code: 'snack time',
      terms: 'Zeige den Code am Foodtruck vor.',
    },
    organizer: pulseLoft,
    images: [img.concert, img.party],
    likes: 980,
    popular: true,
  },
  {
    id: 'pulse-loft',
    title: 'Pulse Loft',
    tagline: 'House & Techno bis zum Morgen.',
    description:
      'Deep House und Techno auf zwei Floors. Das Pulse Loft öffnet seine Türen für eine lange Nacht mit lokalen DJs.',
    category: 'party',
    date: '2025-01-25',
    start: '23:00',
    end: '05:00',
    venue: 'Pulse Loft',
    district: 'Glockenbach',
    city: 'München',
    address: 'Müllerstraße 7, 80469 München',
    coordinate: { latitude: 48.1318, longitude: 11.5707 },
    prices: [{ label: 'Abendkasse', amount: 12 }],
    deal: { ...drinkDeal, code: 'pulse up' },
    organizer: pulseLoft,
    images: [img.dancing, img.party],
    likes: 256,
  },
  {
    id: 'kunst-workshop',
    title: 'The Workshop',
    tagline: 'Malen und Basteln für alle.',
    description: workshopDescription,
    category: 'kultur',
    date: '2025-01-25',
    start: '14:00',
    end: '17:00',
    venue: 'Creative Hub',
    district: 'Haidhausen',
    city: 'München',
    address: 'Wörthstraße 10, 81667 München',
    coordinate: { latitude: 48.1301, longitude: 11.6006 },
    prices: [{ label: 'Ticket', amount: 10 }],
    organizer: creativeHub,
    images: [img.workshop],
    likes: 64,
  },
  {
    id: 'schwabing-night',
    title: 'Schwabing Night',
    tagline: 'Afterwork-Drinks mit Musik.',
    description:
      'Der perfekte Start ins Wochenende: Afterwork-Drinks, entspannte Beats und neue Kontakte mitten in Schwabing.',
    category: 'party',
    date: '2025-01-24',
    start: '18:00',
    end: '23:00',
    venue: 'Club N',
    district: 'Schwabing',
    city: 'München',
    address: 'Leopoldstraße 50, 80802 München',
    coordinate: { latitude: 48.1622, longitude: 11.5868 },
    prices: [{ label: 'Eintritt', amount: 0 }],
    deal: { ...drinkDeal, code: 'after work' },
    organizer: nClub,
    images: [img.party, img.dancing],
    likes: 173,
  },
  {
    id: 'laim-sport',
    title: 'Run & Brunch',
    tagline: '5 km Lauf und gemeinsames Frühstück.',
    description: 'Gemeinsam laufen wir eine entspannte 5-km-Runde und lassen den Vormittag beim Brunch ausklingen.',
    category: 'sport',
    date: '2025-01-26',
    start: '10:00',
    end: '12:30',
    venue: 'Westpark',
    district: 'Laim',
    city: 'München',
    address: 'Westendstraße 305, 80686 München',
    coordinate: { latitude: 48.1229, longitude: 11.5196 },
    prices: [{ label: 'Teilnahme', amount: 8 }],
    organizer: creativeHub,
    images: [img.workshop],
    likes: 41,
  },
  {
    id: 'moosach-food',
    title: 'Street Food Markt',
    tagline: 'Essen aus aller Welt.',
    description: 'Über 20 Foodtrucks, Live-Musik und lange Tafeln: Probier dich durch die Küchen der Welt.',
    category: 'kulinarik',
    date: '2025-01-25',
    start: '12:00',
    end: '20:00',
    venue: 'Pelkovenschlössl',
    district: 'Moosach',
    city: 'München',
    address: 'Moosacher St.-Martins-Platz 2, 80992 München',
    coordinate: { latitude: 48.1798, longitude: 11.5103 },
    prices: [{ label: 'Eintritt', amount: 0 }],
    deal: {
      type: 'discount',
      title: '2 für 1',
      description: 'Zwei Gerichte bestellen, nur eins bezahlen.',
      code: 'yummy',
      terms: 'Gilt an allen teilnehmenden Ständen bis 14 Uhr.',
    },
    organizer: pulseLoft,
    images: [img.concert],
    likes: 88,
  },
  {
    id: 'englischer-garten',
    title: 'Winter Picknick',
    tagline: 'Glühwein und Lagerfeuer im Park.',
    description: 'Wir treffen uns am Chinesischen Turm zu Glühwein, Lagerfeuer und guter Gesellschaft.',
    category: 'outdoor',
    date: '2025-01-25',
    start: '15:00',
    end: '19:00',
    venue: 'Englischer Garten',
    district: 'Schwabing',
    city: 'München',
    address: 'Englischer Garten 3, 80538 München',
    coordinate: { latitude: 48.1527, longitude: 11.5925 },
    prices: [{ label: 'Eintritt', amount: 0 }],
    organizer: nClub,
    images: [img.concert],
    likes: 57,
  },
];

export const MUNICH = { latitude: 48.1374, longitude: 11.5755 };

export function getEvent(id: string | undefined) {
  return events.find((e) => e.id === id);
}

export function getOrganizer(id: string | undefined) {
  return organizers.find((o) => o.id === id);
}

export function categoryLabel(id: CategoryId) {
  return categories.find((c) => c.id === id)?.label ?? id;
}

const months = ['Jan', 'Feb', 'März', 'Apr', 'Mai', 'Juni', 'Juli', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

export function formatDate(iso: string, style: 'full' | 'short' = 'full') {
  const [y, m, d] = iso.split('-');
  return style === 'short' ? `${d}.${m}.` : `${d}.${m}.${y}`;
}

export function badgeDate(iso: string) {
  const [, m, d] = iso.split('-');
  return { day: String(Number(d)), month: months[Number(m) - 1] };
}

/** "5 €" or "Gratis"; null when the organizer states no price (then nothing is shown). */
export function priceFrom(event: Pick<HyveEvent, 'prices'>) {
  if (!event.prices.length) return null;
  const min = Math.min(...event.prices.map((p) => p.amount));
  return min === 0 ? 'Gratis' : `${min} €`;
}
