'use client';

import { useRef, useState } from 'react';
import { chance, HUNT, huntLaw, huntRest, type Herd } from '@/lib/diff-equations/flows';
import { step2 } from '@/lib/diff-equations/plane';
import { lottery } from '@/lib/diff-equations/solve';
import { Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Stage, Stats, useRunning, useSimLoop, type Points } from '../shared/kit';

const FIELDS = 48;
const SPAN = 60;
const SIZES = [10, 20, 40, 80, 160, 320];
interface World {
  herds: Herd[];
  t: number;
  x: number;
  y: number;
  log: [number, number, number, number, number][];
  random: () => number;
  /** When each field lost its foxes or rabbits. */
  lost: number[];
}
/** Extinction is settled once either kind is gone. */
const perDot = (unit: number) => Math.max(2, unit / 5);
const gone = (h: Herd) => !h.rabbits || !h.foxes;
const fresh = (unit: number, seed: number): World => {
  const [x, y] = [huntRest(HUNT)[0] * 1.5, huntRest(HUNT)[1]];
  const w: World = { herds: Array.from({ length: FIELDS }, () => ({ rabbits: Math.round(x * unit), foxes: Math.round(y * unit), time: 0 })), t: 0, x, y, log: [[0, x, y, x, y]], random: lottery(seed), lost: [] };
  // Large fields cost more to follow, so they start with a shorter past.
  while (w.t < Math.min(14, 280 / unit)) advance(w, unit, 0.05);
  return w;
};
function advance(w: World, unit: number, dt: number) {
  w.t += dt;
  for (const h of w.herds) {
    if (gone(h)) continue;
    chance(h, HUNT, unit, w.t, w.random, 3000);
    // A field whose rabbits multiply without foxes has told its story.
    if (gone(h)) w.lost.push(w.t);
  }
  for (let i = 0; i < 10; i++) [w.x, w.y] = step2(huntLaw(HUNT), w.x, w.y, dt / 10);
  const a = w.herds[0];
  w.log.push([w.t, w.x, w.y, a.rabbits / unit, a.foxes / unit]);
}
/** The same law with single animals and chance, on many fields at once. */
export function IndividualsDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(1);
  const [seed, setSeed] = useState(3);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const unit = SIZES[size];
  const world = useRef<{ key: string; w: World } | null>(null);
  const key = `${unit}|${seed}`;
  if (world.current?.key !== key) world.current = { key, w: fresh(unit, seed) };
  const w = world.current.w;
  const over = w.t >= SPAN;
  useSimLoop((dt) => {
    advance(w, unit, Math.min(0.06, dt * 2.4));
    tick((v) => (v + 1) % 1e6);
  }, running && !over, box);
  const lost = w.herds.filter(gone).length;
  const top = 12;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={`${FIELDS} fields, all started alike. One dot for every ${perDot(unit)} animals`}>
            <Stage
              label={`${FIELDS} fields, ${lost} of which have lost one of the two kinds`}
              height={(cw) => clamp(cw * 0.78, 270, 340)}
              draw={(ctx, cw, h) => {
                const cols = cw > 420 ? 8 : 6;
                const rows = FIELDS / cols;
                const [fw, fh] = [cw / cols, h / rows];
                const place = lottery(11);
                w.herds.forEach((g, i) => {
                  const [x, y] = [(i % cols) * fw, Math.floor(i / cols) * fh];
                  const dead = gone(g);
                  ctx.fillStyle = dead ? 'rgba(251, 113, 133, 0.2)' : 'rgba(74, 222, 128, 0.10)';
                  ctx.fillRect(x + 1.5, y + 1.5, fw - 3, fh - 3);
                  const per = perDot(unit);
                  const [r, f] = [Math.min(60, Math.ceil(g.rabbits / per)), Math.min(60, Math.ceil(g.foxes / per))];
                  for (let k = 0; k < r; k++) disc(ctx, x + 5 + place() * (fw - 10), y + 5 + place() * (fh - 10), 1.5, INK.start);
                  for (let k = 0; k < f; k++) disc(ctx, x + 5 + place() * (fw - 10), y + 5 + place() * (fh - 10), 1.7, INK.other);
                  if (i === 0) {
                    ctx.strokeStyle = INK.exact;
                    ctx.lineWidth = 1.5;
                    ctx.strokeRect(x + 1.5, y + 1.5, fw - 3, fh - 3);
                  }
                });
              }}
            />
          </Panel>
          <Panel title="The outlined field, and what the equation says">
            <Stage
              label="Rabbits and foxes of one field through time against the equation"
              height={(cw) => clamp(cw * 0.78, 270, 340)}
              draw={(ctx, cw, h) => {
                const c = chart(ctx, cw, h, { x: [0, SPAN], y: [0, top], xTicks: [0, 20, 40, 60], yTicks: [0, 3, 6, 9, 12], yText: (v) => fmt(v * unit, 0), xName: 'time', yName: 'animals on the field', left: 42, bottom: 36 });
                const pick = (k: 1 | 2 | 3 | 4) => w.log.map((l) => [l[0], Math.min(l[k], 3 * top)]) as Points;
                c.curve(pick(1), 'rgba(251, 191, 36, 0.75)', 1.5, [5, 5]);
                c.curve(pick(2), 'rgba(192, 132, 252, 0.75)', 1.5, [5, 5]);
                c.curve(pick(3), INK.start, 2.2);
                c.curve(pick(4), INK.other, 2.2);
              }}
            />
          </Panel>
        </Pair>
        <Stage
          label="Share of the fields that still have both kinds"
          height={() => 120}
          draw={(ctx, cw, h) => {
            const c = chart(ctx, cw, h, { x: [0, SPAN], y: [0, 1.05], xTicks: [0, 20, 40, 60], yTicks: [0, 0.5, 1], yText: (v) => `${100 * v}%`, yName: 'fields with both kinds', left: 42, bottom: 26 });
            const pts: [number, number][] = [[0, 1]];
            w.lost.forEach((t, i) => pts.push([t, 1 - i / FIELDS], [t, 1 - (i + 1) / FIELDS]));
            pts.push([w.t, 1 - lost / FIELDS]);
            c.curve(pts, INK.good, 2.6);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>rabbits</Key>
          <Key colour={INK.other}>foxes</Key>
          <Key colour={INK.wall} dashed>by the equation</Key>
          <Key colour={INK.warn} dot>one kind has died out</Key>
        </Legend>
        <LabeledSlider label="Size of each field" value={size} min={0} max={SIZES.length - 1} step={1} displayValue={`about ${5 * unit} animals`} onValueChange={setSize} />
        <PlayButtons running={running && !over} onToggle={() => { if (over) setSeed(seed + 1); setRunning(over || !running); }} onReset={() => setSeed(seed + 1)} resetLabel="Other luck" />
        <Stats>
          <DemoStat value={`${lost} of ${FIELDS}`} label="fields where one kind has died out" />
          <DemoStat value={fmt(w.t, 0)} label={`time, of ${SPAN}`} />
        </Stats>
        <Callout>
          {lost === FIELDS
            ? `All ${FIELDS} fields have lost one of the two kinds. The equation goes round for ever. It cannot do anything else, because it knows no last fox.`
            : lost > 0
              ? `${lost} of ${FIELDS} fields have lost one kind so far, although all began alike and follow the same rates. On the way down each loop passes through small numbers, and there bad luck with a few animals is enough.${unit >= 80 ? ' On large fields it takes longer.' : ' Make the fields larger.'}`
              : `So far every field has kept both kinds. ${unit >= 80 ? 'With so many animals, luck averages out, and the real counts stay close to the equation for a while.' : 'With few animals that can change quickly. Wait a little.'}`}
        </Callout>
        <DemoNote>Each birth, meal and death happens at a random moment, with the same average rates as in the equation (Gillespie’s method, 1977). Loops do not pull paths back, so chance slowly drives every field outwards.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
