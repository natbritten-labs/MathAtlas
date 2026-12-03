'use client';

import React, { useRef, useState } from 'react';
import type { Vec } from '@/lib/geometry/core';
import { bandLength, bandStep, flowStatus, prepareBand, windingAround, type FlowStatus, type Hole, type Outer } from '@/lib/poincare/loops';
import { useBoard, type Board } from '@/components/Geometry/shared/board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * Holes you cannot see from inside: a rubber band in a flat sheet with holes punched in it (tap to add
 * or remove them), in an annulus, or in a disc. Shrinking it is computed by `bandStep`; it shrinks to
 * a point unless it goes round a hole, and the winding number round each hole is shown beside it.
 */

type Region = 'sheet' | 'annulus' | 'disc';
type HandleId = 'h0' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'h7';
const IDS: HandleId[] = ['h0', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7'];

const SPACING = 0.05;
const EPSILON = 0.05;
const HOLE_R = 0.38;
const MAX_HOLES = 6;
const STEPS_PER_FRAME = 20;
const STEPS_PER_CLICK = 25;
const MAX_STEPS = 80_000;

const SHEET = { kind: 'rect' as const, xMin: -4, xMax: 4, yMin: -2.6, yMax: 2.6 };
const DISC = { kind: 'disc' as const, R: 2.8 };
const ANNULUS_HOLE: Hole = { x: 0, y: 0, r: 0.8 };

const VIEWS = {
  sheet: { xMin: -4.1, xMax: 4.1, yMin: -2.7, yMax: 2.7 },
  annulus: { xMin: -3, xMax: 3, yMin: -2.95, yMax: 2.95 },
  disc: { xMin: -3, xMax: 3, yMin: -2.95, yMax: 2.95 },
};

const DEFAULT_HOLES: Hole[] = [
  { x: -1.7, y: 0.4, r: HOLE_R },
  { x: 1.5, y: -0.2, r: HOLE_R },
  { x: 0.1, y: 1.6, r: HOLE_R },
];

/** Eight handles round an ellipse. */
function ellipse(cx: number, cy: number, a: number, b: number, wobble = 0): Record<HandleId, Vec> {
  const out = {} as Record<HandleId, Vec>;
  IDS.forEach((id, i) => {
    const t = (2 * Math.PI * i) / IDS.length;
    const w = 1 + wobble * Math.cos(3 * t);
    out[id] = { x: cx + a * w * Math.cos(t), y: cy + b * w * Math.sin(t) };
  });
  return out;
}

const START: Record<Region, Record<HandleId, Vec>> = {
  sheet: ellipse(0.6, -0.2, 2.1, 1.2, 0.12),
  annulus: ellipse(0, 0, 2.1, 1.7, 0.15),
  disc: ellipse(0.2, 0, 2.1, 1.7, 0.15),
};

const outerOf = (region: Region): Outer => (region === 'sheet' ? SHEET : DISC);
const holesOf = (region: Region, sheetHoles: Hole[]): Hole[] => (region === 'sheet' ? sheetHoles : region === 'annulus' ? [ANNULUS_HOLE] : []);

/** Distance from p to the closed polygon. */
function distanceToBand(p: Vec, band: readonly Vec[]): number {
  let best = Infinity;
  for (let i = 0; i < band.length; i++) {
    const a = band[i];
    const b = band[(i + 1) % band.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0;
    best = Math.min(best, Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy));
  }
  return best;
}

interface Run {
  band: Vec[];
  lengths: number[];
}

export function HolesFromInside() {
  const [region, setRegion] = useState<Region>('sheet');
  const [sheetHoles, setSheetHoles] = useState<Hole[]>(DEFAULT_HOLES);
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const run = useRef<Run | null>(null);
  const bump = () => setTick((t) => (t + 1) % 1_000_000);

  const holes = holesOf(region, sheetHoles);
  const outer = outerOf(region);

  const clearRun = () => {
    if (run.current) {
      run.current = null;
      setRunning(false);
    }
  };

  const { ref, bind, points, setPoints } = useBoard<HandleId>({
    view: VIEWS[region],
    initial: START.sheet,
    constrain: (_id, p) => {
      // Dragging a handle starts the band again from the handles.
      clearRun();
      let q = p;
      if (outer.kind === 'rect') {
        q = { x: Math.min(outer.xMax, Math.max(outer.xMin, q.x)), y: Math.min(outer.yMax, Math.max(outer.yMin, q.y)) };
      } else {
        const d = Math.hypot(q.x, q.y);
        if (d > outer.R) q = { x: (q.x / d) * outer.R, y: (q.y / d) * outer.R };
      }
      for (const h of holes) {
        const d = Math.hypot(q.x - h.x, q.y - h.y);
        const rim = h.r + 0.08;
        if (d < rim) q = d > 1e-9 ? { x: h.x + ((q.x - h.x) / d) * rim, y: h.y + ((q.y - h.y) / d) * rim } : { x: h.x + rim, y: h.y };
      }
      return q;
    },
    onTap: (p) => {
      if (region !== 'sheet') {
        setNotice(region === 'annulus' ? 'The annulus has exactly one hole; switch to the sheet to punch your own.' : 'The disc has no holes; switch to the sheet to punch some.');
        return;
      }
      const hit = sheetHoles.findIndex((h) => Math.hypot(p.x - h.x, p.y - h.y) <= h.r + 0.1);
      if (hit >= 0) {
        clearRun();
        setNotice(null);
        setSheetHoles(sheetHoles.filter((_, i) => i !== hit));
        return;
      }
      if (p.x < SHEET.xMin + HOLE_R || p.x > SHEET.xMax - HOLE_R || p.y < SHEET.yMin + HOLE_R || p.y > SHEET.yMax - HOLE_R) return;
      if (sheetHoles.length >= MAX_HOLES) {
        setNotice(`At most ${MAX_HOLES} holes; tap one to remove it.`);
        return;
      }
      if (sheetHoles.some((h) => Math.hypot(p.x - h.x, p.y - h.y) < h.r + HOLE_R + 0.15)) {
        setNotice('Too close to another hole.');
        return;
      }
      const band = run.current?.band ?? prepareBand(IDS.map((id) => points[id]), sheetHoles, SHEET, SPACING);
      if (distanceToBand(p, band) < HOLE_R + 0.12) {
        setNotice('Too close to the band: a hole cannot be punched through it. Tap a little further away.');
        return;
      }
      clearRun();
      setNotice(null);
      setSheetHoles([...sheetHoles, { x: p.x, y: p.y, r: HOLE_R }]);
    },
    draw: (b, pts) => drawScene(b, region, holes, run.current?.band ?? prepareBand(IDS.map((id) => pts[id]), holes, outer, SPACING), pts, status),
    deps: [tick, region, sheetHoles, running],
  });

  // The band shown: the run in progress, or the band through the handles before a run.
  const band = run.current?.band ?? prepareBand(IDS.map((id) => points[id]), holes, outer, SPACING);
  const lengths = run.current?.lengths ?? [bandLength(band)];
  const status: FlowStatus | 'idle' = !run.current || lengths.length <= 1 ? 'idle' : flowStatus(lengths, EPSILON);
  const windings = holes.map((h) => windingAround(band, h));
  const caught = windings.filter((w) => w !== null && w !== 0).length;

  const advance = (count: number) => {
    if (!run.current) run.current = { band, lengths: [bandLength(band)] };
    const r = run.current;
    for (let i = 0; i < count; i++) {
      if (r.lengths.length > 1 && flowStatus(r.lengths, EPSILON) !== 'moving') return false;
      if (r.lengths.length > MAX_STEPS) return false;
      r.band = bandStep(r.band, holes, outer, SPACING);
      r.lengths.push(bandLength(r.band));
    }
    return flowStatus(r.lengths, EPSILON) === 'moving';
  };

  useAnimationLoop(() => {
    const more = advance(STEPS_PER_FRAME);
    bump();
    if (!more) setRunning(false);
  }, running);

  const switchRegion = (next: Region) => {
    run.current = null;
    setRunning(false);
    setNotice(null);
    setRegion(next);
    setPoints(START[next]);
  };

  const togglePlay = () => {
    if (running) {
      setRunning(false);
      return;
    }
    if (status === 'shrunk' || status === 'snagged') run.current = null;
    setNotice(null);
    setRunning(true);
  };

  let message: string;
  if (status === 'idle')
    message =
      region === 'sheet'
        ? 'Drag the rose handles to shape the band, tap empty sheet to punch a hole (tap a hole to fill it in), then press Play to shrink it.'
        : 'Drag the rose handles to shape the band, then press Play to shrink it.';
  else if (status === 'moving') message = `Shrinking… length ${bandLength(band).toFixed(2)}.`;
  else if (status === 'shrunk') message = 'Shrunk to a point: nothing inside the band stopped it.';
  else
    message = `Caught on ${caught === 1 ? 'a hole' : `${caught} holes`}: the band goes round ${caught === 1 ? 'it' : 'them'} and can get no shorter without leaving the ${region === 'sheet' ? 'sheet' : region}.`;
  if (status === 'snagged' && caught === 0) message = 'Caught, though it winds round each hole zero times: it weaves between the holes in a way no winding number sees.';

  const regionName = region === 'sheet' ? `sheet with ${holes.length} ${holes.length === 1 ? 'hole' : 'holes'}` : region;

  return (
    <DemoFrame>
      <canvas ref={ref} {...bind} className="h-[340px] w-full touch-none outline-none" aria-label={`A rubber band in a ${regionName}`} />
      <DemoControls>
        <OptionGroup
          aria-label="Space"
          options={[
            { value: 'sheet', label: 'Sheet with holes' },
            { value: 'annulus', label: 'Annulus' },
            { value: 'disc', label: 'Disc' },
          ]}
          value={region}
          onValueChange={switchRegion}
        />
        <SimButtons
          running={running}
          onToggle={togglePlay}
          onStep={() => {
            if (status === 'shrunk' || status === 'snagged') return;
            advance(STEPS_PER_CLICK);
            bump();
          }}
          onReset={() => {
            run.current = null;
            setRunning(false);
            bump();
          }}
          resetLabel="Reset band"
        >
          {region === 'sheet' && (
            <ActionButton
              onClick={() => {
                clearRun();
                setNotice(null);
                setSheetHoles([]);
              }}
              disabled={sheetHoles.length === 0}
            >
              Fill in all holes
            </ActionButton>
          )}
        </SimButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={bandLength(band).toFixed(2)} label="length of the band" />
          <DemoStat value={holes.length} label="holes in the space" />
          <DemoStat value={caught} label="holes the band goes round" tone={caught > 0 ? 'rose' : 'emerald'} />
          <DemoStat
            value={status === 'idle' ? 'ready' : status === 'moving' ? 'shrinking' : status}
            label="state"
            tone={status === 'shrunk' ? 'emerald' : status === 'snagged' ? 'rose' : undefined}
          />
        </div>
        {notice && <p className="text-xs text-amber-500">{notice}</p>}
        <DemoCallout tone={status === 'shrunk' ? 'emerald' : status === 'snagged' ? 'rose' : undefined}>{message}</DemoCallout>
        <Legend>
          <Key colour={INK.surface}>the space</Key>
          <Key colour={INK.loop}>the band</Key>
          <Key colour={INK.good}>shrank to a point</Key>
          <Key colour={INK.bad}>caught on a hole</Key>
          <Key colour={INK.handle}>handles</Key>
        </Legend>
        <DemoNote>
          The badge beside each hole is the band’s winding number round it: how many times the band goes round anticlockwise (negative for clockwise). Shrinking moves
          every point of the band towards the middle of its neighbours and pushes it back out of any hole, so the band never crosses one. Step runs {STEPS_PER_CLICK}
          steps.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function drawScene(b: Board, region: Region, holes: readonly Hole[], band: readonly Vec[], handles: Record<HandleId, Vec>, status: FlowStatus | 'idle') {
  const { ctx } = b;
  // The space.
  ctx.save();
  ctx.fillStyle = INK.surfaceSoft;
  ctx.strokeStyle = INK.surface;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (region === 'sheet') {
    const [x0, y0] = b.toScreen({ x: SHEET.xMin, y: SHEET.yMax });
    const [x1, y1] = b.toScreen({ x: SHEET.xMax, y: SHEET.yMin });
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
  } else {
    const [cx, cy] = b.toScreen({ x: 0, y: 0 });
    ctx.arc(cx, cy, DISC.R * b.scale, 0, 2 * Math.PI);
  }
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  b.grid(1, 'rgba(56, 189, 248, 0.07)');

  // Holes: cut out of the space, with a dashed rim.
  for (const h of holes) b.circle({ x: h.x, y: h.y }, h.r, { colour: INK.surface, width: 1.5, dash: [4, 3], fill: INK.background });

  const colour = status === 'shrunk' ? INK.good : status === 'snagged' ? INK.bad : INK.loop;
  if (status === 'shrunk' && band.length > 0) {
    const c = band.reduce((acc, p) => ({ x: acc.x + p.x / band.length, y: acc.y + p.y / band.length }), { x: 0, y: 0 });
    b.point(c, INK.good, 6);
  } else if (band.length >= 2) {
    b.polygon(band, { colour, width: 3, closed: true });
  }

  // Winding badges.
  for (const h of holes) {
    const w = windingAround(band, h);
    const text = w === null ? 'w = —' : `w = ${w < 0 ? `−${-w}` : w}`;
    b.text({ x: h.x, y: h.y }, text, { colour: w ? INK.bad : INK.dim, align: 'center', dy: -(h.r * b.scale) - 10 });
  }

  if (status === 'idle') for (const id of IDS) b.handle(handles[id], undefined, INK.handle);
  else for (const id of IDS) b.point(handles[id], 'rgba(251, 113, 133, 0.45)', 4);
}
