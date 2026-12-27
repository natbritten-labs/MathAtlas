'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { basins, bowlLevel, naturalBowl } from '@/lib/diff-equations/flows';
import { pathFrom, type Box, type Law2, type M2 } from '@/lib/diff-equations/plane';
import { Flow } from '../shared/flow';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, KeepPair, Key, LabeledSlider, layout, Legend, OptionGroup, Pair, Panel, paste, picture, PlayButtons, restMark, Row, Stage, Stats, useRunning, useSimLoop, type Axes } from '../shared/kit';

const LAWS: Record<'ring' | 'pendulum' | 'hill', { name: string; law: Law2; A: M2; half: number; text: string }> = {
  ring: { name: 'A whirl with a rim', law: (x, y) => [-y, x + (x * x - 1) * y], A: [0, -1, 1, -1], half: 3, text: 'x′ = −y, y′ = x + (x² − 1)y' },
  pendulum: { name: 'Pendulum in syrup', law: (x, y) => [y, -Math.sin(x) - 0.7 * y], A: [0, 1, -1, -0.7], half: 4, text: 'x′ = y, y′ = −sin x − 0.7y' },
  hill: { name: 'Two cliffs', law: (x, y) => [-x + 2 * x * x * y, -y], A: [-1, 0, 0, -1], half: 3, text: 'x′ = −x + 2x²y, y′ = −y' },
};
type Id = keyof typeof LAWS;
const N = 96;
/** The bowl with a given stretch and turn, scaled to volume one. */
const shape = (stretch: number, turn: number): [number, number, number] => {
  const s = 10 ** stretch;
  const [c, d] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  // Long axis along (c, d): 1/s across it, s along the short one.
  return [c * c / s + d * d * s, c * d * (1 / s - s), d * d / s + c * c * s];
};
/** Stretch and turn of a given bowl. */
const read = ([p, q, r]: readonly [number, number, number]): [number, number] => {
  const m = (p + r) / 2;
  const d = Math.hypot((p - r) / 2, q);
  const turn = (Math.atan2(-2 * q, r - p) * 90) / Math.PI;
  return [clamp(Math.log10((m + d) / Math.max(1e-9, m - d)) / 2, 0, 0.8), (turn + 180) % 180];
};
const area = ([p, q, r]: readonly [number, number, number], level: number) => (Math.PI * level) / Math.sqrt(p * r - q * q);
/** Lyapunov's bowls: a height that only falls proves that paths come home, without solving anything. */
export function LyapunovDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [id, setId] = useState<Id>('ring');
  const [stretch, setStretch] = useState(0.1);
  const [turn, setTurn] = useState(20);
  const [at, setAt] = useState<[number, number]>([1.1, 0.6]);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const flow = useRef<Flow | null>(null);
  flow.current ??= new Flow(1100);
  useSimLoop(() => tick((v) => (v + 1) % 1e6), running, box);
  const { law, A, half, text } = LAWS[id];
  const view: Box = useMemo(() => ({ x0: -half, x1: half, y0: -half, y1: half }), [half]);
  const axes: Axes = { x: [-half, half], y: [-half, half], xTicks: [-2, 0, 2], yTicks: [-2, 0, 2], xName: 'x', yName: 'y', left: 28, right: 10, top: 22, bottom: 34 };
  const [home, setHome] = useState<{ image: HTMLCanvasElement | null; area: number } | null>(null);
  useEffect(() => {
    setHome(null);
    const run = basins(law, view, N, N, [[0, 0]], 40, 0.05, 0.08);
    let timer: ReturnType<typeof setTimeout>;
    const slice = () => {
      const until = Date.now() + 14;
      let r = run.next();
      while (!r.done && Date.now() < until) r = run.next();
      if (!r.done) return void (timer = setTimeout(slice, 8));
      const map = r.value;
      const image = picture(N, N, (d) => map.forEach((k, i) => { if (k === 0) d.set([34, 211, 238, 46], 4 * i); }));
      setHome({ image, area: (map.reduce((s, k) => s + (k === 0 ? 1 : 0), 0) * (2 * half) ** 2) / (N * N) });
    };
    timer = setTimeout(slice, 20);
    return () => clearTimeout(timer);
  }, [law, view, half]);
  const bowl = useMemo(() => shape(stretch, turn), [stretch, turn]);
  const { level, worst } = useMemo(() => bowlLevel(law, bowl, 1.4 * half), [law, bowl, half]);
  const uphill = useMemo(() => {
    const [p, q, r] = bowl;
    return picture(N, N, (d) => {
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const [x, y] = [-half + ((i + 0.5) / N) * 2 * half, half - ((j + 0.5) / N) * 2 * half];
        const [f, g] = law(x, y);
        if (p * x * f + q * (x * g + y * f) + r * y * g > 0) d.set([251, 113, 133, 70], 4 * (j * N + i));
      }
    });
  }, [bowl, law, half]);
  const V = ([x, y]: readonly [number, number]) => bowl[0] * x * x + 2 * bowl[1] * x * y + bowl[2] * y * y;
  const [x, y] = at;
  const path = useMemo(() => {
    const out: { t: number; p: [number, number] }[] = [];
    // Even steps in time, so that the height can be drawn against it.
    let [a, b] = [x, y];
    for (let t = 0; t <= 14 && Math.abs(a) + Math.abs(b) < 40; t += 0.02) {
      out.push({ t, p: [a, b] });
      const next = pathFrom(law, a, b, 0.02, { x0: -90, x1: 90, y0: -90, y1: 90 }, 40).at(-1)!;
      [a, b] = next;
    }
    return out;
  }, [law, x, y]);
  const heights = path.map((s) => [s.t, V(s.p)] as const);
  let climbs = false;
  for (let i = 1; i < heights.length; i++) if (heights[i][1] > heights[i - 1][1] * (1 + 1e-9) + 1e-12) climbs = true;
  const inBowl = V(at) < level;
  const ends = Math.hypot(...path.at(-1)!.p);
  const share = home ? area(bowl, level) / home.area : null;
  const search = () => {
    let best: [number, number, number] = [0, stretch, turn];
    for (let s = 0; s <= 0.8001; s += 0.05) for (let a = 0; a < 180; a += 6) {
      const b = shape(s, a);
      const v = area(b, bowlLevel(law, b, 1.4 * half).level);
      if (v > best[0]) best = [v, s, a];
    }
    setStretch(Number(best[1].toFixed(2)));
    setTurn(best[2]);
  };
  const natural = () => {
    const [s, a] = read(naturalBowl(A) ?? [1, 0, 1]);
    setStretch(Number(s.toFixed(2)));
    setTurn(Math.round(a));
  };
  const place = (a: number, b: number) => setAt([clamp(a, -half, half), clamp(b, -half, half)]);
  const top = Math.max(level * 1.3, heights[0][1] * 1.15, 0.5);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The bowl from above. Drag the ball">
            <Stage
              label="Flow with the certified ellipse, the true basin and the places where the bowl fails"
              height={(w) => clamp(w - 28, 280, 420)}
              pointer={{ start: (px, py, w, h) => { const l = layout(w, h, axes); place(l.atX(px), l.atY(py)); return {}; }, move: (px, py, _s, w, h) => { const l = layout(w, h, axes); place(l.atX(px), l.atY(py)); } }}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, axes);
                paste(ctx, home?.image ?? null, c.left, c.top, c.right - c.left, c.bottom - c.top, true);
                paste(ctx, uphill, c.left, c.top, c.right - c.left, c.bottom - c.top, true);
                flow.current!.show(`${id}|${w}`, law, view);
                flow.current!.draw(ctx, c, law, view, running);
                const ring = (v: number) => Array.from({ length: 121 }, (_, i) => {
                  const [a, b] = [Math.cos((i * Math.PI) / 60), Math.sin((i * Math.PI) / 60)];
                  const s = Math.sqrt(v / V([a, b]));
                  return [s * a, s * b] as const;
                });
                if (level > 0) {
                  c.inside(() => {
                    ctx.fillStyle = INK.goodSoft;
                    ctx.beginPath();
                    ring(level).forEach(([a, b], i) => (i ? ctx.lineTo(c.X(a), c.Y(b)) : ctx.moveTo(c.X(a), c.Y(b))));
                    ctx.fill();
                  });
                  for (const f of [0.25, 0.5, 0.75]) c.curve(ring(level * f * f), 'rgba(74, 222, 128, 0.4)', 1);
                  c.curve(ring(level), INK.good, 2.6);
                }
                c.curve(path.map((s) => s.p), INK.path, 2.6);
                if (worst) c.dot(worst[0], worst[1], INK.warn, 5);
                c.inside(() => restMark(ctx, c.X(0), c.Y(0), 'sink', 5));
              }}
              overlay={(w, h) => {
                const l = layout(w, h, axes);
                return <Grip x={l.X(x)} y={l.Y(y)} colour={INK.start} name="Ball" value={`${fmt(x, 2)}, ${fmt(y, 2)}`} onMove={(a, b) => place(l.atX(a), l.atY(b))} onNudge={(a, b) => place(x + 0.05 * a, y + 0.05 * b)} />;
              }}
            />
          </Panel>
          <Panel title="Height of the ball in the bowl">
            <Stage
              label="Height in the bowl against time"
              height={(w) => clamp(w - 28, 280, 420)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, 14], y: [0, top], xTicks: [0, 5, 10], yTicks: [], xName: 'time', yName: 'height V', left: 20, bottom: 36 });
                if (level > 0) c.level(level, INK.good, [], 2);
                for (let i = 1; i < heights.length; i++) {
                  const up = heights[i][1] > heights[i - 1][1] * (1 + 1e-9) + 1e-12;
                  c.curve([heights[i - 1], heights[i]], up ? INK.warn : INK.path, up ? 3.4 : 2.8);
                }
                c.dot(0, heights[0][1], INK.start, 6);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.good}>rim of the bowl</Key>
          <Key colour={INK.warnSoft} dot>arrows point uphill</Key>
          <Key colour="rgba(34, 211, 238, 0.45)" dot>starts that do come home</Key>
          <Key colour={INK.path}>path of the ball</Key>
        </Legend>
        <OptionGroup aria-label="Law" options={(Object.keys(LAWS) as Id[]).map((k) => ({ value: k, label: LAWS[k].name }))} value={id} onValueChange={setId} />
        <LabeledSlider label="Stretch of the bowl" value={stretch} min={0} max={0.8} step={0.01} displayValue={`${fmt(10 ** stretch, 2)} : 1`} onValueChange={setStretch} />
        <LabeledSlider label="Turn of the bowl" value={turn} min={0} max={180} step={1} displayValue={`${turn}°`} onValueChange={setTurn} />
        <KeepPair name="ball" x={[-half, half]} y={[-half, half]} value={at} onRestore={setAt} />
        <Row>
          <ActionButton onClick={natural}>Bowl from the straight law</ActionButton>
          <ActionButton primary onClick={search}>Search for the widest</ActionButton>
        </Row>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Stats>
          <DemoStat value={share === null ? '…' : `${fmt(100 * Math.min(1, share), 0)}%`} label="of the starts here that come home lie in the bowl" />
          <DemoStat value={fmt(area(bowl, level), 2)} label="area of the bowl" />
        </Stats>
        <Callout>
          {level <= 1e-6
            ? 'This bowl is no use: right beside the point of rest some arrows already point uphill. Turn it or make it rounder.'
            : inBowl
              ? 'The ball starts below the green rim. There every arrow points downhill, so its height can only fall, and it must come to rest at the bottom. No solution was needed to know that.'
              : ends < 0.1
                ? `The ball starts outside the bowl and comes home all the same${climbs ? ', although its height rises on the way' : ''}. A bowl can promise safety inside. It says nothing about the outside.`
                : `The ball starts outside the bowl, and after ${fmt(path.at(-1)!.t, 0)} units of time it is not home. The bowl never promised that it would be.`}
        </Callout>
        <DemoNote>{text}. V = px² + 2qxy + ry². The rim is set as high as possible: it touches the rose region where V would rise. Here that is checked at many points. A proof has to check them all.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
