'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';
import { show } from '@/lib/functions/format';
import { ageFromShare, atomLifetimes, ISOTOPES } from '@/lib/functions/growth';
import { INK } from '../shared/palette';
import { Curve, Handle, Plot, Polyline } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

const N = 400;
const COLS = 40;
const END = 6;

/** Four hundred atoms, each deciding at random when to go. Together they keep excellent time. */
export function RandomDecay() {
  const [id, setId] = useState<(typeof ISOTOPES)[number]['id']>('c14');
  const [seed, setSeed] = useState(1);
  const [t, setT] = useState(1);
  const [running, setRunning] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isotope = ISOTOPES.find((i) => i.id === id) ?? ISOTOPES[0];
  const lives = useMemo(() => atomLifetimes(N, seed), [seed]);
  const curve = useMemo(() => {
    const gone = [...lives].sort((a, b) => a - b);
    return [[0, N] as const, ...gone.flatMap((g, i) => [[g, N - i] as const, [g, N - i - 1] as const])];
  }, [lives]);
  useLoop(ref, running, (dt) => {
    const next = Math.min(END, t + dt * 0.7);
    setT(next);
    if (next >= END) setRunning(false);
  });
  const left = lives.filter((l) => l > t).length;
  const expected = N * 2 ** -t;
  const spread = Math.sqrt(N * 2 ** -t * (1 - 2 ** -t));
  const clock = `${show(t * isotope.halfLife, 3)} ${isotope.unit}`;
  return (
    <DemoFrame>
      <Stage>
        <div ref={ref}>
          <svg viewBox={`0 0 ${COLS * 10} ${(N / COLS) * 10}`} width="100%" role="img" aria-label={`${left} of ${N} atoms left`} style={{ display: 'block' }}>
            {lives.map((l, i) => (
              <circle key={i} cx={(i % COLS) * 10 + 5} cy={Math.floor(i / COLS) * 10 + 5} r={3.6} fill={l > t ? INK.f : 'none'} stroke={l > t ? 'none' : INK.grid} />
            ))}
          </svg>
        </div>
        <Plot x={[0, END]} y={[0, N * 1.05]} xLabel="half-lives" yLabel="atoms left" label="Atoms left against time in half-lives">
          {(s) => (
            <>
              <Curve f={(u) => N * 2 ** -u} s={s} colour={INK.fit} dash="6 4" width={2} />
              <Polyline points={curve} s={s} colour={INK.f} width={2.2} />
              <line x1={s.x(t)} x2={s.x(t)} y1={s.box.top} y2={s.box.bottom} stroke={INK.input} strokeDasharray="4 4" />
              <Handle
                s={s}
                x={t}
                y={0}
                lock="x"
                step={0.05}
                r={7}
                onMove={(v) => {
                  setRunning(false);
                  setT(v);
                }}
                label="Time on the chart"
              />
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.f, label: 'these atoms' },
            { colour: INK.fit, label: 'halving every half-life', dashed: true },
          ]}
        />
      </Stage>
      <DemoControls>
        <OptionGroup aria-label="Isotope" options={ISOTOPES.map((i) => ({ value: i.id, label: i.name }))} value={id} onValueChange={setId} />
        <LabeledSlider
          label="Time"
          value={t}
          min={0}
          max={END}
          step={0.05}
          displayValue={clock}
          onValueChange={(v) => {
            setRunning(false);
            setT(v);
          }}
          tone="amber"
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (t >= END) setT(0);
              setRunning(!running);
            }}
          >
            {running ? 'Pause' : t >= END ? 'Run again' : 'Run the clock'}
          </ActionButton>
          <ActionButton onClick={() => setSeed(seed + 1)}>Fresh atoms</ActionButton>
        </div>
        <DemoCallout>
          After {clock}, or {show(t, 3)} {Math.abs(t - 1) < 1e-9 ? 'half-life' : 'half-lives'}, {left} of {N} atoms are left. Halving predicts {show(expected, 3)}, give or take about {show(Math.max(spread, 0), 2)}.{' '}
          {left > 0 && left < N
            ? `Told only that ${show((left / N) * 100, 3)}% is left, you would work out an age of ${show(ageFromShare(left / N, isotope.halfLife), 3)} ${isotope.unit}.`
            : left === 0
              ? 'With nothing left, the age can no longer be read.'
              : 'With nothing gone yet, there is nothing to read an age from.'}
        </DemoCallout>
        <DemoNote>
          Half-life of {isotope.name}: {isotope.halfLife} {isotope.unit}. A real sample has so many atoms that the random jitter all but vanishes. Carbon dating also has to correct for how much carbon-14
          the air held at the time.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
