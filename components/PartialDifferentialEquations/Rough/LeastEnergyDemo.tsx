'use client';

import { useMemo, useRef, useState } from 'react';
import { colourAt, SWING } from '../shared/colours';
import { Surface3D, type Model } from '../shared/Surface3D';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, Panel, Row, Stage, Stats, trace } from '../shared/kit';

const REACH = 1.25;
const RIMS: Record<string, { name: string; at: (x: number, y: number) => number }> = {
  saddle: { name: 'Saddle', at: (x, y) => 0.55 * (x * x - y * y) + 0.15 * x },
  corner: { name: 'One raised corner', at: (x, y) => 0.8 * Math.max(0, (x + y) / 2) ** 2 * Math.sign(x + y) - 0.2 },
  step: { name: 'A step', at: (x, y) => (Math.abs(y) > 0.99 && y > 0 ? 0.6 : -0.25) },
};
/** Heights on an (n + 1) × (n + 1) net over the square [−1, 1]²: the rim as given, the inside at rest. */
function settle(n: number, rim: string): Float64Array {
  const u = new Float64Array((n + 1) ** 2);
  const place = (i: number) => (2 * i) / n - 1;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) if (i % n === 0 || j % n === 0) u[j * (n + 1) + i] = RIMS[rim].at(place(i), place(j));
  const w = 2 / (1 + Math.sin(Math.PI / n));
  for (let k = 0; k < 20 * n; k++) for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) {
    const q = j * (n + 1) + i;
    u[q] += w * ((u[q - 1] + u[q + 1] + u[q - n - 1] + u[q + n + 1]) / 4 - u[q]);
  }
  return u;
}
/** Half the sum of squared slopes, exactly, for a net of triangles with right angles. Threads along the rim count half. */
function energy(u: ArrayLike<number>, n: number): number {
  let s = 0;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const q = j * (n + 1) + i;
    if (i < n) s += ((u[q + 1] - u[q]) ** 2) / (j % n === 0 ? 4 : 2);
    if (j < n) s += ((u[q + n + 1] - u[q]) ** 2) / (i % n === 0 ? 4 : 2);
  }
  return s;
}
const START = [0.7, -0.5, 0.3, -0.6, 0.9, 0.2, 0.4, -0.7, 0.6];
const COARSE = 4;
const knots = [1, 2, 3].flatMap((j) => [1, 2, 3].map((i) => j * (COARSE + 1) + i));
const rough = (rim: string) => {
  const u = settle(COARSE, rim);
  knots.forEach((q, k) => (u[q] = START[k]));
  return u;
};
/** Pull the knots of a net and try to use less energy than Laplace's equation does. */
export function LeastEnergyDemo() {
  const [rim, setRim] = useState('saddle');
  const [n, setN] = useState(COARSE);
  const [hands, setHands] = useState(() => rough('saddle'));
  const [chosen, setChosen] = useState(4);
  const grab = useRef(0);
  const best = useMemo(() => [4, 8, 16, 32].map((k) => energy(settle(k, rim), k)), [rim]);
  const u = useMemo(() => (n === COARSE ? hands : settle(n, rim)), [n, hands, rim]);
  const now = energy(u, n);
  const least = best[Math.log2(n) - 2];
  const model = useMemo<Model>(() => {
    const points = new Float32Array(3 * (n + 1) ** 2);
    const triangles: number[] = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const q = j * (n + 1) + i;
      points.set([((2 * i) / n - 1) * REACH, ((2 * j) / n - 1) * REACH, 0], 3 * q);
      if (i < n && j < n) triangles.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1);
    }
    return { points, triangles };
  }, [n]);
  const latest = useRef(u);
  latest.current = u;
  const move = (points: Float32Array, colours: Float32Array) => {
    const v = latest.current;
    if (3 * v.length !== points.length) return;
    for (let q = 0; q < v.length; q++) {
      points[3 * q + 2] += 0.35 * (v[q] - points[3 * q + 2]);
      colours.set(colourAt(SWING, 0.5 + 0.42 * clamp(v[q], -1, 1)).map((c) => (0.14 + c / 255) ** 2), 3 * q);
    }
  };
  const q = knots[chosen];
  const around = [q - 1, q + 1, q - COARSE - 1, q + COARSE + 1];
  const middle = around.reduce((s, k) => s + hands[k], 0) / 4;
  const set = (k: number, v: number) => setHands((h) => h.map((x, i) => (i === knots[k] ? clamp(v, -1.2, 1.2) : x)));
  // Moving one knot alone changes the energy along a parabola with its foot at the average of the neighbours.
  const base = energy(hands, COARSE) - 2 * (hands[q] - middle) ** 2;
  const extra = now - least;
  const choose = (r: string) => {
    setRim(r);
    setHands(rough(r));
  };
  return (
    <DemoFrame>
      <Surface3D
        label="A net fixed along its rim, with nine knots to pull"
        model={model}
        move={move}
        wire
        knobs={() => (n === COARSE ? knots.map((k) => [((2 * (k % 5)) / 4 - 1) * REACH, ((2 * Math.floor(k / 5)) / 4 - 1) * REACH, latest.current[k]] as const) : [])}
        onKnob={(i, rise, phase) => {
          if (phase === 'start') {
            grab.current = hands[knots[i]];
            setChosen(i);
          } else set(i, grab.current + rise);
        }}
        knobSize={0.075}
        height={360}
        distance={5}
        view={[-1.05, 0.55]}
      />
      {n === COARSE && (
        <Panel title={`Energy if only knot ${chosen + 1} moves`}>
          <Stage label="Energy against the height of the chosen knot" height={() => 170} draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [-1.2, 1.2], y: [0, base + 5], left: 14, right: 14, bottom: 36, top: 12, xTicks: [-1, -0.5, 0, 0.5, 1], xName: 'height of the knot' });
            c.curve(trace((v) => base + 2 * (v - middle) ** 2, -1.2, 1.2, 80), INK.now, 2.6);
            c.upright(middle, INK.exact);
            c.dot(hands[q], base + 2 * (hands[q] - middle) ** 2, INK.start, 6);
          }} />
        </Panel>
      )}
      {n !== COARSE && (
        <Panel title="Least energy of ever finer nets">
          <Stage label="Least energy against the number of cells" height={() => 170} draw={(ctx, w, h) => {
            const [lo, hi] = [Math.min(...best), Math.max(...best)];
            const pad = 0.15 * (hi - lo) + 0.02;
            const c = chart(ctx, w, h, { x: [3.4, 38], y: [lo - pad, hi + pad], logX: true, xTicks: [4, 8, 16, 32], left: 46, yTicks: [lo, hi], yText: (v) => fmt(v, 2), bottom: 36, top: 12, xName: 'cells along each side' });
            c.curve(best.map((e, i) => [4 * 2 ** i, e] as const), INK.now, 2);
            best.forEach((e, i) => c.dot(4 * 2 ** i, e, 4 * 2 ** i === n ? INK.start : INK.now, 5));
          }} />
        </Panel>
      )}
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dot>knots to pull; the chosen one</Key>
          {n === COARSE && <Key colour={INK.exact} dashed>average of its four neighbours</Key>}
        </Legend>
        <Row>
          <OptionGroup aria-label="Rim" options={Object.entries(RIMS).map(([value, r]) => ({ value, label: r.name }))} value={rim} onValueChange={choose} />
          <OptionGroup aria-label="Net" options={[4, 8, 16, 32].map((k) => ({ value: k, label: k === 4 ? 'By hand' : `${k} × ${k}, at rest` }))} value={n} onValueChange={setN} />
        </Row>
        {n === COARSE && (
          <>
            <LabeledSlider label="Chosen knot" value={chosen + 1} min={1} max={9} step={1} onValueChange={(v) => setChosen(v - 1)} />
            <LabeledSlider label="Its height" value={hands[q]} min={-1.2} max={1.2} step={0.01} displayValue={fmt(hands[q], 2)} onValueChange={(v) => set(chosen, v)} />
            <Row>
              <ActionButton onClick={() => set(chosen, middle)}>Put it at the average</ActionButton>
              <ActionButton onClick={() => { const h = hands.slice(); for (const k of knots) h[k] = (h[k - 1] + h[k + 1] + h[k - 5] + h[k + 5]) / 4; setHands(h); }}>All knots, one after another</ActionButton>
              <ActionButton onClick={() => setHands(rough(rim))}>Mess it up</ActionButton>
            </Row>
          </>
        )}
        <Stats>
          <DemoStat value={fmt(now, 3)} label="energy of this net" />
          <DemoStat value={fmt(least, 3)} label="least energy possible for it" />
          <DemoStat value={extra < 5e-4 ? 'none' : fmt(extra, 3)} label="energy to spare" />
        </Stats>
        <Callout>
          {n !== COARSE
            ? rim === 'step'
              ? 'The rim jumps at two corners, and the least energy keeps rising as the net gets finer. In the limit it is endless: a jump along the rim cannot be held with a finite amount of energy.'
              : 'Finer nets have more freedom and follow the rim more closely. Their least energies settle down to one number, and the nets to one surface.'
            : extra < 5e-4
              ? 'Every knot sits at the average of its four neighbours, and no pull on any of them can save energy. That is Laplace’s equation, found without a single second derivative.'
              : 'Pull the knots and make the energy as small as you can. Each knot has a best place, given the others. Then see where that place is.'}
        </Callout>
        <DemoNote>The energy is half the square of the slope, added up over the net. For small slopes it is the stretching energy of a rubber sheet.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
