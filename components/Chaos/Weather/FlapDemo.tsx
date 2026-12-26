'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { copyPlanet, DAY, flap, LONG, look, mapGap, PLANET_STEP, settledPlanet, stepPlanet, TALL, windEnergy, type Planet } from '@/lib/chaos/planet';
import { Callout, chart, clamp, fmt, INK, Key, Legend, Pair, Panel, paste, picture, PlayButtons, sci, Stage, tens, useRunning, useSimLoop } from '../shared/kit';

const PER_DAY = Math.round(DAY / PLANET_STEP);
const SETTLE = 3 * PER_DAY;
/** Longest that one frame may work on the weather, in milliseconds. */
const BUDGET = 14;
const PACE = 1.6;
const SPAN = 90;
const SIZES = [
  { value: 1, label: 'A storm' },
  { value: 1e-2, label: 'A gust' },
  { value: 1e-6, label: 'A butterfly' },
];
interface Twins {
  a: Planet;
  b: Planet;
  /** Days since the flap, and how different the two maps are. */
  gap: [number, number][];
  steps: number;
  at: [number, number] | null;
  size: number;
  /** Extra energy of the flap, as a share of all the wind. */
  extra: number;
}
const paint = (z: Float64Array, scale: number) =>
  picture(LONG, TALL, (d) => {
    for (let i = 0; i < z.length; i++) {
      const v = clamp(z[i] / scale, -1, 1);
      const t = Math.abs(v) ** 0.8;
      const [r, g, b] = v > 0 ? [251, 146, 60] : [56, 189, 248];
      d.set([10 + (r - 10) * t, 10 + (g - 10) * t, 26 + (b - 26) * t, 255], 4 * i);
    }
  });
/** Two planets with the same weather, except that on one of them something small has moved the air. */
export function FlapDemo() {
  const [size, setSize] = useState(1e-2);
  const [ready, setReady] = useState(0);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  /** Steps still to be hurried through after “Skip”. */
  const [rush, setRush] = useState(0);
  const world = useRef<Twins | null>(null);
  const settling = useRef<Planet | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const strike = useCallback((x: number, y: number, strength: number) => {
    const w = world.current;
    if (!w) return;
    setRush(0);
    w.b = copyPlanet(w.a);
    const before = windEnergy(w.a);
    flap(w.b, x, y, strength);
    Object.assign(w, { gap: [[0, mapGap(w.a, w.b)]], steps: 0, at: [x, y], size: strength, extra: Math.abs(windEnergy(w.b) - before) / before });
    tick((v) => v + 1);
  }, []);
  /** Goes on by n steps, or as far as the time allows, and says how far it came. */
  const advance = (n: number) => {
    const w = world.current!;
    const until = performance.now() + BUDGET;
    let i = 0;
    for (; i < n && (i === 0 || performance.now() < until); i++) {
      stepPlanet(w.a);
      stepPlanet(w.b);
      w.steps++;
      if (w.steps % 20 === 0 && w.steps <= SPAN * PER_DAY) w.gap.push([w.steps / PER_DAY, mapGap(w.a, w.b)]);
    }
    return i;
  };
  useEffect(() => {
    // Weather has to be brewed first; do it in slices.
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    settling.current ??= settledPlanet();
    const slice = () => {
      const p = settling.current!;
      const until = Date.now() + 18;
      while (p.steps < SETTLE && Date.now() < until) stepPlanet(p);
      if (!live) return;
      setReady(p.steps / SETTLE);
      if (p.steps < SETTLE) return void (timer = setTimeout(slice, 0));
      world.current ??= { a: p, b: copyPlanet(p), gap: [], steps: 0, at: null, size: 0, extra: 0 };
      if (!world.current.at) strike(38, 40, 1e-2);
    };
    timer = setTimeout(slice, 30);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [strike]);
  const owed = useRef(0);
  useSimLoop((dt) => {
    if (!world.current) return;
    if (rush) {
      const did = advance(rush);
      return setRush((r) => Math.max(0, r - did));
    }
    owed.current = Math.min(16, owed.current + dt * PACE * PER_DAY);
    const n = Math.floor(owed.current);
    if (!n) return;
    owed.current -= n;
    advance(n);
    tick((v) => v + 1);
  }, (running || rush > 0) && ready >= 1, box);
  const w = world.current;
  const gap = w?.gap.length ? w.gap[w.gap.length - 1][1] : 0;
  const days = w ? w.steps / PER_DAY : 0;
  const maps = (() => {
    const p = w?.a ?? settling.current;
    if (!p) return null;
    const a = look(p).slice();
    if (!w) return { a: paint(a, 4), b: null, d: null, boost: 1 };
    const b = look(w.b).slice();
    const d = a.map((v, i) => b[i] - v);
    let most = 0;
    for (const v of d) most = Math.max(most, Math.abs(v));
    return { a: paint(a, 4), b: paint(b, 4), d: most ? paint(d, Math.max(1e-300, most * 0.8)) : null, boost: most ? 4 / (most * 0.8) : 1 };
  })();
  const tapped = {
    start: (px: number, py: number, wide: number, h: number) => {
      strike(clamp(Math.floor((px / wide) * LONG), 0, LONG - 1), clamp(Math.floor((py / h) * TALL), 0, TALL - 1), size);
      return {};
    },
    move: () => {},
  };
  const map = (image: HTMLCanvasElement | null | undefined, name: string, mark = false) => (
    <Stage
      label={name}
      height={(wide) => wide / 2}
      pointer={tapped}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        strike(LONG / 2, TALL / 2, size);
      }}
      draw={(ctx, wide, h) => {
        paste(ctx, image ?? null, 0, 0, wide, h, true);
        if (!mark || !w?.at || days > 12) return;
        ctx.strokeStyle = INK.theory;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(((w.at[0] + 0.5) / LONG) * wide, ((w.at[1] + 0.5) / TALL) * h, 13, 0, 2 * Math.PI);
        ctx.stroke();
      }}
    />
  );
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Planet without the flap">{map(maps?.a, 'Whirls on the first planet')}</Panel>
          <Panel title="Planet with the flap">{map(maps?.b ?? maps?.a, 'Whirls on the second planet', true)}</Panel>
          <Panel title={withMath(`Difference${maps && maps.boost > 1.5 ? `, made ${sci(maps.boost, 0)} times stronger to be seen` : ''}`)}>{map(maps?.d, 'Difference between the two planets')}</Panel>
          <Panel title="How different the two maps are">
            <Stage
              label="Difference between the maps over time, on a logarithmic scale"
              height={(wide) => wide / 2}
              draw={(ctx, wide, h) => {
                const c = chart(ctx, wide, h, { x: [0, SPAN], y: [1e-9, 3], logY: true, xTicks: [0, 30, 60, 90], yTicks: [1e-8, 1e-6, 1e-4, 1e-2, 1], yText: tens, xName: 'days since the flap', yName: '1 = two unrelated days', bottom: 34, top: 24 });
                c.level(1, INK.limit);
                if (w) c.curve(w.gap, INK.one, 2.4);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour="#fb923c" dot>air turning one way</Key>
          <Key colour="#38bdf8" dot>air turning the other way</Key>
          <Key colour={INK.one}>difference</Key>
        </Legend>
        <OptionGroup aria-label="Size of the disturbance" options={SIZES} value={size} onValueChange={setSize} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => setRush((r) => r + 5 * PER_DAY)} disabled={ready < 1 || rush > 0}>Skip 5 days</ActionButton>
          <ActionButton onClick={() => strike(38, 40, size)} disabled={ready < 1}>Flap again now</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(days, 0)} label="days since the flap" />
          <DemoStat value={withMath(w ? sci(w.extra) : '—')} label="its energy, as a share of all the wind" />
        </div>
        <Callout>
          {ready < 1
            ? `Letting the weather settle: ${fmt(100 * ready, 0)}%.`
            : gap > 0.7
              ? 'The two planets now have quite different weather. Neither has more storms than the other, and the flap did not feed any of them. It only decided which weather came.'
              : gap > 0.05
                ? 'Now it shows: a whirl here is a little to the side of its twin there. From here to complete disagreement is only a matter of days.'
                : w && gap <= 1.05 * w.gap[0][1]
                ? 'The flap spreads out, and at first friction takes a little of it. Wait a few days, and what is left begins to grow.'
                : `The maps still look the same, but the difference is growing by a steady factor and spreading round the planet. ${w && w.size < 1e-4 ? 'So small a flap takes about two months to be seen here. Skip ahead.' : 'Tap a map to flap somewhere else.'}`}
        </Callout>
        <DemoNote>A much simplified atmosphere: one flat layer of air on a grid of {LONG} × {TALL}, wrapped round both ways, with a steady push and friction. A square of the grid is far larger than a butterfly, so that button only stands for something a million times weaker than the storm.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
