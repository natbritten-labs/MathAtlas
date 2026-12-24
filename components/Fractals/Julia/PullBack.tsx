'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Plane } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, type Complex } from '@/lib/complex/arithmetic';
import { DemoCallout, INK, Key, Legend, count, rgb } from '../shared/kit';
import { useRaster, type PixelPainter } from '../shared/useRaster';

const VIEW = { re: 0, im: 0, half: 2.6 };
const R = 2.2;
/** Within this distance c keeps every region inside the one before: R² − |c| is at least R. */
const FAR = 2.6;
const [KEPT, OUTER] = [rgb(INK.shape), rgb(INK.other)];

/** The disc of radius R pulled back n times by z² + c: the starts that are still inside after n steps. */
export function PullBack() {
  const [n, setN] = useState(7);
  const [c, setC] = useState<Complex>(cx(-0.75, 0.35));
  const paint = useCallback<PixelPainter>((re, im, out, at) => {
    let [x, y, k] = [re, im, 0];
    while (k < n && x * x + y * y <= R * R) {
      [x, y] = [x * x - y * y + c.re, 2 * x * y + c.im];
      k++;
    }
    const inside = k === n && x * x + y * y <= R * R;
    // One shade for each round of trimming, lighter towards the last.
    const t = inside ? 1 : (0.45 * k) / Math.max(1, n);
    const base = inside ? KEPT : OUTER;
    for (let j = 0; j < 3; j++) out[at + j] = [10, 10, 26][j] * (1 - t) + base[j] * t;
    out[at + 3] = 255;
  }, [n, c]);
  const picture = useRaster(paint, VIEW, { aspect: 1.25, width: 640 });

  /** The first round whose region no longer holds 0. */
  const split = useMemo(() => {
    let z = cx(0);
    for (let k = 1; k <= 2000; k++) {
      z = cx(z.re * z.re - z.im * z.im + c.re, 2 * z.re * z.im + c.im);
      if (Math.hypot(z.re, z.im) > R) return k;
    }
    return null;
  }, [c]);
  const pieces = split === null || n < split ? 1 : 2 ** (n - split + 1);

  const moveC = (z: Complex) => {
    const far = Math.max(1, Math.hypot(z.re, z.im) / FAR);
    setC(cx(z.re / far, z.im / far));
  };

  return (
    <DemoFrame>
      <Plane view={VIEW} backdrop={picture} aspect={1.25} label="A disc pulled back by squaring and adding c" handles={[{ id: 'c', label: 'the number c', z: c, onMove: moveC, colour: INK.point, tag: 'c' }]} />
      <DemoControls>
        <Legend>
          <Key colour={INK.shape}>still in the disc after {n} steps</Key>
          <Key colour="#234f73">left earlier, lighter for later</Key>
          <Key colour={INK.point} dot>c</Key>
        </Legend>
        <LabeledSlider label="Times pulled back" value={n} min={0} max={24} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setC(cx(-0.75, 0.35))}>A set that splits late</ActionButton>
          <ActionButton onClick={() => setC(cx(0.6, 0.7))}>One that splits early</ActionButton>
          <ActionButton onClick={() => setC(cx(-1, 0.05))}>One that never splits</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={count(pieces)} label="pieces" />
          <DemoStat value={split === null ? 'not in 2,000 rounds' : `round ${split}`} label="when the first split comes" tone="amber" />
        </div>
        <DemoCallout>
          {split === null
            ? 'The amber point c lies inside every region checked, so pulling back never cuts one in two. What remains in the end is in one piece.'
            : n < split
              ? `Still one piece, and c is inside it. Pull back until the region no longer covers c: the one after that, round ${split}, comes apart.`
              : n === split
                ? 'The last region left c outside, so 0 is not in this one, and the figure of eight has come apart into two.'
                : `Each piece now has two pieces above it, one for each square root, so the number doubles every round: ${count(pieces)} so far. In the limit only dust is left.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
