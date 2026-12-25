'use client';

import React from 'react';
import { affineLine, linesMeet, LINE_IDS, type CubicSurface, type LineId } from '@/lib/algebraic-geometry/cubicSurface';
import type { SceneLine } from '../shared/surfaceRenderer';
import { INK } from '../shared/kit';

/** Lines from the six points are green, from conics amber, from pairs of points sky. */
export const FAMILY = {
  a: { hex: INK.found, ink: [0.06, 0.62, 0.3] as [number, number, number], name: 'opened-up points' },
  b: { hex: INK.other, ink: [0.95, 0.5, 0.03] as [number, number, number], name: 'conics through five points' },
  c: { hex: INK.complex, ink: [0.05, 0.48, 0.92] as [number, number, number], name: 'lines through two points' },
};
export const family = (id: LineId) => FAMILY[id[0] as 'a' | 'b' | 'c'];

/** How the lines look when one is chosen: it is thick and white, the ones it meets keep their colour, the rest go dark. */
export function sceneLines(s: CubicSurface, size: number, show: (id: LineId) => boolean, chosen: LineId | null): SceneLine[] {
  return s.real.filter(show).flatMap((id) => {
    const l = affineLine(s.lines[id], size);
    if (!l) return [];
    const on = !chosen || id === chosen || linesMeet(id, chosen);
    return [{ ...l, ink: id === chosen ? [1, 1, 1] : on ? family(id).ink : [0.05, 0.05, 0.09], thick: id === chosen ? 1.7 : on ? 1.1 : 0.7 } as SceneLine];
  });
}

const seat = (id: LineId): [number, number] => {
  const at = (r: number, k: number): [number, number] => [150 + r * Math.sin((k * Math.PI) / 3), 150 - r * Math.cos((k * Math.PI) / 3)];
  const n = Number(id[1]) - 1;
  if (id[0] === 'a') return at(134, n);
  if (id[0] === 'b') return at(98, n + 0.5);
  const pairs = LINE_IDS.filter((l) => l[0] === 'c');
  const k = pairs.indexOf(id);
  return k < 10 ? at(62, (k * 6) / 10) : at(27, ((k - 10) * 6) / 5 + 0.3);
};

/** All 27 lines as dots, joined when they meet: the complement of Schläfli's graph. */
export function MeetingGraph({ chosen, onChoose, real, highlight }: { chosen: LineId | null; onChoose: (id: LineId | null) => void; real: readonly LineId[]; highlight?: (id: LineId) => 'one' | 'two' | null }) {
  return (
    <svg viewBox="0 0 300 300" className="mx-auto block w-full max-w-[420px]" style={{ background: INK.background }}>
      <title>The 27 lines as dots, joined when the lines meet</title>
      {LINE_IDS.flatMap((p, i) =>
        LINE_IDS.slice(i + 1).filter((q) => linesMeet(p, q)).map((q) => {
          const [a, b] = [seat(p), seat(q)];
          const on = chosen === p || chosen === q;
          const pair = highlight && highlight(p) && highlight(q);
          return <line key={p + q} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={on ? '#ffffff' : pair ? '#e2e8f0' : '#94a3b8'} strokeWidth={on || pair ? 1 : 0.5} opacity={on ? 0.9 : pair ? 0.6 : chosen || highlight ? 0.07 : 0.22} />;
        }),
      )}
      {LINE_IDS.map((id) => {
        const [x, y] = seat(id);
        const mark = highlight?.(id);
        const on = (!chosen && !highlight) || id === chosen || (chosen && linesMeet(id, chosen)) || !!mark;
        const isReal = real.includes(id);
        return (
          <g
            key={id}
            role="button"
            tabIndex={0}
            aria-pressed={chosen === id}
            aria-label={`Line ${id}${isReal ? '' : ', not real'}`}
            className="cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-white"
            onClick={() => onChoose(chosen === id ? null : id)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              onChoose(chosen === id ? null : id);
            }}
          >
            <circle cx={x} cy={y} r={15} fill="transparent" stroke="transparent" strokeWidth={1.5} />
            <circle cx={x} cy={y} r={11} fill={isReal ? (mark === 'two' ? '#0a0a1a' : family(id).hex) : '#0a0a1a'} stroke={id === chosen ? '#ffffff' : family(id).hex} strokeWidth={id === chosen ? 3 : 1.6} strokeDasharray={isReal ? undefined : '2.5 2.5'} opacity={on ? 1 : 0.28} />
            <text x={x} y={y + 3.4} textAnchor="middle" fontSize={id[0] === 'c' ? 9 : 10} fontWeight={700} fill={isReal && mark !== 'two' ? '#0a0a1a' : '#e2e8f0'} opacity={on ? 1 : 0.45}>
              {id[0] === 'c' ? id.slice(1) : id}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
export const troubleText = (t: CubicSurface['trouble'][number]) =>
  t.kind === 'together'
    ? `Points ${t.who[0] + 1} and ${t.who[1] + 1} have run together.`
    : t.kind === 'line'
      ? `Points ${t.who.map((i) => i + 1).join(', ')} lie on one line, so that line shrinks to a single point of the surface, a cone point.`
      : 'All six points lie on one conic, so that conic shrinks to a single point of the surface, a cone point.';
