'use client';

import { useMemo, useState } from 'react';
import { advance, findLaw, newRun, readEquation, RING, TERMS } from '@/lib/pdes/equation';
import { makeRng } from '@/lib/mechanics/numerics';
import { SWING } from '../shared/colours';
import { CurvePad, sample } from '../shared/CurvePad';
import { Callout, clamp, DemoControls, DemoFrame, DemoNote, fmt, INK, Key, label, LabeledSlider, Legend, OptionGroup, Pair, paintGrid, Panel, Row, Scale, Stage, ToggleButton } from '../shared/kit';
import { withMath } from '@/components/shared/MathText';

const N = 160;
const FRAMES = 40;
const LAWS = [
  { id: 'a', source: '0.4uxx', dt: 0.05, amounts: [0, 0, 0.4, 0, 0], name: 'heat' },
  { id: 'b', source: '0.1uxx - u ux', dt: 0.08, amounts: [0, 0, 0.1, 0, -1], name: 'Burgers’ equation, a caricature of a fluid' },
  { id: 'c', source: '-0.7ux - 0.15u', dt: 0.12, amounts: [-0.15, -0.7, 0, 0, 0], name: 'something carried along while it fades' },
  { id: 'd', source: '-uxxx - 6u ux', dt: 0.02, amounts: [0, 0, 0, -1, -6], name: 'the Korteweg–de Vries equation of shallow water' },
];
const START = sample((x) => Math.exp(-(((x - 0.36) / 0.08) ** 2)) + 0.5 * Math.exp(-(((x - 0.7) / 0.06) ** 2)), N);
const write = (a: readonly number[]) => {
  const parts = a.map((v, i) => (v ? `${v < 0 ? '− ' : '+ '}${fmt(Math.abs(v), 2)} ${TERMS[i]}` : '')).filter(Boolean);
  return `u_t = ${parts.length ? parts.join(' ').replace(/^\+ /, '').replace(/^− /, '−') : '0'}`;
};
/** A film of something moving, and a computer that reads the law out of it. */
export function FindTheLawDemo() {
  const [start, setStart] = useState(START);
  const [law, setLaw] = useState('b');
  const [noise, setNoise] = useState(0);
  const [reveal, setReveal] = useState(false);
  const chosen = LAWS.find((l) => l.id === law)!;
  const { film, found } = useMemo(() => {
    const e = readEquation(chosen.source, 1).value!;
    // Rough strokes are softened a little, as no camera sees infinitely sharp edges.
    let u = Float64Array.from(start);
    for (let k = 0; k < 14; k++) u = u.map((v, i) => 0.5 * v + 0.25 * (u[(i + 1) % N] + u[(i + N - 1) % N]));
    const run = newRun(u);
    const frames: Float64Array[] = [];
    for (let k = 0; k < FRAMES; k++) {
      frames.push(run.u);
      advance(e, run, chosen.dt, 260);
    }
    const rng = makeRng(7);
    const seen = noise ? frames.map((f) => f.map((v) => v + noise * 1e-4 * Math.sqrt(-2 * Math.log(1 - rng.uniform())) * Math.cos(2 * Math.PI * rng.uniform()))) : frames;
    const moving = Math.max(...u) - Math.min(...u) > 0.05;
    return { film: seen, found: moving && !run.gone ? findLaw(seen, chosen.dt, RING / N) : null };
  }, [start, chosen, noise]);
  const right = found && found.amounts.every((v, i) => Math.abs(v - chosen.amounts[i]) < 0.12 * Math.max(0.5, Math.abs(chosen.amounts[i])));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="First frame: draw it">
          <CurvePad label="The first frame of the film" values={start} onChange={(v) => { setStart(v); setReveal(false); }} axes={{ x: [0, 1], y: [-0.3, 1.3], yTicks: [0, 1], yName: 'u', left: 26, bottom: 16 }} height={(w) => clamp(w * 0.62, 200, 300)} />
        </Panel>
        <Panel title="The film: place across, time downwards">
          <Stage
            label="Every frame of the film stacked from top to bottom"
            height={(w) => clamp(w * 0.62, 200, 300)}
            draw={(ctx, w, h) => {
              paintGrid(ctx, N, FRAMES, (_, x, y) => 0.5 + 0.42 * film[y][x], SWING, { x: 0, y: 0, w, h });
              label(ctx, 'start', 8, 12, INK.text);
              label(ctx, `time ${fmt(FRAMES * chosen.dt, 1)}`, 8, h - 10, INK.text);
            }}
          />
        </Panel>
      </Pair>
      <div className="space-y-1 border-t bg-[#0a0a1a] px-4 py-5 text-center text-white" aria-live="polite">
        <p className="text-xs text-white/60">Read out of the film, with no other knowledge:</p>
        <p className="font-serif text-xl sm:text-2xl">{withMath(found ? write(found.amounts) : 'nothing moves in this film')}</p>
        {reveal && <p className="font-serif text-base text-amber-300">{withMath(`truth: ${write(chosen.amounts)}`)}</p>}
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>first frame</Key>
          <Scale colours={SWING} from="below 0" to="above 0" />
        </Legend>
        <Row>
          <OptionGroup aria-label="Hidden law" options={LAWS.map((l, i) => ({ value: l.id, label: `Film ${i + 1}` }))} value={law} onValueChange={(v) => { setLaw(v); setReveal(false); }} />
          <ToggleButton aria-label="Show the hidden law" pressed={reveal} onPressedChange={setReveal}>Show the hidden law</ToggleButton>
        </Row>
        <LabeledSlider label="Noise in the film" value={noise} min={0} max={20} step={1} displayValue={`${fmt(noise * 0.01, 2)}%`} onValueChange={setNoise} />
        <Callout>
          {!found
            ? 'Without change there is nothing to learn from. Draw a hump.'
            : right
              ? `The law has been found: ${chosen.name}. Any start will do, as long as something happens in it, because every frame obeys the same rule at every point.`
              : noise > 0
                ? 'The noise has won. The rule is about slopes and bends, and to measure a bend one subtracts numbers that are almost equal, so a little noise in the heights becomes a lot of noise in the bends.'
                : 'This film does not pin the law down. Its shapes are too rough for the camera, or too alike to tell one term from another. Try a smooth hump or two.'}
        </Callout>
        <DemoNote>For every point of every frame, the change u<sub>t</sub> is compared with five candidates: u, u<sub>x</sub>, u<sub>xx</sub>, u<sub>xxx</sub> and u u<sub>x</sub>. Least squares finds the mixture, and candidates that explain less than a few per cent are dropped. The idea is that of Rudy, Brunton, Proctor and Kutz (2017).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
