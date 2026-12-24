'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { ZENO_1990, zenoChance } from '@/lib/quantum-mechanics/zeno';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, line, makePlot, percent, useCanvas } from '../shared/kit';

/** Atoms driven from level 1 to level 2, and checked on the way. */

const ATOMS = 200;
/** Every atom's level after each look: a real sequence of random jumps. */
function runAtoms(n: number, seed: number): { final: boolean[]; average: number[] } {
  const rand = makeRandom(seed);
  const flip = Math.sin(Math.PI / (2 * n)) ** 2;
  const up = new Array<boolean>(ATOMS).fill(false);
  const average: number[] = [];
  for (let k = 0; k < n; k++) {
    for (let a = 0; a < ATOMS; a++) if (rand() < flip) up[a] = !up[a];
    average.push(up.filter(Boolean).length / ATOMS);
  }
  return { final: up, average };
}

export function ZenoDemo() {
  const [power, setPower] = useState(2);
  const [seed, setSeed] = useState(3);
  const n = 2 ** power;
  const { final, average } = useMemo(() => runAtoms(n, seed), [n, seed]);
  const there = final.filter(Boolean).length;
  const real = ZENO_1990[power];

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = h * 0.47;
      const pad = { left: 50, right: 14, top: 12, bottom: 40 };
      const p = makePlot(w, top, [0, 1], [0, 1.05], pad);
      drawAxes(ctx, p, [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1], { xLabel: 'time, as a share of the pulse', yLabel: 'in level 2' });
      drawCurve(ctx, p, Array.from({ length: 101 }, (_, i): [number, number] => [i / 100, Math.sin((Math.PI * i) / 200) ** 2]), INK.muted, 1.4, [5, 4]);
      // Between looks each atom's chance rises again from whatever the last look found.
      const pts: [number, number][] = [];
      let start = 0;
      for (let k = 0; k < n; k++) {
        for (let j = 0; j <= 12; j++) {
          const f = Math.sin((Math.PI * j) / (24 * n)) ** 2;
          pts.push([(k + j / 12) / n, start * (1 - f) + (1 - start) * f]);
        }
        start = average[k];
        if (n <= 32) line(ctx, p.x((k + 1) / n), p.top, p.x((k + 1) / n), p.top + p.height, INK.dataSoft, 1);
      }
      drawCurve(ctx, p, pts, INK.prob, 2.2);
      disc(ctx, p.x(1), p.y(average[n - 1]), 5, INK.prob);
      ctx.save();
      ctx.translate(0, top);
      const q = makePlot(w, h - top, [-0.4, 6.4], [-0.05, 1.08], pad);
      drawAxes(ctx, q, [0, 1, 2, 3, 4, 5, 6], [0, 0.5, 1], { xLabel: 'looks during the pulse', yLabel: 'end in level 2', fmtX: (v) => String(2 ** v) });
      drawCurve(ctx, q, Array.from({ length: 64 }, (_, i): [number, number] => [Math.log2(i + 1), zenoChance(i + 1)]), INK.prob, 1.8);
      line(ctx, q.x(power), q.top, q.x(power), q.top + q.height, INK.muted, 1, [3, 4]);
      ZENO_1990.forEach((d, i) => disc(ctx, q.x(i), q.y(d.observed), i === power ? 6 : 4, INK.data));
      ctx.restore();
    },
    [n, average, power],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[430px] w-full" role="img" aria-label={`With ${n} looks during the pulse, ${there} of ${ATOMS} simulated atoms end in level 2; the 1990 experiment found ${percent(Math.max(0, real.observed))}`} />
      </CanvasBox>
      <DemoControls>
        <div className="flex flex-wrap gap-1" aria-hidden>
          {final.map((u, i) => (
            <span key={i} className="h-2 w-2 rounded-full" style={{ background: u ? INK.prob : 'rgba(148, 163, 184, 0.35)' }} />
          ))}
        </div>
        <LabeledSlider label="Looks during the pulse" value={power} displayValue={String(n)} min={0} max={6} onValueChange={setPower} />
        <ActionButton onClick={() => setSeed(seed + 1)}>Run {ATOMS} atoms again</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(zenoChance(n))} label="expected in level 2 at the end" />
          <DemoStat value={`${there} of ${ATOMS}`} label="simulated atoms there" />
          <DemoStat value={`${fmt(real.observed * 100, 1)}%`} label="measured in 1990" tone="rose" />
        </div>
        <DemoCallout>
          {n === 1 ? (
            <>One look, at the end of the pulse. The drive has had time to move every atom from level 1 to level 2.</>
          ) : n <= 4 ? (
            <>Each look finds an atom in one level or the other and the climb starts again from there. {n} looks and only about {percent(zenoChance(n), 0)} finish in level 2.</>
          ) : (
            <>
              Looking {n} times holds the atoms back. The chance of a jump in a short time t grows as t², so cutting the pulse into {n} parts makes each part’s chance {n * n} times smaller at first, and there are only {n} parts.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.prob}>chance of level 2; dots, the simulated atoms found there</Key>
          <Key colour={INK.muted} dashed>if nobody looked until the end</Key>
          <Key colour={INK.data} dot>measured in 1990</Key>
        </Legend>
        <DemoNote>
          Data: W. M. Itano, D. J. Heinzen, J. J. Bollinger and D. J. Wineland, Phys. Rev. A 41, 2295 (1990), about 5,000 beryllium ions and a pulse of 256 milliseconds, with an uncertainty of about two percentage points. The curve supposes that each look takes no time. The authors’ own calculation allows for the length of their laser pulses and falls lower, to 0.6% at 64 looks. One figure is slightly below zero after the background was subtracted.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
