'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, pointerPos, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { FONT, TINY, panel, pct, useOnScreen, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { GOODWIN_DEFAULTS as P, conserved, equilibrium, orbitPeriod, trajectory, type GoodwinState } from '@/lib/economics/cycles-and-chaos/goodwin';
import { EMPLOYMENT, ORBIT_COLORS, WAGES, withAlpha } from '../shared/colors';

/**
 * Goodwin's cycle in the phase plane: employment rate across, wage share
 * up. Click anywhere to release an economy there; it circles the centre on
 * a closed orbit, anticlockwise, forever. The four quarters of the loop are
 * the four acts of the story: a boom raises employment, tight labour markets
 * push up wages, the profit squeeze cuts investment and jobs, and slack
 * labour markets let profits recover. Below, the latest economy's
 * employment rate and wage share rise and fall a quarter-cycle apart.
 */

const V_RANGE: [number, number] = [0.77, 1.03];
const U_RANGE: [number, number] = [0.64, 1.05];
const DT = 0.02;
const YEARS_PER_SECOND = 3;
const WINDOW = 60;

interface Orbit {
  start: GoodwinState;
  points: GoodwinState[];
  period: number;
  color: string;
  t: number;
}

function makeOrbit(start: GoodwinState, index: number): Orbit {
  const period = orbitPeriod(start, P, 0.01);
  const points = trajectory(start, P, period, DT);
  return { start, points, period, color: ORBIT_COLORS[index % ORBIT_COLORS.length], t: 0 };
}

function at(o: Orbit, t: number): GoodwinState {
  const n = o.points.length - 1;
  const i = ((Math.round(t / DT) % n) + n) % n;
  return o.points[i];
}

export function GoodwinOrbits() {
  const [orbits, setOrbits] = useState<Orbit[]>(() => [makeOrbit({ u: 0.75, v: 0.9 }, 0)]);
  const [playing, setPlaying] = useState(true);
  const countRef = useRef(1);
  const plane = useRef<Box>({ x: 0, y: 0, w: 1, h: 1 });
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);
  const eq = equilibrium(P);
  const [, setVersion] = useState(0);
  const tick = useRef(0);

  useAnimationFrame((dt) => {
    for (const o of orbits) o.t += dt * YEARS_PER_SECOND;
    tick.current += dt;
    if (tick.current > 0.2) {
      tick.current = 0;
      setVersion((x) => x + 1);
    }
    redraw();
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const planeH = Math.round(height * 0.64);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: planeH - 8 }, 'Phase plane', { padLeft: 40, padBottom: 24 });
      plane.current = b;
      const sx = (v: number) => b.x + ((v - V_RANGE[0]) / (V_RANGE[1] - V_RANGE[0])) * b.w;
      const sy = (u: number) => b.y + b.h - ((u - U_RANGE[0]) / (U_RANGE[1] - U_RANGE[0])) * b.h;
      // impossible territory: more than everyone employed, wages above all output
      ctx.fillStyle = 'rgba(244, 63, 94, 0.07)';
      ctx.fillRect(sx(1), b.y, b.x + b.w - sx(1), b.h);
      ctx.fillRect(b.x, b.y, b.w, sy(1) - b.y);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(sx(1), b.y);
      ctx.lineTo(sx(1), b.y + b.h);
      ctx.moveTo(b.x, sy(1));
      ctx.lineTo(b.x + b.w, sy(1));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, 'full employment', sx(1) + 4, b.y + b.h - 4, { color: 'rgba(244, 63, 94, 0.7)', baseline: 'bottom', font: TINY });
      // ticks
      for (const v of [0.8, 0.85, 0.9, 0.95, 1]) drawScreenText(ctx, pct(v), sx(v), b.y + b.h + 3, { color: ECON.muted, align: 'center', font: TINY });
      for (const u of [0.7, 0.8, 0.9, 1]) drawScreenText(ctx, pct(u), b.x - 4, sy(u), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      drawScreenText(ctx, 'employment rate →', b.x + b.w, b.y + b.h + 13, { color: EMPLOYMENT, align: 'right', font: TINY });
      drawScreenText(ctx, '↑ wage share', b.x + 4, b.y + 2, { color: WAGES, font: TINY });
      // the four acts, around the centre
      const cx = sx(eq.v);
      const cy = sy(eq.u);
      const act = (text: string, dx: number, dy: number, align: CanvasTextAlign) => drawScreenText(ctx, text, cx + dx, cy + dy, { color: 'rgba(226, 232, 240, 0.45)', align, baseline: 'middle', font: TINY });
      act('boom: jobs grow', Math.min(130, b.w * 0.2), b.h * 0.3, 'left');
      act('tight labour: wages climb', Math.min(130, b.w * 0.2), -b.h * 0.3, 'left');
      act('profit squeeze: jobs cut', -Math.min(130, b.w * 0.2), -b.h * 0.3, 'right');
      act('slack labour: profits recover', -Math.min(130, b.w * 0.2), b.h * 0.3, 'right');
      // centre
      ctx.strokeStyle = ECON.equilibrium;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy);
      ctx.lineTo(cx + 5, cy);
      ctx.moveTo(cx, cy - 5);
      ctx.lineTo(cx, cy + 5);
      ctx.stroke();
      // orbits
      for (const o of orbits) {
        ctx.beginPath();
        o.points.forEach((p, i) => (i ? ctx.lineTo(sx(p.v), sy(p.u)) : ctx.moveTo(sx(p.v), sy(p.u))));
        ctx.strokeStyle = withAlpha(o.color, 0.55);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // a comet tail over the last two years
        for (let k = 0; k < 20; k++) {
          const p = at(o, o.t - k * 0.1);
          ctx.fillStyle = withAlpha(o.color, 0.9 * (1 - k / 20));
          ctx.beginPath();
          ctx.arc(sx(p.v), sy(p.u), 5 - k * 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // time series of the newest economy
      const latest = orbits[orbits.length - 1];
      const tBox: Box = { x: 8, y: planeH + 6, w: width - 16, h: height - planeH - 14 };
      const tb = panel(ctx, tBox, 'Newest economy over the last 60 years', { padLeft: 40, padBottom: 12 });
      if (!latest) return;
      const lo = Math.min(...latest.points.map((p) => Math.min(p.u, p.v))) - 0.01;
      const hi = Math.max(...latest.points.map((p) => Math.max(p.u, p.v))) + 0.01;
      const my = (x: number) => tb.y + tb.h - ((x - lo) / (hi - lo)) * tb.h;
      for (const tick of [lo + 0.01, hi - 0.01]) drawScreenText(ctx, pct(tick), tb.x - 4, my(tick), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      const span = Math.min(WINDOW, latest.t);
      const samples = 240;
      for (const [key, color] of [
        ['v', EMPLOYMENT],
        ['u', WAGES],
      ] as const) {
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const t = latest.t - span + (i / samples) * span;
          const x = tb.x + ((t - (latest.t - WINDOW)) / WINDOW) * tb.w;
          const y = my(at(latest, t)[key]);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      drawScreenText(ctx, 'employment', tb.x + 6, tb.y + 2, { color: EMPLOYMENT, font: TINY });
      drawScreenText(ctx, 'wage share', tb.x + 76, tb.y + 2, { color: WAGES, font: TINY });
      drawScreenText(ctx, `year ${latest.t.toFixed(0)}`, tb.x + tb.w, tb.y + 2, { color: ECON.muted, align: 'right', font: FONT });
    },
    [orbits]
  );

  const addAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const b = plane.current;
    if (px < b.x || px > b.x + b.w || py < b.y || py > b.y + b.h) return;
    const v = V_RANGE[0] + ((px - b.x) / b.w) * (V_RANGE[1] - V_RANGE[0]);
    const u = U_RANGE[0] + ((b.y + b.h - py) / b.h) * (U_RANGE[1] - U_RANGE[0]);
    if (Math.abs(v - eq.v) < 0.002 && Math.abs(u - eq.u) < 0.004) return;
    const o = makeOrbit({ u: clamp(u, 0.3, 1.2), v: clamp(v, 0.5, 1.2) }, countRef.current++);
    setOrbits((os) => [...os.slice(-(ORBIT_COLORS.length - 1)), o]);
    setPlaying(true);
  };

  const latest = orbits[orbits.length - 1];
  const now = latest ? at(latest, latest.t) : eq;
  const impossible = latest ? latest.points.some((p) => p.v > 1 || p.u > 1) : false;

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="block h-[520px] w-full cursor-crosshair touch-none sm:h-[560px]"
          role="img"
          aria-label={`Goodwin phase plane with ${orbits.length} orbit${orbits.length === 1 ? '' : 's'} around a centre at ${pct(eq.v)} employment and a ${pct(eq.u)} wage share. The newest economy has ${pct(now.v, 1)} employment and a ${pct(now.u, 1)} wage share.`}
          onPointerDown={addAt}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pct(now.v, 1)} label="employment rate now" tone="cyan" />
          <DemoStat value={pct(now.u, 1)} label="wage share now" tone="orange" />
          <DemoStat value={latest ? `${latest.period.toFixed(1)} years` : '–'} label="length of one cycle" />
          <DemoStat value={latest ? conserved(at(latest, latest.t), P).toFixed(5) : '–'} label="conserved quantity H (never changes)" tone="amber" />
        </div>
        <DemoCallout>
          {impossible
            ? 'This orbit strays past full employment or a wage share above 100%. The equations don’t know those limits, which is one reason Goodwin’s model is a parable rather than a forecast.'
            : 'Click anywhere in the plane to start another economy. Each one loops round the centre on its own closed orbit and returns exactly to where it began: wider orbits mean bigger booms and busts, but none of them ever settle down.'}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              countRef.current = 1;
              setOrbits([makeOrbit({ u: 0.75, v: 0.9 }, 0)]);
            }}
          >
            Clear orbits
          </ActionButton>
        </div>
        <DemoNote>
          Illustrative parameters: productivity grows 3% a year, the labour force 2%, capital is worth three years of output,
          and wages grow at −60% + 70% × the employment rate. Each orbit is integrated with fourth-order Runge–Kutta in steps of
          a week. The time axis runs at three years per second.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
