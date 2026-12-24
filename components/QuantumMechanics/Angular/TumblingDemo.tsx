'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ATOM_MASS, CO_LINES, DIATOMICS } from '@/lib/quantum-mechanics/data/molecules';
import { rotationConstant, rotationLine, stretching, tumbling } from '@/lib/quantum-mechanics/rotor';
import { LIGHT } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, drawAxes, fmt, label, line, makePlot, percent, useCanvas } from '../shared/kit';

/** Fit one bond length to eight radio lines of carbon monoxide. */

const CO = DIATOMICS.find((d) => d.formula === 'CO')!;
const MU = (ATOM_MASS.C12 * ATOM_MASS.O16) / (ATOM_MASS.C12 + ATOM_MASS.O16);
/** Lengths in units of 0.0001 nm, so that the slider steps are whole numbers. */
const [LOW, HIGH] = [1000, 1260];

export function TumblingDemo() {
  const [length, setLength] = useState(1060);
  const [kelvin, setKelvin] = useState(20);
  const r = length / 1e4;
  const B = rotationConstant(r, MU);
  const D = stretching(B, CO.we);
  const lines = useMemo(() => CO_LINES.map((_, i) => rotationLine(i + 1, B, D)), [B, D]);
  const worst = Math.max(...lines.map((f, i) => Math.abs(f / CO_LINES[i] - 1)));
  const shares = useMemo(() => tumbling(CO_LINES[0] / 2, kelvin, 9), [kelvin]);
  const common = shares.indexOf(Math.max(...shares));

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = h * 0.62;
      const p = makePlot(w, top, [0, 1000], [0, 1], { left: 14, right: 14, top: 22, bottom: 42 });
      drawAxes(ctx, p, [0, 200, 400, 600, 800, 1000], [], { xLabel: 'frequency (GHz)' });
      const mid = p.top + p.height / 2;
      label(ctx, 'computed', p.left + 6, p.top + 10, INK.energy);
      label(ctx, 'measured', p.left + 6, p.top + p.height - 10, INK.data);
      lines.forEach((f, i) => {
        if (f < 1000) line(ctx, p.x(f), p.top + 20, p.x(f), mid, INK.energy, 2.4);
        line(ctx, p.x(CO_LINES[i]), mid, p.x(CO_LINES[i]), p.top + p.height - 20, INK.data, 2.4);
        label(ctx, `${i + 1}→${i}`, p.x(CO_LINES[i]), p.top - 10, INK.dim, 'center');
      });
      ctx.save();
      ctx.translate(0, top);
      const q = makePlot(w, h - top, [-0.6, 8.6], [0, Math.max(...shares) * 1.1], { left: 14, right: 14, top: 8, bottom: 42 });
      drawAxes(ctx, q, [0, 1, 2, 3, 4, 5, 6, 7, 8], [], { xLabel: 'level J, and the share of the molecules in it' });
      shares.forEach((s, J) => {
        ctx.fillStyle = INK.prob;
        ctx.fillRect(q.x(J - 0.32), q.y(s), q.x(J + 0.32) - q.x(J - 0.32), q.y(0) - q.y(s));
      });
      ctx.restore();
    },
    [lines, shares],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[360px] w-full" role="img" aria-label={`Eight computed lines of carbon monoxide for a bond of ${fmt(r, 4)} nanometres, at worst ${percent(worst, 2)} from the measured ones`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Length of the bond" value={length} displayValue={`${fmt(r, 4)} nm`} min={LOW} max={HIGH} onValueChange={setLength} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setLength(Math.max(LOW, length - 1))}>A touch shorter</ActionButton>
          <ActionButton onClick={() => setLength(Math.min(HIGH, length + 1))}>A touch longer</ActionButton>
        </div>
        <LabeledSlider label="Temperature of the gas" value={kelvin} displayValue={`${kelvin} K`} min={3} max={300} onValueChange={setKelvin} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(lines[0], 1)} GHz`} label="first line, computed" />
          <DemoStat value={`${fmt(CO_LINES[0], 1)} GHz`} label={`first line, measured (${fmt(LIGHT / CO_LINES[0], 2)} mm)`} tone="rose" />
          <DemoStat value={percent(worst, 2)} label="largest miss of the eight" alarming={worst > 0.002} />
        </div>
        <DemoCallout>
          {worst < 0.0006 ? (
            <>One length fits all eight lines to {percent(worst, 2)}. The radio waves have measured the distance between a carbon and an oxygen nucleus as {fmt(r, 4)} nm.</>
          ) : worst < 0.01 ? (
            <>Close. Small steps now: each 0.0001 nm moves every line by about a fifth of one per cent.</>
          ) : (
            <>The computed lines are evenly spaced like the measured ones, and too {lines[0] > CO_LINES[0] ? 'far apart: a longer molecule tumbles more slowly' : 'close together: a shorter molecule tumbles faster'}. Adjust the length until they meet.</>
          )}{' '}
          At {kelvin} K the commonest level is J = {common}.
        </DemoCallout>
        <Legend>
          <Key colour={INK.energy}>computed from the bond length</Key>
          <Key colour={INK.data}>measured</Key>
          <Key colour={INK.prob}>share in each level</Key>
        </Legend>
        <DemoNote>
          The levels are BJ(J + 1), with a small correction for the stretching of the bond as it spins, worked out from its vibration frequency. Lines: H. S. P. Müller et al., Cologne Database for Molecular Spectroscopy (2005). Atomic masses: 2020 Atomic Mass Evaluation.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
