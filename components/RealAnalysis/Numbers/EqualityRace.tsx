'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame } from '@/components/shared/DemoControls';
import { encloseWell, sureDigits, tryNumber } from '@/lib/real-analysis/digits';
import { rationalValue } from '@/lib/real-analysis/line';
import { cmpQ, powBig, toNumber } from '@/lib/real-analysis/rational';
import { DemoCallout, Digits, INK, Key, Legend, SMALL, Stage, Stat, TypeBox, box, caption, clamp, count, disc, line, makeFrame, sci, trace } from '../shared/kit';

const DEEPEST = 1024;
const PAIRS = [
  { name: 'Almost whole', a: 'e^(pi sqrt(163))', b: '262537412640768744' },
  { name: 'Nested roots', a: 'sqrt(2) + sqrt(3)', b: 'sqrt(5 + 2sqrt(6))' },
  { name: 'Ramanujan’s π', a: 'pi', b: '(2143/22)^(1/4)' },
  { name: 'Square roots', a: 'sqrt(10) + sqrt(11)', b: 'sqrt(5) + sqrt(18)' },
  { name: 'A third', a: '1/3', b: '0.5 - 1/6' },
];
const check = (s: string) => tryNumber(s).error;
const brief = (s: string) => (s.length > 24 ? `${s.slice(0, 22)}…` : s);
/** The picture gives every doubling of the number of places the same room. */
const downOf = (places: number) => Math.log2(1 + places);
const placesOf = (down: number) => Math.round(2 ** down - 1);
/** How far apart two strands are drawn when the numbers differ by `v` units of the place looked at. */
const spread = (v: number) => (v === 0 ? 0 : Math.sign(v) * Math.min(1, Math.abs(v)) ** 0.5);

/** Two numbers as two strands, followed down through their digits until they part. Equal ones never do. */
export function EqualityRace() {
  const [a, setA] = useState(PAIRS[0].a);
  const [b, setB] = useState(PAIRS[0].b);
  const [places, setPlaces] = useState(8);
  const [best, setBest] = useState<{ a: string; b: string; at: number } | null>(null);
  const [x, y] = useMemo(() => [tryNumber(a).expr!, tryNumber(b).expr!], [a, b]);
  // the first number of places at which certain bounds for A and B no longer meet
  const parted = useMemo(() => {
    const apart = (p: number) => {
      const bits = Math.ceil(p * 3.3219) + 1;
      const [u, v] = [encloseWell(x, bits), encloseWell(y, bits)];
      if (u.lo <= v.hi && v.lo <= u.hi) return null;
      const scale = { d: BigInt(1) << BigInt(bits + 1) };
      return { gap: { n: u.lo + u.hi - v.lo - v.hi, ...scale }, bigger: u.lo > v.hi };
    };
    let p = 1;
    while (p < DEEPEST && !apart(p)) p *= 2;
    if (!apart(p)) return null;
    let [lo, hi] = [Math.floor(p / 2), p];
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (apart(m)) hi = m;
      else lo = m;
    }
    // more digits, so that the size of the difference is right too
    const fine = apart(hi + 12)!;
    return { at: hi, bigger: fine.bigger, gapIn: (q: number) => toNumber({ n: fine.gap.n * powBig(10, q), d: fine.gap.d }) };
  }, [x, y]);
  const done = !!parted && places >= parted.at;
  const equal = useMemo(() => {
    const [u, v] = [rationalValue(x), rationalValue(y)];
    return !!u && !!v && cmpQ(u, v) === 0;
  }, [x, y]);
  const text = (e: typeof x) => {
    const shown = Math.max(1, places);
    const bits = Math.ceil(shown * 3.3219) + 8;
    // …743.99999999 and …744.00000000 can only be told apart with more bits than the places shown need
    for (const extra of [0, 64, 512]) {
      const sure = sureDigits(encloseWell(e, bits + extra), shown);
      if (sure?.places === shown) return sure.text;
    }
    // a formula worth a round number, such as √2 · √2: its nearest decimal
    const v = encloseWell(e, bits);
    const n = ((v.lo + v.hi) * powBig(10, shown) + (BigInt(1) << BigInt(bits))) >> BigInt(bits + 1);
    const digits = String(n < 0 ? -n : n).padStart(shown + 1, '0');
    return `${n < 0 ? '−' : ''}${digits.slice(0, -shown)}.${digits.slice(-shown)}`;
  };
  const [s, t] = [text(x), text(y)];
  let same = 0;
  while (same < Math.min(s.length, t.length) && s[same] === t[same]) same++;
  const go = (p: number) => {
    const next = clamp(p, 1, DEEPEST);
    setPlaces(next);
    if (parted && next >= parted.at && (!best || parted.at > best.at)) setBest({ a, b, at: parted.at });
  };
  const start = (u: string, v: string) => {
    setA(u);
    setB(v);
    setPlaces(2);
  };
  const width = (k: number) => (parted ? spread(parted.gapIn(k)) : 0);
  return (
    <DemoFrame>
      <Stage
        height={400}
        label={`${a} and ${b} compared to ${places} decimal places`}
        frame={(w, h) => makeFrame(w, h, [-1.25, 1.25], [downOf(DEEPEST) + 0.25, -0.35], { left: 54, right: 16, top: 30, bottom: 12 })}
        deps={[parted, places]}
        handles={[{ id: 'depth', label: 'decimal places worked out', axis: 'y', x: 0, y: downOf(places), colour: done ? INK.fail : INK.point, step: 0.25, text: `${places} places`, set: (_, v) => {
          const p = placesOf(clamp(v, 1, downOf(DEEPEST)));
          // an arrow key must always move at least one place
          go(p === places && v !== downOf(places) ? places + Math.sign(v - downOf(places)) : p);
        } }]}
        scrub={(_, v, phase) => {
          if (phase !== 'end' && phase !== 'cancel') go(placesOf(clamp(v, 1, downOf(DEEPEST))));
        }}
        draw={(ctx, f) => {
          const front = downOf(places);
          for (let k = 0; k <= 10; k++) {
            const p = 2 ** k;
            line(ctx, f.left, f.y(downOf(p)), f.left + f.width, f.y(downOf(p)), INK.grid);
            ctx.font = SMALL;
            ctx.fillStyle = INK.dim;
            ctx.textAlign = 'right';
            ctx.fillText(count(p), f.left - 8, f.y(downOf(p)) + 4);
          }
          const strand = (side: 1 | -1) => Array.from({ length: 301 }, (_, i): [number, number] => {
            const d = (front * i) / 300;
            // a hair's breadth is left between them, so that both can be seen
            return [side * (0.012 + 0.98 * Math.abs(width(2 ** d - 1))) * (parted && parted.bigger ? 1 : -1), d];
          });
          trace(ctx, f, strand(1), INK.curve, 3.2, [], 12);
          trace(ctx, f, strand(-1), INK.other, 3.2, [], 12);
          // what has not been computed yet
          box(ctx, f.left, f.y(front), f.width, f.top + f.height - f.y(front), 'rgba(148, 163, 184, 0.10)');
          line(ctx, f.left, f.y(front), f.left + f.width, f.y(front), done ? INK.fail : INK.point, 1.5, [6, 4]);
          if (done) disc(ctx, f.x(0), f.y(downOf(parted!.at)), 5, INK.fail);
          caption(ctx, 'places', 8, 14);
          caption(ctx, 'one unit of that place apart, or more', f.left + f.width, 14, INK.dim, 'right');
          if (f.top + f.height - f.y(front) > 44) caption(ctx, 'not worked out yet: drag down', f.x(0), f.y(front) + 34, INK.dim, 'center');
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>A</Key>
          <Key colour={INK.other}>B</Key>
          <Key colour={INK.fail} dot>where certain bounds prove them different</Key>
        </Legend>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Pairs to compare">
          {PAIRS.map((p) => <ActionButton key={p.name} primary={p.a === a && p.b === b} onClick={() => start(p.a, p.b)}>{p.name}</ActionButton>)}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <TypeBox label="A =" aria-label="first number" value={a} check={check} onChange={(v) => start(v, b)} />
          <TypeBox label="B =" aria-label="second number" value={b} check={check} onChange={(v) => start(a, v)} />
        </div>
        <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg bg-[#0a0a1a] p-3 text-slate-300">
          {[s, t].map((v, k) => <div key={k}><Digits className="text-xs"><span className="text-amber-300">{v.slice(0, same)}</span><span className={done ? 'text-rose-400' : undefined}>{v.slice(same)}</span></Digits></div>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={done ? (parted!.bigger ? 'A is larger' : 'A is smaller') : equal ? 'equal' : 'not yet known'} label={equal ? 'by arithmetic with fractions' : `with ${count(places)} decimal place${places === 1 ? '' : 's'}`} tone={done ? 'rose' : 'amber'} />
          <Stat value={best ? `${count(best.at)} place${best.at === 1 ? '' : 's'}` : 'none yet'} label={best ? `longest run together: ${brief(best.a)} and ${brief(best.b)}` : 'your longest run before two numbers part'} tone="blue" />
        </div>
        <DemoCallout>
          {done
            ? `They differ, by about ${parted!.at < 290 ? sci(parted!.gapIn(0)) : `10^−${parted!.at}`}, and bounds at ${count(parted!.at)} places are enough to prove it. Can you type two formulas that stay together for longer, and still part?`
            : equal
              ? 'Both of these are built from fractions, so ordinary arithmetic settles it: they are equal. The digits alone would never say so.'
              : places >= DEEPEST
                ? 'A thousand places and still no difference. They may be equal, or may part at the next place. Equality has to be proved by algebra, not seen in digits. Alan Turing showed in 1936 that no program can decide it for every pair of computable numbers.'
                : 'So far the two strands run as one. Drag down to work out more digits. If the numbers differ, the strands come apart at some depth.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
