'use client';

import { useMemo, useRef, useState } from 'react';
import { Surface3D, type Model } from '@/components/PartialDifferentialEquations/shared/Surface3D';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, Keep, Key, LabeledSlider, layout, Legend, Pair, Panel, PlayButtons, Row, Stage, Stats, useRunning, useSimLoop, type Axes } from '../shared/kit';

const [A, B0, B1] = [1.6, -1, 2];
const [SX, SY, SZ] = [1.05, 0.95, 0.62];
const AXES: Axes = { x: [-A, A], y: [B0, B1], xTicks: [-1, 0, 1], yTicks: [-1, 0, 1, 2], xName: 'push from the side, a', yName: 'squeeze b', left: 30, right: 10, top: 22, bottom: 36 };
/** From (a, b, x) to the scene. */
const place = (a: number, b: number, x: number): [number, number, number] => [a * SX, (0.5 - b) * SY, x * SZ];
/** The surface 0 = a + bx − x³, over x and b; a follows. */
function sheet(): { model: Model; colours: Float32Array } {
  const [n, m] = [120, 60];
  const points: number[] = [];
  const colours: number[] = [];
  const normals: number[] = [];
  let far = 0;
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const b = B0 + ((B1 - B0) * j) / m;
    if (!i) {
      // How far the sheet reaches: x³ − bx = A, by Newton's method from outside.
      far = 2.5;
      for (let k = 0; k < 12; k++) far -= (far ** 3 - b * far - A) / (3 * far * far - b);
    }
    const x = -far + (2 * far * i) / n;
    points.push(...place(x * x * x - b * x, b, x));
    // a − x³ + bx = 0 has the gradient (1, x, b − 3x²), measured in the stretched scene.
    const g = [1 / SX, -x / SY, (b - 3 * x * x) / SZ];
    const d = Math.hypot(...g);
    normals.push(...g.map((v) => v / d));
    const holds = 3 * x * x > b;
    const line = Math.min(((j * 6) / m) % 1, 1 - (((j * 6) / m) % 1)) < 0.06 ? 0.75 : 1;
    colours.push(...(holds ? [0.01, 0.2, 0.3] : [0.5, 0.03, 0.08]).map((v) => v * line));
  }
  const triangles: number[] = [];
  const at = (i: number, j: number) => j * (n + 1) + i;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
    triangles.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  return { model: { points: Float32Array.from(points), triangles, normals: Float32Array.from(normals) }, colours: Float32Array.from(colours) };
}
/** Half-width of the fold in a, for a given squeeze. */
const edge = (b: number) => (b > 0 ? 2 * (b / 3) ** 1.5 : 0);
const ring = (() => {
  const top: number[] = [];
  for (let i = 0; i <= 80; i++) {
    const x = -Math.sqrt(B1 / 3) + (2 * Math.sqrt(B1 / 3) * i) / 80;
    top.push(...place(x ** 3 - 3 * x * x * x, 3 * x * x, x));
  }
  return top;
})();
const FENCE = Array.from({ length: 81 }, (_, i) => {
  const s = -1 + i / 40;
  const b = B1 * s * s;
  return [Math.sign(s) * edge(b), b] as const;
});
const KEPT = 420;
const line3 = new Float32Array(3 * KEPT);
/** The trail as a line that always has the same number of points, so that the scene can keep one buffer for it. */
function thread(trail: readonly number[], here: readonly [number, number, number]): Float32Array {
  const n = trail.length / 3;
  for (let i = 0; i < KEPT; i++) for (let k = 0; k < 3; k++) line3[3 * i + k] = n ? trail[3 * Math.min(i, n - 1) + k] : here[k];
  return line3;
}
type Tour = 'edge' | 'round' | null;
/** A folded surface of rest points over two settings: smooth walks can end in a jump, and the way back is another way. */
export function CuspDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [a, setA] = useState(0.35);
  const [b, setB] = useState(1.4);
  const [tour, setTour] = useState<Tour>('edge');
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const clock = useRef(0);
  const s = useRef({ x: -1, trail: [] as number[], jumps: 0, last: 0 });
  const { model, colours } = useMemo(sheet, []);
  const painted = useRef(0);
  const [drawn, setDrawn] = useState(false);
  const now = useRef({ a, b });
  now.current = { a, b };
  useSimLoop((dt) => {
    if (tour) {
      clock.current += dt;
      const t = clock.current * 0.75;
      const [na, nb] = tour === 'edge' ? [1.25 * Math.sin(t), 1.4] : [1.05 * Math.sin(t), 0.35 - 1.05 * Math.cos(t)];
      setA(Number(na.toFixed(3)));
      setB(Number(nb.toFixed(3)));
      now.current = { a: na, b: nb };
    }
    const me = s.current;
    const { a: p, b: q } = now.current;
    const before = me.x;
    for (let i = 0; i < 24; i++) me.x += ((dt * 9) / 24) * (p + q * me.x - me.x ** 3);
    me.last = Math.max(0, me.last - dt);
    if (Math.abs(me.x - before) > 0.05 * 60 * Math.max(dt, 1e-3) && q > 0.2 && me.last === 0) {
      me.jumps++;
      me.last = 0.8;
    }
    if (dt > 0) me.trail.push(...place(p, q, me.x));
    if (me.trail.length > 3 * KEPT) me.trail.splice(0, 3);
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  const x = s.current.x;
  const two = Math.abs(a) < edge(b);
  const rests = (() => {
    const out: { x: number; holds: boolean }[] = [];
    const f = (v: number) => a + b * v - v ** 3;
    for (let i = 0; i < 400; i++) {
      const [u, v] = [-2.2 + i * 0.011, -2.2 + (i + 1) * 0.011];
      if (f(u) > 0 !== f(v) > 0) out.push({ x: u + (0.011 * f(u)) / (f(u) - f(v)), holds: f(u) > 0 });
    }
    return out;
  })();
  const steer = (p: number, q: number) => {
    setTour(null);
    setA(Number(clamp(p, -A, A).toFixed(3)));
    setB(Number(clamp(q, B0, B1).toFixed(3)));
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Surface3D
          model={model}
          label="The folded surface of rest points over the two settings, with the state as a ball on it"
          height={390}
          distance={5.6}
          wide={1.2}
          view={[-1.2, 0.42]}
          knobSize={0.075}
          move={(_p, c) => {
            if (c[0] !== colours[0]) c.set(colours);
            // The second call means that a first picture is on the screen.
            if (++painted.current === 2) setDrawn(true);
          }}
          knobs={() => [place(now.current.a, now.current.b, s.current.x)]}
          threads={() => [
            { points: ring, colour: INK.exact },
            { points: thread(s.current.trail, place(now.current.a, now.current.b, s.current.x)), colour: INK.start },
          ]}
        >
          {!drawn && <p className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-slate-300">Drawing the folded surface. The two pictures below show the same thing.</p>}
        </Surface3D>
        <Pair>
          <Panel title="The two settings. Drag the point">
            <Stage
              label="Map of side push and squeeze; inside the wedge there are two states that hold"
              height={(w) => clamp(w * 0.72, 240, 300)}
              pointer={{ start: (px, py, w, h) => { const l = layout(w, h, AXES); steer(l.atX(px), l.atY(py)); return {}; }, move: (px, py, _s, w, h) => { const l = layout(w, h, AXES); steer(l.atX(px), l.atY(py)); } }}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, AXES);
                c.inside(() => {
                  ctx.fillStyle = 'rgba(192, 132, 252, 0.22)';
                  ctx.beginPath();
                  FENCE.forEach(([p, q], i) => (i ? ctx.lineTo(c.X(p), c.Y(q)) : ctx.moveTo(c.X(p), c.Y(q))));
                  ctx.fill();
                });
                c.curve(FENCE, INK.exact, 2);
                const t = s.current.trail;
                const past: [number, number][] = [];
                for (let i = 0; i < t.length; i += 3) past.push([t[i] / SX, 0.5 - t[i + 1] / SY]);
                c.curve(past, INK.start, 1.6);
              }}
              overlay={(w, h) => {
                const l = layout(w, h, AXES);
                return <Grip x={l.X(a)} y={l.Y(b)} colour={INK.start} name="Settings" value={`push ${fmt(a, 2)}, squeeze ${fmt(b, 2)}`} onMove={(p, q) => steer(l.atX(p), l.atY(q))} onNudge={(p, q) => steer(a + 0.04 * p, b + 0.04 * q)} />;
              }}
            />
          </Panel>
          <Panel title="The same thing as a ball in a landscape">
            <Stage
              label="Landscape with one or two hollows for the present settings, and the ball in one of them"
              height={(w) => clamp(w * 0.72, 240, 300)}
              draw={(ctx, w, h) => {
                const E = (v: number) => v ** 4 / 4 - (b * v * v) / 2 - a * v;
                const c = chart(ctx, w, h, { x: [-2, 2], y: [-2.6, 2.6], xTicks: [-1, 0, 1], xName: 'state x', left: 12, right: 12, top: 14, bottom: 36 });
                c.inside(() => {
                  ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
                  ctx.beginPath();
                  ctx.moveTo(c.X(-2), c.bottom);
                  for (let i = 0; i <= 160; i++) ctx.lineTo(c.X(-2 + i / 40), c.Y(E(-2 + i / 40)));
                  ctx.lineTo(c.X(2), c.bottom);
                  ctx.fill();
                });
                c.curve(Array.from({ length: 161 }, (_, i) => [-2 + i / 40, E(-2 + i / 40)] as const), INK.wall, 2);
                c.inside(() => {
                  ctx.fillStyle = INK.start;
                  ctx.beginPath();
                  ctx.arc(c.X(x), c.Y(E(x)) - 9, 8, 0, 2 * Math.PI);
                  ctx.fill();
                });
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour="#0e8aa8" dot>states that hold</Key>
          <Key colour={INK.warn} dot>states that give way</Key>
          <Key colour={INK.exact}>the edges of the fold</Key>
          <Key colour={INK.start}>the way you came</Key>
        </Legend>
        <LabeledSlider label="Push from the side, a" value={a} min={-A} max={A} step={0.01} displayValue={fmt(a, 2)} onValueChange={(v) => steer(v, b)} />
        <LabeledSlider label="Squeeze, b" value={b} min={B0} max={B1} step={0.01} displayValue={fmt(b, 2)} onValueChange={(v) => steer(a, v)} />
        <Keep name="state" value={Number(x.toFixed(2))} min={-2} max={2} onRestore={(v) => { s.current.x = v; setTour(null); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Row>
          <ActionButton primary={tour === 'edge'} onClick={() => { clock.current = 0; s.current.trail = []; setTour('edge'); }}>Walk over the edge and back</ActionButton>
          <ActionButton primary={tour === 'round'} onClick={() => { clock.current = 0; s.current.trail = []; setTour('round'); }}>Walk round the tip</ActionButton>
          {tour && <ActionButton onClick={() => setTour(null)}>Stop walking</ActionButton>}
        </Row>
        <Stats>
          <DemoStat value={rests.length} label="states of rest at these settings" />
          <DemoStat value={rests.filter((r) => r.holds).length} label="of them hold" />
          <DemoStat value={s.current.jumps} label="jumps so far" />
        </Stats>
        <Callout>
          {b <= 0
            ? 'With no squeeze there is one state for each push, and it moves smoothly. Here nothing can jump.'
            : two
              ? `Inside the wedge two states hold, one with x below zero and one above. Which one you are in depends on how you came. ${b > 0.2 ? 'Leave through the far side and the ball falls off the edge.' : 'So near the tip the two are almost the same.'}`
              : 'Outside the wedge only one state is left. Go back in and the ball stays on the sheet it is on now. To undo a jump you have to go all the way to the other edge.'}
        </Callout>
        <DemoNote>x′ = a + bx − x³. The wedge is 27a² &lt; 4b³. Bend a plastic strip by squeezing its ends, then push it from the side: it snaps in the same way.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
