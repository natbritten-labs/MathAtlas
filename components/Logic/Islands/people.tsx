import React from 'react';
import type { Island, World } from '@/lib/logic/islands';
import { INK } from '../shared/palette';

export const NAMES = ['Wren', 'Moss', 'Juno', 'Pike', 'Tansy', 'Flint', 'Cleo'] as const;
export const kindOf = (h: boolean | undefined) => (h === undefined ? 'unknown' : h ? 'honest' : 'a liar');
export const kindInk = (h: boolean | undefined) => (h === undefined ? INK.slate : h ? INK.yes : INK.no);
export const describeWorld = (w: World, isl: Island) => Array.from({ length: isl.people }, (_, i) => `${NAMES[i]} ${(w >> i) & 1 ? 'honest' : 'a liar'}`).join(', ');

const HATS = [
  'M-13,-14Q0,-34 13,-14Z',
  'M-9,-15V-28H9V-15M-15,-15H15',
  'M-13,-13L0,-34L13,-13Z',
  'M-13,-14Q-13,-26 0,-26Q13,-26 13,-14M-18,-14H8',
  'M-12,-14L-14,-26L-5,-20L0,-29L5,-20L14,-26L12,-14Z',
  'M-14,-12Q-14,-28 0,-28Q14,-28 14,-12',
  'M-12,-15Q-4,-32 12,-26Q16,-20 12,-14Z',
] as const;

/** An islander with a lantern. Honest people hold it up, liars let it hang, and nobody's is lit until you decide. */
export function Person({ i, h, size = 64 }: { i: number; h: boolean | undefined; size?: number }) {
  const c = kindInk(h);
  return (
    <svg viewBox="-36 -40 72 80" width={size} height={size * 1.11} aria-hidden className="shrink-0">
      <defs>
        <radialGradient id={`lamp-${i}-${h}`}><stop offset="0" stopColor={c} stopOpacity={h === undefined ? 0 : 0.6} /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx={25} cy={h ? -14 : 22} r={22} fill={`url(#lamp-${i}-${h})`} />
      <path d="M-18,38Q-18,8 0,8Q18,8 18,38Z" fill="#1e293b" stroke={c} strokeWidth={2} />
      <circle cx={0} cy={-3} r={14} fill="#e2c9a8" stroke={INK.background} strokeWidth={1} />
      <path d={HATS[i % HATS.length]} fill={['#475569', '#7c3aed', '#0f766e', '#9f1239', '#b45309', '#1d4ed8', '#4d7c0f'][i % 7]} stroke={INK.background} strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={-5} cy={-4} r={1.8} fill="#0f172a" />
      <circle cx={5} cy={-4} r={1.8} fill="#0f172a" />
      <path d={h === false ? 'M-5,4Q0,1 6,5' : h ? 'M-5,3Q0,7 5,3' : 'M-4,4H4'} stroke="#0f172a" strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <path d={h ? 'M14,18L25,2' : 'M14,18L25,14'} stroke={c} strokeWidth={3} strokeLinecap="round" />
      <rect x={20} y={h ? -20 : 14} width={10} height={14} rx={2.5} fill={h === undefined ? INK.background : c} stroke={c} strokeWidth={2} />
    </svg>
  );
}

export function Bubble({ children, bad = false }: { children: React.ReactNode; bad?: boolean }) {
  return (
    <div className="relative min-w-0 flex-1 rounded-xl px-3 py-2 text-sm leading-snug" style={{ background: 'rgba(226,232,240,0.1)', border: `1px solid ${bad ? INK.bad : 'transparent'}` }}>
      <span className="absolute -left-1.5 top-4 h-3 w-3 rotate-45" style={{ background: 'rgb(33,33,48)' }} aria-hidden />
      {children}
    </div>
  );
}
