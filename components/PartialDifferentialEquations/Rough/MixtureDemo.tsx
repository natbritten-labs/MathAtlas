'use client';

import { useMemo, useState } from 'react';
import { tileConducts } from '@/lib/pdes/elements';
import { ActionButton, Callout, chart, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, label, LabeledSlider, Legend, line, OptionGroup, Pair, Panel, Row, Sliders, Stage, Stats } from '../shared/kit';

const N = 8;
const make = (f: (x: number, y: number) => boolean) => Array.from({ length: N * N }, (_, i) => f(i % N, Math.floor(i / N)));
const PRESETS: [string, boolean[]][] = [
  ['Layers', make((x) => x % 4 < 2)],
  ['Chessboard', make((x, y) => x < 4 === y < 4)],
  ['Islands', make((x, y) => x > 1 && x < 6 && y > 1 && y < 6)],
  ['Holes', make((x, y) => !(x > 1 && x < 6 && y > 1 && y < 6))],
  ['Steps', make((x, y) => (x + y) % N < 4)],
];
const COPPER = '#e08a4a';
const WOOD = '#3b3a5e';
/** A tile of two materials, repeated without end. How does the whole of it conduct? */
export function MixtureDemo() {
  const [tile, setTile] = useState(PRESETS[2][1]);
  const [ratio, setRatio] = useState(10);
  const [tool, setTool] = useState<'good' | 'poor'>('good');
  const [many, setMany] = useState(4);
  const [cursor, setCursor] = useState<number | null>(null);
  const k = useMemo(() => tile.map((g) => (g ? ratio : 1)), [tile, ratio]);
  const { across, down } = useMemo(() => tileConducts(k, N, 3), [k]);
  const share = tile.filter(Boolean).length / tile.length;
  const best = share * ratio + (1 - share);
  const least = 1 / (share / ratio + (1 - share));
  const geometric = ratio ** share;
  const put = (i: number, good = tool === 'good') => setTile((t) => (t[i] === good ? t : t.map((v, j) => (j === i ? good : v))));
  const cellAt = (x: number, y: number, w: number, h: number) => {
    const s = Math.min(w, h);
    const [a, b] = [Math.floor(((x - (w - s) / 2) / s) * N), Math.floor((y / s) * N)];
    return a >= 0 && b >= 0 && a < N && b < N ? b * N + a : -1;
  };
  // A rod cut out of the middle row, with `many` tiles between a cold and a hot end.
  const row = k.slice((N / 2) * N, (N / 2 + 1) * N);
  const steps = Array.from({ length: many * N }, (_, i) => 1 / row[i % N]);
  const total = steps.reduce((a, b) => a + b, 0);
  let sum = 0;
  const rod: [number, number][] = [[0, 0], ...steps.map((r, i) => [(i + 1) / steps.length, (sum += r) / total] as [number, number])];
  const mixed = row.some((v) => v !== row[0]);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="One tile: paint it">
          <div data-keyboard-scope="">
            <Stage
              label="A tile of eight by eight cells. Paint it, or use the arrow keys and Space"
              height={(w) => Math.min(w, 300)}
              pointer={{ start: (x, y, w, h) => { const i = cellAt(x, y, w, h); if (i < 0) return null; setCursor(null); put(i); return {}; }, move: (x, y, _s, w, h) => { const i = cellAt(x, y, w, h); if (i >= 0) put(i); } }}
              onKeyDown={(e) => {
                const at = cursor ?? 0;
                const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -N, ArrowDown: N }[e.key];
                if (d !== undefined) setCursor((at + d + N * N) % (N * N));
                else if (e.key === ' ') {
                  setCursor(at);
                  put(at, !tile[at]);
                } else return;
                e.preventDefault();
              }}
              draw={(ctx, w, h) => {
                const s = Math.min(w, h) / N;
                const left = (w - s * N) / 2;
                tile.forEach((g, i) => {
                  ctx.fillStyle = g ? COPPER : WOOD;
                  ctx.fillRect(left + (i % N) * s, Math.floor(i / N) * s, s - 1, s - 1);
                });
                if (cursor !== null) {
                  ctx.strokeStyle = INK.exact;
                  ctx.lineWidth = 3;
                  ctx.strokeRect(left + (cursor % N) * s + 1, Math.floor(cursor / N) * s + 1, s - 3, s - 3);
                }
              }}
            />
          </div>
        </Panel>
        <Panel title="The material from further away">
          <Stage label="The tile repeated many times" height={(w) => Math.min(w, 300)} draw={(ctx, w, h) => {
            const s = Math.min(w, h) / (5 * N);
            for (let y = 0; y * s < h; y++) for (let x = 0; x * s < w; x++) {
              ctx.fillStyle = tile[(y % N) * N + (x % N)] ? COPPER : WOOD;
              ctx.fillRect(x * s, y * s, s + 0.5, s + 0.5);
            }
          }} />
        </Panel>
      </Pair>
      <Panel title="Where it falls between the worst and the best arrangement">
        <Stage label="Conductivity across and down between its bounds" height={() => 96} draw={(ctx, w, h) => {
          const [x0, x1] = [24, w - 24];
          const X = (v: number) => x0 + (best - least > 1e-9 ? (v - least) / (best - least) : 0.5) * (x1 - x0);
          line(ctx, x0, h / 2, x1, h / 2, INK.wall, 3);
          for (const [v, name, side] of [[least, `layers in the way: ${fmt(least, 2)}`, 'left'], [best, `layers along the flow: ${fmt(best, 2)}`, 'right']] as const) {
            line(ctx, X(v), h / 2 - 10, X(v), h / 2 + 10, INK.wall, 3);
            if (best - least > 1e-9) label(ctx, name, side === 'left' ? x0 - 12 : x1 + 12, h - 10, INK.dim, side);
          }
          ctx.fillStyle = INK.exact;
          ctx.fillRect(X(geometric) - 1, h / 2 - 8, 2, 16);
          for (const [v, c, up] of [[across, INK.now, -1], [down, INK.other, 1]] as const) {
            ctx.fillStyle = c;
            ctx.beginPath();
            ctx.moveTo(X(v), h / 2 + 3 * up);
            ctx.lineTo(X(v) - 7, h / 2 + 17 * up);
            ctx.lineTo(X(v) + 7, h / 2 + 17 * up);
            ctx.fill();
          }
        }} />
      </Panel>
      <Panel title="Temperature along a thin rod cut from the middle row, one end cold and one hot">
        <Stage label="Temperature along the rod" height={() => 170} draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, 1], y: [0, 1], left: 14, right: 14, top: 10, bottom: 22 });
          for (let i = 0; i < many * N; i++) {
            ctx.fillStyle = row[i % N] > 1 ? COPPER : WOOD;
            ctx.fillRect(c.X(i / (many * N)), c.bottom + 4, (c.right - c.left) / (many * N) + 0.5, 12);
          }
          c.curve([[0, 0], [1, 1]], INK.exact, 1.4, [5, 5]);
          c.curve(rod, INK.now, 2.6);
        }} />
      </Panel>
      <DemoControls>
        <Legend>
          <Key colour={COPPER} dot>conducts well</Key>
          <Key colour="#6664a0" dot>conducts poorly</Key>
          <Key colour={INK.now} dot>across</Key>
          <Key colour={INK.other} dot>up and down</Key>
          <Key colour={INK.exact}>geometric mean</Key>
        </Legend>
        <Row>
          <OptionGroup aria-label="Paint with" options={[{ value: 'good', label: 'Good conductor' }, { value: 'poor', label: 'Poor conductor' }]} value={tool} onValueChange={setTool} />
          {PRESETS.map(([name, t]) => (
            <ActionButton key={name} onClick={() => setTile(t)}>{name}</ActionButton>
          ))}
        </Row>
        <Sliders>
          <LabeledSlider label="The good one conducts" value={ratio} min={2} max={50} step={1} displayValue={`${ratio} times as well`} onValueChange={setRatio} />
          <LabeledSlider label="Tiles along the rod" value={many} min={1} max={24} step={1} onValueChange={setMany} />
        </Sliders>
        <Stats>
          <DemoStat value={fmt(across, 2)} label="conducts across" />
          <DemoStat value={fmt(down, 2)} label="conducts up and down" />
          <DemoStat value={`${fmt(100 * share, 0)}%`} label="is the good conductor" />
        </Stats>
        <Callout>
          {share === 0 || share === 1
            ? 'Only one material is left. Paint in some of the other.'
            : Math.max(across, down) > 1.5 * Math.min(across, down)
              ? 'The mixture has a grain. Though both materials treat all directions alike, together they carry heat better one way than the other.'
              : mixed && many > 8
                ? 'From far off the staircase looks like a straight line. Its slopes, though, never calm down: they go on jumping however small the tiles are.'
                : 'Two materials in the same amounts can make very different mixtures. Take islands of the good conductor and then holes of the poor one, and compare.'}
        </Callout>
        <DemoNote>Computed on one tile, with edges that match all round, by finite elements on {3 * N} × {3 * N} cells. Where two good cells touch at a corner only, the figure comes out a little too high: a chessboard should give exactly the geometric mean.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
