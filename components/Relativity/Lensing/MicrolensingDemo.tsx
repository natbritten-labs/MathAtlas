'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { pointMagnification, readMap, shootRays, startRayMap, type RayMap } from '@/lib/relativity/lensing';
import { Callout, clamp, disc, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, makePlot, PlayButtons, polyline, sci, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const HALF = 1.6;
const SIZE = 300;
/** Beaulieu and others, Nature 439, 437 (2006). */
const REAL = { q: Math.log10(7.6e-5), s: 1.61, rho: 0.0256, left: 1.0, right: -0.24 };
const DAYS = 11;
const heat = (m: number): [number, number, number] => {
  const t = clamp(Math.log(Math.max(0.7, m) / 0.9) / Math.log(18), 0, 1);
  const stops = [[8, 10, 32], [30, 58, 138], [56, 132, 248], [253, 224, 71], [255, 255, 240]];
  const k = Math.min(3, Math.floor(t * 4));
  const f = t * 4 - k;
  return [0, 1, 2].map((i) => stops[k][i] + f * (stops[k + 1][i] - stops[k][i])) as [number, number, number];
};

/** Find a planet from the way a passing star brightens. */
export function MicrolensingDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [logq, setLogq] = useState(-2);
  const [s, setS] = useState(1.25);
  const [rho, setRho] = useState(0.02);
  const [ends, setEnds] = useState<[number, number]>([0.55, -0.12]);
  const [t, setT] = useState(0.62);
  const [map, setMap] = useState<{ m: RayMap; picture: HTMLCanvasElement | null } | null>(null);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setT((v) => (v > 1.08 ? 0 : v + 0.13 * dt)), running, box);
  const q = 10 ** logq;

  useEffect(() => {
    const bodies = [{ x: 0, y: 0, m: 1 / (1 + q) }, { x: s, y: 0, m: q / (1 + q) }];
    const m = startRayMap(SIZE, HALF, 36);
    let id = 0;
    const work = () => {
      const stop = performance.now() + 14;
      while (m.done < m.total && performance.now() < stop) shootRays(m, bodies, 40);
      if (m.done < m.total) {
        id = requestAnimationFrame(work);
        return;
      }
      const c = document.createElement('canvas');
      c.width = c.height = SIZE;
      const ctx = c.getContext('2d');
      if (ctx && typeof ctx.createImageData === 'function') {
        const img = ctx.createImageData(SIZE, SIZE);
        for (let j = 0; j < SIZE; j++)
          for (let i = 0; i < SIZE; i++) {
            const [r, g, b] = heat(m.counts[(SIZE - 1 - j) * SIZE + i] / m.base);
            img.data.set([r, g, b, 255], 4 * (j * SIZE + i));
          }
        ctx.putImageData(img, 0, 0);
        setMap({ m, picture: c });
      } else setMap({ m, picture: null });
    };
    // A moment's pause, so that dragging a slider does not start a new map at every step.
    const wait = setTimeout(work, 60);
    return () => {
      clearTimeout(wait);
      cancelAnimationFrame(id);
    };
  }, [q, s]);

  const EDGE = 1.5;
  const at = (f: number): [number, number] => [-EDGE + 2 * EDGE * f, ends[0] + (ends[1] - ends[0]) * f];
  const long = Math.hypot(2 * EDGE, ends[1] - ends[0]);
  const curve = useMemo(() => {
    if (!map) return null;
    return Array.from({ length: 361 }, (_, i) => {
      const f = i / 360;
      const x = -EDGE + 2 * EDGE * f;
      const y = ends[0] + (ends[1] - ends[0]) * f;
      return { f, m: readMap(map.m, x, y, rho), alone: pointMagnification(Math.max(0.01, Math.hypot(x, y))) };
    });
  }, [map, ends, rho]);
  // The planet's part: the greatest difference from what a lone star would do.
  const bump = curve ? Math.max(...curve.map((c) => (Number.isFinite(c.m) ? Math.abs(c.m / c.alone - 1) : 0))) : 0;
  const peak = curve ? Math.max(...curve.map((c) => c.m).filter(Number.isFinite)) : 1;
  const seen = bump > 0.05;
  const real = Math.abs(logq - REAL.q) < 0.02 && Math.abs(s - REAL.s) < 0.01;
  const setEnd = (i: 0 | 1, v: number) => setEnds((e) => (i ? [e[0], clamp(v, -1.3, 1.3)] : [clamp(v, -1.3, 1.3), e[1]]));
  const geo = (w: number, h: number) => {
    const u = Math.min(w, h) / (2 * HALF);
    return { u, X: (x: number) => w / 2 + x * u, Y: (y: number) => h / 2 - y * u };
  };

  return (
    <DemoFrame>
      <div ref={box} className="grid gap-px bg-border md:grid-cols-[2fr_3fr]">
        <div style={{ background: INK.background }}>
          <p className="px-3 py-2 text-xs font-medium text-muted-foreground">How bright a star looks when it is behind each place</p>
          <Stage
            label="Map of magnification behind a star with a planet, with the path of a distant star across it"
            height={(w) => clamp(w, 300, 380)}
            draw={(ctx, w, h) => {
              const { u, X, Y } = geo(w, h);
              if (map?.picture) ctx.drawImage(map.picture, X(-HALF), Y(HALF), 2 * HALF * u, 2 * HALF * u);
              else label(ctx, 'shooting light rays…', w / 2, h / 2, INK.dim, 'center');
              disc(ctx, X(0), Y(0), 4, INK.mass);
              if (s < HALF) disc(ctx, X(s), Y(0), 3, INK.mass);
              line(ctx, X(-EDGE), Y(ends[0]), X(EDGE), Y(ends[1]), INK.event, 1.6, [5, 4]);
              if (t <= 1) disc(ctx, X(at(t)[0]), Y(at(t)[1]), Math.max(4, rho * u), INK.data);
            }}
            overlay={(w, h) => {
              const { u, X, Y } = geo(w, h);
              return ([0, 1] as const).map((i) => <Grip key={i} x={X(i ? EDGE - 0.12 : -EDGE + 0.12)} y={Y(at(i ? 0.96 : 0.04)[1])} colour={INK.event} name={i ? 'Where the star leaves' : 'Where the star enters'} value={fmt(ends[i], 2)} onMove={(_, y) => setEnd(i, (h / 2 - y) / u)} onNudge={(d, e) => setEnd(i, ends[i] + 0.01 * (d + e))} />);
            }}
          />
        </div>
        <div style={{ background: INK.background }}>
          <p className="px-3 py-2 text-xs font-medium" style={{ color: INK.data }}>What a telescope on Earth records</p>
          <Stage
            label="Brightness against time"
            height={(w) => clamp(w * 0.72, 260, 380)}
            draw={(ctx, w, h) => {
              const top = Math.max(2, 1.12 * peak);
              const p = makePlot(w, h, [0, 1], [0.8, top], { left: 40, right: 12, top: 28, bottom: 40 });
              label(ctx, 'times brighter than usual', 8, 13, INK.dim, 'left', SMALL);
              const step = top > 12 ? 5 : top > 5 ? 2 : top > 2.6 ? 1 : 0.5;
              for (let v = 1; v <= top; v += step) {
                line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), INK.grid);
                label(ctx, `${v}×`, p.left - 6, p.y(v), INK.dim, 'right', SMALL);
              }
              const span = long * DAYS;
              for (let d = -20; d <= 20; d += 10) {
                const f = 0.5 + d / span;
                if (f > 0.02 && f < 0.98) label(ctx, d === 0 ? '0' : `${d > 0 ? '+' : '−'}${Math.abs(d)}`, p.x(f), p.top + p.height + 12, INK.dim, 'center', SMALL);
              }
              label(ctx, 'days, for a lens like the one found in 2005', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
              if (!curve) return;
              const clip = (m: number) => p.y(Math.min(top, m));
              polyline(ctx, curve.map((c) => [p.x(c.f), clip(c.alone)]), INK.old, 1.6, [5, 4]);
              const good = curve.filter((c) => Number.isFinite(c.m));
              polyline(ctx, good.map((c) => [p.x(c.f), clip(c.m)]), INK.data, 1.2, [2, 4]);
              const past = good.filter((c) => c.f <= t);
              polyline(ctx, past.map((c) => [p.x(c.f), clip(c.m)]), INK.data, 2.6);
              if (past.length && t <= 1) disc(ctx, p.x(past[past.length - 1].f), clip(past[past.length - 1].m), 5.5, INK.data);
            }}
          />
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.data} dot>the distant star, and its brightness</Key>
          <Key colour={INK.old} dashed>if the lens had no planet</Key>
          <Key colour={INK.mass} dot>the lens star and its planet</Key>
          <Key colour={INK.light} dot>caustic: very bright</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Planet’s mass, as a share of its star’s" value={logq} min={-5} max={-0.5} step={0.01} displayValue={withMath(sci(q))} onValueChange={setLogq} />
          <LabeledSlider label="Planet’s distance, in Einstein radii" value={s} min={0.5} max={2} step={0.01} displayValue={fmt(s, 2)} onValueChange={setS} />
        </div>
        <LabeledSlider label="Size of the distant star" value={rho} min={0.01} max={0.12} step={0.001} displayValue={fmt(rho, 3)} onValueChange={setRho} />
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => { setLogq(REAL.q); setS(REAL.s); setRho(REAL.rho); setEnds([REAL.left, REAL.right]); setT(0); }}>The planet of 2005</ActionButton>
          <ActionButton onClick={() => { setLogq(-2); setS(1.25); setRho(0.02); setEnds([0.55, -0.12]); }}>Ten Jupiters</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={curve ? `${fmt(peak, 1)}×` : '…'} label="greatest brightening" />
          <DemoStat value={curve ? `${fmt(100 * bump, 0)}%` : '…'} label="largest change due to the planet" />
        </div>
        <Callout>
          {!curve ? (
            <>Shooting several million rays back from the Earth past the lens, and counting where they land.</>
          ) : real && seen ? (
            <>OGLE-2005-BLG-390Lb, a planet of about five and a half Earths. All that was ever seen of it is this small bump, which lasted less than a day in August 2005.</>
          ) : !seen ? (
            <>The curve is almost what a lone star would give, so this planet would be missed. Move the path across one of the bright outlines.</>
          ) : (
            <>There is the planet: a disturbance of {fmt(100 * bump, 0)}% on top of the smooth rise. Nobody sees the planet or its star. The light of an unrelated star behind them gives both away.</>
          )}
        </Callout>
      </DemoControls>
      <Keep name="across" value={ends[0]} min={-1.3} max={1.3} onRestore={(x) => setEnds(([, y]) => [x, y])} />
      <Keep name="up" value={ends[1]} min={-1.3} max={1.3} onRestore={(y) => setEnds(([x]) => [x, y])} />
    </DemoFrame>
  );
}
