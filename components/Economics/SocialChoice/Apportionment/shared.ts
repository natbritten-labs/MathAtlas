import type { ApportionmentMethod } from '@/lib/economics/social-choice/apportionment';

/** One colour per apportionment method, used in every demo of the lesson. */
export const METHOD_COLOUR: Record<ApportionmentMethod, string> = {
  hamilton: '#f472b6',
  jefferson: '#fb923c',
  webster: '#2dd4bf',
  'huntington-hill': '#a78bfa',
};

export const METHODS: ApportionmentMethod[] = ['hamilton', 'jefferson', 'webster', 'huntington-hill'];

/** Thousands with a separator: 1,262,505. */
export function people(v: number): string {
  return Math.round(v).toLocaleString('en-US');
}
