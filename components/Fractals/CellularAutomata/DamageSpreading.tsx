'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { damage, randomRow } from '@/lib/fractals/automata';
import { CanvasBox, DemoCallout, INK, Key, Legend, pixels, rgb, useCanvas } from '../shared/kit';

const N = 281;
const STEPS = 130;
const MIDDLE = (N - 1) / 2;
const WARN = rgb(INK.warn);
const TEAL = rgb(INK.shape);
const RULES = [
  { rule: 168, name: 'Dies out' },
  { rule: 108, name: 'Stays local' },
  { rule: 184, name: 'Drifts' },
  { rule: 110, name: 'In between' },
  { rule: 30, name: 'Chaos' },
  { rule: 90, name: 'A pattern' },
];

/** Change one cell in a random row and watch how far the change reaches. */
export function DamageSpreading() {
  const [rule, setRule] = useState(30);
  const [seed, setSeed] = useState(1);
  const [faint, setFaint] = useState(35);
  const run = useMemo(() => damage(rule, randomRow(N, seed), MIDDLE, STEPS), [rule, seed]);
  const ref = useCanvas((ctx, w, h) => {
    const picture = pixels(N, STEPS + 1, (i, j, data, at) => {
      const hit = run.a[j][i] !== run.b[j][i];
      const colour = hit ? WARN : TEAL;
      if (!hit && !run.a[j][i]) return;
      for (let q = 0; q < 3; q++) data[at + q] = colour[q];
      data[at + 3] = hit ? 255 : (255 * faint) / 100;
    });
    ctx.imageSmoothingEnabled = false;
    // Square cells; on a narrow screen the middle of the row is shown.
    const cell = h / (STEPS + 1);
    if (picture) ctx.drawImage(picture, w / 2 - (N * cell) / 2, 0, N * cell, h);
  }, [run, faint]);

  const end = run.width[STEPS];
  const speed = end / STEPS;
  // How far the middle of the change has moved from where it began.
  const moved = useMemo(() => {
    const hits = Array.from(run.a[STEPS].keys()).filter((i) => run.a[STEPS][i] !== run.b[STEPS][i]);
    return hits.length ? Math.round((hits[0] + hits[hits.length - 1]) / 2 - MIDDLE) : 0;
  }, [run]);
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-80 w-full sm:h-96" role="img" aria-label={`Rule ${rule}: the effect of changing one cell, step by step downwards`} />
      </CanvasBox>
      <DemoControls>
        <Legend>
          <Key colour={INK.warn} dot>differs because one cell was changed</Key>
          <Key colour={INK.shape} dot>live cell in both</Key>
        </Legend>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Examples">
          {RULES.map((r) => <ActionButton key={r.rule} primary={rule === r.rule} onClick={() => setRule(r.rule)}>{r.rule}: {r.name}</ActionButton>)}
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New random row</ActionButton>
        </div>
        <LabeledSlider label="Rule" value={rule} min={0} max={255} onValueChange={setRule} />
        <LabeledSlider label="Strength of the background" displayValue={`${faint}%`} value={faint} min={0} max={100} step={5} onValueChange={setFaint} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={end} label={`cells wide after ${STEPS} steps`} tone="amber" />
          <DemoStat value={speed.toFixed(2)} label="growth in width per step (2 is the limit)" />
        </div>
        <DemoCallout>
          {end === 0
            ? 'The change has died out, and both rows end up the same. Try other random rows to see whether this rule always forgets.'
            : speed < 0.1
              ? Math.abs(moved) > 5
                ? `The change does not grow, and it does not stay where it was made either. It has moved ${Math.abs(moved)} cells to the ${moved < 0 ? 'left' : 'right'}: the rule hands it on.`
                : 'The change stays where it was made. The rule remembers it and does not pass it on.'
              : speed > 1.9
                ? 'The change travels at the greatest speed there is, one cell a step on both sides. After a while you would need to know the whole row to say what a single cell does.'
                : `The change spreads, and more slowly than it could. ${rule === 30 ? 'On one side it runs at full speed and on the other it straggles, at a pace that nobody has a formula for.' : 'Try another random row: for some rules the reach depends on the background.'}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
