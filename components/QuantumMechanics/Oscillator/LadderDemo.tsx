'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { beyondTurning, naturalLength, oscillatorState, swingingBall } from '@/lib/quantum-mechanics/oscillator';
import { photonWavelength } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, drawArea, drawAxes, drawCurve, fmt, label, line, makePlot, percent, tick, ticks, useCanvas } from '../shared/kit';

/** The ladder of levels in a parabola, and where a ball of the same energy would be found. */

const TOP = 20;

export function LadderDemo() {
  const [n, setN] = useState(5);
  const [quantum, setQuantum] = useState(0.5);
  const [ball, setBall] = useState(true);
  const l = naturalLength(quantum);
  const beyond = useMemo(() => beyondTurning(n), [n]);
  const E = quantum * (n + 0.5);
  const edge = l * Math.sqrt(2 * n + 1);

  const ref = useCanvas(
    (ctx, w, h) => {
      const reach = l * (Math.sqrt(2 * n + 1) + 2.4);
      const split = h * 0.52;
      const pad = { left: 52, right: 14, top: 14, bottom: 18 };
      const top = Math.max(4, n + 2.4) * quantum;
      const p = makePlot(w, split, [-reach, reach], [0, top], pad);
      drawAxes(ctx, p, [], ticks(0, top, 4), { yLabel: 'energy (eV)' });
      const bowl = Array.from({ length: 161 }, (_, i): [number, number] => {
        const x = -reach + (i / 80) * reach;
        return [x, Math.min(top * 1.2, 0.5 * quantum * (x / l) ** 2)];
      });
      drawCurve(ctx, p, bowl, INK.potential, 2);
      for (let k = 0; (k + 0.5) * quantum < top; k++) {
        const a = l * Math.sqrt(2 * k + 1);
        line(ctx, p.x(-a), p.y((k + 0.5) * quantum), p.x(a), p.y((k + 0.5) * quantum), k === n ? INK.energy : INK.energySoft, k === n ? 2.4 : 1.4);
      }
      label(ctx, `n = ${n}`, p.x(edge) + 8, p.y(E), INK.energy);
      const steps = Math.max(300, Math.round(w));
      const pts = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
        const x = -reach + (2 * reach * i) / steps;
        return [x, oscillatorState(n, x / l) ** 2 / l];
      });
      const peak = Math.max(...pts.map((q) => q[1]));
      ctx.save();
      ctx.translate(0, split);
      const q = makePlot(w, h - split, [-reach, reach], [0, peak * 1.12], { ...pad, top: 10, bottom: 42 });
      drawAxes(ctx, q, ticks(-reach, reach, 5), ticks(0, peak * 1.12, 3), { xLabel: 'position (nm)', yLabel: 'chance per nm', fmtX: tick });
      drawArea(ctx, q, pts, 0, INK.probSoft);
      if (ball) {
        const c = Array.from({ length: 400 }, (_, i): [number, number] => {
          const x = edge * Math.sin(((i + 0.5) / 400 - 0.5) * Math.PI);
          return [x, swingingBall(n, x / l) / l];
        });
        drawCurve(ctx, q, c, INK.classical, 2);
      }
      drawCurve(ctx, q, pts, INK.prob, 2);
      for (const s of [-1, 1]) line(ctx, q.x(s * edge), q.top - split * 0.02, q.x(s * edge), q.top + q.height, INK.muted, 1, [4, 4]);
      ctx.restore();
    },
    [n, quantum, l, ball, edge, E],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[420px] w-full" role="img" aria-label={`Level ${n} of a parabolic bowl, energy ${fmt(E, 2)} electronvolts, with ${n + 1} humps of probability`} />
      </CanvasBox>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Level n" value={n} min={0} max={TOP} onValueChange={setN} />
          <LabeledSlider label="Step of the ladder, ħω" value={quantum} displayValue={`${fmt(quantum, 2)} eV`} min={0.1} max={2} step={0.05} onValueChange={setQuantum} />
        </div>
        <ToggleButton pressed={ball} onPressedChange={setBall}>
          Compare with a swinging ball
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(E, 2)} eV`} label="energy, (n + ½)ħω" />
          <DemoStat value={`${fmt(quantum / 2, 3)} eV`} label="energy left at the bottom" />
          <DemoStat value={percent(beyond)} label="chance of being where a ball would have turned back" />
          <DemoStat value={photonWavelength(quantum) >= 1000 ? `${fmt(photonWavelength(quantum) / 1000, 2)} µm` : `${fmt(photonWavelength(quantum), 0)} nm`} label="light of one step" />
        </div>
        <DemoCallout>
          {n === 0 ? (
            <>The lowest level is a single hump at the middle, exactly where a ball at rest would be, and its energy is not zero. Half goes into motion and half into the climb up the bowl, {fmt(quantum / 4, 3)} eV each.</>
          ) : n < 4 ? (
            <>Few humps, and nothing like a ball, which would be found most often at its turning points because it slows down there. Raise the level and the outer humps grow.</>
          ) : (
            <>
              The outer humps are the tallest, as the orange curve says they should be: a ball lingers where it turns. Averaged over its {n} zeros, the wave follows the ball. {percent(beyond)} of the chance still lies past the turning points.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.potential}>bowl, ½mω²x²</Key>
          <Key colour={INK.energy}>levels, drawn as wide as a ball would swing</Key>
          <Key colour={INK.prob}>chance of finding the electron</Key>
          {ball && <Key colour={INK.classical}>the same for a ball of that energy</Key>}
        </Legend>
        <DemoNote>An electron, with the exact states (Hermite’s polynomials times a Gaussian). The dashed lines mark a ball’s turning points.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
