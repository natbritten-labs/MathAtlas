'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { alphaHalfLife, decay, RADIUS, timeInWords } from '@/lib/quantum-mechanics/alpha';
import { ALPHA_EMITTERS, type AlphaEmitter } from '@/lib/quantum-mechanics/data/alpha-emitters';
import { CanvasBox, DemoCallout, INK, Key, Legend, cssPoint, disc, drawArea, drawAxes, drawCurve, fmt, label, line, makePlot, sci, tick, useCanvas } from '../shared/kit';

/** Half-lives of real nuclei against one tunnelling model with one radius. */

const EMITTERS = [...ALPHA_EMITTERS].sort((a, b) => alphaHalfLife(a) - alphaHalfLife(b));
/** Geiger and Nuttall's plot straightens out against Z/√Q for the charge of the daughter. */
const across = (e: AlphaEmitter) => (e.Z - 2) / Math.sqrt(e.Q);
const nameOf = (e: AlphaEmitter) => `${e.symbol}-${e.A}`;

export function AlphaDemo() {
  const [picked, setPicked] = useState(EMITTERS.findIndex((e) => e.symbol === 'U' && e.A === 238));
  const [r0, setR0] = useState(RADIUS);
  const e = EMITTERS[picked];
  const d = decay(e.Z, e.A, e.Q, r0);
  const real = alphaHalfLife(e);
  const errors = EMITTERS.map((x) => decay(x.Z, x.A, x.Q, r0).log10 - Math.log10(alphaHalfLife(x)));
  const rms = Math.sqrt(errors.reduce((s, x) => s + x * x, 0) / errors.length);
  const chart = (w: number, h: number) => makePlot(w, w < 560 ? h * 0.56 : h, [26, 48], [-11, 28], { left: 54, right: 14, top: 14, bottom: 42 });
  const split = (w: number) => (w < 560 ? w : w * 0.56);

  const ref = useCanvas(
    (ctx, width, height) => {
      const p = chart(split(width), height);
      drawAxes(ctx, p, [30, 35, 40, 45], [-5, 0, 5, 10, 15, 20, 25], { xLabel: 'charge ÷ √energy', yLabel: 'half-life (s)', fmtY: (v) => (v === 0 ? '1' : `10^{${tick(v)}}`) });
      EMITTERS.forEach((x, i) => {
        const px = p.x(across(x));
        const a = p.y(Math.log10(alphaHalfLife(x)));
        const b = p.y(decay(x.Z, x.A, x.Q, r0).log10);
        line(ctx, px, a, px, b, INK.muted, 1);
        ctx.strokeStyle = INK.prob;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px, b, i === picked ? 7 : 4.5, 0, 2 * Math.PI);
        ctx.stroke();
        disc(ctx, px, a, i === picked ? 5 : 3, INK.data);
      });
      label(ctx, nameOf(e), p.x(across(e)) - 10, p.y(Math.log10(real)) - 10, INK.text, 'right');
      // The barrier of the chosen nucleus.
      const stacked = width < 560;
      ctx.save();
      ctx.translate(stacked ? 0 : split(width), stacked ? height * 0.56 : 0);
      const { R, b, top, Z } = d.barrier;
      const q = makePlot(width - (stacked ? 0 : split(width)), stacked ? height * 0.44 : height, [0, 80], [-6, 34], { left: 46, right: 14, top: 14, bottom: 42 });
      drawAxes(ctx, q, [0, 20, 40, 60, 80], [0, 10, 20, 30], { xLabel: 'distance (fm)', yLabel: 'energy (MeV)' });
      const V: [number, number][] = [[0, -6], [R, -6], [R, top], ...Array.from({ length: 160 }, (_, i) => R + ((i + 1) / 160) * (80 - R)).map((r) => [r, (2 * Z * 1.439964548) / r] as [number, number])];
      drawArea(ctx, q, V, -6, INK.potentialSoft);
      drawCurve(ctx, q, V, INK.potential, 2);
      line(ctx, q.x(0), q.y(e.Q), q.x(80), q.y(e.Q), INK.energy, 1.8);
      line(ctx, q.x(R), q.y(e.Q), q.x(Math.min(80, b)), q.y(e.Q), INK.data, 4);
      label(ctx, `${fmt(b - R, 0)} fm to tunnel`, q.x((R + Math.min(80, b)) / 2), q.y(e.Q) - 12, INK.text, 'center');
      ctx.restore();
    },
    [picked, r0],
  );

  const span = Math.log10(alphaHalfLife(EMITTERS[EMITTERS.length - 1]) / alphaHalfLife(EMITTERS[0]));
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas
          ref={ref}
          className="h-[520px] w-full sm:h-[360px]"
          role="img"
          aria-label={`Half-lives of ${EMITTERS.length} nuclei, measured and from the model; ${nameOf(e)} is chosen`}
          onClick={(ev) => {
            const [x, y] = cssPoint(ev);
            const el = ev.currentTarget;
            const p = chart(split(el.clientWidth), el.clientHeight);
            let best = -1;
            let near = 24;
            EMITTERS.forEach((n, i) => {
              const dist = Math.hypot(p.x(across(n)) - x, p.y(Math.log10(alphaHalfLife(n))) - y);
              if (dist < near) {
                near = dist;
                best = i;
              }
            });
            if (best >= 0) setPicked(best);
          }}
        />
      </CanvasBox>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Nucleus, shortest-lived to longest" value={picked} displayValue={nameOf(e)} min={0} max={EMITTERS.length - 1} onValueChange={setPicked} />
          <LabeledSlider label="Radius of a nucleus: r₀ in r₀A^(1/3)" value={r0} displayValue={`${fmt(r0, 2)} fm`} min={0.9} max={1.4} step={0.01} onValueChange={setR0} aria-label="Radius constant r0" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={timeInWords(real).replace('years', 'yr')} label={`measured half-life of ${nameOf(e)}`} tone="rose" />
          <DemoStat value={timeInWords(d.halfLife).replace('years', 'yr')} label="from the model" />
          <DemoStat value={`${sci(d.attempts, 1)} /s`} label="times it meets the barrier" />
          <DemoStat value={sci(Math.exp(-d.G), 1)} label="chance of getting out each time" />
        </div>
        <DemoCallout>
          {rms < 0.6 ? (
            <>
              These half-lives run from {timeInWords(alphaHalfLife(EMITTERS[0]))} to {timeInWords(alphaHalfLife(EMITTERS[EMITTERS.length - 1]))}, a range of {fmt(span, 0)} powers of ten. One radius, {fmt(r0, 2)} fm, puts the model within a
              factor of {fmt(10 ** rms, 1)} of them on average. {nameOf(e)} lets out {fmt(e.Q, 2)} MeV.
            </>
          ) : (
            <>
              With r₀ = {fmt(r0, 2)} fm the model is off by a factor of {sci(10 ** rms, 0)} on average, always the same way: {r0 > RADIUS ? 'a larger nucleus leaves a thinner barrier, and everything decays too soon' : 'a smaller nucleus leaves a thicker barrier, and everything lasts too long'}. The slope of the pattern hardly
              changes. That comes from tunnelling itself.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.data} dot>measured</Key>
          <Key colour={INK.prob}>model (rings)</Key>
          <Key colour={INK.potential}>energy of the alpha particle at each distance</Key>
          <Key colour={INK.energy}>energy it leaves with</Key>
        </Legend>
        <DemoNote>
          {EMITTERS.length} nuclei with even numbers of protons and neutrons, from neodymium-144 to fermium-254. Half-lives and energies: IAEA LiveChart of Nuclides (ENSDF) and the 2020 Atomic Mass Evaluation. The
          model is a flat well 35 MeV deep, then pure electric repulsion. It supposes that an alpha particle is there ready-made. Click a point to choose it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
