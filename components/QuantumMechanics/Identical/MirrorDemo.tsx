'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { beamSplitter, pulseOverlap } from '@/lib/quantum-mechanics/pairs';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, line, makePlot, percent, tick, useCanvas } from '../shared/kit';

/** Two particles reach a half-silvered mirror from opposite sides at nearly the same time. */

const TAU = 100;
const PAIRS = 400;

export function MirrorDemo() {
  const [kind, setKind] = useState<'bosons' | 'fermions'>('bosons');
  const [delay, setDelay] = useState(0);
  const [through, setThrough] = useState(50);
  const [seed, setSeed] = useState(1);
  const { apart } = beamSplitter(through / 100, kind, pulseOverlap(delay, TAU));
  const counts = useMemo(() => {
    const rand = makeRandom(seed);
    const { together } = beamSplitter(through / 100, kind, pulseOverlap(delay, TAU));
    const c = { apart: 0, first: 0, second: 0 };
    for (let i = 0; i < PAIRS; i++) {
      const u = rand();
      if (u < together / 2) c.first++;
      else if (u < together) c.second++;
      else c.apart++;
    }
    return c;
  }, [seed, through, kind, delay]);

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = 128;
      const [cx, cy] = [w * 0.26, top / 2 + 4];
      const r = 40;
      line(ctx, cx - r * 1.25, cy, cx + r * 1.25, cy, INK.wall, 4);
      for (const [a, b] of [[-1, -1], [-1, 1]] as const) line(ctx, cx + a * r * 1.2, cy + b * r, cx, cy, INK.muted, 1.6);
      for (const [a, b] of [[1, -1], [1, 1]] as const) line(ctx, cx, cy, cx + a * r * 1.2, cy + b * r, INK.prob, 1.6);
      // Where each of the two is on its way in: the later one lags.
      const lag = Math.min(0.55, Math.abs(delay) / 700);
      disc(ctx, cx - r * 1.2 * (0.35 + (delay > 0 ? lag : 0)), cy - r * (0.35 + (delay > 0 ? lag : 0)), 5, INK.exact);
      disc(ctx, cx - r * 1.2 * (0.35 + (delay < 0 ? lag : 0)), cy + r * (0.35 + (delay < 0 ? lag : 0)), 5, INK.exact);
      const bx = w * 0.52;
      const bw = w - bx - 60;
      const rows: [string, number][] = [
        ['one on each side', counts.apart],
        ['both above', counts.first],
        ['both below', counts.second],
      ];
      rows.forEach(([name, n], i) => {
        const y = 20 + i * 36;
        label(ctx, name, bx, y, INK.text);
        ctx.fillStyle = INK.prob;
        ctx.fillRect(bx, y + 9, Math.max(1, (bw * n) / PAIRS), 9);
        label(ctx, String(n), bx + (bw * n) / PAIRS + 6, y + 14, INK.dim);
      });
      ctx.save();
      ctx.translate(0, top);
      const p = makePlot(w, h - top, [-500, 500], [0, 1.05], { left: 52, right: 14, top: 10, bottom: 42 });
      drawAxes(ctx, p, [-400, -200, 0, 200, 400], [0, 0.5, 1], { xLabel: 'delay between them (fs)', yLabel: 'leave apart', fmtX: tick });
      const classical = beamSplitter(through / 100, kind, 0).apart;
      line(ctx, p.left, p.y(classical), p.left + p.width, p.y(classical), INK.classical, 1.6, [5, 4]);
      drawCurve(ctx, p, Array.from({ length: 201 }, (_, i): [number, number] => [-500 + 5 * i, beamSplitter(through / 100, kind, pulseOverlap(-500 + 5 * i, TAU)).apart]), INK.prob, 2.2);
      disc(ctx, p.x(delay), p.y(apart), 6, INK.exact);
      ctx.restore();
    },
    [counts, delay, through, kind, apart],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[340px] w-full" role="img" aria-label={`With a delay of ${fmt(delay, 0)} femtoseconds the pair leaves on opposite sides with chance ${percent(apart)}`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Kind of particle"
          options={[
            { value: 'bosons', label: 'Photons (bosons)' },
            { value: 'fermions', label: 'Electrons (fermions)' },
          ]}
          value={kind}
          onValueChange={setKind}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Delay of one of them" value={delay} displayValue={`${fmt(delay, 0)} fs`} min={-500} max={500} step={10} onValueChange={setDelay} />
          <LabeledSlider label="Mirror lets through" value={through} displayValue={`${through}%`} min={0} max={100} step={5} onValueChange={setThrough} />
        </div>
        <ActionButton onClick={() => setSeed(seed + 1)}>Send another {PAIRS} pairs</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(apart)} label="chance of one on each side" />
          <DemoStat value={percent(pulseOverlap(delay, TAU))} label="how far they are alike, arrival time included" />
        </div>
        <DemoCallout>
          {Math.abs(delay) > 350 ? (
            <>They arrive too far apart in time to be confused, and each goes its own way at random, as two tossed coins would.</>
          ) : through === 0 || through === 100 ? (
            <>This mirror does not split anything, so there is only one way for things to happen and nothing to add or cancel.</>
          ) : kind === 'bosons' ? (
            <>
              {Math.abs(delay) < 15 && through === 50
                ? 'Both leave on the same side every time, though nothing says which side. '
                : 'They leave together more often than chance would have it. '}
              There are two ways to end up on opposite sides: both pass through, or both are reflected. For identical photons the two ways leave no trace of which happened, and their amplitudes cancel.
            </>
          ) : (
            <>
              {Math.abs(delay) < 15 ? 'They never leave on the same side: ' : 'They leave together less often than chance would have it: '}
              that would put two alike fermions in the same state. The same two amplitudes as for photons now add instead of cancelling.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.prob}>chance; bars, simulated pairs</Key>
          <Key colour={INK.classical} dashed>two separate coins</Key>
          <Key colour={INK.exact} dot>your delay; the two on their way in</Key>
        </Legend>
        <DemoNote>Pulses with an envelope of spread {TAU} fs, alike in everything but arrival time, computed from the two-particle amplitudes. The electrons have the same spin, and their repulsion is left out.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
