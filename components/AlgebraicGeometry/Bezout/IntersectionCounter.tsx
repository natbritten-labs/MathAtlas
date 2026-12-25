'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame } from '@/components/shared/DemoControls';
import { meet, type Meeting } from '@/lib/algebraic-geometry/intersect';
import { add, constant, degree, substitute, variable } from '@/lib/algebraic-geometry/poly';
import { q } from '@/lib/algebraic-geometry/rational';
import { DemoCallout, Examples, fmt, INK, Key, Legend, PolyInput, usePoly, words } from '../shared/kit';
import { inkCurve, mark, Plane, type MarkShape, type Window } from '../shared/Plane';
import { useCurve } from '../shared/curves';

const PAIRS = [
  { name: 'Two ellipses', value: '4x^2 + y^2 - 4|x^2 + 4y^2 - 4' },
  { name: 'Two circles', value: 'x^2 + y^2 - 2|(x - 1)^2 + y^2 - 2' },
  { name: 'Circle and line', value: 'x^2 + y^2 - 1|y - 1' },
  { name: 'Two cubics', value: 'y^2 - x^3 + 3x|x^2 - y^3 + 3y' },
  { name: 'Parallel lines', value: 'y - x|y - x - 1' },
  { name: 'Clover and circle', value: '(x^2 + y^2)^3 - 4x^2y^2|x^2 + y^2 - 1' },
  { name: 'Cusp and its tangent', value: 'y^2 - x^3|y' },
  { name: 'Two quartics', value: '(4x^2 + y^2 - 4)(x^2 + 4y^2 - 4) + 1/2|x^4 + y^4 - 2x^2 - y^2/2 + 1/2' },
];
const LOOK: Record<Meeting['kind'], { shape: MarkShape; colour: string; name: string; glyph: string }> = {
  real: { shape: 'disc', colour: INK.found, name: 'real', glyph: '●' },
  complex: { shape: 'diamond', colour: INK.complex, name: 'complex', glyph: '◇' },
  infinite: { shape: 'square', colour: INK.infinite, name: 'at infinity', glyph: '■' },
  'complex-infinite': { shape: 'square', colour: '#c084fc', name: 'complex, at infinity', glyph: '□' },
};
/** A coordinate to two decimals. A part that would be written as 0.00 is left out. */
const place = ({ re, im }: { re: number; im: number }) => {
  const [a, b] = [re, im].map((v) => (Math.abs(v) < 5e-3 ? 0 : v));
  return b ? `${a ? `${fmt(a)} ` : ''}${b < 0 ? '−' : a ? '+' : ''}${a ? ' ' : ''}${fmt(Math.abs(b))}i` : fmt(a);
};
const STEP = 20;

export function IntersectionCounter() {
  const f = usePoly('4x^2 + y^2 - 4', 'xy', { maxDegree: 6, check: (p) => (degree(p) < 1 ? 'Type an equation with x or y in it.' : null) });
  const g = usePoly('x^2 + 4y^2 - 4', 'xy', { maxDegree: 4, check: (p) => (degree(p) < 1 ? 'Type an equation with x or y in it.' : null) });
  const [shift, setShift] = useState<[number, number]>([12, 8]);
  const [win, setWin] = useState<Window>({ cx: 0, cy: 0, span: 2.9 });
  const moved = useMemo(
    () => substitute(g.poly, [add(variable(2, 0), constant(2, q(-shift[0], STEP))), add(variable(2, 1), constant(2, q(-shift[1], STEP)))]),
    [g.poly, shift],
  );
  const [cf, cg] = [useCurve(f.poly), useCurve(moved)];
  const r = useMemo(() => meet(f.poly, moved), [f.poly, moved]);
  const [m, n] = [degree(f.poly), degree(moved)];
  const kinds = r.shared ? [] : (Object.keys(LOOK) as Meeting['kind'][]).map((k) => ({ k, n: r.meetings.filter((v) => v.kind === k).reduce((s, v) => s + v.multiplicity, 0) })).filter((v) => v.n);
  const seen = r.shared ? 0 : r.meetings.filter((v) => v.kind === 'real').length;
  return (
    <DemoFrame>
      <Plane
        window={win}
        onWindow={setWin}
        label={r.shared ? 'Two curves that share a whole piece' : `Two curves of degrees ${m} and ${n} that meet at ${seen} real points in the plane`}
        deps={[cf, cg, r]}
        draw={(ctx, fr) => {
          inkCurve(ctx, fr, cf.c, INK.curve);
          inkCurve(ctx, fr, cg.c, INK.other);
          if (r.shared) return;
          const [w, h] = [fr.width / 2, fr.height / 2];
          for (const v of r.meetings) {
            const L = LOOK[v.kind];
            if (v.kind === 'real') mark(ctx, fr.x(v.x!.re), fr.y(v.y!.re), L.shape, L.colour, 7, v.multiplicity);
            else if (v.kind === 'complex') {
              // conjugate pairs share a real part, so the second of a pair is written as a count
              const twin = v.x!.im < 0 || (Math.abs(v.x!.im) < 1e-9 && v.y!.im < 0);
              if (!twin) mark(ctx, fr.x(v.x!.re), fr.y(v.y!.re), L.shape, L.colour, 6, 2 * v.multiplicity);
            } else if (v.kind === 'infinite') {
              const [a, b] = [v.at[0].re, v.at[1].re];
              const k = Math.min((w - 16) / Math.max(1e-9, Math.abs(a)), (h - 16) / Math.max(1e-9, Math.abs(b)));
              for (const s of [1, -1]) mark(ctx, w + s * k * a, h - s * k * b, L.shape, L.colour, 6, s === 1 ? v.multiplicity : 1);
            }
          }
        }}
        handles={[{ id: 'g', x: shift[0] / STEP, y: shift[1] / STEP, label: 'Handle that moves the gold curve', colour: INK.other }]}
        onMove={(_, x, y) => setShift([Math.round(x * STEP), Math.round(y * STEP)])}
      />
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <PolyInput state={f} label="First curve" />
          <PolyInput state={g} label="Second curve, before it is moved" colour={INK.other} />
        </div>
        <Examples
          label="Try"
          items={PAIRS}
          onPick={(v) => {
            const [a, b] = v.split('|');
            f.setText(a);
            g.setText(b);
            setShift([0, 0]);
          }}
        />
        <ActionButton onClick={() => setShift([0, 0])}>Put the gold curve back</ActionButton>
        {!r.shared && (
          <div role="img" aria-label={`${r.total} meetings: ${kinds.map((v) => `${v.n} ${LOOK[v.k].name}`).join(', ')}`} className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-xs text-muted-foreground">{m} × {n} =</span>
            {r.meetings.flatMap((v, i) =>
              Array.from({ length: v.multiplicity }, (_, k) => (
                <span key={`${i}-${k}`} className={`flex h-7 w-7 items-center justify-center rounded bg-[#0a0a1a] text-sm ${k ? '-ml-2 border-l-0' : ''}`} style={{ color: LOOK[v.kind].colour, border: `1.5px solid ${LOOK[v.kind].colour}` }}>{LOOK[v.kind].glyph}</span>
              )),
            )}
          </div>
        )}
        <Legend>
          {(Object.keys(LOOK) as Meeting['kind'][]).map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5"><span aria-hidden style={{ color: LOOK[k].colour }}>{LOOK[k].glyph}</span>{LOOK[k].name}</span>
          ))}
          <Key colour="#ffffff" dot>drag to move the gold curve</Key>
        </Legend>
        <DemoCallout>
          {r.shared ? (
            <p><strong>They share a whole piece.</strong> Then they meet in infinitely many points, and Bézout’s count does not apply.</p>
          ) : (
            <>
              <p>
                <strong>{m} × {n} = {r.total}, every time.</strong> You can see {words(seen, 'meeting point')} here. In full: {kinds.map((v) => `${v.n} ${LOOK[v.k].name}`).join(', ')}.{r.meetings.some((v) => v.multiplicity > 1) ? ' Where the curves touch, or one of them is singular, one place counts more than once: those boxes are joined.' : ''}
              </p>
              <details className="mt-2 text-xs">
                <summary className="cursor-pointer">Where they all are</summary>
                <ul className="mt-1 grid max-h-40 gap-x-4 overflow-auto font-mono sm:grid-cols-2">
                  {r.meetings.map((v, i) => (
                    <li key={i}>
                      <span style={{ color: LOOK[v.kind].colour }}>{LOOK[v.kind].glyph}</span>{' '}
                      {v.x && v.y ? `(${place(v.x)}, ${place(v.y)})` : `(${v.at.map(place).join(' : ')})`}
                      {v.multiplicity > 1 ? ` ×${v.multiplicity}` : ''}
                    </li>
                  ))}
                </ul>
              </details>
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
