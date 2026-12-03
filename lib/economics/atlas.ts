import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { lessonNavigation, type EconomicsLesson } from './lessons';
import { SUPPLY_AND_DEMAND_PAGES } from './supply-and-demand/config';
import { CONSUMER_CHOICE_PAGES } from './consumer-choice/config';
import { FIRMS_AND_MARKETS_PAGES } from './firms-and-markets/config';
import { EMERGENT_ECONOMIES_PAGES } from './emergent-economies/config';
import { SOCIAL_CHOICE_PAGES } from './social-choice/config';
import { ECONOMIC_GEOGRAPHY_PAGES } from './economic-geography/config';
import { BUBBLES_AND_PANICS_PAGES } from './bubbles-and-panics/config';
import { LEMONS_AND_SIGNALS_PAGES } from './lemons-and-signals/config';
import { CYCLES_AND_CHAOS_PAGES } from './cycles-and-chaos/config';

/**
 * The Economics Atlas: a second atlas with the same module → lesson → demo
 * structure as the math modules, living under /economics. Each module's
 * lessons are at /economics/<module>/<lesson>, and its narrations in
 * narrations/economics-<module>/ (see narrationModule in lib/audio-config).
 */

export interface EconomicsModule {
  id: string;
  title: string;
  description: string;
  accentColor: AccentColor;
  pages: readonly EconomicsLesson[];
}

export const ECONOMICS_MODULES = [
  {
    id: 'emergent-economies',
    title: 'Emergent Economies',
    description: 'Simple agents following simple rules grow segregation, inequality and markets nobody designed',
    accentColor: 'cyan',
    pages: EMERGENT_ECONOMIES_PAGES,
  },
  {
    id: 'social-choice',
    title: 'Voting and Social Choice',
    description: 'Why every way of adding up votes has a flaw, and how to find it',
    accentColor: 'indigo',
    pages: SOCIAL_CHOICE_PAGES,
  },
  {
    id: 'economic-geography',
    title: 'Economic Geography',
    description: 'Why farms form rings, towns form hexagons, and industry crowds into a few places',
    accentColor: 'teal',
    pages: ECONOMIC_GEOGRAPHY_PAGES,
  },
  {
    id: 'bubbles-and-panics',
    title: 'Bubbles and Panics',
    description: 'How crowds of sensible people produce manias, herds, bank runs and crashes',
    accentColor: 'rose',
    pages: BUBBLES_AND_PANICS_PAGES,
  },
  {
    id: 'lemons-and-signals',
    title: 'Lemons and Signals',
    description: 'What happens to markets when one side knows more than the other',
    accentColor: 'orange',
    pages: LEMONS_AND_SIGNALS_PAGES,
  },
  {
    id: 'cycles-and-chaos',
    title: 'Cycles and Chaos',
    description: 'Supply chains that whip, economies that oscillate, and markets that turn chaotic',
    accentColor: 'fuchsia',
    pages: CYCLES_AND_CHAOS_PAGES,
  },
  {
    id: 'supply-and-demand',
    title: 'Supply and Demand',
    description: 'How buyers and sellers set prices, and what happens when governments step in',
    accentColor: 'amber',
    pages: SUPPLY_AND_DEMAND_PAGES,
  },
  {
    id: 'consumer-choice',
    title: 'Consumer Choice',
    description: 'How a buyer with a budget chooses, and where demand curves come from',
    accentColor: 'violet',
    pages: CONSUMER_CHOICE_PAGES,
  },
  {
    id: 'firms-and-markets',
    title: 'Firms and Markets',
    description: 'How firms decide what to produce, from perfect competition to monopoly',
    accentColor: 'emerald',
    pages: FIRMS_AND_MARKETS_PAGES,
  },
] as const satisfies readonly EconomicsModule[];

export type EconomicsModuleId = (typeof ECONOMICS_MODULES)[number]['id'];

export const ECONOMICS_ROUTE = '/economics';

export function getEconomicsModule(id: EconomicsModuleId): EconomicsModule {
  return ECONOMICS_MODULES.find((m) => m.id === id)!;
}

export function economicsModuleRoute(id: EconomicsModuleId): string {
  return `${ECONOMICS_ROUTE}/${id}`;
}

export function economicsLessonNavigation(id: EconomicsModuleId) {
  return lessonNavigation(getEconomicsModule(id).pages);
}

export function totalDemos(module: EconomicsModule): number {
  return module.pages.reduce((sum, p) => sum + p.demoCount, 0);
}
