'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { boxLevel } from '@/lib/quantum-mechanics/barriers';
import { fillLevels } from '@/lib/quantum-mechanics/pairs';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, line, makePlot, ticks, useCanvas } from '../shared/kit';

/** Pack a box with particles, two to a level or all in one, and squeeze it. */

const MAX = 30;
type Kind = 'bosons' | 'fermions';
const total = (N: number, kind: Kind, w: number) => fillLevels(N, kind, 2).reduce((s, c, i) => s + c * boxLevel(i + 1, w), 0);
/** 1 eV/nm in piconewtons. */
const PICONEWTONS = 160.2176634;

export function FillDemo() {
  const [N, setN] = useState(11);
  const [kind, setKind] = useState<Kind>('fermions');
  const [width, setWidth] = useState(2);
  const filled = useMemo(() => fillLevels(N, kind, 2), [N, kind]);
  const sum = total(N, kind, width);
  // E is proportional to 1/w², so the outward push is 2E/w.
  const push = ((2 * sum) / width) * PICONEWTONS;
  const other = total(N, kind === 'fermions' ? 'bosons' : 'fermions', width);

  const ref = useCanvas(
    (ctx, w, h) => {
      const mid = w * 0.5;
      const top = boxLevel(Math.max(filled.length + 1, 4), 2) * 1.08;
      const p = makePlot(mid, h, [0, 1], [0, top], { left: 52, right: 10, top: 14, bottom: 42 });
      drawAxes(ctx, p, [], ticks(0, top, 5), { yLabel: 'energy (eV)', xLabel: 'levels in the box' });
      const a = p.left + (p.width * (1 - width / 3)) / 2;
      const b = p.left + p.width - (p.width * (1 - width / 3)) / 2;
      line(ctx, a, p.top, a, p.top + p.height, INK.potential, 2.4);
      line(ctx, b, p.top, b, p.top + p.height, INK.potential, 2.4);
      for (let n = 1; boxLevel(n, width) < top; n++) {
        const y = p.y(boxLevel(n, width));
        line(ctx, a, y, b, y, INK.energySoft, 1.6);
        const c = filled[n - 1] ?? 0;
        const gap = Math.min(12, (b - a - 14) / Math.max(1, c));
        for (let i = 0; i < c; i++) disc(ctx, (a + b) / 2 + (i - (c - 1) / 2) * gap, y, 4.2, INK.prob);
      }
      ctx.save();
      ctx.translate(mid, 0);
      const hi = total(MAX, 'fermions', width);
      const q = makePlot(w - mid, h, [0, MAX], [0, hi * 1.05], { left: 48, right: 12, top: 14, bottom: 42 });
      drawAxes(ctx, q, [0, 10, 20, 30], ticks(0, hi * 1.05, 4), { xLabel: 'particles', yLabel: 'total (eV)' });
      for (const k of ['fermions', 'bosons'] as const) drawCurve(ctx, q, Array.from({ length: MAX }, (_, i): [number, number] => [i + 1, total(i + 1, k, width)]), k === kind ? INK.prob : INK.muted, k === kind ? 2.2 : 1.6);
      disc(ctx, q.x(N), q.y(sum), 5, INK.prob);
      ctx.restore();
    },
    [filled, width, N, kind, sum],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[330px] w-full" role="img" aria-label={`${N} ${kind} in a box ${fmt(width, 1)} nanometres wide fill ${filled.length} ${filled.length === 1 ? 'level' : 'levels'}; total energy ${fmt(sum, 1)} electronvolts`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Kind of particle"
          options={[
            { value: 'fermions', label: 'Fermions, two to a level' },
            { value: 'bosons', label: 'Bosons, no limit' },
          ]}
          value={kind}
          onValueChange={setKind}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Particles" value={N} min={1} max={MAX} onValueChange={setN} />
          <LabeledSlider label="Width of the box" value={width} displayValue={`${fmt(width, 1)} nm`} min={1} max={3} step={0.1} onValueChange={setWidth} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(boxLevel(filled.length, width), 1)} eV`} label="highest filled level" />
          <DemoStat value={`${fmt(sum, 1)} eV`} label="total energy" />
          <DemoStat value={`${fmt(push, 0)} pN`} label="push on each wall" />
        </div>
        <DemoCallout>
          {N <= 2 ? (
            <>One or two particles share the lowest level either way: two electrons fit if their spins are opposite. Add a third.</>
          ) : kind === 'fermions' ? (
            <>
              Each new pair has to go on top of the others, so {N} fermions need {fmt(sum / other, 0)} times the energy of {N} bosons. Halving the box would multiply the energy by four. This resistance to squeezing needs no repulsion between the particles.
            </>
          ) : (
            <>All {N} sit in the lowest level, and the energy grows only in step with their number. Matter made like this would offer little resistance to being packed ever tighter.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.potential}>walls</Key>
          <Key colour={INK.energySoft}>levels</Key>
          <Key colour={INK.prob} dot>particles, and their total energy</Key>
          <Key colour={INK.muted}>the other kind</Key>
        </Legend>
        <DemoNote>Particles with the mass of an electron and no force between them, on a line, at absolute zero. Real electrons repel each other as well.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
