import type { CrisisId } from '@/lib/macroeconomics/crises';

/** One colour per crisis, shared by the crisis demos. */
export const CRISIS_COLORS: Record<CrisisId, string> = {
  '1929': '#f87171',
  '1937': '#fb923c',
  '1973': '#facc15',
  '1981': '#a3e635',
  '2008': '#38bdf8',
  '2020': '#c084fc',
};
