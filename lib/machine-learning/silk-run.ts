/**
 * A whole training run of the network in silk.ts, kept step by step, so that it can be shown at a
 * pace the eye can follow: the steps are worked out a little ahead of the picture, and the picture
 * then goes through every one of them.
 */

import {
  copyNet, examples, LAYERS, rightBeads, SHEET, silkFrame, startTraining, trainStep,
  type Bead, type PatternName, type Training,
} from './silk';
import { createAdam, forward, type Mlp } from './mlp';

/** Patterns and starting weights that have been tried: all of them are learnt (see the test) */
export const TRIED: [PatternName, number][] = [
  ['spirals', 22], ['petals', 24], ['halves', 4], ['spirals', 8], ['rings', 29], ['petals', 25],
  ['spirals', 30], ['halves', 15], ['petals', 15], ['spirals', 9], ['rings', 17], ['petals', 21],
];
export const BEADS = 760;

/** The colours count as told apart after this many steps in a row with every bead right */
export const STEADY = 300;
/** Give up after this many steps, and say so */
export const LONGEST = 2400;

export interface Run {
  beads: readonly Bead[];
  training: Training;
  /** The weights before the first step, after it, and so on */
  nets: Mlp[];
  /** How many beads were on the right side of the pane at each of them */
  right: number[];
  /** How far the beads had moved by then, on average, all steps together */
  travel: number[];
  state: 'training' | 'learnt' | 'stuck';
  /** From this step on every bead was on the right side */
  learntAt: number;
}

const places = (net: Mlp, X: number[][]) => {
  const every = Math.max(1, Math.floor(X.length / 40));
  return X.filter((_, i) => i % every === 0).map((x) => forward(net, x)[LAYERS]);
};

/** Begin from random weights, or go on from weights that have learnt something already */
export function createRun(beads: readonly Bead[], from: number | Mlp): Run {
  const training = typeof from === 'number'
    ? startTraining(beads, from)
    : { net: copyNet(from), adam: createAdam(from), ...examples(beads) };
  return { beads, training, nets: [copyNet(training.net)], right: [rightBeads(silkFrame(training.net), beads)], travel: [0], state: 'training', learntAt: Infinity };
}

export function advance(run: Run): void {
  if (run.state !== 'training') return;
  const { training, nets, right, travel } = run;
  const before = places(training.net, training.X);
  trainStep(training);
  const after = places(training.net, training.X);
  const moved = Math.sqrt(after.reduce((s, p, i) => s + (p[0] - before[i][0]) ** 2 + (p[1] - before[i][1]) ** 2 + (p[2] - before[i][2]) ** 2, 0) / after.length);
  nets.push(copyNet(training.net));
  travel.push(travel[travel.length - 1] + moved);
  right.push(rightBeads(silkFrame(training.net), run.beads));
  const step = nets.length - 1;
  if (right[step] < run.beads.length) run.learntAt = Infinity;
  else if (run.learntAt === Infinity) run.learntAt = step;
  if (step - run.learntAt >= STEADY) run.state = 'learnt';
  else if (step >= LONGEST) run.state = run.learntAt < Infinity ? 'learnt' : 'stuck';
}

/**
 * The step to show after a share of the time, from 0 to 1. The silk moves at an even pace, however
 * unevenly the steps move it, and slows down for the moment the last bead comes to the right side.
 */
export function stepAt({ travel, learntAt }: Run, share: number): number {
  const last = travel.length - 1;
  const turn = Math.min(learntAt, last);
  const first = turn < last ? 0.8 : 1; // the share of the time for the steps up to the turning point
  const t = Math.min(1, Math.max(0, share)) / first;
  const goal = t < 1
    ? travel[turn] * t * (0.5 + 0.5 * t * (3 - 2 * t))
    : travel[turn] + (travel[last] - travel[turn]) * (1 - (1 - (t - 1) / (1 / first - 1 || 1)) ** 2);
  let [a, b] = [0, last];
  while (b - a > 1) { const m = (a + b) >> 1; if (travel[m] <= goal) a = m; else b = m; }
  return a === b ? a : Math.min(last, a + (goal - travel[a]) / Math.max(1e-12, travel[b] - travel[a]));
}

/** What the network says about a point of the sheet: 0 gold, 1 blue */
export function answer(net: Mlp, u: number, v: number): 0 | 1 {
  const out = forward(net, [u, v])[LAYERS + 1];
  return out[1] > out[0] ? 1 : 0;
}

/** Unpick the beads of the other colour near a place, and sew on a small round of new ones, kept on the sheet */
export function sewOn(beads: readonly Bead[], u: number, v: number, label: 0 | 1): Bead[] {
  const keep = (x: number) => Math.max(-SHEET * 0.95, Math.min(SHEET * 0.95, x));
  const ring = Array.from({ length: 6 }, (_, k) => [0.12 * Math.cos((k * Math.PI) / 3), 0.12 * Math.sin((k * Math.PI) / 3)]);
  return [
    ...beads.filter((b) => b.label === label || Math.hypot(b.u - u, b.v - v) > 0.3),
    ...[[0, 0], ...ring].map(([a, b]) => ({ u: keep(u + a), v: keep(v + b), label })),
  ];
}
