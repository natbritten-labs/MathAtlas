'use client';

import { useRef, useState } from 'react';
import { conserved, kappaOf, kdvStepper, phaseShift, soliton, twoSolitons, type Canal } from '@/lib/pdes/kdv';
import { WATER } from '../shared/colours';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, layout, Legend, OptionGroup, paintGrid, Panel, PlayButtons, polyline, Row, Sliders, Stage, Stats, useRunning, useSimLoop, type Axes } from '../shared/kit';

const [N, LONG] = [256, 60];
const DT = 0.004;
const ROWS = 180;
const HISTORY = 12;
const [A, B] = [-22, -6];
const AXES: Axes = { x: [-LONG / 2, LONG / 2], y: [-0.15, 3.6], left: 0, right: 0, top: 24, bottom: 8, yTicks: [0], yName: 'height of the water: tap to add a wave' };
const at = (i: number) => (i / N - 0.5) * LONG;
interface World {
  canal: Canal;
  rows: Float64Array[];
  owed: number;
  first: [number, number, number];
  /** When the recording begins. */
  since: number;
  /** False once waves have been added by hand. */
  pair: boolean;
}
const step = { run: null as ((c: Canal) => void) | null };
const build = (u: Float64Array, pair: boolean, past: Float64Array[] = []): World => {
  const canal: Canal = { u, length: LONG, time: 0 };
  return { canal, rows: [...past, Float64Array.from(u)], since: (-past.length * HISTORY) / ROWS, owed: 0, first: conserved(canal), pair };
};
/** On a ring each wave comes round again; the formula for the endless line is read off at every turn. */
const exact = (k1: number, k2: number, x: number, t: number) => {
  let s = 0;
  const turns = Math.ceil((4 * k1 * k1 * t) / LONG) + 1;
  for (let m = Math.min(-1, Math.floor((4 * k1 * k1 * t) / LONG)); m <= turns; m++) s = Math.max(s, twoSolitons(k1, k2, A, B, x + m * LONG, t));
  return s;
};
const pairOf = (h1: number, h2: number) => {
  const [k1, k2] = [kappaOf(h1), kappaOf(h2)];
  const row = (t: number) => Float64Array.from({ length: N }, (_, i) => exact(k1, k2, at(i), t));
  // The formula also tells how the two got here, as far back as their last meeting on the ring.
  const apart = (LONG - 14 - (B - A)) / (4 * k1 * k1 - 4 * k2 * k2);
  const past = Math.floor((Math.min(0.6 * HISTORY, apart) / HISTORY) * ROWS);
  return build(row(0), true, Array.from({ length: past }, (_, j) => row(((j - past) * HISTORY) / ROWS)));
};
/** Two solitary waves in a canal: the taller one catches the shorter, and both come out unharmed. */
export function CollideDemo() {
  const [tall, setTall] = useState(2.4);
  const [low, setLow] = useState(0.7);
  const [running, setRunning] = useRunning();
  const [view, setView] = useState<'ground' | 'ride'>('ground');
  const [, tick] = useState(0);
  const world = useRef<World | null>(null);
  world.current ??= pairOf(2.4, 0.7);
  const w0 = world.current;
  const [k1, k2] = [kappaOf(tall), kappaOf(low)];
  const [d1, d2] = [4 * k1 * k1, 4 * k2 * k2];
  const meet = (B - A) / (d1 - d2);
  const again = meet + (LONG - 14) / (d1 - d2);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    step.run ??= kdvStepper(N, LONG, DT);
    const w = world.current!;
    w.owed = Math.min(0.04, w.owed + 0.8 * dt);
    for (; w.owed > DT; w.owed -= DT) {
      const before = Math.floor((w.canal.time / HISTORY) * ROWS);
      step.run(w.canal);
      if (Math.floor((w.canal.time / HISTORY) * ROWS) !== before) {
        w.rows.push(Float64Array.from(w.canal.u));
        if (w.rows.length > ROWS) w.rows.shift();
      }
    }
    tick((n) => n + 1);
  }, running, box);
  const set = (w: World) => {
    world.current = w;
    tick((n) => n + 1);
  };
  const { u, time } = w0.canal;
  const top = Math.max(...u);
  const known = w0.pair && time < again;
  let off = 0;
  if (known) for (let i = 0; i < N; i++) off = Math.max(off, Math.abs(u[i] - exact(k1, k2, at(i), time)));
  const now = conserved(w0.canal);
  const [ahead, behind] = phaseShift(k1, k2);
  // Riding along with the taller wave.
  const shift = view === 'ride' ? Math.round((d1 * time * N) / LONG) : 0;
  const seen = (row: Float64Array, i: number) => row[(((i + shift) % N) + N) % N];
  const add = (x: number, height: number) => {
    const w = world.current!;
    const k = kappaOf(height);
    const next = w.canal.u.map((v, i) => Math.min(4.5, v + [-1, 0, 1].reduce((s, m) => s + soliton(k, at(i) - x + m * LONG), 0)));
    set({ ...build(next, false), rows: w.rows, since: w.since, canal: { ...w.canal, u: next } });
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Waves in a canal"
          height={(w) => clamp(w * 0.36, 190, 280)}
          pointer={{ start: (x, y, w, h) => {
            const p = layout(w, h, AXES);
            const i = Math.round((p.atX(x) / LONG + 0.5) * N) + shift;
            add(at(((i % N) + N) % N), clamp(p.atY(y), 0.3, 3.2));
            return null;
          }, move: () => {} }}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, AXES);
            const pts = Array.from({ length: N }, (_, i) => [at(i), seen(u, i)] as const);
            c.inside(() => {
              ctx.fillStyle = 'rgba(56, 130, 190, 0.45)';
              ctx.beginPath();
              ctx.moveTo(c.X(-LONG / 2), h);
              pts.forEach(([x, y]) => ctx.lineTo(c.X(x), c.Y(y)));
              ctx.lineTo(c.X(LONG / 2), h);
              ctx.fill();
            });
            c.curve(pts, INK.now, 3);
            if (known) c.curve(Array.from({ length: N }, (_, i) => [at(i), exact(k1, k2, at((((i + shift) % N) + N) % N), time)] as const), INK.exact, 1.4, [5, 5]);
          }}
        />
        <Panel title="Seen from above, newest moment on top">
          <Stage label="Paths of the waves over time" height={(w) => clamp(w * 0.4, 200, 300)} draw={(ctx, w, h) => {
            const rows = w0.rows;
            const newest = Math.floor((time / HISTORY) * ROWS);
            paintGrid(ctx, N, ROWS, (_i, x, y) => {
              const row = rows[rows.length - 1 - y];
              if (!row) return null;
              const s = view === 'ride' ? Math.round(((d1 * (newest - y) * HISTORY) / ROWS / LONG) * N) : 0;
              return 0.12 + 0.26 * row[(((x + s) % N) + N) % N];
            }, WATER, { x: 0, y: 0, w, h });
            if (!w0.pair) return;
            // Where each would be if it had never met the other.
            for (const [x0, v, colour] of [[A, d1, INK.start], [B, d2, INK.other]] as const) {
              let piece: [number, number][] = [];
              let before = NaN;
              for (let y = 0; y <= ROWS; y++) {
                const t = ((newest - y) * HISTORY) / ROWS;
                if (t < w0.since) break;
                const q = (x0 + v * t - (view === 'ride' ? d1 * t : 0)) / LONG + 0.5;
                if (Math.floor(q) !== before) {
                  if (piece.length > 1) polyline(ctx, piece, colour, 1.8, [6, 5]);
                  piece = [];
                }
                before = Math.floor(q);
                piece.push([(q - before) * w, (y / ROWS) * h]);
              }
              if (piece.length > 1) polyline(ctx, piece, colour, 1.8, [6, 5]);
            }
          }} />
        </Panel>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.now}>solver</Key>
          {known && <Key colour={INK.exact} dashed>exact formula</Key>}
          {w0.pair && <Key colour={INK.start} dashed>tall wave, had it been alone</Key>}
          {w0.pair && <Key colour={INK.other} dashed>short wave, had it been alone</Key>}
        </Legend>
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => set(pairOf(tall, low))} resetLabel="Start again" />
          <OptionGroup aria-label="Watch from" options={[{ value: 'ground', label: 'From the bank' }, { value: 'ride', label: 'Riding with the tall wave' }]} value={view} onValueChange={setView} />
          <ActionButton onClick={() => add(LONG / 4, 1.4)}>Add a wave</ActionButton>
        </Row>
        <Sliders>
          <LabeledSlider label="Height of the tall wave" value={tall} min={1.4} max={3.2} step={0.05} displayValue={fmt(tall, 2)} onValueChange={(v) => { setTall(v); set(pairOf(v, low)); }} />
          <LabeledSlider label="Height of the short wave" value={low} min={0.3} max={1.2} step={0.05} displayValue={fmt(low, 2)} onValueChange={(v) => { setLow(v); set(pairOf(tall, v)); }} />
        </Sliders>
        <Stats>
          <DemoStat value={fmt(top, 2)} label="highest point now" />
          <DemoStat value={known ? (off < 0.0005 ? 'under 0.001' : fmt(off, 3)) : '…'} label="largest gap between solver and formula" />
          {w0.pair && <DemoStat value={`+${fmt(ahead, 2)}, −${fmt(-behind, 2)}`} label="jumps ahead and back that the formula predicts" />}
          <DemoStat value={`${fmt(now[0], 2)} and ${fmt(now[1], 2)}`} label="amount of water, and sum of squares: both stay" />
        </Stats>
        <Callout>
          {!w0.pair
            ? 'Each lone wave runs at twice its height, so tall ones overtake. However many meet, the same waves come out again. A wave set down on top of another breaks into new ones.'
            : time < meet - 0.8
              ? `The tall wave runs at speed ${fmt(d1, 1)}, the short one at ${fmt(d2, 1)}. Two ordinary heaps of water would simply add up when they meet. Watch the height.`
              : time < meet + 0.8
                ? `They meet, and the water stands at ${fmt(top, 2)}, less than the ${fmt(tall + low, 2)} that adding would give.`
                : 'Both have their old heights and speeds back. Only the dashed lines betray that something happened: the tall wave is ahead of its line, and the short one has fallen behind.'}
        </Callout>
        <DemoNote>u<sub>t</sub> + 6uu<sub>x</sub> + u<sub>xxx</sub> = 0 on a ring of length {LONG}, with {N} points and Fourier modes. The formula is for one meeting on an endless line, so the comparison ends before they meet a second time.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
