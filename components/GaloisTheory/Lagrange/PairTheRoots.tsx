'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs, add, cx, mul, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { fromRoots } from '@/lib/complex/polynomial';
import { allPerms } from '@/lib/galois/symmetric';
import { groupName } from '@/lib/galois/finder';
import { isIdentity } from '@/lib/group-theory/perm';
import { bead, Callout, clamp, cnum, disc, drawGrid, drawPerm, fade, Grip, gridStep, INK, Key, label, LabeledSlider, Legend, line, makeView, Pair, Panel, permText, PlayButtons, ring, ROOTS, Row, Rows, Stage, useRunning, useSimLoop, type P2 } from '../shared/kit';

const START: Record<string, Complex[]> = { free: [cx(-1.4, 0.7), cx(0.5, 1.2), cx(1.3, -0.4), cx(-0.6, -1.1)], real: [cx(-1.7), cx(-0.5), cx(0.6), cx(1.6)], square: [cx(1.2), cx(0, 1.2), cx(-1.2), cx(0, -1.2)] };
const PAIRS = [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]];
const TINT = [INK.one, INK.two, INK.out];
const DASH = [[], [9, 5], [2, 5]];
const NAMES = ['AB + CD', 'AC + BD', 'AD + BC'];
export function PairTheRoots() {
  const [z, setZ] = useState(START.free);
  const [shape, setShape] = useState('free');
  const [k, setK] = useState(9);
  const [running, setRunning] = useRunning(false);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  const orders = useMemo(() => allPerms(4), []);
  useSimLoop((dt) => { clock.current += dt; if (clock.current > 0.9) { clock.current = 0; setK((v) => (v + 1) % 24); } }, running, box);
  const p = orders[k];
  const value = (q: readonly number[]) => PAIRS.map(([a, b, c, d]) => add(mul(z[q[a]], z[q[b]]), mul(z[q[c]], z[q[d]])));
  const theta = value([0, 1, 2, 3]);
  // Which pairing each pairing turns into.
  const goes = PAIRS.map(([a, b]) => PAIRS.findIndex((r) => [[r[0], r[1]], [r[2], r[3]]].some(([s, t]) => (s === p[a] && t === p[b]) || (s === p[b] && t === p[a]))));
  const quiet = goes.every((v, i) => v === i);
  const c = fromRoots(theta);
  const far = 1.35 * Math.max(0.6, ...theta.map(abs));
  const near = Math.min(...theta.flatMap((a, i) => theta.slice(i + 1).map((b) => abs(sub(a, b)))));
  const move = (i: number, re: number, im: number) => { setShape(''); setZ(z.map((w, j) => (j === i ? cx(clamp(re, -1.9, 1.9), clamp(im, -1.9, 1.9)) : w))); };
  const term = (w: Complex, x: string) => `${abs(scale(w, 1)) < 5e-4 ? '' : ` + (${cnum(w)})${x}`}`;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Four roots, paired in three ways. Drag them">
            <Stage height={(w) => Math.min(390, w)} label={`Roots at ${z.map((w) => cnum(w)).join(', ')}`} draw={(ctx, w, h) => {
              const v = makeView(w, h, 2.1);
              drawGrid(ctx, v);
              const at = z.map((r): P2 => [v.X(r.re), v.Y(r.im)]);
              PAIRS.forEach(([a, b, d, e], i) => { line(ctx, ...at[a], ...at[b], TINT[i], 3, DASH[i]); line(ctx, ...at[d], ...at[e], TINT[i], 3, DASH[i]); });
              drawPerm(ctx, at, p, { gap: 15 });
              at.forEach(([x, y], i) => bead(ctx, x, y, i, { r: 11 }));
            }} overlay={(w, h) => { const v = makeView(w, h, 2.1); return z.map((r, i) => <Grip key={i} clear x={v.X(r.re)} y={v.Y(r.im)} colour={ROOTS[i]} name={`Root ${'ABCD'[i]}`} value={cnum(r)} onMove={(x, y) => move(i, v.x(x), v.y(y))} onNudge={(x, y) => move(i, r.re + 0.05 * x, r.im + 0.05 * y)} />); }} />
          </Panel>
          <Panel title="The three sums of products">
            <Stage height={(w) => Math.min(390, w)} label={`The three values ${theta.map((t) => cnum(t)).join(', ')}`} draw={(ctx, w, h) => {
              const v = makeView(w, h, far);
              drawGrid(ctx, v, { step: gridStep(far) });
              const at = theta.map((t): P2 => [v.X(t.re), v.Y(t.im)]);
              goes.forEach((j, i) => { if (i !== j) { line(ctx, ...at[i], ...at[j], fade(TINT[i], 0.5), 2, [4, 4]); const m = 0.62; disc(ctx, at[i][0] + (at[j][0] - at[i][0]) * m, at[i][1] + (at[j][1] - at[i][1]) * m, 4, TINT[i]); } });
              at.forEach(([x, y], i) => { disc(ctx, x, y, 9, TINT[i]); if (goes[i] === i) ring(ctx, x, y, 14, INK.good, 2); label(ctx, NAMES[i], x, y + (y > h - 40 ? -24 : 24), TINT[i], 'center'); });
            }} />
          </Panel>
        </Pair>
      </div>
      <Legend>
        {NAMES.map((n, i) => <Key key={n} colour={TINT[i]} dashed={i > 0}>{n}</Key>)}
        <Key colour={INK.good}>green ring: this pairing stays</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Starting places" value={shape} onValueChange={(v) => { setShape(v); setZ(START[v]); }} options={[{ value: 'free', label: 'Anywhere' }, { value: 'real', label: 'On the real line' }, { value: 'square', label: 'A square' }]} />
        <LabeledSlider label="Shuffle of the four roots" value={k + 1} displayValue={`${k + 1} of 24`} min={1} max={24} onValueChange={(v) => { setRunning(false); setK(v - 1); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Callout>
          <strong>{permText(p)}.</strong> {isIdentity(p) ? 'Nothing moves.' : quiet ? <>The roots move, and <strong>all three pairings stay</strong>. Only four shuffles do this, counting the one that moves nothing. They form the group {groupName(orders.filter((o) => PAIRS.every(([a, b], i) => { const r = PAIRS[i]; return [[r[0], r[1]], [r[2], r[3]]].some(([s, t]) => (s === o[a] && t === o[b]) || (s === o[b] && t === o[a])); })))}.</> : <>The pairings trade places: {goes.map((j, i) => (i === j ? '' : `${NAMES[i]} becomes ${NAMES[j]}`)).filter(Boolean).join(', ')}.</>}
        </Callout>
        <Rows>
          <Row name="A cubic for them">y<sup>3</sup>{term(c[2], 'y^{2}')}{term(c[1], 'y')}{term(c[0], '')} = 0{near < 1e-6 ? ', with a double root' : ''}</Row>
          <Row name="Then">y and the coefficients give the pair AB, CD as the two roots of a quadratic, and more quadratics give A, B, C, D</Row>
        </Rows>
        <DemoNote>However you shuffle the four roots, only these three values come up. So any symmetric expression in them is symmetric in the roots, and the cubic has coefficients that you can read off the quartic.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
