'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { borderTensor, cwScheme, cwTarget, tendsTo } from '@/lib/fast-multiplication/border';
import { easyLaser } from '@/lib/fast-multiplication/exponent';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough } from '../shared/Kit';
import { INK } from '../shared/palette';

const KINDS = [INK.a, INK.b, INK.c] as const;
const QS = Array.from({ length: 19 }, (_, i) => i + 2);

/** One slice of the easy Coppersmith–Winograd tensor: rows are the first index, columns the second. */
function Slice({ q, c }: { q: number; c: number }) {
  const d = q + 1;
  const cell = q > 6 ? 9 : 13;
  const kind = (a: number, b: number) => (c === 0 ? (a === b && a > 0 ? 2 : -1) : a === 0 && b === c ? 0 : b === 0 && a === c ? 1 : -1);
  return (
    <figure className="flex flex-col items-center gap-1">
      <svg width={d * cell + 1} height={d * cell + 1} role="img" aria-label={`Slice ${c} of the tensor`}>
        {Array.from({ length: d * d }, (_, i) => {
          const [a, b] = [Math.floor(i / d), i % d];
          const k = kind(a, b);
          return <rect key={i} x={b * cell + 0.5} y={a * cell + 0.5} width={cell - 1} height={cell - 1} rx={1.5} fill={k === -1 ? INK.panel : KINDS[k]} />;
        })}
      </svg>
      <figcaption className="text-[11px]" style={{ color: INK.dim }}>
        z<sub>{c}</sub>
      </figcaption>
    </figure>
  );
}

/**
 * Coppersmith and Winograd's easy construction: three products of size q that share the index 0, made
 * approximately with q + 2 products. The laser method turns it into ω ≤ log_q(4(q + 2)³/27).
 */
export function EasyConstruction() {
  const [q, setQ] = useState(4);
  const checked = useMemo(() => tendsTo(borderTensor(cwScheme(q)), cwTarget(q)), [q]);
  const bound = easyLaser(q);
  const best = QS.reduce((a, b) => (easyLaser(b) < easyLaser(a) ? b : a));
  return (
    <DemoFrame>
      <Board>
        <Caption>
          The tensor, one slice for each value of the third index. Rows are the first index, columns the second, numbered from 0. Each coloured square is one term.
        </Caption>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: q + 1 }, (_, c) => <Slice key={c} q={q} c={c} />)}
        </div>
        <Key
          items={[
            [INK.a, <span key="a">x<sub>0</sub>y<sub>i</sub>z<sub>i</sub></span>],
            [INK.b, <span key="b">x<sub>i</sub>y<sub>0</sub>z<sub>i</sub></span>],
            [INK.c, <span key="c">x<sub>i</sub>y<sub>i</sub>z<sub>0</sub></span>],
          ]}
        />
        <PixelSvg height={200} label={`The bound from the easy construction for q from 2 to 20; at q = ${q} it is ${bound.toFixed(4)}`}>
          {(w, h) => {
            const b = { left: 44, right: w - 12, top: 26, bottom: h - 34 };
            const x = linear(2, 20, b.left, b.right);
            const y = linear(2.3, 2.8, b.bottom, b.top);
            const shown = QS.filter((t) => easyLaser(t) <= 2.8);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[2, 5, 8, 11, 14, 17, 20]} yTicks={[2.3, 2.4, 2.5, 2.6, 2.7, 2.8]} formatX={(t) => `${t}`} formatY={(t) => t.toFixed(1)} xLabel="q" yLabel="bound on ω" />
                <path d={pathThrough(shown.map((t) => [x(t), y(easyLaser(t))] as const))} fill="none" stroke={INK.product} strokeWidth={2} />
                {shown.map((t) => <circle key={t} cx={x(t)} cy={y(easyLaser(t))} r={t === q ? 6 : 3} fill={t === q ? INK.picked : INK.product} />)}
              </>
            );
          }}
        </PixelSvg>
      </Board>
      <DemoControls>
        <LabeledSlider label="q, the size of each piece" value={q} min={2} max={10} onValueChange={setQ} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={3 * q} label="terms in the tensor" />
          <DemoStat value={q + 2} label="approximate products" />
          <DemoStat value={bound.toFixed(4)} label="bound on ω" tone="violet" />
        </div>
        <DemoCallout>
          {checked
            ? `Checked exactly: ${q + 2} approximate products give all ${3 * q} terms as ε → 0. `
            : 'The approximate products do not give this tensor. '}
          The laser method turns this into ω ≤ log<sub>q</sub>(4(q + 2)<sup>3</sup>/27) = {bound.toFixed(4)}
          {q === best ? `, the best value of q, and below Strassen’s 2.479 of 1986.` : `; the best q is ${best}, giving ${easyLaser(best).toFixed(4)}.`}
        </DemoCallout>
        <DemoNote>
          The products: for each i, ε(x<sub>0</sub> + εx<sub>i</sub>)(y<sub>0</sub> + εy<sub>i</sub>)(z<sub>0</sub> + εz<sub>i</sub>); then (x<sub>0</sub> + ε<sup>2</sup>Σx<sub>i</sub>)(y<sub>0</sub> + ε<sup>2</sup>Σy<sub>i</sub>)(z<sub>0</sub> + ε<sup>2</sup>Σz<sub>i</sub>), taken away; then x<sub>0</sub>y<sub>0</sub>z<sub>0</sub>. Their sum is ε<sup>3</sup> times the tensor plus
          terms with higher powers of ε. Each colour is one product of volume q, but the three overlap in the index 0, so the τ-theorem does not apply directly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
