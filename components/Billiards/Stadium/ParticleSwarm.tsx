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
import { type Ball, advance } from '@/lib/billiards/table';
import { mulberry32 } from '@/lib/frontier-geometry/rupert';
import { INK, drawTable, fitView, prepareCanvas, useAnimationLoop } from '../shared/canvas';
import { type TableKey, getTable } from '../shared/tables';

/**
 * Thousands of balls released from one small spot, nearly in step. In an
 * ellipse they stay in a tidy band for ever. In the stadium they smear out
 * until the whole table is evenly grey — mixing, the property that makes the
 * stadium a model for a gas.
 */

const HEIGHT = 420;

function release(key: TableKey, count: number): Ball[] {
  const rand = mulberry32(7);
  const { box } = getTable(key);
  const cx = key === 'mushroom' ? 0.15 : box.xMin * 0.45;
  const cy = key === 'mushroom' ? -0.6 : box.yMin * 0.35;
  const balls: Ball[] = [];
  for (let i = 0; i < count; i++) {
    const r = 0.04 * Math.sqrt(rand());
    const a = rand() * 2 * Math.PI;
    const th = 0.9 + (rand() - 0.5) * 0.08;
    balls.push({ pos: { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }, dir: { x: Math.cos(th), y: Math.sin(th) } });
  }
  return balls;
}

/** Fraction of an occupancy grid's cells that contain at least one ball. */
function coverage(balls: Ball[], box: { xMin: number; xMax: number; yMin: number; yMax: number }, inside: Set<number>) {
  const N = 24;
  const hit = new Set<number>();
  for (const b of balls) {
    const i = Math.floor(((b.pos.x - box.xMin) / (box.xMax - box.xMin)) * N);
    const j = Math.floor(((b.pos.y - box.yMin) / (box.yMax - box.yMin)) * N);
    const k = j * N + i;
    if (inside.has(k)) hit.add(k);
  }
  return hit.size / inside.size;
}

export function ParticleSwarm() {
  const [key, setKey] = useState<TableKey>('stadium');
  const [count, setCount] = useState(3000);
  const [speed, setSpeed] = useState(1.5);
  const [running, setRunning] = useState(true);
  const [stats, setStats] = useState({ t: 0, cover: 0 });
  const ballsRef = useRef<Ball[]>(release('stadium', 3000));
  const timeRef = useRef(0);
  const insideRef = useRef<Set<number> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef(0);

  const reset = useCallback((k: TableKey, n: number) => {
    ballsRef.current = release(k, n);
    timeRef.current = 0;
    insideRef.current = null;
    setStats({ t: 0, cover: 0 });
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prepared = prepareCanvas(canvas);
    if (!prepared) return;
    const { ctx, width, height } = prepared;
    const entry = getTable(key);
    const view = fitView(entry.box, width, height, 16);
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    drawTable(ctx, view, entry.table.walls, entry.table.obstacles);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(52, 211, 153, 0.55)';
    for (const b of ballsRef.current) {
      const [x, y] = view.toScreen(b.pos);
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  }, [key]);

  const ensureInside = () => {
    if (insideRef.current) return insideRef.current;
    // Cells of the coverage grid whose centre is reached by a long single orbit.
    const entry = getTable(key);
    const N = 24;
    const set = new Set<number>();
    let ball: Ball = { pos: { x: (entry.box.xMin + entry.box.xMax) / 2 + 0.01, y: (entry.box.yMin + entry.box.yMax) / 2 + 0.013 }, dir: { x: Math.cos(0.77), y: Math.sin(0.77) } };
    if (key === 'sinai') ball = { pos: { x: 0.8, y: 0.83 }, dir: ball.dir };
    if (key === 'mushroom') ball = { pos: { x: 0.05, y: -0.5 }, dir: ball.dir };
    for (let k = 0; k < 20000; k++) {
      ball = advance(entry.table, ball, 0.05).ball;
      const i = Math.floor(((ball.pos.x - entry.box.xMin) / (entry.box.xMax - entry.box.xMin)) * N);
      const j = Math.floor(((ball.pos.y - entry.box.yMin) / (entry.box.yMax - entry.box.yMin)) * N);
      set.add(j * N + i);
    }
    insideRef.current = set;
    return set;
  };

  useAnimationLoop((dt) => {
    const { table, box } = getTable(key);
    const step = dt * speed;
    ballsRef.current = ballsRef.current.map((b) => advance(table, b, step).ball);
    timeRef.current += step;
    draw();
    if (++frameRef.current % 10 === 0) setStats({ t: timeRef.current, cover: coverage(ballsRef.current, box, ensureInside()) });
  }, running);

  React.useEffect(() => {
    draw();
  }, [draw]);

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} aria-label="Thousands of balls released from one spot spreading through a table" />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={stats.t.toFixed(1)} label="time" />
          <DemoStat value={`${Math.round(stats.cover * 100)}%`} label="of the table's cells occupied" />
          <DemoStat value={count.toLocaleString()} label="balls" />
        </div>
        <OptionGroup<TableKey>
          aria-label="Table"
          value={key}
          onValueChange={(k) => {
            setKey(k);
            reset(k, count);
          }}
          options={(['ellipse', 'stadium', 'sinai', 'mushroom'] as TableKey[]).map((k) => ({ value: k, label: getTable(k).label }))}
        />
        <LabeledSlider label="Speed" value={speed} min={0.25} max={5} step={0.25} onValueChange={setSpeed} />
        <LabeledSlider
          label="Balls"
          value={count}
          min={500}
          max={6000}
          step={500}
          onValueChange={(n) => {
            setCount(n);
            reset(key, n);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => reset(key, count)}>Release again</ActionButton>
        </div>
        <DemoNote>
          Every ball starts within 0.04 of the same point, heading within 2.5° of the same direction.
          Occupancy counts how many cells of a 24 × 24 grid hold at least one ball, out of the cells a
          single long orbit visits. Balls released in the mushroom’s stem spread chaotically too, but
          in the phase portrait below they never enter the orderly orbits that circle the cap.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
