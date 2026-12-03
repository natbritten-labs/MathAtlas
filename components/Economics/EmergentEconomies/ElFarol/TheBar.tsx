'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { attendanceSeries, createBar, playWeek, type Bar, type Week } from '@/lib/economics/emergent-economies/el-farol';
import { Playback } from '../shared/Playback';
import { BAD, FONT, GOOD, GROUP, TINY, panel, useOnScreen, yTicks, type Box } from '../shared/sim';

/**
 * The El Farol bar, week by week. A hundred people live in town; each week
 * every one consults the rule of thumb that has forecast best lately and
 * walks to the bar only if it predicts room. The sign glows green when the
 * night is good (at most sixty inside) and red when it is packed. Below,
 * the weekly attendance bounces around the capacity line, never settling
 * and never drifting away, with nobody coordinating anything.
 */

const HEIGHT = 470;
const SCENE = 290;
const SHOW_WEEKS = 80;
type Speed = 'slow' | 'normal' | 'fast';
/** weeks per second */
const RATE: Record<Speed, number> = { slow: 0.4, normal: 1, fast: 12 };
const SPEEDS = [
  { value: 'slow' as const, label: 'Slow' },
  { value: 'normal' as const, label: 'Normal' },
  { value: 'fast' as const, label: 'Fast' },
];

export function TheBar() {
  const [capacity, setCapacity] = useState(60);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const [initial] = useState(() => createBar({ seed: 3 }));
  const barRef = useRef<Bar>(initial);
  const weekRef = useRef<Week | null>(null);
  /** progress through the current week, 0…1; 1 means everyone is home */
  const phaseRef = useRef(1);
  const seedRef = useRef(3);
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  function nextWeek() {
    barRef.current.capacity = capacity;
    weekRef.current = playWeek(barRef.current);
    setVersion((v) => v + 1);
  }

  useAnimationFrame((dt) => {
    const before = phaseRef.current;
    let phase = before + dt * RATE[speed];
    if (phase >= 1) {
      // a week ends and the next begins at once while playing
      phase -= Math.floor(phase);
      nextWeek();
    }
    phaseRef.current = phase;
    redraw();
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const bar = barRef.current;
      const week = weekRef.current;
      const phase = phaseRef.current;
      const fast = RATE[speed] > 3;
      // walking out (0–0.35), inside (0.35–0.7), walking home (0.7–1)
      const out = fast ? 1 : smooth(Math.min(1, phase / 0.35));
      const back = fast ? 0 : smooth(Math.max(0, (phase - 0.7) / 0.3));
      const along = playing || phase < 1 ? out * (1 - back) : 0;
      const inside = week && (fast || (phase > 0.3 && phase < 0.78));
      const fun = week ? week.attendance <= bar.capacity : true;
      // town: ten rows of ten houses
      const townW = Math.min(width * 0.42, 320);
      const town: Box = { x: 16, y: 40, w: townW, h: SCENE - 60 };
      drawScreenText(ctx, 'Town', town.x, 14, { color: ECON.muted, font: FONT });
      const home = (i: number): [number, number] => [town.x + ((i % 10) + 0.5) * (town.w / 10), town.y + (Math.floor(i / 10) + 0.5) * (town.h / 10)];
      ctx.fillStyle = 'rgba(148, 163, 184, 0.10)';
      for (let i = 0; i < 100; i++) {
        const [hx, hy] = home(i);
        ctx.fillRect(hx - 6, hy - 2, 12, 9);
      }
      // the bar
      const bw = Math.min(width * 0.38, 300);
      const bx = width - bw - 16;
      const by = 46;
      const bh = SCENE - 66;
      const glow = inside ? (fun ? GOOD : BAD) : 'rgba(148, 163, 184, 0.5)';
      ctx.save();
      ctx.shadowColor = glow;
      ctx.shadowBlur = inside ? 22 : 0;
      ctx.strokeStyle = glow;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 10);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = inside ? (fun ? 'rgba(52, 211, 153, 0.08)' : 'rgba(244, 63, 94, 0.10)') : 'rgba(148, 163, 184, 0.04)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 10);
      ctx.fill();
      ctx.save();
      ctx.shadowColor = glow;
      ctx.shadowBlur = 12;
      drawScreenText(ctx, 'EL FAROL', bx + bw / 2, by - 30, { color: inside ? glow : ECON.text, align: 'center', font: 'bold 16px ui-sans-serif, system-ui, sans-serif' });
      ctx.restore();
      if (inside && week)
        drawScreenText(ctx, `${week.attendance} inside: ${fun ? 'a good night' : 'too crowded'}`, bx + bw / 2, by + bh + 6, { color: glow, align: 'center', font: FONT });
      // seat k of the goers inside, filling a 10 × 10 grid
      const seat = (k: number): [number, number] => [bx + 14 + ((k % 10) + 0.5) * ((bw - 28) / 10), by + 14 + (Math.floor(k / 10) + 0.5) * ((bh - 28) / 10)];
      let k = 0;
      for (let i = 0; i < 100; i++) {
        const [hx, hy] = home(i);
        const goes = week?.went[i] === 1;
        let px = hx;
        let py = hy;
        if (goes) {
          const [sx, sy] = seat(k++);
          px = hx + (sx - hx) * along;
          py = hy + (sy - hy) * along - Math.sin(Math.PI * along) * 18;
        }
        person(ctx, px, py, goes ? (inside ? glow : GROUP.a) : 'rgba(148, 163, 184, 0.45)');
      }
      // attendance chart
      const cBox: Box = { x: 10, y: SCENE, w: width - 20, h: height - SCENE - 10 };
      const b = panel(ctx, cBox, 'Attendance, week by week', { padLeft: 30, padBottom: 14 });
      yTicks(ctx, b, [0, 50, 100], 0, 100, (v) => String(v));
      const series = attendanceSeries(bar).slice(-SHOW_WEEKS);
      const colW = b.w / SHOW_WEEKS;
      for (let j = 0; j < series.length; j++) {
        const a = series[j];
        const h = (a / 100) * b.h;
        ctx.fillStyle = a <= bar.capacity ? 'rgba(52, 211, 153, 0.75)' : 'rgba(244, 63, 94, 0.75)';
        ctx.fillRect(b.x + j * colW + 0.5, b.y + b.h - h, Math.max(1, colW - 1.5), h);
      }
      const cy = b.y + b.h - (bar.capacity / 100) * b.h;
      ctx.strokeStyle = ECON.price;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(b.x, cy);
      ctx.lineTo(b.x + b.w, cy);
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, `capacity ${bar.capacity}`, b.x + b.w, cy - 3, { color: ECON.price, align: 'right', baseline: 'bottom', font: TINY });
    },
    [capacity, speed, playing]
  );

  const bar = barRef.current;
  const all = attendanceSeries(bar);
  const recent = all.slice(-50);
  const mean = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
  const good = recent.filter((a) => a <= bar.capacity).length;
  const last = weekRef.current;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`The El Farol bar after ${bar.week} weeks. ${last ? `Last week ${last.attendance} went.` : ''} Average attendance over recent weeks ${mean.toFixed(0)} against a capacity of ${bar.capacity}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={bar.week} label="weeks" />
          <DemoStat value={last ? last.attendance : '–'} label="went last week" alarming={!!last && last.attendance > bar.capacity} />
          <DemoStat value={recent.length ? mean.toFixed(1) : '–'} label="average, last 50 weeks" tone="amber" />
          <DemoStat value={recent.length ? `${good} of ${recent.length}` : '–'} label="good nights, last 50 weeks" tone="emerald" />
        </div>
        <DemoCallout>
          {bar.week === 0 ? (
            <>
              Everyone wants to go if the bar won’t be crowded, and stay home if it will. There is no forecast that everyone
              could share and be right: if all expect a quiet night, all go. Press Play.
            </>
          ) : bar.week < 25 ? (
            <>Each person trusts whichever of their rules of thumb has been most accurate lately. Rules that keep missing lose their followers.</>
          ) : (
            <>
              Over the last 50 weeks the average was {mean.toFixed(1)}, close to the capacity of {bar.capacity}, though no one
              aimed for it and nobody knows anyone else’s rules. Drag the capacity and the crowd follows it.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Bar is fun with at most this many people" value={capacity} min={20} max={80} step={5} tone="amber" onValueChange={setCapacity} />
        <Playback
          playing={playing}
          onPlayingChange={(p) => {
            if (!p) phaseRef.current = 1;
            setPlaying(p);
          }}
          onStep={() => {
            nextWeek();
            phaseRef.current = 0.5;
            redraw();
          }}
          stepLabel="One week"
          onReset={() => {
            setPlaying(false);
            seedRef.current++;
            barRef.current = createBar({ seed: seedRef.current, capacity });
            weekRef.current = null;
            phaseRef.current = 1;
            setVersion((v) => v + 1);
          }}
          speed={speed}
          speeds={SPEEDS}
          onSpeedChange={setSpeed}
        />
        <DemoNote>
          Each of the 100 people holds 6 rules drawn from a pool of about 140: same as last week, same as two to five weeks ago,
          the mirror image of a past week, averages and trends over recent weeks, and weighted mixes of the last three weeks.
          Every week each rule is scored against the actual attendance, with recent weeks counting most.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

/** A small figure: head and body. */
function person(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y - 4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x - 2.4, y - 0.5, 4.8, 7, 2);
  ctx.fill();
}
