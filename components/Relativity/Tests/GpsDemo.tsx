'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { evenOrbit, GPS_RADIUS, orbitClock, perDay, rangeError } from '@/lib/relativity/experiments';
import { R_EARTH } from '@/lib/relativity/constants';
import { Callout, clamp, disc, drawClock, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, makePlot, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const FAR = 4.55e7;
const NEAR = 6.7e6;
/** The frequency GPS satellites are heard at, hertz. */
const TONE = 10.23e6;
const signed = (v: number, d = 1) => `${v >= 0 ? '+' : '−'}${fmt(Math.abs(v), d)}`;

/** Put a clock in orbit and set its rate so that it keeps time with the ground. */
export function GpsDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [r, setR] = useState(GPS_RADIUS);
  const [slow, setSlow] = useState(0);
  const [t, setT] = useState(1.6);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setT((v) => v + 0.12 * dt), running, box);
  const k = orbitClock(r);
  const offset = -slow / 1000 / TONE;
  const rate = k.total + offset;
  const daily = perDay(rate);
  const metres = rangeError(rate, 86400);
  const even = evenOrbit();
  const steady = Math.abs(daily) < 0.25;
  const gps = Math.abs(r - GPS_RADIUS) < 1.2e5;
  const put = (v: number) => setR(clamp(v, NEAR, FAR));
  const days = t % 1;
  const plot = (w: number, h: number) => makePlot(w, h, [0, FAR / 1e6], [-32, 64], { left: 40, right: 12, top: 28, bottom: 40 });

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The orbit, to scale">
            <Stage
              label="A satellite with a clock in orbit round the Earth"
              height={(w) => clamp(w * 0.85, 290, 380)}
              draw={(ctx, w, h) => {
                const u = (Math.min(w, h) / 2 - 16) / FAR;
                const [cx, cy] = [w / 2, h / 2];
                const ring = (q: number, colour: string, dash: number[]) => {
                  ctx.strokeStyle = colour;
                  ctx.lineWidth = 1.4;
                  ctx.setLineDash(dash);
                  ctx.beginPath();
                  ctx.arc(cx, cy, q * u, 0, 2 * Math.PI);
                  ctx.stroke();
                  ctx.setLineDash([]);
                };
                ring(even, INK.exact, [4, 4]);
                ring(r, INK.mover, []);
                const g = ctx.createRadialGradient(cx - 10, cy - 10, 2, cx, cy, R_EARTH * u);
                g.addColorStop(0, '#7dd3fc');
                g.addColorStop(1, '#0c4a6e');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(cx, cy, R_EARTH * u, 0, 2 * Math.PI);
                ctx.fill();
                const a = (2 * Math.PI * t * 86400) / k.period / 4;
                const [x, y] = [cx + r * u * Math.cos(a), cy - r * u * Math.sin(a)];
                line(ctx, x, y, cx + R_EARTH * u * Math.cos(0.6), cy - R_EARTH * u * Math.sin(0.6), INK.lightSoft, 1.6);
                // The hands show days; the difference between the clocks is greatly magnified.
                drawClock(ctx, cx, cy, Math.max(13, R_EARTH * u * 0.62), 4 * days, INK.home);
                drawClock(ctx, x, y, 15, 4 * days + clamp((daily * days) / 50, -3, 3), INK.mover);
              }}
            />
          </Panel>
          <Panel title="What gravity and speed do to its clock" tone={INK.mover}>
            <Stage
              label="Daily gain of an orbiting clock against the size of its orbit"
              height={(w) => clamp(w * 0.85, 290, 380)}
              draw={(ctx, w, h) => {
                const p = plot(w, h);
                label(ctx, 'microseconds gained in a day', 8, 13, INK.dim, 'left', SMALL);
                for (const v of [-20, 0, 20, 40, 60]) {
                  line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), v ? INK.grid : INK.axis);
                  label(ctx, String(v).replace('-', '−'), p.left - 6, p.y(v), INK.dim, 'right', SMALL);
                }
                for (const v of [0, 10, 20, 30, 40]) label(ctx, String(v), p.x(v), p.top + p.height + 12, INK.dim, 'center', SMALL);
                label(ctx, 'distance from the Earth’s centre, thousand km', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
                ctx.fillStyle = 'rgba(56,189,248,0.18)';
                ctx.fillRect(p.left, p.top, p.x(R_EARTH / 1e6) - p.left, p.height);
                label(ctx, 'Earth', p.x(R_EARTH / 2e6), p.top + 12, INK.home, 'center', SMALL);
                const curve = (f: (c: ReturnType<typeof orbitClock>) => number) => Array.from({ length: 120 }, (_, i) => {
                  const q = R_EARTH + ((FAR - R_EARTH) * i) / 119;
                  return [p.x(q / 1e6), p.y(perDay(f(orbitClock(q))))] as [number, number];
                });
                polyline(ctx, curve((c) => c.height), INK.mass, 1.8);
                polyline(ctx, curve((c) => c.speed), INK.home, 1.8);
                polyline(ctx, curve((c) => c.total), INK.mover, 3);
                line(ctx, p.x(r / 1e6), p.top, p.x(r / 1e6), p.top + p.height, INK.axis, 1, [3, 4]);
                disc(ctx, p.x(r / 1e6), p.y(perDay(k.height)), 4, INK.mass);
                disc(ctx, p.x(r / 1e6), p.y(perDay(k.speed)), 4, INK.home);
              }}
              overlay={(w, h) => {
                const p = plot(w, h);
                return <Grip x={p.x(r / 1e6)} y={p.y(perDay(k.total))} colour={INK.mover} name="Size of the orbit" value={`${fmt(r / 1e6, 1)} thousand kilometres`} onMove={(x) => put(p.xInv(x) * 1e6)} onNudge={(d, e) => put(r + 2e5 * (d + e))} />;
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.mass}>height makes it fast</Key>
          <Key colour={INK.home}>speed makes it slow</Key>
          <Key colour={INK.mover}>together</Key>
          <Key colour={INK.exact} dashed>orbit where the two cancel</Key>
        </Legend>
        <LabeledSlider label="Build the clock slow by, in thousandths of a hertz" value={slow} min={-4} max={8} step={0.01} displayValue={fmt(slow, 2)} onValueChange={setSlow} />
        <p className="text-xs text-muted-foreground">
          Its tone is meant to be heard on the ground at 10,230,000 hertz. You are setting it to {(TONE - slow / 1000).toLocaleString('en-US', { minimumFractionDigits: 5, maximumFractionDigits: 5 })} hertz in the factory.
        </p>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => setR(GPS_RADIUS)}>GPS orbit</ActionButton>
          <ActionButton onClick={() => setR(6.79e6)}>Space station</ActionButton>
          <ActionButton onClick={() => setR(even)}>Where they cancel</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${signed(daily)} μs`} label="gained on the ground clock each day" alarming={!steady} />
          <DemoStat value={Math.abs(metres) < 1000 ? `${fmt(Math.abs(metres), 0)} m` : `${fmt(Math.abs(metres) / 1000, 1)} km`} label="how far light goes in that time" />
        </div>
        <Callout>
          {steady ? (
            Math.abs(slow) < 0.02 ? (
              <>Here, half as far again from the centre as the ground is, height and speed cancel exactly, and an ordinary clock would do.</>
            ) : (
              <>In step.{gps ? ' GPS clocks really are built slow, by 4.57 thousandths of a hertz, and once they reach orbit they tick at the right rate.' : ' At this height, that is the correction to build in.'}</>
            )
          ) : (
            <>
              Height gives {signed(perDay(k.height))} μs a day and speed {signed(perDay(k.speed))} μs.{' '}
              {Math.abs(slow) < 0.02 ? <>{k.total > 0 ? 'Gravity wins: the clock runs fast.' : 'Speed wins: the clock runs slow.'} Build it {k.total > 0 ? 'slow' : 'fast'} on purpose until it keeps step.</> : <>Your clock is still too {daily > 0 ? 'fast' : 'slow'}. Keep adjusting.</>}
            </>
          )}
        </Callout>
      </DemoControls>
      <Keep name="orbit" value={r / 1e6} min={NEAR / 1e6} max={FAR / 1e6} onRestore={(v) => setR(v * 1e6)} />
    </DemoFrame>
  );
}
