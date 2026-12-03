'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawFunction,
  drawLabel,
  drawPoint,
  drawSegment,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { integrate } from '@/lib/calculus/numeric';

/**
 * A car on a road and the graph of its position s(t). The speedometer shows
 * the instantaneous velocity s′(t), the slope of the tangent at the
 * playhead; a scrubbable window [t₀, t₁] gives the average velocity, the
 * slope of the secant. Squeeze the window and the two agree.
 */

const HEIGHT = 420;
const ROAD_H = 96;
const T = 10;
const V_MAX = 40;

type JourneyId = 'steady' | 'brake' | 'traffic' | 'commute';

interface Journey {
  label: string;
  s: (t: number) => number;
  v: (t: number) => number;
  blurb: string;
}

// stop-and-go: three cycles, each moving for 70% of its time then standing still
const CYCLE = T / 3;
const MOVE = 0.7 * CYCLE;
const C = 120 / (3 * (MOVE / 2));

const JOURNEYS: Record<JourneyId, Journey> = {
  steady: {
    label: 'Steady',
    s: (t) => 12 * t,
    v: () => 12,
    blurb: 'A straight-line graph: the slope is the same everywhere, so every window gives the same average and the speedometer never moves.',
  },
  brake: {
    label: 'Accelerate, then brake',
    s: (t) => 24 * (t / 2 - (T / (4 * Math.PI)) * Math.sin((2 * Math.PI * t) / T)),
    v: (t) => 24 * Math.sin((Math.PI * t) / T) ** 2,
    blurb: 'The graph is steepest in the middle, where the car is fastest, and flat at both ends, where it is at rest.',
  },
  traffic: {
    label: 'Stop-and-go traffic',
    s: (t) => {
      const k = Math.min(2, Math.floor(t / CYCLE));
      const u = Math.min(t - k * CYCLE, MOVE);
      return k * C * (MOVE / 2) + C * (u / 2 - (MOVE / (4 * Math.PI)) * Math.sin((2 * Math.PI * u) / MOVE));
    },
    v: (t) => {
      const u = t - Math.min(2, Math.floor(t / CYCLE)) * CYCLE;
      return u < MOVE ? C * Math.sin((Math.PI * u) / MOVE) ** 2 : 0;
    },
    blurb: 'Flat stretches of the graph are the stops: position constant, velocity zero, even though the average over a long window is not.',
  },
  commute: {
    label: 'There and back',
    s: (t) => 60 * (1 - Math.cos((2 * Math.PI * t) / T)),
    v: (t) => ((120 * Math.PI) / T) * Math.sin((2 * Math.PI * t) / T),
    blurb: 'On the way home the graph slopes down and the velocity is negative. Distance travelled keeps growing; displacement does not.',
  },
};

const fmt = (v: number, d = 1) => (Math.abs(v) < 0.05 && d <= 1 ? '0.0' : v.toFixed(d)).replace('-', '−');

export function PositionAndVelocity() {
  const [journeyId, setJourneyId] = useState<JourneyId>('brake');
  const [t, setT] = useState(3);
  const [t0, setT0] = useState(2);
  const [t1, setT1] = useState(6);
  const [playing, setPlaying] = useState(false);
  const [squeezing, setSqueezing] = useState(false);
  const [rate, setRate] = useState(1);
  const viewRef = useRef<PlotView | null>(null);
  const dragRef = useRef<'t' | 't0' | 't1' | null>(null);
  const journey = JOURNEYS[journeyId];

  const sRange = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i <= 200; i++) {
      const s = journey.s((T * i) / 200);
      lo = Math.min(lo, s);
      hi = Math.max(hi, s);
    }
    return [lo, hi] as const;
  }, [journey]);

  const s = journey.s(t);
  const v = journey.v(t);
  const avg = (journey.s(t1) - journey.s(t0)) / (t1 - t0);
  const distance = useMemo(() => integrate((u) => Math.abs(journey.v(u)), 0, t, 1e-7), [journey, t]);

  useAnimationFrame((dt) => {
    if (playing) {
      const next = t + dt * rate;
      if (next >= T) {
        setT(T);
        setPlaying(false);
      } else setT(next);
    }
    if (squeezing) {
      const half = ((t1 - t0) / 2) * Math.exp(-1.6 * dt);
      const centre = clamp(t, 0.02, T - 0.02);
      if (half < 0.01) setSqueezing(false);
      setT0(Math.max(0, centre - Math.max(half, 0.01)));
      setT1(Math.min(T, centre + Math.max(half, 0.01)));
    }
  }, playing || squeezing);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      // ---- the road
      const pad = 28;
      const roadX = (pos: number) => pad + ((pos - sRange[0]) / (sRange[1] - sRange[0] || 1)) * (width - 2 * pad);
      const roadY = 54;
      ctx.fillStyle = '#1e1e33';
      ctx.fillRect(0, roadY - 18, width, 36);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.setLineDash([10, 10]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, roadY);
      ctx.lineTo(width, roadY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let m = Math.ceil(sRange[0] / 20) * 20; m <= sRange[1]; m += 20) {
        const x = roadX(m);
        ctx.fillRect(x - 0.5, roadY + 18, 1, 5);
        ctx.fillText(`${m} m`, x, roadY + 24);
      }
      // the window [t₀, t₁] as a displacement bracket
      const xa = roadX(journey.s(t0));
      const xb = roadX(journey.s(t1));
      ctx.strokeStyle = INK.violet;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xa, roadY - 30);
      ctx.lineTo(xa, roadY - 22);
      ctx.lineTo(xb, roadY - 22);
      ctx.lineTo(xb, roadY - 30);
      ctx.stroke();
      // breadcrumbs every quarter second: spacing is speed
      ctx.globalCompositeOperation = 'lighter';
      for (let u = 0; u <= t + 1e-9; u += 0.25) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.beginPath();
        ctx.arc(roadX(journey.s(u)), roadY + 10, 2, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      // the car, facing its direction of travel
      const heading = [v, journey.v(Math.min(T, t + 0.05)), journey.v(Math.max(0, t - 0.05))].find((w) => Math.abs(w) > 1e-9) ?? 1;
      const dir = heading < 0 ? -1 : 1;
      const cx = roadX(s);
      ctx.save();
      ctx.translate(cx, roadY - 6);
      ctx.scale(dir, 1);
      ctx.fillStyle = INK.f;
      ctx.beginPath();
      ctx.roundRect(-16, -6, 32, 11, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-9, -13, 16, 8, 3);
      ctx.fill();
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(1, -11, 5, 5);
      ctx.fillStyle = INK.highlight;
      ctx.fillRect(14, -3, 3, 3);
      ctx.fillStyle = '#0f172a';
      for (const wx of [-9, 9]) {
        ctx.beginPath();
        ctx.arc(wx, 6, 3.5, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.restore();

      // ---- the graph of s(t)
      ctx.save();
      ctx.translate(0, ROAD_H);
      const gh = height - ROAD_H;
      const span = sRange[1] - sRange[0];
      const view = makeView({ xMin: -0.4, xMax: T + 0.3, yMin: sRange[0] - 0.12 * span - 2, yMax: sRange[1] + 0.12 * span + 2 }, width, gh);
      viewRef.current = view;
      ctx.beginPath();
      ctx.rect(0, 0, width, gh);
      ctx.clip();
      ctx.fillStyle = INK.panel;
      ctx.fillRect(0, 0, width, gh);
      // window band
      ctx.fillStyle = 'rgba(167, 139, 250, 0.10)';
      ctx.fillRect(view.sx(t0), 0, view.sx(t1) - view.sx(t0), gh);
      drawAxes(ctx, view, { xLabel: 't (s)', yLabel: 's (m)' });
      drawFunction(ctx, view, journey.s, { color: 'rgba(56, 189, 248, 0.35)', from: 0, to: T, width: 2 });
      drawFunction(ctx, view, journey.s, { from: 0, to: t, width: 2.5 });
      // secant over the window
      const sa = journey.s(t0);
      const sb = journey.s(t1);
      drawSegment(ctx, view, t0, sa, t1, sb, { color: INK.violet, width: 2 });
      drawPoint(ctx, view, t0, sa, { color: INK.violet, r: 4.5 });
      drawPoint(ctx, view, t1, sb, { color: INK.violet, r: 4.5 });
      for (const [tt, name] of [[t0, 't₀'], [t1, 't₁']] as const) {
        drawSegment(ctx, view, tt, view.yMin, tt, view.yMax, { color: 'rgba(167, 139, 250, 0.45)', width: 1, dash: [3, 4] });
        drawLabel(ctx, view, name, tt, view.yMin, { color: INK.violet, align: 'center', dx: 0, dy: -4 });
      }
      // playhead and tangent
      drawSegment(ctx, view, t, view.yMin, t, view.yMax, { color: 'rgba(248, 250, 252, 0.35)', width: 1 });
      const reach = 1.4;
      drawSegment(ctx, view, t - reach, s - v * reach, t + reach, s + v * reach, { color: INK.df, width: 2.25 });
      drawPoint(ctx, view, t, s, { color: INK.white, r: 5.5 });
      ctx.restore();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.beginPath();
      ctx.moveTo(0, ROAD_H + 0.5);
      ctx.lineTo(width, ROAD_H + 0.5);
      ctx.stroke();
    },
    [journey, sRange, t, t0, t1, s, v]
  );

  const dial = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const cx = width / 2;
      const cy = height * 0.56;
      const r = Math.min(width, height) * 0.4;
      // −V_MAX at 225°, 0 straight up, +V_MAX at −45° (clockwise sweep)
      const angle = (vel: number) => Math.PI * 1.5 + (clamp(vel, -V_MAX, V_MAX) / V_MAX) * Math.PI * 0.75;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#1e1e33';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(cx, cy, r, angle(-V_MAX), angle(V_MAX));
      ctx.stroke();
      // colour the arc from 0 to the current velocity
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.5)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.min(angle(0), angle(v)), Math.max(angle(0), angle(v)));
      ctx.stroke();
      ctx.lineCap = 'butt';
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let k = -V_MAX; k <= V_MAX; k += 10) {
        const a = angle(k);
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = k === 0 ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10));
        ctx.lineTo(cx + Math.cos(a) * (r + 6), cy + Math.sin(a) * (r + 6));
        ctx.stroke();
        ctx.fillStyle = INK.muted;
        ctx.fillText(String(k).replace('-', '−'), cx + Math.cos(a) * (r - 22), cy + Math.sin(a) * (r - 22));
      }
      const needle = (vel: number, color: string, w: number, len: number) => {
        const a = angle(vel);
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
        ctx.stroke();
        ctx.lineCap = 'butt';
      };
      needle(avg, 'rgba(167, 139, 250, 0.85)', 3, r * 0.7);
      needle(v, INK.df, 3.5, r * 0.88);
      ctx.fillStyle = INK.white;
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.font = 'bold 18px ui-monospace, monospace';
      ctx.fillStyle = INK.df;
      ctx.fillText(fmt(v), cx, cy + r * 0.45);
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = INK.muted;
      ctx.fillText('velocity, m/s', cx, cy + r * 0.45 + 17);
      ctx.fillStyle = INK.violet;
      ctx.fillText(`average ${fmt(avg)}`, cx, height - 10);
    },
    [v, avg]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px, py] = pointerPos(e);
    if (py < ROAD_H) return;
    const d0 = Math.abs(px - view.sx(t0));
    const d1 = Math.abs(px - view.sx(t1));
    const dt = Math.abs(px - view.sx(t));
    dragRef.current = dt < 12 ? 't' : d0 < 12 && d0 <= d1 ? 't0' : d1 < 12 ? 't1' : 't';
    setPlaying(false);
    setSqueezing(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    onPointerMove(e);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view || !dragRef.current) return;
    const x = clamp(view.wx(pointerPos(e)[0]), 0, T);
    if (dragRef.current === 't') setT(x);
    else if (dragRef.current === 't0') setT0(Math.min(x, t1 - 0.02));
    else setT1(Math.max(x, t0 + 0.02));
  };

  const width = t1 - t0;
  const close = Math.abs(avg - journey.v((t0 + t1) / 2)) < 0.05;

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[1fr_220px]">
        <canvas
          ref={canvasRef}
          className="block w-full cursor-ew-resize touch-none"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="A car on a road above the graph of its position against time, with the tangent at the playhead and a secant across a time window"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => (dragRef.current = null)}
          onPointerCancel={() => (dragRef.current = null)}
        />
        <canvas
          ref={dial.canvasRef}
          className="block h-[220px] w-full border-t md:h-[420px] md:border-l md:border-t-0"
          role="img"
          aria-label={`Speedometer reading ${fmt(v)} metres per second, with the window average ${fmt(avg)} metres per second`}
        />
      </div>
      <DemoControls>
        <OptionGroup<JourneyId>
          aria-label="Journey"
          value={journeyId}
          onValueChange={(id) => {
            setJourneyId(id);
            setPlaying(false);
          }}
          options={(Object.keys(JOURNEYS) as JourneyId[]).map((k) => ({ value: k, label: JOURNEYS[k].label }))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={`${fmt(t, 2)} s`} label="time t" />
          <DemoStat value={`${fmt(s)} m`} label="position s(t)" />
          <DemoStat value={`${fmt(distance)} m`} label="distance travelled" />
          <DemoStat value={`${fmt(avg, 2)}`} label="average velocity on [t₀, t₁] (m/s)" tone="violet" />
          <DemoStat value={`${fmt(v, 2)}`} label="instantaneous velocity s′(t) (m/s)" tone="rose" />
        </div>
        <LabeledSlider label="Time t" value={t} displayValue={`${t.toFixed(2)} s`} min={0} max={T} step={0.01} onValueChange={(x) => {
          setPlaying(false);
          setT(x);
        }} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Window start t₀" value={t0} displayValue={`${t0.toFixed(2)} s`} min={0} max={T} step={0.01} tone="violet" onValueChange={(x) => {
            setSqueezing(false);
            setT0(Math.min(x, t1 - 0.02));
          }} />
          <LabeledSlider label="Window end t₁" value={t1} displayValue={`${t1.toFixed(2)} s`} min={0} max={T} step={0.01} tone="violet" onValueChange={(x) => {
            setSqueezing(false);
            setT1(Math.max(x, t0 + 0.02));
          }} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && t >= T) setT(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => setSqueezing(true)} tone="violet">
            Squeeze the window onto t
          </ActionButton>
          <OptionGroup<number>
            aria-label="Playback speed"
            value={rate}
            onValueChange={setRate}
            options={[
              { value: 0.25, label: '¼×' },
              { value: 1, label: '1×' },
              { value: 2, label: '2×' },
            ]}
          />
        </div>
        <DemoCallout>
          Over the {width.toFixed(2)} s window the car averages {fmt(avg, 2)} m/s: the slope of the violet secant.
          {close && width < 0.2
            ? ' The window is so narrow that the average is the speedometer reading to within a few hundredths: the secant has become the tangent.'
            : ' The speedometer reads the slope of the pink tangent at a single instant. Squeeze the window around the playhead and the two numbers meet.'}{' '}
          {journey.blurb}
        </DemoCallout>
        <DemoNote>
          Drag on the graph to move the playhead, or grab a dashed window edge. The dots on the road mark the car’s
          position every quarter second, so they spread out when it is fast and bunch up when it is slow. The pink
          needle is s′(t); the violet one is the window’s average.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
