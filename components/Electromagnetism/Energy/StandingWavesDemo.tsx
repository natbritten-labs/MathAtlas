'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { hotspots, wavelength } from '@/lib/electromagnetism/cavity';
import { sample } from '@/lib/electromagnetism/laplace';
import { DEG, DemoCallout, Grips, INK, Key, Legend, PlayButtons, clamp, fmt, label, line, paintGrid, sci, useCanvas, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** A microwave oven from above: waves standing between metal walls, and what they do to a plate of cheese. */

const HERTZ = 2.45e9;
const NX = 104;
const FOOD = 84;
/** Radius of the plate, m. */
const PLATE = 0.12;
const DEEP = 0.29;
const START = 20;
const MELTS = 60;
/** Heating averaged over the plate, °C/s, and how fast warmth spreads, m²/s. */
const RATE = 1.1;
const SPREAD = 1.4e-7;
const LONG = 60;

export function StandingWavesDemo() {
  const [turns, setTurns] = useState(false);
  const [wide, setWide] = useState(0.33);
  const [feed, setFeed] = useState<[number, number]>([0.93, 0.4]);
  const [ruler, setRuler] = useState<[number, number][]>([[-0.02, 0.035], [0.025, 0.035]]);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [frame, redraw] = useRedraw();
  const sim = useRef({ T: new Float32Array(FOOD * FOOD).fill(START), next: new Float32Array(FOOD * FOOD), t: 0, turn: 0 });
  const NY = Math.round((NX * DEEP) / wide);
  const glow = useMemo(() => hotspots({ w: wide, h: DEEP, hertz: HERTZ, Q: 60 }, feed[0] * wide, feed[1] * DEEP, NX, NY), [wide, feed, NY]);
  const onPlate = useMemo(() => Uint8Array.from({ length: FOOD * FOOD }, (_, k) => (Math.hypot((k % FOOD) + 0.5 - FOOD / 2, Math.floor(k / FOOD) + 0.5 - FOOD / 2) < FOOD / 2 - 0.5 ? 1 : 0)), []);
  const cell = (2 * PLATE) / FOOD;

  /** Field strength where a piece of the food is now. */
  const at = (x: number, y: number, turn: number) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const X = wide / 2 + x * c - y * s;
    const Y = DEEP / 2 + x * s + y * c;
    return sample(glow, NX, NY, (X / wide) * NX, (Y / DEEP) * NY);
  };
  /** The mean over the oven, so that every shape gets the same power. */
  const mean = useMemo(() => glow.reduce((s, v) => s + v, 0) / glow.length, [glow]);
  const advance = (seconds: number) => {
    const o = sim.current;
    const n = Math.max(1, Math.ceil(seconds / 0.25));
    const dt = seconds / n;
    for (let q = 0; q < n; q++) {
      if (o.t >= LONG) return;
      if (turns) o.turn += dt * 6 * 6 * DEG;
      const f = (SPREAD * dt) / (cell * cell);
      for (let j = 0; j < FOOD; j++)
        for (let i = 0; i < FOOD; i++) {
          const k = j * FOOD + i;
          if (!onPlate[k]) continue;
          const T = o.T[k];
          let d = 0;
          for (const m of [k - 1, k + 1, k - FOOD, k + FOOD]) if (m >= 0 && m < FOOD * FOOD && onPlate[m]) d += o.T[m] - T;
          const heat = T >= 100 ? 0 : (RATE * at((i + 0.5 - FOOD / 2) * cell, (j + 0.5 - FOOD / 2) * cell, o.turn)) / mean;
          o.next[k] = Math.min(100, T + f * d + dt * heat);
        }
      [o.T, o.next] = [o.next, o.T];
      o.t += dt;
    }
  };
  const restart = () => {
    const o = sim.current;
    o.T.fill(START);
    o.t = 0;
    o.turn = 0;
  };
  const key = `${turns}|${wide}|${feed}`;
  const last = useRef('');
  if (last.current !== key) {
    last.current = key;
    restart();
    advance(22);
  }
  useSimLoop(
    (dt) => {
      if (sim.current.t >= LONG) return;
      advance(4 * dt);
      redraw();
    },
    running,
    box,
  );
  const beside = w >= 640;
  const size = beside ? w / 2 : w;
  const half = beside ? h : h / 2;
  const scale = Math.min((size - 28) / 0.4, (half - 52) / DEEP);
  const oven = { x: size / 2 - (wide * scale) / 2, y: 34 + (half - 52 - DEEP * scale) / 2, w: wide * scale, h: DEEP * scale };
  const [px, py] = [beside ? w * 0.75 : w / 2, (beside ? 0 : half) + 34 + (half - 52) / 2];
  const pr = Math.min(size / 2 - 16, (half - 56) / 2);
  const stats = (() => {
    const o = sim.current;
    let [lo, hi, sum, n, soft] = [Infinity, -Infinity, 0, 0, 0];
    for (let k = 0; k < o.T.length; k++)
      if (onPlate[k]) {
        lo = Math.min(lo, o.T[k]);
        hi = Math.max(hi, o.T[k]);
        sum += o.T[k];
        n++;
        if (o.T[k] >= MELTS) soft++;
      }
    return { lo, hi, mean: sum / n, soft: soft / n };
  })();

  const canvas = useCanvas(
    (ctx) => {
      if (!w || h < 200) return;
      const o = sim.current;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      paintGrid(ctx, NX, NY, oven, (k, c) => {
        const v = Math.sqrt(glow[k]);
        c[0] = 14 + 205 * v ** 1.2;
        c[1] = 12 + 130 * v ** 1.8;
        c[2] = 34 + 218 * v;
      });
      ctx.strokeStyle = INK.metal;
      ctx.lineWidth = 6;
      ctx.strokeRect(oven.x - 3, oven.y - 3, oven.w + 6, oven.h + 6);
      label(ctx, 'strength of the field in the oven', size / 2, 15, INK.text, 'center');
      const [cx, cy] = [oven.x + oven.w / 2, oven.y + oven.h / 2];
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, PLATE * scale, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      const e = PLATE * scale;
      line(ctx, cx + 0.8 * e * Math.cos(o.turn - Math.PI / 2), cy + 0.8 * e * Math.sin(o.turn - Math.PI / 2), cx + e * Math.cos(o.turn - Math.PI / 2), cy + e * Math.sin(o.turn - Math.PI / 2), INK.force, 3);
      // The food in its own frame, with the edge where it has melted.
      label(ctx, `the plate after ${fmt(o.t, 0)} seconds`, px, (beside ? 0 : half) + 15, INK.text, 'center');
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, 2 * Math.PI);
      ctx.clip();
      const fine = 3 * FOOD;
      paintGrid(ctx, fine, fine, { x: px - pr, y: py - pr, w: 2 * pr, h: 2 * pr }, (k, c) => {
        const T = sample(o.T, FOOD, FOOD, ((k % fine) + 0.5) / 3, (Math.floor(k / fine) + 0.5) / 3);
        const v = clamp((T - START) / 80, 0, 1);
        const soft = T >= MELTS;
        c[0] = soft ? 230 + 25 * v : 58 + 150 * v;
        c[1] = soft ? 120 + 110 * v : 44 + 60 * v;
        c[2] = soft ? 30 + 90 * v : 70 + 10 * v;
      });
      ctx.restore();
      ctx.strokeStyle = INK.metal;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, 2 * Math.PI);
      ctx.stroke();
      line(ctx, px, py - pr, px, py - pr * 0.9, INK.force, 3);
      const R = ruler.map(([x, y]) => [px + (x / PLATE) * pr, py + (y / PLATE) * pr]);
      line(ctx, R[0][0], R[0][1], R[1][0], R[1][1], INK.background, 6);
      line(ctx, R[0][0], R[0][1], R[1][0], R[1][1], INK.force, 2.6);
      label(ctx, `${fmt(100 * Math.hypot(ruler[0][0] - ruler[1][0], ruler[0][1] - ruler[1][1]), 1)} cm`, (R[0][0] + R[1][0]) / 2, (R[0][1] + R[1][1]) / 2 - 16, INK.force, 'center', 'bold 13px ui-sans-serif, system-ui');
    },
    [w, h, frame, glow, ruler, turns, wide],
  );
  const span = Math.hypot(ruler[0][0] - ruler[1][0], ruler[0][1] - ruler[1][1]);
  const guess = 2 * span * HERTZ;
  const lambda = wavelength(HERTZ);
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[640px] w-full overflow-hidden sm:h-[430px]" style={{ background: INK.background }}>
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" role="img" aria-label={`Hot and cold spots in a microwave oven. After ${fmt(sim.current.t, 0)} seconds the plate runs from ${fmt(stats.lo, 0)} to ${fmt(stats.hi, 0)} degrees.`} />
        {w > 0 && (
          <Grips
            grips={[
              { x: oven.x + feed[0] * oven.w, y: oven.y + feed[1] * oven.h, name: 'Where the waves come in', colour: INK.current },
              ...ruler.map(([x, y], i) => ({ x: px + (x / PLATE) * pr, y: py + (y / PLATE) * pr, name: `End ${i + 1} of the ruler`, value: `${fmt(100 * span, 1)} centimetres long`, colour: INK.force })),
            ]}
            step={5}
            onMove={(i, x, y) => {
              if (i === 0) return setFeed([clamp((x - oven.x) / oven.w, 0.04, 0.96), clamp((y - oven.y) / oven.h, 0.04, 0.96)]);
              const p: [number, number] = [((x - px) / pr) * PLATE, ((y - py) / pr) * PLATE];
              const r = Math.hypot(...p);
              const s = Math.min(1, (0.97 * PLATE) / Math.max(r, 1e-9));
              setRuler(ruler.map((q, k) => (k === i - 1 ? [p[0] * s, p[1] * s] : q)));
            }}
          />
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-end gap-3">
          <OptionGroup aria-label="Turntable" options={[{ value: 'no', label: 'Plate stands still' }, { value: 'yes', label: 'Plate turns' }]} value={turns ? 'yes' : 'no'} onValueChange={(v) => setTurns(v === 'yes')} />
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => { restart(); setRunning(true); redraw(); }}>A cold plate</ActionButton>
        </div>
        <LabeledSlider label="Width of the oven" value={wide} displayValue={`${fmt(100 * wide, 1)} cm`} min={0.27} max={0.4} step={0.002} onValueChange={setWide} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt(stats.lo, 0)} to ${fmt(stats.hi, 0)} °C`} label="coldest and hottest places on the plate" />
          <DemoStat value={`${fmt(100 * stats.soft, 0)}%`} label={`of the cheese melted, above ${MELTS} °C`} />
          <DemoStat value={`${sci(guess, 2)} m/s`} label="twice the ruler, times the frequency" />
        </div>
        <DemoCallout>
          {turns ? (
            <>Each piece of food now passes through strong and weak places in turn, and the plate warms in rings. The middle never moves, so it is as well or badly placed as before. {stats.hi - stats.lo > 35 ? 'Some of it is still much colder than the rest.' : ''}</>
          ) : (
            <>The waves bounce between metal walls and add up to a pattern that stands still. Lay the ruler between the middles of two melted spots side by side. They are half a wave apart or a little more, and the oven works at 2.45 GHz, so twice the distance times the frequency gives you roughly the speed of light. {guess > 2.6e8 && guess < 3.9e8 ? 'You are close: it is 300 million metres a second.' : ''}</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour="#db8efc">strong field, seen from above</Key>
          <Key colour="#e67e22">melted</Key>
          <Key colour="#7c4a4a">not yet</Key>
          <Key colour={INK.current} dot>where the waves come in</Key>
          <Key colour={INK.force}>ruler, and a mark on the rim of the plate</Key>
        </Legend>
        <DemoNote>A flat model of an oven {fmt(100 * DEEP, 0)} cm deep, with waves of {fmt(100 * lambda, 1)} cm. The food is taken not to disturb the waves, which real food does a good deal, and nothing gets hotter than 100 °C. A real plate shows fewer clean spots. Time runs four times faster than in a kitchen, and the plate turns six times a minute.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
