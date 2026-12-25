'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { FRESH, NORTH, SLIDE, SOUTH, WEST, aztecCount, direction, emptyAztec, frozenShare, shuffleStep, turnMany, turnPair, type Aztec } from '@/lib/combinatorics/dominoes';
import { full, show } from '@/lib/combinatorics/exact';
import { makeRng, type Rng } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Key, Legend, count, percent, useCanvas, useSimLoop, useStill } from '../shared/kit';

/** One colour for each direction in which a domino slides: up, down, to the two sides. */
const COLOURS = ['', '#fb923c', '#38bdf8', '#fde047', '#0f9f8f', '#fb923c', '#38bdf8', '#fde047', '#0f9f8f'];
const grown = (order: number, rng: Rng, across: number): Aztec => {
  let a = emptyAztec();
  while (a.order < order) a = shuffleStep(a, rng, across);
  return a;
};

const PIXELS = COLOURS.map((c) => (c ? parseInt(c.slice(5, 7) + c.slice(3, 5) + c.slice(1, 3), 16) | 0xff000000 : 0));
/** The tiling with one pixel for each square of the board, or null where the browser cannot give a canvas. */
const bitmap = ({ order, tiles }: Aztec): HTMLCanvasElement | null => {
  const s = 2 * order;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const image = ctx.createImageData(s, s);
  const pixels = new Int32Array(image.data.buffer);
  for (let i = 0; i < tiles.length; i++) {
    if (!tiles[i]) continue;
    const c = direction(tiles[i]);
    pixels[i] = pixels[i + (c === NORTH || c === SOUTH ? 1 : s)] = PIXELS[c];
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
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
    const until = performance.now() + 10;
    for (let k = 0; u >= 1 && k < 4 && performance.now() < until; k++) {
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
    // Too small for gaps between them: colour square by square in one bitmap, which stays quick at any order.
    const flat = part === 1 && !gap ? bitmap(tiling) : null;
    if (flat) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(flat, cx - n * k, cy - n * k, s * k, s * k);
    }
    // One path for each colour, and one more for its new pairs: those fade in, the others only slide.
    for (let c = 1; c <= 4 && !flat; c++) {
      const lying = c === NORTH || c === SOUTH;
      const [ww, hh] = lying ? [2 * k, k] : [k, 2 * k];
      for (const fresh of [false, true]) {
        const back = fresh ? 0 : 1 - part;
        ctx.fillStyle = COLOURS[c];
        ctx.globalAlpha = fresh ? part : 1;
        ctx.beginPath();
        for (let i = 0; i < tiling.tiles.length; i++) {
          if (tiling.tiles[i] !== (fresh ? c + FRESH : c)) continue;
          const x = (i % s) - n - SLIDE[c][0] * back;
          const y = Math.floor(i / s) - n - SLIDE[c][1] * back;
          ctx.rect(cx + x * k + gap, cy + y * k + gap, ww - 2 * gap, hh - 2 * gap);
        }
        ctx.fill();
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
  const wanted = useRef<{ order: number; p: number } | null>(null);
  const job = useRef(0);
  useEffect(() => () => cancelAnimationFrame(job.current), []);
  /** A fresh tiling. Large ones grow in short turns between frames; a newer wish waits for the one at work. */
  const again = (order: number, p = across) => {
    setTouched(false);
    wanted.current = { order, p };
    if (job.current) return;
    const begin = (): void => {
      const wish = wanted.current!;
      wanted.current = null;
      let a = emptyAztec();
      const go = () => {
        const until = performance.now() + 14;
        while (a.order < wish.order && performance.now() < until) a = shuffleStep(a, rng.current, wish.p);
        if (a.order < wish.order) {
          job.current = requestAnimationFrame(go);
          return;
        }
        job.current = 0;
        setTiling(a);
        setT(1);
        if (wanted.current) begin();
      };
      go();
    };
    begin();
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
            if (!running && n >= goal) {
              // Small enough to be ready at once, so that the growth starts from it.
              setTiling(grown(1, rng.current, across));
              setTouched(false);
              setT(1);
            }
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
            setTiling(turnMany(tiling, 6 * n * n, rng.current));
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
              ? n < 15
                ? 'You turned dominoes, and the result is still a tiling. Such turns, one after another, lead from any tiling of the diamond to any other.'
                : 'You turned dominoes, and the result is still a tiling. The corners barely notice, because deep inside them no two dominoes fill a square.'
              : n < 15
                ? `Order ${n} is small, and the frozen corners have hardly begun to show. Let it grow. You can also tap two dominoes that lie side by side to turn them.`
                : fair
                  ? `Every tiling of this diamond had the same chance. Even so, the four corners are in order and nearly all the disorder stays inside a circle.`
                  : `With a biased coin the tilings are no longer equally likely, and the circle becomes an ellipse. The frozen corners are still there.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
