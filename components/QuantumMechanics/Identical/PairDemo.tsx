'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { chanceClose, freePacket, pairDensity, type Kind } from '@/lib/quantum-mechanics/pairs';
import { HBAR_M } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, PlayButtons, drawArea, drawAxes, drawCurve, fmt, line, makePlot, percent, tick, useCanvas, useSimLoop } from '../shared/kit';

/** Two electrons on one line: a single wave with two positions in it. */

const N = 160;
const HALF = 6;
const H = (2 * HALF) / N;
const X = Float64Array.from({ length: N }, (_, i) => -HALF + (i + 0.5) * H);
const START = 3;
const SIGMA = 0.8;
const NEAR = 0.15;

function pairAt(t: number, k: number, kind: Kind) {
  const wave = (x0: number, q: number): [Float64Array, Float64Array] => {
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    X.forEach((x, i) => ([re[i], im[i]] = freePacket(x, t, x0, SIGMA, q)));
    return [re, im];
  };
  return pairDensity(wave(-START, k), wave(START, -k), kind, H);
}

export function PairDemo() {
  const [kind, setKind] = useState<Kind>('fermions');
  const [k, setK] = useState(3);
  // As a share of the time to the middle of the collision.
  const [when, setWhen] = useState(1);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const meet = START / (HBAR_M * k);
  const t = when * meet;
  useSimLoop((dt) => setWhen((w) => (w + dt * 0.35) % 2), running, box);
  const p = useMemo(() => pairAt(t, k, kind), [t, k, kind]);
  const close = chanceClose(p, N, H, NEAR);
  const plain = useMemo(() => chanceClose(pairAt(t, k, 'different'), N, H, NEAR), [t, k]);
  const single = useMemo(() => {
    const s = new Float64Array(N);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) s[i] += p[i * N + j] * H;
    return s;
  }, [p]);
  const image = useRef<HTMLCanvasElement | null>(null);

  const ref = useCanvas(
    (ctx, w, h) => {
      const side = Math.min(h - 54, w * 0.62);
      const wide = w > 560;
      const q = makePlot(side + 62, side + 54, [-HALF, HALF], [-HALF, HALF], { left: 48, right: 14, top: 12, bottom: 42 });
      const c = (image.current ??= document.createElement('canvas'));
      c.width = c.height = N;
      const g = c.getContext('2d');
      if (g) {
        const img = g.createImageData(N, N);
        let max = 0;
        for (const v of p) max = Math.max(max, v);
        for (let i = 0; i < N; i++)
          for (let j = 0; j < N; j++) {
            const v = Math.sqrt(p[i * N + j] / (max || 1));
            const o = 4 * ((N - 1 - j) * N + i);
            img.data[o] = 10 + 42 * v;
            img.data[o + 1] = 10 + 201 * v;
            img.data[o + 2] = 26 + 127 * v;
            img.data[o + 3] = 255;
          }
        g.putImageData(img, 0, 0);
        ctx.drawImage(c, q.left, q.top, q.width, q.height);
      }
      drawAxes(ctx, q, [-4, 0, 4], [-4, 0, 4], { xLabel: 'one electron at (nm)', yLabel: 'the other at (nm)', fmtX: tick, fmtY: tick });
      line(ctx, q.x(-HALF), q.y(-HALF), q.x(HALF), q.y(HALF), INK.exact, 1, [4, 4]);
      const x0 = side + 62;
      ctx.save();
      ctx.translate(x0, 0);
      const top = Math.max(...single) * 1.15;
      const r = makePlot(w - x0, side + 54, [-HALF, HALF], [0, top], { left: 12, right: 12, top: 12, bottom: 42 });
      drawAxes(ctx, r, wide ? [-4, 0, 4] : [0], [], { xLabel: wide ? 'place (nm)' : 'place', fmtX: tick });
      const pts = Array.from(X, (x, i): [number, number] => [x, single[i]]);
      drawArea(ctx, r, pts, 0, INK.probSoft);
      drawCurve(ctx, r, pts, INK.prob, 2);
      ctx.restore();
    },
    [p, single],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[290px] w-full sm:h-[360px]" role="img" aria-label={`Chances for the places of two electrons ${fmt(t, 1)} femtoseconds after they set out; the chance that they are close together is ${percent(close)}`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="How the wave behaves under a swap"
          options={[
            { value: 'fermions', label: 'Sign flips on swapping' },
            { value: 'bosons', label: 'Swapping changes nothing' },
            { value: 'different', label: 'Not alike' },
          ]}
          value={kind}
          onValueChange={setKind}
        />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Time" value={when} displayValue={`${fmt(t, 1)} fs`} min={0} max={2} step={0.01} onValueChange={(v) => { setRunning(false); setWhen(v); }} />
          <LabeledSlider label="Speed they meet at" value={k} displayValue={`${fmt(k * HBAR_M, 2)} nm/fs each`} min={2} max={6} step={0.5} onValueChange={setK} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(close)} label={`chance of being within ${NEAR} nm of each other`} />
          <DemoStat value={percent(plain)} label="the same for two unlike particles" />
        </div>
        <DemoCallout>
          {plain < 0.002 ? (
            <>They are still far apart. Whether they are alike makes no difference to anything until their waves overlap.</>
          ) : kind === 'different' ? (
            <>Two particles that could be told apart pass through one another here, because nothing in this model pushes them. The first picture has only one blob if you can say which is which.</>
          ) : kind === 'fermions' ? (
            <>
              Along the dashed diagonal both electrons would be in the same place, and there the wave is exactly zero. If swapping two alike particles flips the sign, ψ(x, x) = −ψ(x, x), which only zero can satisfy. No force is keeping them apart.
            </>
          ) : (
            <>
              With no change of sign the two parts of the wave add up along the dashed diagonal. The pair is found close together {plain > 0 ? fmt(close / plain, 1) : '—'} times as often as unlike particles would be.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.prob}>chance; second picture, the density each place would show</Key>
          <Key colour={INK.exact} dashed>both in the same place</Key>
        </Legend>
        <DemoNote>Two free particles with the mass of an electron, exact packets, no force between them. For electrons this is the case of two with the same spin; the electric repulsion of a real pair is left out to show the effect of the sign alone.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
