'use client';

/**
 * Pieces shared by the three "The Full Formula" demos: the colour, symbol and
 * name of each term of the formula, matching the module's colour code
 * (analytic side fuchsia, period orange, regulator emerald, Tamagawa lime,
 * torsion violet, Sha red).
 */
import React from 'react';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import type { TermKey } from '@/lib/bsd/formula-display';
import { INK } from '../shared/canvas';

export const TERM_META: Record<TermKey, { colour: string; tone?: AccentColor; name: string; symbol: React.ReactNode; plain: string }> = {
  leading: {
    colour: INK.analytic,
    tone: 'fuchsia',
    name: 'leading term of L(E, s)',
    symbol: (
      <>
        L<sup>(r)</sup>(E, 1)/r!
      </>
    ),
    plain: 'L⁽ʳ⁾(E, 1)/r!',
  },
  period: { colour: INK.period, tone: 'orange', name: 'real period', symbol: <>Ω</>, plain: 'Ω' },
  regulator: { colour: INK.generator, tone: 'emerald', name: 'regulator', symbol: <>R</>, plain: 'R' },
  tamagawa: {
    colour: INK.tamagawa,
    name: 'Tamagawa product',
    symbol: (
      <>
        ∏ c<sub>p</sub>
      </>
    ),
    plain: '∏ cₚ',
  },
  torsion: {
    colour: INK.torsion,
    tone: 'violet',
    name: 'torsion points',
    symbol: (
      <>
        #E(ℚ)<sub>tors</sub>
      </>
    ),
    plain: '#tors',
  },
  sha: { colour: INK.sha, tone: 'rose', name: 'order of Sha (solved for)', symbol: <>#Sha</>, plain: '#Sha' },
};
