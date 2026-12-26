'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { BRAID_LIMIT, braidFacts, carryLine, lineLength, parseBraid, rodsAt, ROD_X, SWAP_STEPS, swapStep, type Place, type Swap } from '@/lib/chaos/mixing';
import { Callout, chart, clamp, disc, fmt, INK, Key, Legend, Pair, Panel, PlayButtons, polyline, Stage, TextField, useRunning, useSimLoop } from '../shared/kit';

const MOST = 9000;
const SHOWN = 12;
const COLOURS = [INK.two, INK.calm, INK.limit];
const PRESETS = [['Lr', 'Like braided hair'], ['LR', 'Round and round'], ['LL', 'One pair only'], ['LLrr', 'Doubled']] as const;
interface Dish { line: Place[]; k: number; full: boolean; lengths: [number, number][]; order: number[]; rods: Place[] }
const start = (): Dish => {
  const line: Place[] = Array.from({ length: 31 }, (_, i) => [-0.25, -0.35 + (0.7 * i) / 30]);
  return { line, k: 0, full: false, lengths: [[0, lineLength(line)]], order: [0, 1, 2], rods: ROD_X.map((x): Place => [x, 0]) };
};
function advance(d: Dish, word: readonly Swap[], n: number) {
  for (let i = 0; i < n && !d.full; i++) {
    const move = word[Math.floor(d.k / SWAP_STEPS) % word.length];
    const j = d.k % SWAP_STEPS;
    const r = carryLine(d.line, (p) => swapStep(p, move, j), 0.02, MOST);
    if (r.full) {
      d.full = true;
      break;
    }
    d.line = r.line;
    d.k++;
    // Which rod stands where: the swap moves two neighbours, the third stays.
    const pair = move.toLowerCase() === 'l' ? [0, 1, 2] : [1, 2, 0];
    const at = rodsAt(move, (j + 1) / SWAP_STEPS);
    pair.forEach((slot, q) => (d.rods[d.order[slot]] = at[q]));
    if (j === SWAP_STEPS - 1) [d.order[pair[0]], d.order[pair[1]]] = [d.order[pair[1]], d.order[pair[0]]];
    if (d.k % 6 === 0) d.lengths.push([d.k / SWAP_STEPS, lineLength(d.line)]);
  }
}
/** Three rods weave a braid. The braid alone decides whether the fluid must be stretched. */
export function BraidRodsDemo() {
  const [text, setText] = useState('Lr');
  const parsed = parseBraid(text);
  const problem = 'problem' in parsed ? parsed.problem : null;
  const last = useRef<Swap[]>(['L', 'r']);
  if (!('problem' in parsed)) last.current = parsed;
  const word = last.current;
  const facts = braidFacts(word);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const dish = useRef<Dish | null>(null);
  if (!dish.current) {
    dish.current = start();
    advance(dish.current, word, 6 * SWAP_STEPS);
  }
  useSimLoop(() => {
    advance(dish.current!, word, 1);
    tick((v) => v + 1);
  }, running && !dish.current.full && dish.current.k < 24 * SWAP_STEPS, box);
  const d = dish.current;
  const again = (t = text) => {
    setText(t);
    dish.current = start();
    setRunning(true);
    tick((v) => v + 1);
  };
  const swaps = d.k / SWAP_STEPS;
  const from = Math.max(0, Math.floor(swaps) - SHOWN + 1);
  const long = d.lengths[d.lengths.length - 1][1];
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Three rods in a dish, and a line of dye">
            <Stage
              label="Three rods moving round each other, and a stretched line of dye"
              height={(w) => Math.min(w, 420)}
              draw={(ctx, w, h) => {
                const r = Math.min(w, h) / 2 - 8;
                const P = ([x, y]: Place): [number, number] => [w / 2 + r * x, h / 2 - r * y];
                ctx.strokeStyle = INK.axis;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(w / 2, h / 2, r, 0, 2 * Math.PI);
                ctx.stroke();
                polyline(ctx, d.line.map(P), INK.one, 1.3);
                d.rods.forEach((p, i) => {
                  disc(ctx, ...P(p), 10, INK.background);
                  disc(ctx, ...P(p), 8, COLOURS[i]);
                });
              }}
            />
          </Panel>
          <Panel title="The braid: how the rods passed each other, time downwards">
            <Stage
              label="Braid drawn by the three rods over time"
              height={(w) => clamp(w * 0.9, 250, 420)}
              draw={(ctx, w, h) => {
                const X = (slot: number) => w / 2 + (slot - 1) * Math.min(90, w * 0.24);
                const Y = (k: number) => 14 + ((k - from) / SHOWN) * (h - 28);
                let order = [0, 1, 2];
                for (let k = 0; k < Math.min(swaps, from + SHOWN); k++) {
                  const m = word[k % word.length];
                  const [a, b] = m.toLowerCase() === 'l' ? [0, 1] : [1, 2];
                  const next = order.slice();
                  [next[a], next[b]] = [next[b], next[a]];
                  if (k >= from) {
                    const s = Math.min(1, swaps - k);
                    const strand = (i: number, f: number, t: number) => Array.from({ length: 21 }, (_, q): [number, number] => { const u = (q / 20) * s; return [X(f) + (X(t) - X(f)) * (3 * u * u - 2 * u ** 3), Y(k + u)]; });
                    const over = m === 'L' || m === 'R' ? order[a] : order[b];
                    [0, 1, 2].sort((p, q) => Number(p === over) - Number(q === over)).forEach((i) => {
                      const pts = strand(i, order.indexOf(i), next.indexOf(i));
                      polyline(ctx, pts, INK.background, 11);
                      polyline(ctx, pts, COLOURS[i], 5);
                    });
                  }
                  order = next;
                }
              }}
            />
          </Panel>
        </Pair>
        <Panel title="Length of the line of dye">
          <Stage
            label="Length of the line over time on a logarithmic scale, with the least growth that the braid forces"
            height={(w) => clamp(w * 0.28, 180, 230)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 24], y: [0.05, 1000], logY: true, xTicks: [0, 6, 12, 18, 24], yTicks: [0.1, 1, 10, 100, 1000], yText: (v) => String(v), xName: 'swaps', yName: 'length, in dish radii', left: 40 });
              if (facts.kind === 'stretches') c.curve(Array.from({ length: 25 }, (_, i): [number, number] => [i, 0.25 * facts.growth ** (i / word.length)]), INK.theory, 1.6, [6, 4]);
              c.curve(d.lengths, INK.one, 2.6);
            }}
          />
        </Panel>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>dye</Key>
          {facts.kind === 'stretches' ? <Key colour={INK.theory} dashed>slope that the braid forces</Key> : null}
        </Legend>
        <TextField label={`Your braid: L or l swaps the first two places, R or r the last two (up to ${BRAID_LIMIT})`} value={text} onChange={(t) => again(t)} problem={problem ? `${problem} Still running ${word.join('')}.` : null} max={BRAID_LIMIT + 4} mono />
        <OptionGroup
          aria-label="Ready-made braid"
          value={PRESETS.some(([w]) => w === text) ? text : 'own'}
          onValueChange={(w) => { if (w !== 'own') again(w); }}
          options={[...PRESETS.map(([w, name]) => ({ value: w as string, label: `${name}: ${w}` })), { value: 'own', label: 'Your own', disabled: true }]}
        />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => { advance(d, word, 2 * SWAP_STEPS); tick((v) => v + 1); }} disabled={d.full || d.k >= 24 * SWAP_STEPS}>Two more swaps</ActionButton>
          <ActionButton onClick={() => again()}>Start again</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={facts.kind === 'stretches' ? `× ${fmt(facts.growth, 3)}` : 'none'} label={`growth forced by each round of ${word.length} ${word.length === 1 ? 'swap' : 'swaps'}`} />
          <DemoStat value={fmt(long, long < 10 ? 1 : 0)} label={`length after ${fmt(swaps, 0)} swaps`} />
        </div>
        <Callout>
          {facts.kind === 'stretches'
            ? `Whatever the fluid is, this braid stretches it. Syrup, honey or paint, slow or fast: some lines must grow at least ${fmt(facts.growth, 3)} times as long with every round, only because of the order in which the rods pass each other.${d.full ? ' The line has become too long to be followed here.' : ''}`
            : facts.kind === 'returns'
              ? 'After some rounds the rods have done no more than turn together, as if the whole dish had been turned. The braid forces no growth. The line may still get longer in this fluid, but nothing makes it do so for ever.'
              : 'Here only one pair winds round and round. Lines grow in step with the time, not by a factor each round.'}
        </Callout>
        <DemoNote>After Philip Boyland, Hassan Aref and Mark Stremler (2000). The forced growth comes from multiplying a small table of whole numbers for each swap. Capital and small letters turn opposite ways.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
