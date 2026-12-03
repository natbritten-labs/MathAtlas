'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { type Vec, launchFromBoundary, shoot } from '@/lib/billiards/table';
import { INK, categorical, drawTable, fitView, pointerPos, polyline, prepareCanvas } from './canvas';
import { type TableKey, getTable } from './tables';

/**
 * Birkhoff's phase portrait. Each bounce is a dot at (where on the wall,
 * cosine of the angle it leaves at). An orderly table draws curves; a chaotic
 * one sprays a single orbit across a whole region. Click the portrait to
 * launch a new ball from that point.
 */

const HEIGHT = 360;
const BOUNCES = 2500;

interface Orbit {
  dots: { s: number; p: number }[];
  path: Vec[];
  colour: number;
}

function launch(key: TableKey, s: number, p: number, colour: number): Orbit {
  const { table } = getTable(key);
  const ball = launchFromBoundary(table, s, p);
  const hits = shoot(table, ball.pos, ball.dir, BOUNCES);
  return {
    dots: hits.filter((h) => !Number.isNaN(h.s)).map((h) => ({ s: h.s, p: h.p })),
    path: [ball.pos, ...hits.slice(0, 80).map((h) => h.point)],
    colour,
  };
}

function seed(key: TableKey): Orbit[] {
  const starts: [number, number][] =
    key === 'circle' || key === 'ellipse'
      ? [0.05, 0.2, 0.35, 0.5, 0.62, 0.75, 0.85, 0.93].map((p, i) => [0.03 + i * 0.07, p])
      : key === 'mushroom'
        ? [
            [0.55, 0.85],
            [0.6, 0.7],
            [0.62, 0.55],
            [0.05, 0.3],
          ]
        : [[0.1, 0.3]];
  return starts.map(([s, p], i) => launch(key, s, p, i));
}

export function PhasePortrait({ tables, initial }: { tables: TableKey[]; initial?: TableKey }) {
  const [key, setKey] = useState<TableKey>(initial ?? tables[0]);
  const [orbits, setOrbits] = useState<Orbit[]>(() => seed(initial ?? tables[0]));
  const tableRef = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef<HTMLCanvasElement>(null);
  const entry = getTable(key);

  useEffect(() => {
    setOrbits(seed(key));
  }, [key]);

  const drawAll = useCallback(() => {
    const tc = tableRef.current && prepareCanvas(tableRef.current);
    if (tc) {
      const { ctx, width, height } = tc;
      const view = fitView(entry.box, width, height, 16);
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      drawTable(ctx, view, entry.table.walls, entry.table.obstacles);
      const last = orbits[orbits.length - 1];
      if (last) {
        ctx.strokeStyle = categorical(last.colour, 0.75);
        ctx.lineWidth = 1;
        polyline(ctx, view, last.path);
        ctx.stroke();
      }
    }
    const pc = phaseRef.current && prepareCanvas(phaseRef.current);
    if (pc) {
      const { ctx, width, height } = pc;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const pad = 22;
      const W = width - 2 * pad;
      const H = height - 2 * pad;
      ctx.strokeStyle = INK.grid;
      ctx.strokeRect(pad, pad, W, H);
      ctx.beginPath();
      ctx.moveTo(pad, pad + H / 2);
      ctx.lineTo(pad + W, pad + H / 2);
      ctx.stroke();
      for (const o of orbits) {
        ctx.fillStyle = categorical(o.colour, 0.8);
        for (const d of o.dots) ctx.fillRect(pad + d.s * W - 0.6, pad + (1 - d.p) * 0.5 * H - 0.6, 1.3, 1.3);
      }
      ctx.fillStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui';
      ctx.fillText('position along the wall →', pad, height - 6);
      ctx.save();
      ctx.translate(11, pad + H);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('cos(angle) →', 0, 0);
      ctx.restore();
    }
  }, [entry, orbits]);

  useEffect(() => {
    drawAll();
    const ro = new ResizeObserver(drawAll);
    if (tableRef.current) ro.observe(tableRef.current);
    if (phaseRef.current) ro.observe(phaseRef.current);
    return () => ro.disconnect();
  }, [drawAll]);

  const totalDots = useMemo(() => orbits.reduce((n, o) => n + o.dots.length, 0), [orbits]);

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border md:grid-cols-[2fr_3fr]">
        <canvas ref={tableRef} className="block w-full bg-[#0a0a1a]" style={{ height: HEIGHT }} aria-label="The table with the most recent orbit" />
        <canvas
          ref={phaseRef}
          className="block w-full cursor-crosshair bg-[#0a0a1a]"
          style={{ height: HEIGHT }}
          aria-label="Phase portrait; click to launch a ball from that point"
          onClick={(e) => {
            const [x, y] = pointerPos(e);
            const r = e.currentTarget.getBoundingClientRect();
            const pad = 22;
            const s = (x - pad) / (r.width - 2 * pad);
            const p = 1 - (2 * (y - pad)) / (r.height - 2 * pad);
            if (s < 0 || s > 1 || Math.abs(p) >= 1) return;
            setOrbits((os) => [...os.slice(-24), launch(key, s, p, os.length ? os[os.length - 1].colour + 1 : 0)]);
          }}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={orbits.length} label="orbits" />
          <DemoStat value={totalDots.toLocaleString()} label="bounces plotted" />
          <DemoStat value={BOUNCES.toLocaleString()} label="bounces per orbit" />
        </div>
        <OptionGroup
          aria-label="Table"
          value={key}
          onValueChange={setKey}
          options={tables.map((t) => ({ value: t, label: getTable(t).label }))}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setOrbits([])}>Clear</ActionButton>
          <ActionButton onClick={() => setOrbits(seed(key))}>Reset</ActionButton>
        </div>
        <DemoNote>
          Horizontal: where the ball hits, as a fraction of the way round the wall. Vertical: the
          cosine of the angle it leaves at, from gliding one way (top) through straight across
          (middle) to gliding the other way (bottom). Each orbit is one colour.
          {entry.table.obstacles.length ? ' Bounces off the central disc are not plotted.' : ''}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
