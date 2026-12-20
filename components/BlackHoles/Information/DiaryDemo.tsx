'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { haydenPreskill } from '@/lib/black-holes/information';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, makePlot, useCanvas } from '../shared/kit';

/**
 * Hayden and Preskill's diary: one qubit thrown into a black hole of a few qubits, scrambled by a
 * random unitary, then radiated. The curves are the mutual information between a reference that
 * holds the diary's partner and everything radiated, for an old hole (past its Page time, fully
 * entangled with earlier radiation) and a young one.
 */

type Age = 'old' | 'young';

export function DiaryDemo() {
  const [hole, setHole] = useState(4);
  const [age, setAge] = useState<Age>('old');
  const [k, setK] = useState(1);
  const [seed, setSeed] = useState(1);
  const total = hole + 1;
  const kk = Math.min(k, total);

  const oldCurve = useMemo(() => haydenPreskill(hole, true, seed), [hole, seed]);
  const youngCurve = useMemo(() => haydenPreskill(hole, false, seed), [hole, seed]);
  const curve = age === 'old' ? oldCurve : youngCurve;
  const known = Math.max(0, Math.min(1, curve[kk]));
  const firstGood = curve.findIndex((v) => v > 0.9);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, total], [0, 1], { left: 54, right: 14, top: 16, bottom: 40 });
      drawAxes(ctx, plot, Array.from({ length: total + 1 }, (_, j) => j), [0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'qubits radiated since the diary fell in',
        yLabel: 'diary readable',
        fmtY: (v) => `${Math.round(v * 100)}%`,
      });
      const pts = (c: number[]) => c.map((v, j) => [j, v] as [number, number]);
      drawCurve(ctx, plot, pts(youngCurve), INK.newton, age === 'young' ? 2.6 : 1.3, age === 'young' ? [] : [5, 4]);
      drawCurve(ctx, plot, pts(oldCurve), INK.gr, age === 'old' ? 2.6 : 1.3, age === 'old' ? [] : [5, 4]);
      (age === 'old' ? oldCurve : youngCurve).forEach((v, j) => disc(ctx, plot.x(j), plot.y(v), 3, age === 'old' ? INK.gr : INK.newton));
      disc(ctx, plot.x(kk), plot.y(known), 6.5, INK.light);
    },
    [hole, age, kk, seed, oldCurve, youngCurve],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas
          ref={ref}
          className="h-[280px] w-full sm:h-[320px]"
          role="img"
          aria-label={`For a ${age} hole, after ${kk} qubits are radiated, ${Math.round(known * 100)} percent of the diary can be read from the radiation`}
        />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Age of the black hole"
          value={age}
          onValueChange={setAge}
          options={[
            { value: 'old', label: 'Old hole, past its Page time', tone: 'teal' },
            { value: 'young', label: 'Young hole', tone: 'blue' },
          ]}
        />
        <LabeledSlider label="Qubits in the hole" value={hole} displayValue={`${hole} + the diary`} min={2} max={5} step={1} onValueChange={setHole} />
        <LabeledSlider label="Qubits radiated" value={kk} displayValue={`${kk} of ${total}`} min={0} max={total} step={1} onValueChange={setK} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((v) => v + 1)}>New scrambling</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${Math.round(known * 100)}%`} label="of the diary readable" tone={age === 'old' ? 'teal' : 'blue'} />
          <DemoStat value={`${fmt(2 * known, 2)} bits`} label="mutual information, of 2" />
          <DemoStat className="col-span-2 sm:col-span-1" value={firstGood < 0 ? '—' : `${firstGood} of ${total}`} label="qubits until 90% is out" tone="amber" />
        </div>
        <DemoCallout>
          {kk === 0 ? (
            <>The diary has just been scrambled into the hole. Nothing has come out, so nothing can be read. Start radiating.</>
          ) : age === 'old' ? (
            known > 0.9 ? (
              <>
                After only {kk} of {total} qubits, {Math.round(known * 100)}% of the diary can be read, if you also hold all the earlier radiation. An old hole is a mirror: what falls in comes
                back out almost at once, once it has been scrambled.
              </>
            ) : (
              <>
                {Math.round(known * 100)}% is readable after {kk} qubit{kk === 1 ? '' : 's'}. For an old hole the earlier radiation is the key: together with a few new qubits it decodes the diary.
              </>
            )
          ) : known < 0.5 ? (
            <>
              A young hole has no earlier radiation to help. After {kk} of {total} qubits only {Math.round(known * 100)}% of the diary is readable: the information stays hidden until about half the
              hole has gone.
            </>
          ) : (
            <>
              Past half the hole, {Math.round(known * 100)}% of the diary is readable. For a young hole the information comes out only after its Page time, as Page’s curve says.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>old hole, fully entangled with its earlier radiation</Key>
          <Key colour={INK.newton}>young hole, nothing radiated before</Key>
          <Key colour={INK.light} dot>
            now
          </Key>
        </Legend>
        <DemoNote>
          Readable means the mutual information between the radiation and a reference qubit that keeps the diary’s partner, as a fraction of its maximum, 2 bits. The scrambling is a
          random unitary from a seeded generator; each “New scrambling” draws another.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
