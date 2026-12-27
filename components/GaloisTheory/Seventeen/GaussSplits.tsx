'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { polar } from '@/lib/complex/arithmetic';
import { chainOf, period, split, sumOf } from '@/lib/galois/periods';
import { Callout, clamp, cnum, disc, fade, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, ring, ROOTS, Row, Rows, SMALL, Stage, type P2 } from '../shared/kit';

const PRIMES = [5, 7, 13, 17, 31, 37, 73, 97, 257];
export function GaussSplits() {
  const [p, setP] = useState(17);
  const [level, setLevel] = useState(2);
  const [pick, setPick] = useState(0);
  const chain = useMemo(() => chainOf(p), [p]);
  const sizes = useMemo(() => chain.reduce<number[]>((s, q) => [...s, s[s.length - 1] * q], [1]), [chain]);
  const levels = useMemo(() => sizes.map((e) => Array.from({ length: e }, (_, k) => { const list = period(p, e, k); return { list, z: sumOf(p, list) }; })), [p, sizes]);
  const L = Math.min(level, chain.length);
  const e = sizes[L];
  const k = pick % e;
  const heap = levels[L][k];
  const up = L ? sizes[L - 1] : 1;
  const q = L ? chain[L - 1] : 1;
  const parent = k % up;
  const eq = useMemo(() => (L ? split(p, up, q, parent) : null), [L, p, up, q, parent]);
  const kids = eq ? eq.children : [0];
  const colour = (i: number) => ROOTS[kids.indexOf(i) % ROOTS.length];
  const twos = chain.every((c) => c === 2);
  const parentHeap = L ? levels[L - 1][parent] : null;
  const far = Math.max(...levels.slice(0, L + 1).flat().map((h) => Math.abs(h.z.re))) * 1.1;
  const X = (v: number, w: number) => w / 2 + (v / far) * (w / 2 - 12);
  const sym = (i: number) => { const s = eq!.symmetric[i]; const parts = s.of.flatMap((c, j) => (c && up > 1 ? [`${c === 1 ? '' : c}h_{${j + 1}}`] : [])); const c0 = s.constant + (up === 1 ? -s.of[0] : 0); return [c0 ? String(c0).replace('-', '−') : '', ...parts].filter(Boolean).join(' + ') || '0'; };
  const value = (i: number) => eq!.symmetric[i].constant + (up === 1 ? -eq!.symmetric[i].of[0] : eq!.symmetric[i].of.reduce((s, c, j) => s + c * levels[L - 1][j].z.re, 0));
  const long = up > 8;
  return (
    <DemoFrame>
      <Pair>
        <Panel title={<>The {p - 1} corners other than 1, in {e} heap{e > 1 ? 's' : ''}</>}>
          <Stage height={(w) => Math.min(400, w)} label={`${e} heaps of ${(p - 1) / e} corners. The chosen heap adds up to ${cnum(heap.z, 3)}`} draw={(ctx, w, h) => {
            const R = Math.min(w, h) / 2 - 24;
            const c: P2 = [w / 2, h / 2];
            ring(ctx, ...c, R, fade('#94a3b8', 0.4), 1.2);
            line(ctx, 0, c[1], w, c[1], INK.grid);
            const at = (j: number): P2 => { const z = polar(1, (2 * Math.PI * j) / p); return [c[0] + R * z.re, c[1] - R * z.im]; };
            for (let j = 1; j < p; j++) disc(ctx, ...at(j), p > 100 ? 1.8 : 3.4, fade('#94a3b8', 0.5));
            kids.forEach((i) => levels[L][i].list.forEach((j) => disc(ctx, ...at(j), p > 100 ? 3.4 : p > 40 ? 5 : 8, fade(colour(i), i === k ? 1 : 0.55))));
            heap.list.forEach((j) => { if (heap.list.length <= 32) line(ctx, ...c, ...at(j), fade(colour(k), 0.4), 1.2); if (p <= 40) label(ctx, String(j), ...at(j), '#0a0a1a', 'center', SMALL); });
            disc(ctx, ...at(0), 5, INK.exact);
          }} />
        </Panel>
        <Panel title="The sums of the heaps, step by step. Tap one">
          <Stage height={(w) => Math.min(400, w)} label={`A tree of sums with ${sizes.slice(0, L + 1).join(', ')} branches`} pointer={{ start: (x, y, w) => { let [b, d] = [k, Infinity]; levels[L].forEach((c, i) => { const g = Math.abs(X(c.z.re, w) - x); if (g < d) [b, d] = [i, g]; }); setPick(b); return null; }, move: () => {} }} draw={(ctx, w, h) => {
            const Y = (l: number) => 34 + (l / Math.max(1, chain.length)) * (h - 76);
            for (let l = 0; l <= chain.length; l++) line(ctx, 8, Y(l), w - 8, Y(l), l <= L ? INK.axis : INK.grid);
            line(ctx, X(0, w), 14, X(0, w), h - 22, INK.grid);
            label(ctx, '0', X(0, w), h - 12, INK.dim, 'center', SMALL);
            label(ctx, 'value of the sum', w - 8, h - 12, INK.dim, 'right', SMALL);
            for (let l = 1; l <= L; l++) levels[l].forEach((c, i) => { const a = levels[l - 1][i % sizes[l - 1]]; const mine = k % sizes[l] === i; line(ctx, X(a.z.re, w), Y(l - 1), X(c.z.re, w), Y(l), mine ? INK.exact : fade('#94a3b8', sizes[l] > 40 ? 0.22 : 0.45), mine ? 2.5 : 1); });
            for (let l = 0; l <= L; l++) levels[l].forEach((c, i) => { const mine = k % sizes[l] === i; disc(ctx, X(c.z.re, w), Y(l), mine ? 7 : sizes[l] > 40 ? 2 : 4, l === L && kids.includes(i) ? colour(i) : mine ? INK.exact : fade('#94a3b8', 0.8)); });
            label(ctx, cnum(heap.z, 4), clamp(X(heap.z.re, w), 40, w - 40), Y(L) + 18, INK.exact, 'center');
          }} />
        </Panel>
      </Pair>
      <Legend>
        {kids.map((i) => <Key key={i} dot colour={colour(i)}>a piece of the last heap, sum {cnum(levels[L][i].z, 3)}</Key>)}
        <Key colour={INK.exact}>the way down to the chosen sum</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Prime" value={p} onValueChange={(v) => { setP(v); setLevel(Math.min(2, chainOf(v).length)); setPick(0); }} options={PRIMES.map((v) => ({ value: v, label: `${v}` }))} />
        <LabeledSlider label="Steps taken" value={L} displayValue={`${L} of ${chain.length}`} min={0} max={chain.length} onValueChange={setLevel} />
        <LabeledSlider label="Heap chosen" value={k + 1} displayValue={`${k + 1} of ${e}`} min={1} max={Math.max(2, e)} onValueChange={(v) => setPick(Math.min(v, e) - 1)} />
        <Callout>
          {!L ? <><strong>One heap with all {p - 1} corners. Its sum is −1.</strong> With the corner 1 the polygon balances around its middle.</>
            : <><strong>{q === 2 ? 'Two' : q === 3 ? 'Three' : q === 5 ? 'Five' : q} pieces of one heap solve an equation of degree {q}.</strong> Its coefficients are made of the sums one step higher, so {q === 2 ? 'a square root is' : `an equation of degree ${q} is`} all that this step costs.</>}
        </Callout>
        <Rows>
          {eq && parentHeap ? <>
            <Row name="The equation">{q === 2 ? <>y<sup>2</sup> − ({fmtN(value(0))})y + ({fmtN(value(1))}) = 0</> : <>y<sup>{q}</sup> − ({fmtN(value(0))})y<sup>{q - 1}</sup> + … , with {q} coefficients</>}</Row>
            <Row name="Exact coefficients">{long ? `whole combinations of the ${up} sums one step higher` : <>sum of the pieces: {sym(0)}. Product of the pieces: {sym(q - 1)}{up > 1 ? <>, where h<sub>1</sub>, …, h<sub>{up}</sub> are the sums one step higher</> : null}</>}</Row>
          </> : null}
          <Row name="Steps for this prime">{p} − 1 = {chain.join(' · ')}. {twos ? 'Only twos, so square roots do everything, and ruler and compasses can draw the polygon' : `There is a step of degree ${chain[chain.length - 1]}, and ruler and compasses cannot do that`}</Row>
        </Rows>
        <DemoNote>A heap is found by starting with one corner and multiplying its number again and again by the same number, modulo {p}. Sums that are not real are drawn at their real part.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
const fmtN = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(4)).replace('-', '−');
