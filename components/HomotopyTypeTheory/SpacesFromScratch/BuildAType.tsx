'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse, type ClientPoint } from '@/hooks/useTouchDrag';

interface SandboxPoint {
  id: number;
  x: number; // fraction of canvas width
  y: number; // fraction of canvas height
  label: string;
}

interface SandboxPath {
  id: number;
  from: number;
  to: number;
  label: string;
}

interface SandboxCell {
  id: number;
  a: number; // path id
  b: number; // path id
}

type Tool = 'point' | 'path' | 'cell';

const POINT_LABELS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const PATH_LABELS = ['p', 'q', 'r', 's', 'u', 'v'];
const MAX_POINTS = 8;
const MAX_PATHS = 6;
const CANVAS_H = 420;

const PRESETS: Record<
  'bool' | 'circle' | 'torus',
  { points: SandboxPoint[]; paths: SandboxPath[]; cells: SandboxCell[] }
> = {
  bool: {
    points: [
      { id: 0, x: 0.36, y: 0.5, label: 'false' },
      { id: 1, x: 0.64, y: 0.5, label: 'true' },
    ],
    paths: [],
    cells: [],
  },
  circle: {
    points: [{ id: 0, x: 0.5, y: 0.58, label: 'base' }],
    paths: [{ id: 0, from: 0, to: 0, label: 'loop' }],
    cells: [],
  },
  torus: {
    points: [{ id: 0, x: 0.5, y: 0.6, label: 'b' }],
    paths: [
      { id: 0, from: 0, to: 0, label: 'p' },
      { id: 1, from: 0, to: 0, label: 'q' },
    ],
    cells: [{ id: 0, a: 0, b: 1 }],
  },
};

/** Geometry of a rendered path: either a self-loop circle or a quadratic arc. */
type PathGeom =
  | { kind: 'loop'; cx: number; cy: number; r: number }
  | { kind: 'arc'; x1: number; y1: number; cx: number; cy: number; x2: number; y2: number };

function pathGeometry(
  pa: SandboxPath,
  points: SandboxPoint[],
  paths: SandboxPath[],
  w: number
): PathGeom | null {
  const from = points.find((p) => p.id === pa.from);
  const to = points.find((p) => p.id === pa.to);
  if (!from || !to) return null;
  const fx = from.x * w;
  const fy = from.y * CANVAS_H;
  if (pa.from === pa.to) {
    // Index among loops at the same point decides size and direction
    const siblings = paths.filter((o) => o.from === pa.from && o.to === pa.to);
    const idx = siblings.findIndex((o) => o.id === pa.id);
    const dirs = [-Math.PI / 2, 0, Math.PI, Math.PI / 2];
    const dir = dirs[idx % dirs.length];
    const r = 34 + Math.floor(idx / dirs.length) * 18 + idx * 10;
    return { kind: 'loop', cx: fx + Math.cos(dir) * r, cy: fy + Math.sin(dir) * r, r };
  }
  const tx = to.x * w;
  const ty = to.y * CANVAS_H;
  const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const siblings = paths.filter(
    (o) => o.from !== o.to && key(o.from, o.to) === key(pa.from, pa.to)
  );
  const idx = siblings.findIndex((o) => o.id === pa.id);
  const mag = 26 * (Math.floor(idx / 2) + 1);
  const sign = idx % 2 === 0 ? 1 : -1;
  const mx = (fx + tx) / 2;
  const my = (fy + ty) / 2;
  const len = Math.hypot(tx - fx, ty - fy) || 1;
  const nx = -(ty - fy) / len;
  const ny = (tx - fx) / len;
  return { kind: 'arc', x1: fx, y1: fy, cx: mx + nx * mag * sign, cy: my + ny * mag * sign, x2: tx, y2: ty };
}

function samplePathGeom(geom: PathGeom, n = 32): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (geom.kind === 'loop') {
      const ang = t * Math.PI * 2;
      pts.push([geom.cx + geom.r * Math.cos(ang), geom.cy + geom.r * Math.sin(ang)]);
    } else {
      const a = (1 - t) * (1 - t);
      const b = 2 * (1 - t) * t;
      const c = t * t;
      pts.push([
        a * geom.x1 + b * geom.cx + c * geom.x2,
        a * geom.y1 + b * geom.cy + c * geom.y2,
      ]);
    }
  }
  return pts;
}

interface Chip {
  word: string;
  winding?: number;
}

function deriveConsequences(
  points: SandboxPoint[],
  paths: SandboxPath[],
  cells: SandboxCell[]
): { chips: Chip[]; notes: string[] } {
  const loops = paths.filter((pa) => pa.from === pa.to);
  const arrows = paths.filter((pa) => pa.from !== pa.to);
  const chips: Chip[] = [];
  const notes: string[] = [];

  if (points.length === 0) {
    notes.push(
      'Nothing yet — with no constructors this is the empty type, and it has no elements at all. (It still earns its keep in the suspension machine below.)'
    );
    return { chips, notes };
  }

  if (paths.length === 0) {
    for (const p of points) chips.push({ word: p.label });
    for (const p of points) chips.push({ word: `refl ${p.label}` });
    notes.push(
      `A discrete type with ${points.length === 1 ? 'one element' : `${points.length} elements`} — like Bool. The only paths are the reflexivities, so this type is a set.`
    );
    return { chips, notes };
  }

  const cellPairs = cells.map((c) => {
    const pa = paths.find((p) => p.id === c.a);
    const pb = paths.find((p) => p.id === c.b);
    return { pa, pb };
  });
  const loopCell = cellPairs.find(
    (c) => c.pa && c.pb && c.pa.from === c.pa.to && c.pb.from === c.pb.to
  );
  const arrowCell = cellPairs.find(
    (c) => c.pa && c.pb && (c.pa.from !== c.pa.to || c.pb.from !== c.pb.to)
  );

  if (loops.length === 1) {
    const L = loops[0].label;
    chips.push({ word: 'refl', winding: 0 });
    chips.push({ word: L, winding: 1 });
    chips.push({ word: `${L}·${L}`, winding: 2 });
    chips.push({ word: `${L}·${L}·${L}`, winding: 3 });
    chips.push({ word: `${L}⁻¹`, winding: -1 });
    chips.push({ word: `${L}⁻¹·${L}⁻¹`, winding: -2 });
    notes.push(
      `You wrote down one loop, but composition and inversion come with the ambient path structure, so every winding number exists for free — and they are all distinct. The loops form the free group on one generator, a copy of the integers.${points.length === 1 ? ' One point plus one loop: this type is the circle.' : ''}`
    );
  } else if (loops.length >= 2) {
    const P = loops[0].label;
    const Q = loops[1].label;
    chips.push({ word: 'refl' });
    chips.push({ word: P });
    chips.push({ word: Q });
    chips.push({ word: `${P}·${Q}` });
    chips.push({ word: `${Q}·${P}` });
    chips.push({ word: `${P}·${Q}·${P}⁻¹·${Q}⁻¹` });
    if (loopCell) {
      notes.push(
        `The 2-cell fills ${P}·${Q} = ${Q}·${P}: composing the loops in either order now gives equal paths, and the commutator collapses to refl. One point, two loops, one 2-cell — this is the torus, whose loops form ℤ × ℤ.`
      );
    } else {
      notes.push(
        `With no 2-cell, ${P}·${Q} and ${Q}·${P} are genuinely different loops: the loops form the free group on two generators, which is not commutative. Fill a 2-cell between the two loops to declare ${P}·${Q} = ${Q}·${P}.`
      );
    }
  }

  if (arrows.length > 0) {
    for (const a of arrows) {
      const from = points.find((p) => p.id === a.from);
      const to = points.find((p) => p.id === a.to);
      chips.push({ word: `${a.label} : ${from?.label} = ${to?.label}` });
      chips.push({ word: `${a.label}⁻¹` });
    }
    notes.push(
      'Every path also generates its inverse for free, plus composites with any path it meets end to end. Two points joined by a path are equal — the type behaves as if they had merged.'
    );
  }

  if (arrowCell && arrowCell.pa && arrowCell.pb) {
    notes.push(
      `The 2-cell identifies the parallel paths ${arrowCell.pa.label} and ${arrowCell.pb.label}: they are now equal as paths, witnessed by a path between paths.`
    );
  }

  return { chips, notes };
}

/**
 * The constructor sandbox: click to add point constructors, drag to add path
 * constructors (self-loops allowed), and fill 2-cells between parallel paths.
 * A side panel enumerates what the free path structure generates from the
 * chosen generators. Deliberately schematic — dots, arcs, and shaded fills.
 */
export function BuildAType({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const [tool, setTool] = useState<Tool>('point');
  const [points, setPoints] = useState<SandboxPoint[]>(PRESETS.circle.points);
  const [paths, setPaths] = useState<SandboxPath[]>(PRESETS.circle.paths);
  const [cells, setCells] = useState<SandboxCell[]>(PRESETS.circle.cells);
  const [selected, setSelected] = useState<number[]>([]);
  const [drag, setDrag] = useState<{ fromId: number; x: number; y: number } | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  // Measure and track container width
  useEffect(() => {
    const measure = () => {
      if (containerRef.current) setWidth(containerRef.current.clientWidth);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Redraw whenever anything changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = CANVAS_H * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, width, CANVAS_H);

    // Faint dot grid
    ctx.fillStyle = 'rgba(139, 92, 246, 0.10)';
    for (let gx = 20; gx < width; gx += 40) {
      for (let gy = 20; gy < CANVAS_H; gy += 40) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2-cells first (shaded fills underneath everything)
    for (const cell of cells) {
      const pa = paths.find((p) => p.id === cell.a);
      const pb = paths.find((p) => p.id === cell.b);
      if (!pa || !pb) continue;
      const ga = pathGeometry(pa, points, paths, width);
      const gb = pathGeometry(pb, points, paths, width);
      if (!ga || !gb) continue;
      ctx.fillStyle = 'rgba(167, 139, 250, 0.18)';
      if (ga.kind === 'arc' && gb.kind === 'arc') {
        const sa = samplePathGeom(ga);
        const sb = samplePathGeom(gb).reverse();
        ctx.beginPath();
        ctx.moveTo(sa[0][0], sa[0][1]);
        for (const [x, y] of sa) ctx.lineTo(x, y);
        for (const [x, y] of sb) ctx.lineTo(x, y);
        ctx.closePath();
        ctx.fill();
      } else {
        // Loop pair: shade each loop disk — a schematic stand-in for the 2-cell
        for (const g of [ga, gb]) {
          if (g.kind !== 'loop') continue;
          ctx.beginPath();
          ctx.arc(g.cx, g.cy, g.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Paths
    for (const pa of paths) {
      const geom = pathGeometry(pa, points, paths, width);
      if (!geom) continue;
      const isSelected = selected.includes(pa.id);
      ctx.strokeStyle = isSelected ? '#fbbf24' : '#c4b5fd';
      ctx.lineWidth = isSelected ? 3 : 2;
      const pts = samplePathGeom(geom, 48);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (const [x, y] of pts) ctx.lineTo(x, y);
      ctx.stroke();

      // Arrowhead at the halfway mark of the curve
      const i0 = 23;
      const [ax, ay] = pts[i0 + 1];
      const ang = Math.atan2(pts[i0 + 2][1] - pts[i0][1], pts[i0 + 2][0] - pts[i0][0]);
      ctx.fillStyle = isSelected ? '#fbbf24' : '#c4b5fd';
      ctx.beginPath();
      ctx.moveTo(ax + Math.cos(ang) * 7, ay + Math.sin(ang) * 7);
      ctx.lineTo(ax + Math.cos(ang + 2.5) * 7, ay + Math.sin(ang + 2.5) * 7);
      ctx.lineTo(ax + Math.cos(ang - 2.5) * 7, ay + Math.sin(ang - 2.5) * 7);
      ctx.closePath();
      ctx.fill();

      // Label near the far side of the curve
      const [lxRaw, lyRaw] = geom.kind === 'loop' ? pts[24] : pts[24];
      const from = points.find((p) => p.id === pa.from);
      let lx = lxRaw;
      let ly = lyRaw;
      if (geom.kind === 'loop' && from) {
        const fx = from.x * width;
        const fy = from.y * CANVAS_H;
        const dx = geom.cx - fx;
        const dy = geom.cy - fy;
        const dl = Math.hypot(dx, dy) || 1;
        lx = geom.cx + (dx / dl) * (geom.r + 12);
        ly = geom.cy + (dy / dl) * (geom.r + 12);
      } else if (geom.kind === 'arc') {
        lx = pts[24][0];
        ly = pts[24][1] - 12;
      }
      ctx.fillStyle = isSelected ? '#fde68a' : '#ddd6fe';
      ctx.font = '13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(pa.label, lx, ly);
    }

    // Rubber band while dragging a new path
    if (drag) {
      const from = points.find((p) => p.id === drag.fromId);
      if (from) {
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(from.x * width, from.y * CANVAS_H);
        ctx.lineTo(drag.x, drag.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Points
    for (const p of points) {
      const px = p.x * width;
      const py = p.y * CANVAS_H;
      ctx.fillStyle = '#a78bfa';
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ede9fe';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ede9fe';
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, px, py + 24);
    }
  }, [points, paths, cells, selected, drag, width]);

  const canvasPos = (e: ClientPoint) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const hitPoint = (x: number, y: number) =>
    points.find((p) => Math.hypot(p.x * width - x, p.y * CANVAS_H - y) < 16);

  const hitPath = (x: number, y: number) => {
    for (const pa of paths) {
      const geom = pathGeometry(pa, points, paths, width);
      if (!geom) continue;
      for (const [sx, sy] of samplePathGeom(geom, 48)) {
        if (Math.hypot(sx - x, sy - y) < 10) return pa;
      }
    }
    return undefined;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const { x, y } = canvasPos(e);
    if (tool === 'path') {
      const p = hitPoint(x, y);
      if (p) setDrag({ fromId: p.id, x, y });
      else setHint('Start a path by pressing on a point, then drag to another point (or back to the same one for a loop).');
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!drag) return;
    const { x, y } = canvasPos(e);
    setDrag({ ...drag, x, y });
  };

  useTouchAsMouse(canvasRef, {
    grabs: (at) => {
      const { x, y } = canvasPos(at);
      return tool === 'path' && !!hitPoint(x, y);
    },
  });

  const handleMouseUp = (e: React.MouseEvent) => {
    const { x, y } = canvasPos(e);
    if (tool === 'point') {
      if (hitPoint(x, y)) return;
      if (points.length >= MAX_POINTS) {
        setHint(`That is plenty of points for one diagram (max ${MAX_POINTS}).`);
        return;
      }
      setHint(null);
      setPoints((prev) => [
        ...prev,
        {
          id: prev.length === 0 ? 0 : Math.max(...prev.map((p) => p.id)) + 1,
          x: x / width,
          y: y / CANVAS_H,
          label: POINT_LABELS[prev.length % POINT_LABELS.length],
        },
      ]);
    } else if (tool === 'path' && drag) {
      const target = hitPoint(x, y);
      setDrag(null);
      if (!target) return;
      if (paths.length >= MAX_PATHS) {
        setHint(`That is plenty of paths for one diagram (max ${MAX_PATHS}).`);
        return;
      }
      setHint(null);
      const fromId = drag.fromId;
      setPaths((prev) => [
        ...prev,
        {
          id: prev.length === 0 ? 0 : Math.max(...prev.map((p) => p.id)) + 1,
          from: fromId,
          to: target.id,
          label: PATH_LABELS[prev.length % PATH_LABELS.length],
        },
      ]);
    } else if (tool === 'cell') {
      const pa = hitPath(x, y);
      if (!pa) return;
      setSelected((prev) => {
        if (prev.includes(pa.id)) return prev.filter((id) => id !== pa.id);
        const next = [...prev, pa.id].slice(-2);
        if (next.length === 2) {
          const a = paths.find((p) => p.id === next[0])!;
          const b = paths.find((p) => p.id === next[1])!;
          const sameEnds =
            (a.from === b.from && a.to === b.to) || (a.from === b.to && a.to === b.from);
          if (!sameEnds) {
            setHint('A 2-cell needs two paths with the same endpoints — two parallel paths, or two loops at the same point.');
            return [pa.id];
          }
          const exists = cells.some(
            (c) =>
              (c.a === next[0] && c.b === next[1]) || (c.a === next[1] && c.b === next[0])
          );
          if (!exists) {
            setCells((prevCells) => [
              ...prevCells,
              {
                id: prevCells.length === 0 ? 0 : Math.max(...prevCells.map((c) => c.id)) + 1,
                a: next[0],
                b: next[1],
              },
            ]);
          }
          setHint(null);
          return [];
        }
        return next;
      });
    }
  };

  const applyPreset = (key: keyof typeof PRESETS) => {
    setPoints(PRESETS[key].points);
    setPaths(PRESETS[key].paths);
    setCells(PRESETS[key].cells);
    setSelected([]);
    setDrag(null);
    setHint(null);
  };

  const clearAll = () => {
    setPoints([]);
    setPaths([]);
    setCells([]);
    setSelected([]);
    setDrag(null);
    setHint(null);
  };

  const { chips, notes } = deriveConsequences(points, paths, cells);

  const toolButton = (t: Tool, label: string) => (
    <ToggleButton
      pressed={tool === t}
      onPressedChange={() => {
        setTool(t);
        setSelected([]);
        setHint(
          t === 'point'
            ? 'Click empty space to add a point constructor.'
            : t === 'path'
              ? 'Drag from one point to another to add a path constructor — back to the same point for a loop.'
              : 'Click two paths with the same endpoints to fill a 2-cell between them.'
        );
      }}
      size="default"
      key={t}
    >
      {label}
    </ToggleButton>
  );

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-xs font-medium text-muted-foreground mr-1">Tool:</span>
        {toolButton('point', '+ Point')}
        {toolButton('path', '+ Path')}
        {toolButton('cell', '+ 2-Cell')}
        <span className="text-xs font-medium text-muted-foreground ml-3 mr-1">
          Presets:
        </span>
        {(['bool', 'circle', 'torus'] as const).map((key) => (
          <ActionButton onClick={() => applyPreset(key)} size="default" key={key}>
            {key === 'bool' ? 'Bool' : key === 'circle' ? 'Circle' : 'Torus'}
          </ActionButton>
        ))}
        <ActionButton onClick={clearAll} size="default">
          Clear
        </ActionButton>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        <div ref={containerRef} className="flex-1 min-w-0">
          <canvas
            ref={canvasRef}
            style={{ width: '100%', height: CANVAS_H, cursor: tool === 'point' ? 'crosshair' : 'pointer' }}
            className="rounded-lg border border-border"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={() => setDrag(null)}
          />
        </div>

        <div className="lg:w-80 shrink-0 rounded-lg border border-border bg-muted/50 p-4">
          <div className="text-sm font-semibold text-module mb-2">
            Generated for free
          </div>
          <div className="text-xs text-muted-foreground mb-3">
            You choose the generators; refl, composition, and inverses come with the ambient path
            structure.
          </div>
          {chips.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {chips.map((chip, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 font-mono text-xs text-violet-800 dark:text-violet-200"
                >
                  {chip.winding !== undefined && (
                    <span className="inline-flex items-center justify-center min-w-[1.4rem] rounded-full bg-primary text-primary-foreground text-[10px] font-bold px-1">
                      {chip.winding > 0 ? `+${chip.winding}` : chip.winding}
                    </span>
                  )}
                  {chip.word}
                </span>
              ))}
              {paths.some((pa) => pa.from === pa.to) && (
                <span className="inline-flex items-center rounded-full px-2 py-1 font-mono text-xs text-muted-foreground">
                  &hellip;
                </span>
              )}
            </div>
          )}
          <div className="space-y-2">
            {notes.map((note, i) => (
              <p key={i} className="text-xs leading-relaxed text-foreground/80">
                {note}
              </p>
            ))}
          </div>
        </div>
      </div>

      {hint && (
        <p className="text-xs text-amber-600 dark:text-amber-400">{hint}</p>
      )}
      <p className="text-xs text-muted-foreground">
        The picture is a diagram, not a metric space: a &ldquo;loop&rdquo; drawn 34 pixels wide is
        the same constructor however it is drawn. All that exists is what the generators, and the
        path operations acting on them, force to exist.
      </p>
    </div>
  );
}
