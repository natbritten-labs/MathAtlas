'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Plane, type Pen } from '@/components/ComplexAnalysis/shared/Plane';
import { cx, type Complex } from '@/lib/complex/arithmetic';
import { moranDimension } from '@/lib/fractals/ifs';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { cloudPicture } from '../shared/cloud';
import { DemoCallout, INK, PIECES, count, useSimLoop } from '../shared/kit';

const VIEW = { re: 0, im: 0.02, half: 1.3 };
const ASPECT = 1.2;
const MOST = 60000;

const polygon = (n: number): Complex[] => Array.from({ length: n }, (_, k) => {
  const t = Math.PI / 2 + (2 * Math.PI * k) / n + (n === 4 ? Math.PI / 4 : 0);
  return cx(Math.cos(t), Math.sin(t) - (n === 3 ? 0.2 : 0));
});

const SQUARE = polygon(4);

type Rule = 'any' | 'not-same' | 'not-opposite';

/** Whether corner i lies opposite corner j: the one across, or with an odd number of corners the two across. A triangle has none. */
export const opposite = (i: number, j: number, m: number) => m > 3 && Math.min((i - j + m) % m, (j - i + m) % m) === Math.floor(m / 2);

/** Jump part of the way towards a corner picked at random, again and again. */
function play(corners: readonly Complex[], ratio: number, n: number, rule: Rule, seed: number) {
  const rand = makeRandom(seed);
  const m = corners.length;
  const points = new Float64Array(2 * n);
  const group = new Uint8Array(n);
  let [x, y, last] = [0.13, 0.21, 0];
  // Fifty jumps are thrown away, so that the first dot shown is already very close to the picture.
  for (let k = -50; k < n; k++) {
    let i = Math.min(m - 1, Math.floor(rand() * m));
    if (rule === 'not-same') while (i === last) i = Math.min(m - 1, Math.floor(rand() * m));
    if (rule === 'not-opposite') while (opposite(i, last, m)) i = Math.min(m - 1, Math.floor(rand() * m));
    last = i;
    x += ratio * (corners[i].re - x);
    y += ratio * (corners[i].im - y);
    if (k >= 0) {
      points[2 * k] = x;
      points[2 * k + 1] = y;
      group[k] = i;
    }
  }
  return { points, group };
}

export function ChaosGame() {
  const [corners, setCorners] = useState(() => polygon(3));
  const [ratio, setRatio] = useState(0.5);
  const [n, setN] = useState(400);
  const [seed, setSeed] = useState(1);
  const [rule, setRule] = useState<Rule>('any');
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    setN((v) => Math.min(MOST, Math.ceil(v + dt * (30 + 0.9 * v))));
    if (n >= MOST) setRunning(false);
  }, running, box);

  const game = useMemo(() => play(corners, ratio, n, rule, seed), [corners, ratio, n, rule, seed]);
  const picture = useMemo(() => {
    const [w, h] = [900, Math.round(900 / ASPECT)];
    const unit = w / (2 * VIEW.half);
    return cloudPicture(w, h, game.points, game.group, PIECES, (v) => w / 2 + (v - VIEW.re) * unit, (v) => h / 2 - (v - VIEW.im) * unit, n < 60 ? 8 : n < 3000 ? 4 : n < 20000 ? 2 : 1);
  }, [game, n]);
  const overlay = useCallback((pen: Pen) => {
    pen.line(corners, 'rgba(226, 232, 240, 0.25)', { width: 1, closed: true });
    if (n > 40) return;
    const pts = Array.from({ length: n }, (_, k) => cx(game.points[2 * k], game.points[2 * k + 1]));
    pen.line(pts, 'rgba(226, 232, 240, 0.4)', { width: 1 });
    if (n) pen.dot(pts[n - 1], INK.point, 5);
  }, [corners, game, n]);

  const keep = 1 - ratio;
  const D = moranDimension(corners.map(() => keep));
  // A triangle has no opposite corners, so that rule forbids nothing.
  const free = rule === 'any' || (rule === 'not-opposite' && corners.length === 3);
  const square = corners.length === 4 && corners.every((z, k) => Math.hypot(z.re - SQUARE[k].re, z.im - SQUARE[k].im) < 0.01);
  return (
    <DemoFrame>
      <div ref={box}>
        <Plane
          view={VIEW}
          backdrop={picture}
          overlay={overlay}
          aspect={ASPECT}
          axes={false}
          label="Points of the chaos game"
          handles={corners.map((z, i) => ({ id: `corner${i}`, label: `corner ${i + 1}`, z, colour: PIECES[i], onMove: (to) => setCorners((old) => old.map((c, k) => (k === i ? to : c))) }))}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary={!running} onClick={() => (n >= MOST && setN(1), setRunning(!running))}>
            {running ? 'Pause' : 'Keep jumping'}
          </ActionButton>
          <ActionButton onClick={() => setN((v) => Math.min(MOST, v + 1))}>One jump</ActionButton>
          <ActionButton onClick={() => (setRunning(false), setN(1), setSeed((s) => s + 1))}>Start again</ActionButton>
        </div>
        <LabeledSlider label="Jumps" displayValue={count(n)} value={Math.round(100 * Math.log10(n))} min={0} max={Math.round(100 * Math.log10(MOST))} onValueChange={(v) => (setRunning(false), setN(Math.min(MOST, Math.round(10 ** (v / 100)))))} />
        <LabeledSlider label="Part of the way jumped" displayValue={ratio.toFixed(2)} value={ratio} min={0.3} max={0.75} step={0.01} onValueChange={setRatio} />
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Corners" value={corners.length} onValueChange={(m) => setCorners(polygon(m))} options={[3, 4, 5, 6].map((m) => ({ value: m, label: `${m} corners` }))} />
          <OptionGroup
            aria-label="Rule for choosing a corner"
            value={rule}
            onValueChange={setRule}
            options={[
              { value: 'any', label: 'Any corner' },
              { value: 'not-same', label: 'Never the same twice' },
              { value: 'not-opposite', label: 'Never the opposite one' },
            ]}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={count(n)} label="dots" />
          <DemoStat value={free && D !== null ? (D > 2 ? 'above 2' : D.toFixed(3)) : 'not from sizes alone'} label="similarity dimension of the picture" />
        </div>
        <DemoCallout>
          {n <= 40
            ? 'Roll a die, jump, make a dot, repeat. The dots look like nothing yet. Keep going.'
            : free && square && Math.abs(ratio - 0.5) < 0.005
              ? 'Four corners and half-way jumps fill the whole square evenly: four half-size squares fit together with no gap. Forbid something, or jump further, and a pattern appears.'
              : !free
                ? 'Now the next corner depends on the last one, so some jumps never happen, and neither do the places they would lead to. Those places are the holes.'
                : ratio < 0.5
                  ? 'Jumps this short leave each dot too close to where it came from. The copies overlap and their patterns blur into one another.'
                  : ratio > 0.55 && corners.length === 3
                    ? 'Longer jumps make smaller copies. The pieces draw apart, and the picture is dust.'
                    : 'Each colour marks the corner jumped towards last, and each colour is a small copy of the whole picture. Nobody told the dice about the pattern.'}{' '}
          {rule === 'not-opposite' && corners.length === 3 ? 'A triangle has no opposite corners, so this rule changes nothing here. Take four corners or more.' : ''}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
