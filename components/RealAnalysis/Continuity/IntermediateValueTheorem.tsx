'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, ToggleButton } from '@/components/shared/DemoControls';
import { formula, tryFormula, type RealFormula } from '@/lib/real-analysis/formula';
import { iv, type Iv } from '@/lib/real-analysis/interval';
import { INK, Key, Legend, MARGIN, Stage, Stat, TypeBox, DemoCallout, axes, caption, clamp, disc, graphOf, line, makeFrame, plain, ring, spanOf, ticks, trace } from '../shared/kit';

const PRESETS: Record<string, { ends: [number, number]; c: number }> = {
  'x^3 - 3x': { ends: [-2.2, 2.4], c: 0.7 },
  'x^2 - 2': { ends: [0, 2], c: 0 },
  '1/x': { ends: [-2, 2], c: 0.2 },
  'sign(x)': { ends: [-1, 1], c: 0.5 },
  'cos(5x)+x': { ends: [-2, 3], c: 0.5 },
  'x sin(1/x)': { ends: [-0.4, 0.5], c: 0.05 },
};
interface Crossing {
  x: number;
  /** Whether the height is proved to be taken here, by continuity and certain signs, or by an exact value. */
  sure: boolean;
}

/** Certainly on one side of the height at one point, and on the other side at another. */
const flips = (p: Iv | null, q: Iv | null, c: Iv) => !!p && !!q && ((p.hi <= c.lo && q.lo >= c.hi) || (p.lo >= c.hi && q.hi <= c.lo));
/** A value that is c in floating point is c in truth if it is exact, or if the graph certainly crosses c close by. */
function taken(f: RealFormula, x: number, c: Iv, step: number): boolean {
  const p = f.enclose.at(x);
  if (p?.def && p.lo === p.hi && p.lo === c.lo && p.hi === c.hi) return true;
  const [l, r] = [x - step / 8, x + step / 8];
  const [e, u, v] = [f.enclose.on(l, r), f.enclose.at(l), f.enclose.at(r)];
  return !!e?.cont && flips(u, v, c);
}

/** Places where the graph passes the height c, each closed in on by halving. `height` holds the true height if c is only a rounding of it. */
export function crossings(f: RealFormula, a: number, b: number, c: number, height: Iv = iv(c)): Crossing[] {
  const out: Crossing[] = [];
  const n = 2400;
  const w = b - a;
  let [px, py] = [a, f.f(a) - c];
  for (let i = 1; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    const y = f.f(x) - c;
    if (y === 0) out.push({ x, sure: taken(f, x, height, w / n) });
    else if (py * y < 0) {
      let [l, r, yl] = [px, x, py];
      for (let k = 0; k < 24; k++) {
        const m = (l + r) / 2;
        const ym = f.f(m) - c;
        if (!Number.isFinite(ym)) break;
        if (yl * ym <= 0) r = m;
        else [l, yl] = [m, ym];
      }
      const e = f.enclose.on(l, r);
      const [p, q] = [f.enclose.at(l), f.enclose.at(r)];
      out.push({ x: (l + r) / 2, sure: !!e?.cont && Number.isFinite(e.lo + e.hi) && flips(p, q, height) });
    }
    [px, py] = [x, y];
  }
  return out;
}
const START = PRESETS['x^3 - 3x'];

/** Between the two ends every height is taken, if the function is continuous and the line has no holes. */
export function IntermediateValueTheorem() {
  const [source, setSource] = useState('x^3 - 3x');
  const [ends, setEnds] = useState<[number, number]>(START.ends);
  const [c, setC] = useState(START.c);
  const [holes, setHoles] = useState(false);
  const f = useMemo(() => formula(source), [source]);
  const [a, b] = ends;
  const [fa, fb] = [f.f(a), f.f(b)];
  const between = (c - fa) * (c - fb) <= 0;
  const hits = useMemo(() => crossings(f, a, b, c), [f, a, b, c]);
  const sure = hits.filter((h) => h.sure);
  const whole = useMemo(() => f.enclose.on(a, b), [f, a, b]);
  const span = useMemo(() => spanOf([...Array.from({ length: 300 }, (_, i) => f.f(a + ((b - a) * (i + 0.5)) / 300)), fa, fb].filter(Number.isFinite), 0.15, 5), [f, a, b, fa, fb]);
  const show = (s: string) => {
    setSource(s);
    const p = PRESETS[s];
    if (!p) return;
    setEnds(p.ends);
    setC(p.c);
  };
  // a fraction among the crossings, looked for with small denominators only
  const simple = (x: number) => {
    for (let q = 1; q <= 200; q++) if (Math.abs(x * q - Math.round(x * q)) < 1e-6 && f.f(Math.round(x * q) / q) === c) return true;
    return false;
  };
  const room = (b - a) * 0.08;
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.55, 310, 430)}
        label={`${source} from ${plain(a)} to ${plain(b)}, crossing height ${plain(c)} ${hits.length} times`}
        frame={(w, h) => makeFrame(w, h, [a - room, b + room], span, { ...MARGIN, left: 46, top: 26 })}
        deps={[f, a, b, c, holes, hits]}
        handles={[
          { id: 'c', label: 'the height you ask for', axis: 'y', x: a - room, y: c, colour: INK.point, step: 0.02, set: (_, y) => setC(Math.round(clamp(y, span[0], span[1]) * 100) / 100) },
          { id: 'a', label: 'first end', axis: 'x', x: a, y: span[0], colour: INK.other, step: 0.02, set: (x) => setEnds([Math.round(clamp(x, -8, b - 0.05) * 100) / 100, b]) },
          { id: 'b', label: 'second end', axis: 'x', x: b, y: span[0], colour: INK.other, step: 0.02, set: (x) => setEnds([a, Math.round(clamp(x, a + 0.05, 8) * 100) / 100]) },
        ]}
        draw={(ctx, g) => {
          axes(ctx, g, ticks(g.x0, g.x1, 6), ticks(span[0], span[1], 5));
          for (const [x, y] of [[a, fa], [b, fb]]) line(ctx, g.x(x), g.top + g.height, g.x(x), g.y(y), INK.other, 1.4, [4, 4]);
          line(ctx, g.left, g.y(c), g.left + g.width, g.y(c), INK.point, 1.8, [6, 4]);
          const curve = graphOf((x) => (x < a || x > b ? NaN : f.f(x)), g, 3);
          if (holes) {
            // only a dotted trace: the points over fractions
            ctx.save();
            ctx.setLineDash([1.5, 5]);
            trace(ctx, g, curve, INK.curve, 3, [1.5, 5]);
            ctx.restore();
          } else trace(ctx, g, curve, INK.curve, 2.8, [], 9);
          for (const [x, y] of [[a, fa], [b, fb]]) if (Number.isFinite(y)) disc(ctx, g.x(x), g.y(y), 5, INK.other);
          for (const h of hits) {
            const [x, y] = [g.x(h.x), g.y(c)];
            if (!h.sure || (holes && !simple(h.x))) ring(ctx, x, y, 6, INK.fail);
            else {
              line(ctx, x, y, x, g.top + g.height, INK.point, 1.2);
              disc(ctx, x, y, 5.5, INK.point);
            }
          }
          caption(ctx, 'f(x)', 8, 11);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.point}>the height you ask for, and where it is taken</Key>
          <Key colour={INK.other} dot>the two ends</Key>
          <Key colour={INK.fail} dot>passed without being taken</Key>
        </Legend>
        <TypeBox label="f(x) =" aria-label="function" value={source} check={(s) => tryFormula(s).error} onChange={show} presets={Object.keys(PRESETS)} />
        <ToggleButton pressed={holes} onPressedChange={setHoles}>Allow only fractions for x</ToggleButton>
        <div className="grid grid-cols-3 gap-3">
          <Stat value={plain(c)} label="height" tone="amber" />
          <Stat value={sure.length} label="places where it is proved to be taken" />
          <Stat value={sure.length ? sure.slice(0, 4).map((h) => plain(Number(h.x.toPrecision(4)))).join(', ') + (sure.length > 4 ? ', …' : '') : 'none'} label="x" />
        </div>
        <DemoCallout>
          {!Number.isFinite(fa + fb)
            ? 'The function has no value at one of the ends. Move that end.'
            : holes
              ? hits.some((h) => h.sure && !simple(h.x))
                ? 'With only fractions to choose from, the graph has slipped past this height: at the rings no fraction with a denominator up to 200 gives it exactly. For x^2 = 2 no fraction ever will. The theorem needs a line without holes.'.replace('x^2 = 2', 'x · x = 2')
                : 'Here a fraction does the job. Try another height: most of them are missed.'
              : hits.some((h) => !h.sure)
                ? 'At the ring the graph reaches the line, or gets to its other side, without a proof that it takes that height. A jump can skip a height. Continuity is what forbids that.'
                : between
                  ? sure.length
                    ? `The height lies between the values at the two ends, and the function takes it${sure.length > 1 ? ` ${sure.length} times` : ''}. ${whole?.cont ? 'It must: the graph has no break between the ends.' : ''}`
                    : 'The height lies between the values at the two ends, but no crossing could be confirmed here.'
                  : 'The height is not between the values at the two ends, so the theorem promises nothing. The function may still take it, or not.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
