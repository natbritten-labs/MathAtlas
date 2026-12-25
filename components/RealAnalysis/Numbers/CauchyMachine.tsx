'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { INK, Key, Legend, MARGIN, Stage, TypeBox, DemoCallout, axes, box, caption, clamp, count, makeFrame, sci } from '../shared/kit';

const LAST = 100000;
const CELLS = 200;
const EXAMPLES = ['1/n', '1/n^2', '(-1)^n/n', '0.9*0.1^(n-1)', '1/sqrt(n)'];
const TOP = Math.log10(LAST);

/** Every pair of terms at once: dark where two terms are far apart, green where they are within ε. */
export function CauchyMachine() {
  const [source, setSource] = useState('1/n');
  const [sums, setSums] = useState(true);
  const [e, setE] = useState(-0.5);
  const [at, setAt] = useState(2);
  const eps = 10 ** e;
  const { terms, hi, lo } = useMemo(() => {
    const f = formula(source, 'n').f;
    const terms = new Float64Array(LAST + 1);
    let [s, lost] = [0, 0];
    for (let n = 1; n <= LAST; n++) {
      if (sums) {
        const y = f(n) - lost;
        const t = s + y;
        lost = t - s - y;
        s = t;
        terms[n] = s;
      } else terms[n] = f(n);
    }
    // greatest and least from n on
    const [hi, lo] = [new Float64Array(LAST + 1), new Float64Array(LAST + 1)];
    let [a, b] = [-Infinity, Infinity];
    for (let n = LAST; n >= 1; n--) {
      [a, b] = [Math.max(a, terms[n]), Math.min(b, terms[n])];
      [hi[n], lo[n]] = [a, b];
    }
    return { terms, hi, lo };
  }, [source, sums]);
  const picture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = CELLS;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const img = ctx.createImageData(CELLS, CELLS);
    const n = Array.from({ length: CELLS }, (_, i) => Math.round(10 ** (((i + 0.5) / CELLS) * TOP)));
    for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
      const d = Math.abs(terms[n[i]] - terms[n[CELLS - 1 - j]]);
      const o = 4 * (j * CELLS + i);
      if (d < eps) {
        const k = 0.45 + 0.55 * Math.min(1, Math.max(0, d / eps));
        img.data.set([52 * k, 211 * k, 153 * k, 255], o);
      } else {
        const k = 1 / (1 + Math.log10(d / eps) * 1.5);
        img.data.set([24 + 90 * k, 20 + 50 * k, 48 + 130 * k, 255], o);
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }, [terms, eps]);
  const N = Math.max(1, Math.min(LAST, Math.round(10 ** at)));
  const spread = hi[N] - lo[N];
  const good = spread < eps;
  let first: number | null = null;
  if (hi[LAST / 10] - lo[LAST / 10] < eps) {
    let [a, b] = [1, LAST / 10];
    while (a < b) {
      const m = Math.floor((a + b) / 2);
      if (hi[m] - lo[m] < eps) b = m;
      else a = m + 1;
    }
    first = a;
  }
  const powers = Array.from({ length: TOP + 1 }, (_, k) => k);
  return (
    <DemoFrame>
      <Stage
        height={(w) => Math.min(470, Math.max(330, w * 0.95))}
        label={`Distances between all pairs of terms of ${sums ? 'the sums of ' : ''}${source}`}
        frame={(w, h) => makeFrame(w, h, [0, TOP], [0, TOP], { ...MARGIN, left: 44, top: 28 })}
        deps={[picture, at, good]}
        handles={[{ id: 'N', label: 'N, where the square starts', x: at, y: at, colour: INK.point, step: 0.05, text: `N = ${N}`, set: (x, y) => setAt(clamp((x + y) / 2 === at ? x : (x + y) / 2, 0, TOP - 1)) }]}
        draw={(ctx, f) => {
          const [l, r, t, b] = [f.x(0), f.x(TOP), f.y(TOP), f.y(0)];
          if (picture) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(picture, l, t, r - l, b - t);
          }
          axes(ctx, { ...f, left: l, width: r - l, top: t, height: b - t }, powers, powers, (v) => `10^${v}`, (v) => `10^${v}`);
          caption(ctx, 'term n against term m', l, t - 13);
          const [x, y] = [f.x(at), f.y(at)];
          ctx.save();
          ctx.strokeStyle = good ? INK.point : INK.fail;
          ctx.lineWidth = 2.5;
          if (!good) ctx.setLineDash([6, 4]);
          ctx.strokeRect(x, t, r - x, y - t);
          ctx.restore();
          box(ctx, x, t, r - x, y - t, good ? 'rgba(251, 191, 36, 0.08)' : 'rgba(251, 113, 133, 0.07)');
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>pairs closer than ε</Key>
          <Key colour="#5b3b8f">pairs further apart</Key>
          <Key colour={INK.point}>all pairs from term N on</Key>
        </Legend>
        <TypeBox label={<>a<sub>n</sub> =</>} aria-label="nth term" value={source} check={(s) => tryFormula(s, 'n').error} onChange={setSource} presets={EXAMPLES} />
        <ToggleButton pressed={sums} onPressedChange={setSums}>Add the terms up as you go</ToggleButton>
        <LabeledSlider label="ε" displayValue={eps.toPrecision(2)} value={e} min={-4} max={0.5} step={0.05} onValueChange={setE} tone="violet" />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(N)} label="N (drag the corner)" tone="amber" />
          <DemoStat value={Number.isFinite(spread) ? sci(spread) : 'undefined'} label="furthest apart from term N on" alarming={!good} />
          <DemoStat value={first === null ? 'none seen' : count(first)} label={`first N that works, up to ${count(LAST / 10)}`} />
        </div>
        <DemoCallout>
          {!Number.isFinite(spread)
            ? 'Some terms have no value here, so there is nothing to compare.'
            : good
              ? `From term ${count(N)} on, any two of the first ${count(LAST)} terms are closer than ε. If you can do this for every ε, the terms form a Cauchy sequence, and that is a number: no need to know in advance what it is.`
              : first
                ? 'The square still contains a pair that is too far apart. Drag its corner up.'
                : sums && source === '1/n'
                  ? 'The steps shrink to nothing, but between term n and term 2n this sum always grows by at least a half. The green band runs beside the diagonal for ever and never opens out into a square.'
                  : 'No square up to ten thousand is all green for this ε. The pairs that spoil it are far from the diagonal.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
