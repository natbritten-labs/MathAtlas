'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { BERTRAND_ANSWERS, randomChord, type ChordMethod } from '@/lib/probability/paradoxes';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * Bertrand's paradox (1889). Draw a random chord of a circle: what is the chance it is longer than
 * the side of the inscribed equilateral triangle? Three reasonable meanings of "random chord"
 * give three different answers, 1/3, 1/2 and 1/4. Each is simulated here.
 */

const DRAWN = 250;
const COUNT = 20_000;
const SIDE = Math.sqrt(3);

const METHODS: { value: ChordMethod; label: string; how: string }[] = [
  { value: 'endpoints', label: 'Two random points', how: 'two independent points on the circle, joined' },
  { value: 'radius', label: 'Random radius', how: 'a random radius, with the chord crossing it at right angles at a uniform point' },
  { value: 'midpoint', label: 'Random midpoint', how: 'a uniform point inside the disc as the chord’s midpoint' },
];

export function BertrandDemo() {
  const [method, setMethod] = useState<ChordMethod>('endpoints');
  const [seed, setSeed] = useState(1);
  const chords = useMemo(() => {
    const rng = mulberry32(seed * 1889 + method.length);
    return Array.from({ length: COUNT }, () => randomChord(rng, method));
  }, [seed, method]);
  const long = chords.filter((c) => c.length > SIDE).length / COUNT;
  const m = METHODS.find((x) => x.value === method)!;

  const callout = `Choosing a chord by ${m.how}: ${pct(long, 1)} of ${int(COUNT)} chords are longer than the triangle's side, and the exact answer for this method is ${pct(BERTRAND_ANSWERS[method], 1)}. The three methods give 1/3, 1/2 and 1/4. None is wrong; "a random chord" does not say which distribution is meant, and the answer depends on it.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <PixelSvg height={(w) => Math.min(300, w * 0.75)} label={`${DRAWN} random chords of a circle, coloured by whether they are longer than the side of the inscribed triangle.`}>
          {(w, h) => {
            const r = Math.min(w, h) / 2 - 8;
            const cx = w / 2;
            const cy = h / 2;
            const tri = [0, 1, 2].map((k) => [cx + r * Math.sin((2 * Math.PI * k) / 3), cy - r * Math.cos((2 * Math.PI * k) / 3)]);
            return (
              <>
                {chords.slice(0, DRAWN).map((c, i) => (
                  <line key={i} x1={cx + c.x1 * r} y1={cy - c.y1 * r} x2={cx + c.x2 * r} y2={cy - c.y2 * r} stroke={c.length > SIDE ? INK.sim : INK.alt} strokeWidth={0.9} strokeOpacity={0.55} />
                ))}
                <circle cx={cx} cy={cy} r={r} fill="none" stroke={INK.text} strokeWidth={1.5} />
                <polygon points={tri.map((p) => p.join(',')).join(' ')} fill="none" stroke={INK.exact} strokeWidth={1.8} />
              </>
            );
          }}
        </PixelSvg>
        <Legend
          items={[
            { colour: INK.sim, label: 'longer than the side' },
            { colour: INK.alt, label: 'shorter' },
            { colour: INK.exact, label: 'inscribed triangle' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup aria-label="How to choose a chord" options={METHODS.map((x) => ({ value: x.value, label: x.label }))} value={method} onValueChange={setMethod} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New chords</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(long, 1)} label="simulated, longer" />
          <DemoStat value={pct(BERTRAND_ANSWERS[method], 1)} label="exact, this method" tone="cyan" />
          <DemoStat value="⅓ ½ ¼" label="the three methods" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          A chord is longer than the side √3 exactly when its midpoint is within ½ of the centre. That makes the three answers easy: the chance of the midpoint landing
          in that inner circle under each method.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
