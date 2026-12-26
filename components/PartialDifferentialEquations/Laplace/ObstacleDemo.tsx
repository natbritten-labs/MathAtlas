'use client';

import { useMemo, useState } from 'react';
import { drape } from '@/lib/pdes/laplace';
import { colourAt, SWING } from '../shared/colours';
import { Surface3D, type Model } from '../shared/Surface3D';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, Keep, Key, LabeledSlider, Legend, line, Pair, paintGrid, Panel, Row, Sliders, Stage, Stats } from '../shared/kit';

const N = 65;
interface Lump {
  x: number;
  y: number;
  size: number;
  kind: 'ball' | 'pole' | 'box';
}
const FIRST: Lump[] = [
  { x: 0.32, y: 0.36, size: 0.17, kind: 'ball' },
  { x: 0.7, y: 0.3, size: 0.025, kind: 'pole' },
  { x: 0.62, y: 0.7, size: 0.12, kind: 'box' },
];
const NAMES = { ball: 'Ball', pole: 'Pole', box: 'Box' };
const floorOf = (lumps: readonly Lump[], tall: number) =>
  Float64Array.from({ length: N * N }, (_, i) => {
    const [x, y] = [(i % N) / (N - 1), Math.floor(i / N) / (N - 1)];
    let f = -0.5;
    for (const l of lumps) {
      const [a, b] = [x - l.x, y - l.y];
      if (l.kind === 'ball') f = Math.max(f, a * a + b * b < l.size ** 2 ? tall - l.size + Math.sqrt(l.size ** 2 - a * a - b * b) : -0.5);
      else if (l.kind === 'pole') f = Math.max(f, Math.hypot(a, b) < l.size ? tall : -0.5);
      else f = Math.max(f, Math.max(Math.abs(a), Math.abs(b)) < l.size ? 0.7 * tall : -0.5);
    }
    return f;
  });
/** A tent: the sheet is pulled tight over things that stand in its way, and decides itself where to touch them. */
export function ObstacleDemo() {
  const [lumps, setLumps] = useState(FIRST);
  const [tall, setTall] = useState(0.34);
  const [load, setLoad] = useState(0);
  const [cut, setCut] = useState(0.36);
  const { sheet, floor } = useMemo(() => {
    const floor = floorOf(lumps, tall);
    const sheet = new Float64Array(N * N);
    // A load of 1 presses the middle of an empty sheet down by about a tenth of the width.
    for (let k = 0; k < 12 && drape(sheet, floor, N, 40, (1.4 * load) / (N - 1) ** 2) > 1e-7; k++);
    return { sheet, floor };
  }, [lumps, tall, load]);
  const touch = (i: number) => sheet[i] <= floor[i] + 1e-9;
  const model = useMemo<Model>(() => {
    const points = new Float32Array(3 * N * N);
    const triangles: number[] = [];
    for (let i = 0; i < N * N; i++) {
      points.set([3 * ((i % N) / (N - 1) - 0.5), 3 * (0.5 - Math.floor(i / N) / (N - 1)), 0], 3 * i);
      if (i % N < N - 1 && i < N * (N - 1)) triangles.push(i, i + N, i + 1, i + 1, i + N, i + N + 1);
    }
    return { points, triangles };
  }, []);
  const contact = sheet.reduce((s, _, i) => s + (touch(i) ? 1 : 0), 0) / (N * N);
  const row = Math.round(cut * (N - 1));
  const put = (k: number, x: number, y: number) => setLumps((all) => all.map((l, i) => (i === k ? { ...l, x: clamp(x, 0.08, 0.92), y: clamp(y, 0.08, 0.92) } : l)));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="From above: drag the things under the sheet">
          <Stage
            label="The sheet from above with the places where it touches"
            height={() => 340}
            draw={(ctx, w, h) => {
              const s = Math.min(w, h);
              const [ox, oy] = [(w - s) / 2, (h - s) / 2];
              paintGrid(ctx, N, N, (i) => 0.5 + clamp(sheet[i], -0.5, 0.5), SWING, { x: ox, y: oy, w: s, h: s });
              const cell = s / N;
              ctx.fillStyle = INK.start;
              for (let i = 0; i < N * N; i++) if (touch(i)) ctx.fillRect(ox + (i % N) * cell, oy + Math.floor(i / N) * cell, cell + 0.5, cell + 0.5);
              line(ctx, ox, oy + cut * s, ox + s, oy + cut * s, INK.exact, 1.4, [6, 5]);
            }}
            overlay={(w, h) => {
              const s = Math.min(w, h);
              const [ox, oy] = [(w - s) / 2, (h - s) / 2];
              return lumps.map((l, k) => <Grip key={k} x={ox + l.x * s} y={oy + l.y * s} colour={INK.exact} name={NAMES[l.kind]} value={`${fmt(l.x, 2)} across, ${fmt(l.y, 2)} down`} onMove={(a, b) => put(k, (a - ox) / s, (b - oy) / s)} onNudge={(a, b) => put(k, l.x + 0.02 * a, l.y - 0.02 * b)} />);
            }}
          />
        </Panel>
        <Surface3D
          label="The sheet over the obstacles"
          model={model}
          move={(points, colours) => {
            for (let i = 0; i < N * N; i++) {
              points[3 * i + 2] = 3 * sheet[i] - 0.4;
              const [r, g, b] = touch(i) ? [251, 191, 36] : colourAt(SWING, 0.5 + clamp(sheet[i], -0.45, 0.45));
              colours.set([(0.12 + r / 255) ** 2, (0.12 + g / 255) ** 2, (0.14 + b / 255) ** 2], 3 * i);
            }
          }}
          height={366}
          distance={5.6}
          wide={1.35}
          view={[-1.1, 0.55]}
        />
      </Pair>
      <Panel title="A cut along the dashed line">
        <Stage
          label="Cross-section of the sheet and what is under it"
          height={(w) => clamp(w * 0.26, 150, 210)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, 1], y: [-0.2, 0.66], left: 14, right: 14, top: 8, bottom: 12, yTicks: [0] });
            const at = (a: Float64Array) => Array.from({ length: N }, (_, x) => [x / (N - 1), a[row * N + x]] as const);
            ctx.save();
            c.inside(() => {
              ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
              ctx.beginPath();
              ctx.moveTo(c.X(0), c.bottom);
              for (const [x, v] of at(floor)) ctx.lineTo(c.X(x), c.Y(v));
              ctx.lineTo(c.X(1), c.bottom);
              ctx.fill();
            });
            ctx.restore();
            c.curve(at(sheet), INK.now, 3);
            at(sheet).forEach(([x, v], i) => touch(row * N + i) && c.dot(x, v, INK.start, 3.2));
          }}
        />
      </Panel>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dot>the sheet touches</Key>
          <Key colour={INK.now}>the sheet hangs free</Key>
          <Key colour={INK.wall}>what lies under it</Key>
        </Legend>
        <Row>
          {(['ball', 'pole', 'box'] as const).map((kind) => (
            <ActionButton key={kind} disabled={lumps.length >= 6} onClick={() => setLumps([...lumps, { x: 0.5, y: 0.5, size: FIRST.find((f) => f.kind === kind)!.size, kind }])}>Add a {NAMES[kind].toLowerCase()}</ActionButton>
          ))}
          <ActionButton disabled={!lumps.length} onClick={() => setLumps(lumps.slice(0, -1))}>Take one away</ActionButton>
        </Row>
        <Sliders>
          <LabeledSlider label="Height of everything" value={tall} min={0.05} max={0.6} step={0.01} displayValue={fmt(tall, 2)} onValueChange={setTall} />
          <LabeledSlider label="Rain on the sheet" value={load} min={0} max={3} step={0.1} displayValue={fmt(load, 1)} onValueChange={setLoad} />
          <LabeledSlider label="Where to cut" value={cut} min={0.05} max={0.95} step={0.01} displayValue={fmt(cut, 2)} onValueChange={setCut} />
        </Sliders>
        {lumps.map((l, k) => <Keep key={k} name={`thing ${k + 1} across`} value={l.x} min={0.08} max={0.92} onRestore={(v) => put(k, v, lumps[k]?.y ?? 0.5)} />)}
        <Stats>
          <DemoStat value={`${fmt(100 * contact, 1)}%`} label="of the sheet touches something" />
          <DemoStat value={fmt(Math.max(...sheet), 2)} label="highest point of the sheet" />
        </Stats>
        <Callout>
          {contact > 0 && !lumps.some((l) => l.kind === 'ball')
            ? 'Where the sheet floats it obeys Laplace’s law, and where it touches it has to follow what lies under it. Nobody gives it the line between the two. Put a ball under it to see it leave without a kink.'
            : contact === 0
            ? 'Nothing touches the sheet, so it obeys Laplace’s law everywhere, with the rain as a source.'
            : 'Where the sheet touches the ball it follows the ball, and where it leaves it does so without a kink. Nobody gives it the line where that happens. The line is part of the answer, and that makes the problem hard.'}
        </Callout>
        <DemoNote>{N} × {N} points. The box and the pole have sharp edges, so there the sheet may bend sharply. The smooth farewell holds for smooth obstacles such as the ball.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
