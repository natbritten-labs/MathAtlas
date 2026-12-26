'use client';

import React, { useMemo, useRef, useState } from 'react';
import { burn, grow, newForest, treesIn } from '@/lib/cellular-automata/media';
import { mulberry } from '@/lib/cellular-automata/random';
import { CellBoard, Chart, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, Key, LabeledSlider, Legend, OptionGroup, PlayButtons, Stats, Swatch, count, rgb, share, useSimLoop, useStill, useTick, type Rgb } from '../shared/Kit';

const [W, H] = [150, 100];
const COLOURS: Rgb[] = [[30, 22, 20], rgb('#15803d'), rgb('#fde047'), rgb('#7c2d12')];
const SMALL = [0, 50, 300];

export function ForestFires() {
  const [exp, setExp] = useState(8);
  const [small, setSmall] = useState(0);
  const [round, setRound] = useState(0);
  const [fast, setFast] = useState(false);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const tag = [exp, small, round].join();
  const make = () => {
    const forest = newForest(W, H, 0.38, round + 1);
    const random = mulberry(round + 5);
    // Let the forest forget its random start.
    const sizes: number[] = [];
    let [strikes, stopped] = [0, 0];
    for (let k = 0; k < 140000; k += 2 ** exp) {
      const count = k >= 40000;
      if (count) strikes++;
      grow(forest, 2 ** exp, random);
      const i = Math.floor(random() * W * H);
      if (forest.cells[i] === 1) {
        const c = forest.cells.slice();
        const size = burn(forest, i).reduce((n, r) => n + r.length, 0);
        if (size < small) {
          forest.cells.set(c);
          if (count) stopped++;
        } else if (count) sizes.push(size);
      }
    }
    return { tag, forest, random, show: forest.cells.slice(), rounds: [] as number[][], at: 0, sizes, strikes, stopped, wait: 0 };
  };
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.tag !== tag) held.current = make();
  const r = held.current;
  const strike = (i: number, byHand = false) => {
    if (!byHand) r.strikes++;
    if (r.forest.cells[i] !== 1) return;
    const c = r.forest.cells.slice();
    const rounds = burn(r.forest, i);
    const size = rounds.reduce((n, q) => n + q.length, 0);
    if (!byHand && size < small) {
      r.forest.cells.set(c);
      r.stopped++;
      return;
    }
    if (!byHand) r.sizes.push(size);
    r.rounds = rounds;
    r.at = 0;
  };
  useSimLoop(
    () => {
      if (fast) {
        const until = performance.now() + 9;
        while (performance.now() < until) {
          grow(r.forest, 2 ** exp, r.random);
          strike(Math.floor(r.random() * W * H));
        }
        r.rounds = [];
        r.show.set(r.forest.cells);
      } else if (r.at < r.rounds.length) {
        for (let k = 0; k < 2; k++) {
          if (r.at) for (const i of r.rounds[r.at - 1]) r.show[i] = 3;
          if (r.at < r.rounds.length) for (const i of r.rounds[r.at]) r.show[i] = 2;
          r.at++;
          if (r.at > r.rounds.length) break;
        }
        if (r.at >= r.rounds.length) {
          for (const i of r.rounds[r.rounds.length - 1]) r.show[i] = 3;
          r.wait = 12;
        }
      } else if (r.wait > 0) r.wait--;
      else {
        r.rounds = [];
        for (let k = 0; k < 6 && !r.rounds.length; k++) {
          grow(r.forest, 2 ** exp, r.random);
          const before = r.forest.cells.slice();
          strike(Math.floor(r.random() * W * H));
          r.show.set(before);
        }
      }
      redraw();
    },
    running || r.at < r.rounds.length,
    box,
  );
  const sizes = r.sizes;
  const points = useMemo(() => {
    // Share of fires at least this large.
    const s = [...sizes].sort((a, b) => a - b);
    const out: [number, number][] = [];
    for (let k = 0; k < s.length; k += Math.max(1, Math.floor(s.length / 200))) out.push([s[k], (s.length - k) / s.length]);
    return out;
  }, [sizes.length, tag]); // eslint-disable-line react-hooks/exhaustive-deps
  const burnt = sizes.reduce((a, b) => a + b, 0);
  const big = sizes.reduce((a, b) => Math.max(a, b), 0);
  return (
    <DemoFrame>
      <CellBoard width={W} height={H} read={() => r.show} colours={COLOURS} redraw={[tick, tag].join()} label="A forest seen from above. Tap a tree to light it." boxRef={box} onPaint={(x, y, start) => {
        if (!start) return;
        r.show.set(r.forest.cells);
        strike(y * W + x, true);
        redraw();
      }} />
      <Chart label="Share of fires at least as large as a given size" redraw={[tick, tag].join()} logX logY x={[1, 2e4]} y={[1e-3, 1.2]} height={210} xName="trees burnt in one fire" yName="share of fires at least this large" series={[{ points, colour: INK.live, width: 2.5 }]} />
      <DemoControls>
        <Legend>
          <Swatch colour="#15803d">tree</Swatch>
          <Swatch colour="#fde047">burning</Swatch>
          <Swatch colour="#7c2d12">just burnt</Swatch>
          <Swatch colour="#1e1614">bare ground</Swatch>
          <Key colour={INK.live}>fires so far</Key>
        </Legend>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setRound(round + 1)} resetLabel="Fresh forest" />
        <OptionGroup aria-label="Pace" value={fast ? 'fast' : 'slow'} onValueChange={(v) => { setFast(v === 'fast'); if (v === 'fast') setRunning(true); }} options={[{ value: 'slow', label: 'Watch the fires' }, { value: 'fast', label: 'Just count them' }]} />
        <LabeledSlider label="Seeds that fall between two strokes of lightning" min={4} max={11} value={exp} displayValue={count(2 ** exp)} onValueChange={setExp} />
        <OptionGroup aria-label="Fire brigade" value={small} onValueChange={setSmall} options={SMALL.map((s) => ({ value: s, label: s ? `Put out fires under ${s} trees` : 'Let all fires burn' }))} />
        <Stats>
          <DemoStat value={share(treesIn(r.forest) / (W * H))} label="of the ground has trees" />
          <DemoStat value={count(sizes.length)} label="fires" />
          <DemoStat value={sizes.length ? count(Math.round(burnt / sizes.length)) : '–'} label="trees in a fire, on average" />
          <DemoStat value={r.strikes ? count(Math.round(burnt / r.strikes)) : '–'} label="trees lost per stroke" />
        </Stats>
        <DemoCallout>
          {r.strikes < 1000
            ? 'Choose “Just count them” to collect a few thousand fires.'
            : small
              ? `The brigade has stopped ${count(r.stopped)} small fires. Compare the trees lost per stroke with and without it: the loss stays much the same, because the trees that were saved burn in the next large fire.`
              : big > 0.6 * W * H
                ? `Lightning is so rare that the trees close up between strokes. On a board this small one fire then takes nearly everything, up to ${count(big)} trees, and the forest starts again from bare ground.`
                : `Fires of all sizes, from one tree to ${count(big)}. The forest is never planned, yet it stays near the same density: growth joins the stands of trees together and fire breaks them up.`}
        </DemoCallout>
        <DemoNote>After Barbara Drossel and Franz Schwabl, 1992. Fire spreads to the four neighbours and always burns the whole stand. Real fires also depend on wind, weather, slope and the kind of forest, so this says little about how to manage one.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
