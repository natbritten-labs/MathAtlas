'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { FRESH, NORTH, SLIDE, SOUTH, WEST, aztecCount, direction, emptyAztec, frozenShare, shuffleStep, turnPair, type Aztec } from '@/lib/combinatorics/dominoes';
import { full, show } from '@/lib/combinatorics/exact';
import { below, makeRng, type Rng } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Key, Legend, count, percent, useCanvas, useSimLoop, useStill } from '../shared/kit';

/** One colour for each direction in which a domino slides: up, down, to the two sides. */
const COLOURS = ['', '#fb923c', '#38bdf8', '#fde047', '#0f9f8f', '#fb923c', '#38bdf8', '#fde047', '#0f9f8f'];
const grown = (order: number, rng: Rng, across: number): Aztec => {
  let a = emptyAztec();
  while (a.order < order) a = shuffleStep(a, rng, across);
  return a;
};

/** Domino shuffling: a random tiling of the Aztec diamond grows by sliding, and its corners freeze. */
export function AztecDiamond() {
  const rng = useRef(makeRng(2026));
  const [across, setAcross] = useState(0.5);
  const [tiling, setTiling] = useState<Aztec>(() => grown(12, makeRng(7), 0.5));
  const [goal, setGoal] = useState(60);
  const [run, setRun] = useState<'off' | 'step' | 'on'>('off');
  const running = run !== 'off';
  const [t, setT] = useState(1);
  const [circle, setCircle] = useState(true);
  const [touched, setTouched] = useState(false);
  const still = useStill();
  const box = useRef<HTMLDivElement>(null);
  const n = tiling.order;

  useSimLoop((dt) => {
    // Slow enough to follow while the diamond is small, faster and faster later on.
    let u = t + dt * (still ? 60 : 1.1 + (n / 7) ** 1.5);
    let a = tiling;
    for (let k = 0; u >= 1 && k < 4; k++) {
      if (run === 'step' || a.order >= goal) {
        setRun('off');
        u = 1;
        break;
      }
      a = shuffleStep(a, rng.current, across);
      u -= 1;
    }
    if (a !== tiling) setTiling(a);
    setT(still ? 1 : Math.min(1, u));
  }, running, box);

  const frozen = useMemo(() => frozenShare(tiling, across), [tiling, across]);
  const view = useRef({ x: 0, y: 0, k: 1 });
  const ref = useCanvas((ctx, w, h) => {
    const [cx, cy] = [w / 2, h / 2];
    // Large diamonds grow so fast that only whole steps are drawn.
    const part = n > 24 ? 1 : t;
    const size = Math.max(1, n - 1 + part);
    // The diamond is as tall as it is wide; its corners reach the edge of the frame.
    const k = (Math.min(w, h) / 2 - 8) / size;
    view.current = { x: cx, y: cy, k };
    const gap = k > 5 ? Math.min(1.5, k * 0.08) : 0;
    const s = 2 * n;
    for (let c = 1; c <= 4; c++) {
      ctx.fillStyle = COLOURS[c];
      for (let i = 0; i < tiling.tiles.length; i++) {
        const code = tiling.tiles[i];
        if (!code || direction(code) !== c) continue;
        const fresh = code > FRESH;
        const back = fresh ? 0 : 1 - part;
        const x = (i % s) - n - SLIDE[c][0] * back;
        const y = Math.floor(i / s) - n - SLIDE[c][1] * back;
        const lying = c === NORTH || c === SOUTH;
        const [ww, hh] = lying ? [2, 1] : [1, 2];
        // New pairs fade in; the others only slide.
        ctx.globalAlpha = fresh ? part : 1;
        ctx.fillRect(cx + x * k + gap, cy + y * k + gap, ww * k - 2 * gap + (gap ? 0 : 0.4), hh * k - 2 * gap + (gap ? 0 : 0.4));
      }
    }
    ctx.globalAlpha = 1;
    if (circle) {
      ctx.strokeStyle = INK.exact;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.sqrt(across) * size * k, Math.sqrt(1 - across) * size * k, 0, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [tiling, t, circle, across, n]);

  const turn = (e: React.MouseEvent) => {
    if (running) return;
    const r = e.currentTarget.getBoundingClientRect();
    const { x, y, k } = view.current;
    const next = turnPair(tiling, Math.floor((e.clientX - r.left - x) / k + n), Math.floor((e.clientY - r.top - y) / k + n));
    if (!next) return;
    setTiling(next);
    setTouched(true);
    setT(1);
  };
  const again = (order: number, p = across) => {
    setTiling(grown(order, rng.current, p));
    setT(1);
    setTouched(false);
  };
  const fair = across === 0.5;
  return (
    <DemoFrame>
      <div ref={box} className={running ? '' : 'cursor-pointer'} style={{ background: INK.background, touchAction: 'pan-y pinch-zoom' }} onClick={turn}>
        <canvas ref={ref} className="block h-[22rem] w-full sm:h-[36rem]" role="img" aria-label={`A random tiling of the Aztec diamond of order ${n} by ${count(n * (n + 1))} dominoes, coloured by the direction in which they slide`} />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={COLOURS[1]}>slides up</Key>
          <Key colour={COLOURS[2]}>slides down</Key>
          <Key colour={COLOURS[WEST]}>slides left</Key>
          <Key colour={COLOURS[4]}>slides right</Key>
        </Legend>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => {
            if (!running && n >= goal) again(1);
            setRun(running ? 'off' : 'on');
          }}>{running ? 'Pause' : n >= goal ? 'Grow it again from 1' : 'Let it grow'}</ActionButton>
          <ActionButton disabled={running || n >= 200} onClick={() => {
            setTiling(shuffleStep(tiling, rng.current, across));
            if (still) return;
            setT(0);
            setRun('step');
          }}>One step</ActionButton>
          <ActionButton onClick={() => { setRun('off'); again(Math.max(1, n)); }}>Another of this size</ActionButton>
          <ActionButton disabled={running || n < 2} onClick={() => {
            let a = tiling;
            for (let i = 0; i < 6 * n * n; i++) a = turnPair(a, below(2 * n, rng.current), below(2 * n, rng.current)) ?? a;
            setTiling(a);
            setTouched(true);
            setT(1);
          }}>Turn many pairs at random</ActionButton>
          <ToggleButton pressed={circle} onPressedChange={setCircle}>Limit curve</ToggleButton>
        </div>
        <LabeledSlider label="Grow to order" min={1} max={200} value={goal} onValueChange={(v) => { setGoal(v); if (v < n) again(v); }} />
        <LabeledSlider label="Chance that a new pair lies flat" min={0.1} max={0.9} step={0.05} value={across} displayValue={percent(across, 0)} onValueChange={(p) => { setAcross(p); again(Math.max(1, Math.min(n, 80)), p); }} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={show(aztecCount(n), 12)} label={`tilings of order ${n}: 2^{${full((n * (n + 1)) / 2)}}`} />
          <DemoStat value={frozen.outside ? percent(frozen.frozen / frozen.outside, 1) : '—'} label="of the dominoes outside the curve agree with their corner" tone="cyan" />
        </div>
        <DemoCallout>
          {running || t < 1
            ? 'At each step dominoes that face each other vanish, the rest slide one square the way their colour says, and every hole that opens is filled with a pair, lying or standing by the toss of a coin.'
            : touched
              ? 'You turned dominoes, and the result is still a tiling. The corners barely notice, because deep inside them no two dominoes lie side by side.'
              : n < 15
                ? `Order ${n} is small, and the frozen corners have hardly begun to show. Let it grow. You can also tap two dominoes that lie side by side to turn them.`
                : fair
                  ? `Every tiling of this diamond had the same chance. Even so, the four corners are in perfect order and all the disorder stays inside a circle.`
                  : `With a biased coin the tilings are no longer equally likely, and the circle becomes an ellipse. The frozen corners are still there.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
