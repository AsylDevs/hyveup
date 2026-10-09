import {
  Baby,
  Briefcase,
  ChartLine,
  ChefHat,
  Drama,
  GraduationCap,
  HandHeart,
  HeartPulse,
  Martini,
  MicVocal,
  Mountain,
  PartyPopper,
  Percent,
  Popcorn,
  Gift,
  Tent,
  Ticket,
  Users,
  UtensilsCrossed,
  Volleyball,
  Wrench,
  type LucideIcon,
} from 'lucide-react-native';

import type { CategoryId, DealType } from '@/data/events';

export const categoryIcons: Record<CategoryId, LucideIcon> = {
  bildung: GraduationCap,
  business: Briefcase,
  familie: Users,
  gesundheit: HeartPulse,
  kinder: Baby,
  kultur: Drama,
  kulinarik: ChefHat,
  musik: MicVocal,
  party: PartyPopper,
  soziales: HandHeart,
  sport: Volleyball,
  technik: Wrench,
  wirtschaft: ChartLine,
  outdoor: Mountain,
  festival: Tent,
};

export const dealTypes: { id: DealType; label: string; icon: LucideIcon }[] = [
  { id: 'drink', label: 'Getränk', icon: Martini },
  { id: 'food', label: 'Essen', icon: UtensilsCrossed },
  { id: 'gift', label: 'Geschenk', icon: Gift },
  { id: 'ticket', label: 'Ticket', icon: Ticket },
  { id: 'discount', label: 'Rabatt', icon: Percent },
  { id: 'snack', label: 'Snack', icon: Popcorn },
];
