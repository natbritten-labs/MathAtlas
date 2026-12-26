'use client';

import { useMemo, useRef, useState } from 'react';
import { SHAPES } from '@/lib/pdes/drums';
import { harmonicSolver, meshOf, slopes, toEdge } from '@/lib/pdes/mesh';
import { colourAt, SWING } from '../shared/colours';
import { Surface3D, type Model } from '../shared/Surface3D';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, Key, LabeledSlider, layout, Legend, OptionGroup, Panel, Row, Scale, Sliders, Stage, Stats, trace, type Axes } from '../shared/kit';

const HANDLES = 8;
const SPACING = 0.085;
const AXES: Axes = { x: [-0.02, 0.98], y: [-1.05, 1.05], left: 16, right: 16, top: 10, bottom: 10, yTicks: [0] };
const PRESETS: [string, number[]][] = [
  ['Saddle', [0.6, 0, -0.6, 0, 0.6, 0, -0.6, 0]],
  ['Tilted ring', [0.6, 0.42, 0, -0.42, -0.6, -0.42, 0, 0.42]],
  ['One peak', [0.95, 0.1, -0.2, -0.2, -0.2, -0.2, -0.2, 0.1]],
  ['Crown', [0.55, -0.55, 0.55, -0.55, 0.55, -0.55, 0.55, -0.55]],
];
/** Round the rim, smoothly through all handles. */
function between(h: readonly number[], along: number): number {
  const q = along * HANDLES;
  const i = Math.floor(q);
  const t = q - i;
  const at = (k: number) => h[(i + k + 2 * HANDLES) % HANDLES];
  const [a, b, c, d] = [at(-1), at(0), at(1), at(2)];
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}
/** A bent wire and the sheet inside it, which settles into the solution of Laplace's equation. */
export function SoapFilmDemo() {
  const [shape, setShape] = useState('round');
  const [heights, setHeights] = useState(PRESETS[0][1]);
  const [chosen, setChosen] = useState(0);
  const [kind, setKind] = useState<'sheet' | 'film'>('sheet');
  const kit = useMemo(() => {
    const rim = SHAPES.find((s) => s.id === shape)!.shape(SPACING);
    const mesh = meshOf(rim, SPACING);
    const n = mesh.x.length;
    const along = Float64Array.from({ length: n }, (_, i) => (mesh.edge[i] ? toEdge(rim, mesh.x[i], mesh.y[i]).along : 0));
    const cells = mesh.triangles.map((t) => ({ t, ...slopes(mesh, t) }));
    const points = new Float32Array(3 * n);
    mesh.x.forEach((v, i) => points.set([v, mesh.y[i], 0], 3 * i));
    const model: Model = { points, triangles: mesh.triangles.flat() };
    return { rim, mesh, along, cells, model, solve: harmonicSolver(mesh), u: new Float64Array(n), r: new Float64Array(n), d: new Float64Array(n) };
  }, [shape]);
  const [report, setReport] = useState({ stretch: 0, least: 0, area: 0, flat: 0 });
  const least = useMemo(() => {
    const u = kit.solve(Float64Array.from(kit.along, (a, i) => (kit.mesh.edge[i] ? between(heights, a) : 0)));
    return kit.cells.reduce((s, { t, twice, gx, gy }) => s + (twice / 4) * ((gx[0] * u[t[0]] + gx[1] * u[t[1]] + gx[2] * u[t[2]]) ** 2 + (gy[0] * u[t[0]] + gy[1] * u[t[1]] + gy[2] * u[t[2]]) ** 2), 0);
  }, [kit, heights]);
  const since = useRef(1);
  const grab = useRef(0);
  const move = (points: Float32Array, colours: Float32Array, dt: number) => {
    const { mesh, along, cells, u, r, d } = kit;
    for (let i = 0; i < u.length; i++) if (mesh.edge[i]) u[i] = between(heights, along[i]);
    let [stretch, size, flat] = [0, 0, 0];
    // Every point moves towards the weighted average of its neighbours, 14 rounds a frame.
    for (let round = 0; round < 14; round++) {
      r.fill(0);
      d.fill(0);
      [stretch, size, flat] = [0, 0, 0];
      for (const { t, twice, gx, gy } of cells) {
        const sx = gx[0] * u[t[0]] + gx[1] * u[t[1]] + gx[2] * u[t[2]];
        const sy = gy[0] * u[t[0]] + gy[1] * u[t[1]] + gy[2] * u[t[2]];
        const g = sx * sx + sy * sy;
        stretch += (twice / 4) * g;
        size += (twice / 2) * Math.sqrt(1 + g);
        flat += twice / 2;
        const w = (twice / 2) * (kind === 'film' ? 1 / Math.sqrt(1 + g) : 1);
        for (let k = 0; k < 3; k++) {
          r[t[k]] += w * (gx[k] * sx + gy[k] * sy);
          d[t[k]] += w * (gx[k] * gx[k] + gy[k] * gy[k]);
        }
      }
      for (let i = 0; i < u.length; i++) if (!mesh.edge[i]) u[i] -= (0.95 * r[i]) / d[i];
    }
    for (let i = 0; i < u.length; i++) {
      points[3 * i + 2] = u[i];
      const [a, b, c] = colourAt(SWING, 0.5 + clamp(u[i] * 0.55, -0.44, 0.44));
      colours.set([(0.12 + a / 255) ** 2, (0.12 + b / 255) ** 2, (0.14 + c / 255) ** 2], 3 * i);
    }
    since.current += dt;
    if (since.current > 0.25) {
      since.current = 0;
      setReport({ stretch, least, area: size, flat });
    }
  };
  const pin = (k: number) => {
    const goal = (k / HANDLES) * kit.rim.length;
    const [a, b] = kit.rim[Math.round(goal) % kit.rim.length];
    return [a, b, heights[k]] as const;
  };
  const rumple = () => {
    for (let i = 0; i < kit.u.length; i++) if (!kit.mesh.edge[i]) kit.u[i] = 0.75 * Math.sin(9 * kit.mesh.x[i] + 1) * Math.cos(8 * kit.mesh.y[i]);
  };
  const set = (k: number, v: number) => setHeights((h) => h.map((q, i) => (i === k ? clamp(v, -1, 1) : q)));
  const [hi, lo] = [Math.max(...heights), Math.min(...heights)];
  return (
    <DemoFrame>
      <Surface3D
        label="A sheet stretched in a bent wire frame"
        model={kit.model}
        move={move}
        threads={() => {
          const n = 160;
          const line = new Float32Array(3 * (n + 1));
          for (let i = 0; i <= n; i++) {
            const q = ((i % n) / n) * kit.rim.length;
            const [a, b] = [kit.rim[Math.floor(q)], kit.rim[(Math.floor(q) + 1) % kit.rim.length]];
            const t = q % 1;
            line.set([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), between(heights, (i % n) / n) + 0.004], 3 * i);
          }
          return [{ points: line, colour: INK.start }];
        }}
        knobs={() => heights.map((_, k) => pin(k))}
        onKnob={(k, rise, phase) => {
          if (phase === 'start') {
            grab.current = heights[k];
            setChosen(k);
          } else set(k, grab.current + rise);
        }}
        wire
        height={420}
        distance={4.2}
        wide={1.4}
        view={[-1.1, 0.5]}
      />
      <Panel title="The wire unrolled: the handles can be dragged here too">
        <Stage
          label="Height of the wire once round the frame"
          height={(w) => clamp(w * 0.2, 130, 170)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, AXES);
            c.curve(trace((q) => between(heights, q), 0, 1, 200), INK.start, 2.6);
          }}
          overlay={(w, h) => {
            const p = layout(w, h, AXES);
            return heights.map((v, k) => <Grip key={k} x={p.X(k / HANDLES)} y={p.Y(v)} colour={k === chosen ? INK.exact : INK.start} name={`Handle ${k + 1}`} value={`height ${fmt(v, 2)}`} onMove={(_, y) => { setChosen(k); set(k, p.atY(y)); }} onNudge={(_, y) => { setChosen(k); set(k, v + 0.05 * y); }} />);
          }}
        />
      </Panel>
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>the wire: drag its handles up and down</Key>
          <Scale colours={SWING} from="low" to="high" />
        </Legend>
        <Row>
          {PRESETS.map(([name, h]) => (
            <ActionButton key={name} onClick={() => setHeights(h)}>{name}</ActionButton>
          ))}
          <ActionButton primary onClick={rumple}>Rumple the sheet</ActionButton>
        </Row>
        <Row>
          <OptionGroup aria-label="Shape of the frame" options={SHAPES.map((s) => ({ value: s.id, label: s.name }))} value={shape} onValueChange={setShape} />
          <OptionGroup aria-label="What is stretched" options={[{ value: 'sheet', label: 'Laplace’s sheet' }, { value: 'film', label: 'True soap film' }]} value={kind} onValueChange={setKind} />
        </Row>
        <Sliders>
          <LabeledSlider label="Handle" value={chosen + 1} min={1} max={HANDLES} step={1} onValueChange={(v) => setChosen(v - 1)} />
          <LabeledSlider label="Its height" value={heights[chosen]} min={-1} max={1} step={0.05} displayValue={fmt(heights[chosen], 2)} onValueChange={(v) => set(chosen, v)} />
        </Sliders>
        <Stats>
          <DemoStat value={fmt(report.stretch, 3)} label="stretching energy, ½∫|∇u|²" />
          <DemoStat value={fmt(least, 3)} label="the least that this wire allows" />
          <DemoStat value={report.flat ? `${fmt(report.area / report.flat, 3)} ×` : '…'} label="area, compared with the floor below" />
        </Stats>
        <Callout>
          {hi - lo < 0.05
            ? 'A level wire holds a level sheet. Bend it.'
            : kind === 'film'
              ? 'A real soap film makes its area as small as it can. For a gently bent wire that is nearly Laplace’s sheet. Bend the wire strongly and switch between the two to see them differ.'
              : 'However you bend the wire, the sheet has no hilltop and no hollow of its own. Its highest and lowest points are always on the wire, because every inner point sits at the average height of its surroundings.'}
        </Callout>
        <DemoNote>{kit.mesh.triangles.length} triangles. On every frame each inner point moves towards the average of its neighbours, so what you see settle is the equation being solved, at a speed chosen for the eye. A real soap film would do it in a flash.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
