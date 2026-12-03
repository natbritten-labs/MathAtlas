'use client';

import React, { useCallback, useRef, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { type Ball, type Vec, advance, launchFromBoundary } from '@/lib/billiards/table';
import { INK, dot, drawTable, fitView, polyline, prepareCanvas, useAnimationLoop } from '../shared/canvas';
import { type TableKey, getTable } from '../shared/tables';
import { fillMathText } from '@/lib/math-text';

/**
 * Two balls launched a hair apart. In an ellipse the gap grows in proportion
 * to time; in the stadium it roughly doubles every few bounces until the two
 * balls have nothing to do with each other. The chart plots the gap on a
 * logarithmic scale, where exponential growth is a straight line.
 */

const HEIGHT = 330;
const CHART = 150;
const TRAIL = 60;
const MAX_TIME = 80;

interface State {
  a: Ball;
  b: Ball;
  t: number;
  trailA: Vec[];
  trailB: Vec[];
  history: { t: number; gap: number }[];
}

function start(key: TableKey, exponent: number): State {
  const { table } = getTable(key);
  const a = launchFromBoundary(table, 0.07, 0.42);
  const b = { pos: { x: a.pos.x + 10 ** -exponent, y: a.pos.y }, dir: a.dir };
  return { a, b, t: 0, trailA: [a.pos], trailB: [b.pos], history: [{ t: 0, gap: 10 ** -exponent }] };
}

export function TwinBalls() {
  const [key, setKey] = useState<TableKey>('stadium');
  const [exponent, setExponent] = useState(9);
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);
  const stateRef = useRef<State>(start('stadium', 9));
  const tableCanvas = useRef<HTMLCanvasElement>(null);
  const chartCanvas = useRef<HTMLCanvasElement>(null);

  const reset = useCallback((k: TableKey, e: number) => {
    stateRef.current = start(k, e);
    setTick((n) => n + 1);
  }, []);

  const draw = useCallback(() => {
    const st = stateRef.current;
    const entry = getTable(key);
    const tc = tableCanvas.current && prepareCanvas(tableCanvas.current);
    if (tc) {
      const { ctx, width, height } = tc;
      const view = fitView(entry.box, width, height, 16);
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      drawTable(ctx, view, entry.table.walls, entry.table.obstacles);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.6)';
      polyline(ctx, view, [...st.trailA, st.a.pos]);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
      polyline(ctx, view, [...st.trailB, st.b.pos]);
      ctx.stroke();
      dot(ctx, view, st.a.pos, 6, INK.accent);
      dot(ctx, view, st.b.pos, 4, INK.cool);
    }
    const cc = chartCanvas.current && prepareCanvas(chartCanvas.current);
    if (cc) {
      const { ctx, width, height } = cc;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const pad = { l: 40, r: 10, t: 10, b: 20 };
      const W = width - pad.l - pad.r;
      const H = height - pad.t - pad.b;
      const lo = -12;
      const hi = 1;
      const y = (g: number) => pad.t + ((hi - Math.log10(Math.max(g, 1e-12))) / (hi - lo)) * H;
      const x = (t: number) => pad.l + (t / MAX_TIME) * W;
      ctx.strokeStyle = INK.grid;
      ctx.fillStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui';
      for (let e = lo; e <= hi; e += 3) {
        ctx.beginPath();
        ctx.moveTo(pad.l, y(10 ** e));
        ctx.lineTo(pad.l + W, y(10 ** e));
        ctx.stroke();
        fillMathText(ctx, `10^${e}`, 4, y(10 ** e) + 3);
      }
      ctx.fillText('time →', pad.l + W - 34, height - 5);
      ctx.strokeStyle = INK.warm;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      st.history.forEach((h, i) => {
        if (i) ctx.lineTo(x(h.t), y(h.gap));
        else ctx.moveTo(x(h.t), y(h.gap));
      });
      ctx.stroke();
    }
  }, [key]);

  useAnimationLoop((dt) => {
    const st = stateRef.current;
    if (st.t >= MAX_TIME) {
      draw();
      return;
    }
    const { table } = getTable(key);
    const step = dt * 4;
    const na = advance(table, st.a, step);
    const nb = advance(table, st.b, step);
    st.a = na.ball;
    st.b = nb.ball;
    st.t += step;
    if (na.bounces.length) st.trailA.push(...na.bounces);
    if (nb.bounces.length) st.trailB.push(...nb.bounces);
    if (st.trailA.length > TRAIL) st.trailA.splice(0, st.trailA.length - TRAIL);
    if (st.trailB.length > TRAIL) st.trailB.splice(0, st.trailB.length - TRAIL);
    st.history.push({ t: st.t, gap: Math.hypot(st.a.pos.x - st.b.pos.x, st.a.pos.y - st.b.pos.y) });
    draw();
    setTick((n) => (n + 1) % 1000000);
  }, running);

  React.useEffect(() => {
    draw();
  }, [draw]);

  const st = stateRef.current;
  const gap = Math.hypot(st.a.pos.x - st.b.pos.x, st.a.pos.y - st.b.pos.y);

  return (
    <DemoFrame>
      <canvas ref={tableCanvas} className="block w-full" style={{ height: HEIGHT }} aria-label="Two balls launched almost together" />
      <canvas ref={chartCanvas} className="block w-full border-t" style={{ height: CHART }} aria-label="Distance between the balls over time, logarithmic scale" />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={st.t.toFixed(1)} label="time (table widths)" />
          <DemoStat value={gap.toExponential(1)} label="distance between the balls" alarming={gap > 0.1} />
          <DemoStat value={`10^-${exponent}`} label="starting gap" />
        </div>
        <OptionGroup<TableKey>
          aria-label="Table"
          value={key}
          onValueChange={(k) => {
            setKey(k);
            reset(k, exponent);
          }}
          options={(['ellipse', 'circle', 'stadium', 'sinai'] as TableKey[]).map((k) => ({ value: k, label: getTable(k).label }))}
        />
        <LabeledSlider
          label="Starting gap"
          value={exponent}
          min={3}
          max={12}
          step={1}
          onValueChange={(e) => {
            setExponent(e);
            reset(key, e);
          }}
          displayValue={`10^-${exponent}`}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => reset(key, exponent)}>Restart</ActionButton>
        </div>
        <DemoNote>
          Both balls leave the same wall in the same direction; the blue one starts 10^-{exponent} to
          the right. On the logarithmic chart, a straight climbing line means the gap multiplies by
          the same factor in each unit of time — sensitive dependence on initial conditions.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
