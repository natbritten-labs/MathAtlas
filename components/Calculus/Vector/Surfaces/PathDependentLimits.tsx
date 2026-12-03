'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  INK,
  type PlotView,
  clamp,
  clear,
  drawAxes,
  drawPoint,
  drawScreenText,
  diverging,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
} from '../../shared/plot';
import { axesGroup, surfaceGeometry, surfaceMaterial, useThreeScene } from '../../shared/three';
import { dotMesh, dynamicLine, fmt, setLine } from '../sceneKit';

/**
 * Approaching the origin along different paths. A bead slides down a path
 * on the surface z = f(x, y) towards (0, 0) and reports the heights it sees.
 * For xy/(x² + y²) different lines give different answers; for
 * 2x²y/(x⁴ + y²) every line gives 0 but the parabola y = x² gives 1; for
 * x²y/(x² + y²) every path agrees, and the limit really is 0.
 */

const HEIGHT = 380;
const PANEL = 210;
const XY = 2.6; // [−1, 1]² is drawn as [−2.6, 2.6]²
const ZS = 1.5; // heights are drawn 1.5×
const S_MIN = 0.002;
const RUN = 5; // seconds for the bead to reach the origin
const SAMPLES = 1200;
const HISTORY_COLORS = ['#38bdf8', '#f472b6', '#34d399', '#fbbf24', '#a78bfa', '#fb923c'];

type FnId = 'xy' | 'parabola' | 'continuous';
type PathKind = 'line' | 'parabola' | 'spiral';

const FUNCTIONS: Record<FnId, { label: string; formula: string; f: (x: number, y: number) => number }> = {
  xy: { label: 'xy/(x² + y²)', formula: 'f(x, y) = xy / (x² + y²)', f: (x, y) => (x * y) / (x * x + y * y) },
  parabola: {
    label: '2x²y/(x⁴ + y²)',
    formula: 'f(x, y) = 2x²y / (x⁴ + y²)',
    f: (x, y) => (2 * x * x * y) / (x ** 4 + y * y),
  },
  continuous: { label: 'x²y/(x² + y²)', formula: 'f(x, y) = x²y / (x² + y²)', f: (x, y) => (x * x * y) / (x * x + y * y) },
};

/** The point at parameter s ∈ (0, 1] on a path that starts (s = 1) at `start` and ends at the origin. */
function pathPoint(kind: PathKind, start: [number, number], s: number): [number, number] {
  const [x0, y0] = start;
  if (kind === 'line') return [s * x0, s * y0];
  if (kind === 'parabola') {
    const k = y0 / (x0 * x0);
    const x = s * x0;
    return [x, k * x * x];
  }
  const r = s * Math.hypot(x0, y0);
  const th = Math.atan2(y0, x0) + 2 * Math.log(1 / s);
  return [r * Math.cos(th), r * Math.sin(th)];
}

function pathLabel(kind: PathKind, start: [number, number]): string {
  if (kind === 'line') return `line at ${Math.round((Math.atan2(start[1], start[0]) * 180) / Math.PI)}°`;
  if (kind === 'parabola') return `parabola y = ${fmt(start[1] / (start[0] * start[0]), 2)}x²`;
  return 'spiral';
}

/** keep a parabola’s start away from the y-axis, where y = kx² would need k = ∞ */
function fixStart(kind: PathKind, p: [number, number]): [number, number] {
  let [x, y] = p;
  if (kind === 'parabola' && Math.abs(x) < 0.25) x = x < 0 ? -0.25 : 0.25;
  const r = Math.hypot(x, y);
  if (r < 0.3) {
    const k = 0.3 / Math.max(r, 1e-6);
    x *= k;
    y *= k;
  }
  return [clamp(x, -1, 1), clamp(y, -1, 1)];
}

interface Result {
  label: string;
  /** the value the path settles on, or null if it keeps oscillating */
  value: number | null;
  range: [number, number];
  color: string;
  curve: [number, number][];
}

export function PathDependentLimits() {
  const [fnId, setFnId] = useState<FnId>('xy');
  const [kind, setKind] = useState<PathKind>('line');
  const [start, setStart] = useState<[number, number]>([0.9, 0.9]);
  const [results, setResults] = useState<Result[]>([]);
  const [readout, setReadout] = useState({ r: 1, z: 0 });
  const f = FUNCTIONS[fnId].f;
  const progress = useRef(0);
  const frame = useRef(0);

  // the path sampled from start to (almost) the origin, with s shrinking geometrically
  const path = useMemo(() => {
    const pts: { x: number; y: number; r: number; z: number }[] = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const s = Math.exp((Math.log(S_MIN) * i) / SAMPLES);
      const [x, y] = pathPoint(kind, start, s);
      pts.push({ x, y, r: Math.hypot(x, y), z: f(x, y) });
    }
    return pts;
  }, [kind, start, f]);

  const record = () => {
    // the heights over the last stretch, sampled densely enough to catch narrow spikes
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i <= 20000; i++) {
      const s = S_MIN * Math.exp((Math.log(3.5) * i) / 20000);
      const z = f(...pathPoint(kind, start, s));
      if (!Number.isFinite(z)) continue;
      lo = Math.min(lo, z);
      hi = Math.max(hi, z);
    }
    const label = pathLabel(kind, start);
    const value = hi - lo < 0.02 ? path[path.length - 1].z : null;
    setResults((prev) => {
      if (prev.some((r) => r.label === label && (r.value === null) === (value === null))) return prev;
      const color = HISTORY_COLORS[prev.length % HISTORY_COLORS.length];
      return [...prev, { label, value, range: [lo, hi] as [number, number], color, curve: path.map((p) => [p.r, p.z] as [number, number]) }].slice(-6);
    });
  };

  const bead = () => {
    const u = clamp(progress.current / RUN, 0, 1);
    const i = Math.round(u * SAMPLES);
    return path[i];
  };

  const stateRef = useRef({ f, path, results, version: 0 });
  stateRef.current = { f, path, results, version: stateRef.current.version + 1 };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [5.8, -6.6, 5.2], target: [0, 0, 0] }, ({ scene }) => {
    scene.add(axesGroup({ size: [3, 3, 2.2], grid: false }));
    let surface: THREE.Mesh | null = null;
    const line = dynamicLine(SAMPLES + 1, '#fde68a');
    const beadMesh = dotMesh('#f8fafc', 0.09);
    const marks = new THREE.Group();
    scene.add(line, beadMesh, marks);
    let builtF: unknown = null;
    let seen = -1;
    return () => {
      const s = stateRef.current;
      if (s.f !== builtF) {
        builtF = s.f;
        if (surface) {
          scene.remove(surface);
          surface.geometry.dispose();
          (surface.material as THREE.Material).dispose();
        }
        // an odd number of cells, so no sample lands on the undefined point (0, 0)
        const geometry = surfaceGeometry((X, Y) => s.f(X / XY, Y / XY) * ZS, [-XY, XY], [-XY, XY], {
          n: 121,
          zRange: [-ZS, ZS],
          clip: [-ZS * 1.2, ZS * 1.2],
        });
        surface = new THREE.Mesh(geometry, surfaceMaterial({ opacity: 0.82 }));
        scene.add(surface);
      }
      if (s.version !== seen) {
        seen = s.version;
        setLine(
          line,
          s.path.map((p) => [p.x * XY, p.y * XY, p.z * ZS + 0.03] as [number, number, number])
        );
        // the values found so far, as marks on the z-axis
        for (const child of [...marks.children]) {
          marks.remove(child);
          (child as THREE.Mesh).geometry.dispose();
          ((child as THREE.Mesh).material as THREE.Material).dispose();
        }
        for (const r of s.results) {
          if (r.value === null) {
            const bar = new THREE.Mesh(
              new THREE.CylinderGeometry(0.05, 0.05, Math.max(0.05, (r.range[1] - r.range[0]) * ZS), 12),
              new THREE.MeshBasicMaterial({ color: r.color, transparent: true, opacity: 0.6 })
            );
            bar.rotation.x = Math.PI / 2;
            bar.position.set(0, 0, ((r.range[0] + r.range[1]) / 2) * ZS);
            marks.add(bar);
          } else {
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 8, 32), new THREE.MeshBasicMaterial({ color: r.color }));
            ring.position.set(0, 0, r.value * ZS);
            marks.add(ring);
          }
        }
      }
      const b = bead();
      beadMesh.position.set(b.x * XY, b.y * XY, b.z * ZS + 0.04);
    };
  });

  // the map: top view, drag the start of the path
  const mapView = useRef<PlotView | null>(null);
  const heat = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const R = 160;
    const canvas = document.createElement('canvas');
    canvas.width = R;
    canvas.height = R;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const img = ctx.createImageData(R, R);
    for (let j = 0; j < R; j++)
      for (let i = 0; i < R; i++) {
        const z = f(-1 + (2 * (i + 0.5)) / R, 1 - (2 * (j + 0.5)) / R);
        const [r, g, b] = diverging(Number.isFinite(z) ? z : 0);
        const p = 4 * (j * R + i);
        img.data[p] = r;
        img.data[p + 1] = g;
        img.data[p + 2] = b;
        img.data[p + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }, [f]);

  const map = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -1, xMax: 1, yMin: -1, yMax: 1 }, width, height, { equal: true, pad: 6 });
      mapView.current = view;
      clear(ctx, view);
      if (heat) ctx.drawImage(heat, view.sx(-1), view.sy(1), 2 * view.scaleX, 2 * view.scaleY);
      drawAxes(ctx, view, { labels: false, grid: false });
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      path.forEach((p, i) => (i ? ctx.lineTo(view.sx(p.x), view.sy(p.y)) : ctx.moveTo(view.sx(p.x), view.sy(p.y))));
      ctx.stroke();
      const b = bead();
      drawPoint(ctx, view, b.x, b.y, { color: '#f8fafc', r: 4 });
      drawPoint(ctx, view, start[0], start[1], { color: '#fde68a', r: 7 });
      drawPoint(ctx, view, 0, 0, { hollow: true, r: 4, color: INK.text });
      drawScreenText(ctx, 'drag the yellow start', 6, height - 18, { color: INK.muted, font: '10px ui-sans-serif, system-ui' });
    },
    [heat, path, start]
  );

  // f along the path against distance to the origin
  const along = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -0.04, xMax: 1.45, yMin: -1.1, yMax: 1.1 }, width, height);
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'distance r', yLabel: 'f along path', xStep: 0.5, yStep: 0.5 });
      for (const res of results) {
        ctx.strokeStyle = res.color;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        res.curve.forEach(([r, z], i) => (i ? ctx.lineTo(view.sx(r), view.sy(z)) : ctx.moveTo(view.sx(r), view.sy(z))));
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      const u = clamp(progress.current / RUN, 0, 1);
      const upto = Math.round(u * SAMPLES);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      for (let i = 0; i <= upto; i++) {
        const p = path[i];
        if (i) ctx.lineTo(view.sx(p.r), view.sy(p.z));
        else ctx.moveTo(view.sx(p.r), view.sy(p.z));
      }
      ctx.stroke();
      const b = path[upto];
      drawPoint(ctx, view, b.r, b.z, { color: '#f8fafc', r: 4.5 });
    },
    [path, results]
  );

  // the polar view: f(r cos θ, r sin θ) against θ for shrinking r
  const polar = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: 0, xMax: 2 * Math.PI, yMin: -1.1, yMax: 1.1 }, width, height);
      clear(ctx, view);
      drawAxes(ctx, view, { piTicks: true, xStep: Math.PI / 2, xLabel: 'θ', yLabel: 'f(r cos θ, r sin θ)', yStep: 0.5 });
      const radii: [number, string][] = [
        [0.3, 'rgba(56, 189, 248, 0.45)'],
        [0.1, 'rgba(56, 189, 248, 0.7)'],
        [0.02, '#38bdf8'],
      ];
      for (const [r, color] of radii) {
        ctx.strokeStyle = color;
        ctx.lineWidth = r === 0.02 ? 2 : 1.25;
        ctx.beginPath();
        for (let i = 0; i <= 600; i++) {
          const th = (2 * Math.PI * i) / 600;
          const z = f(r * Math.cos(th), r * Math.sin(th));
          const px = view.sx(th);
          const py = view.sy(clamp(Number.isFinite(z) ? z : 0, -1.1, 1.1));
          if (i) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        }
        ctx.stroke();
      }
      drawScreenText(ctx, 'r = 0.3, 0.1, 0.02', width - 6, height - 18, { align: 'right', color: INK.muted, font: '10px ui-sans-serif, system-ui' });
    },
    [f]
  );

  useAnimationFrame((dt) => {
    const before = progress.current;
    progress.current += dt;
    if (before < RUN && progress.current >= RUN) record();
    if (progress.current > RUN + 1.5) progress.current = 0;
    map.redraw();
    along.redraw();
    if (frame.current++ % 6 === 0) {
      const b = bead();
      setReadout({ r: b.r, z: b.z });
    }
  }, true);

  const setPath = (p: [number, number], k: PathKind = kind) => {
    setStart(fixStart(k, p));
    progress.current = 0;
  };

  const values = results.filter((r) => r.value !== null).map((r) => r.value as number);
  const disagree = values.length >= 2 && Math.max(...values) - Math.min(...values) > 0.02;
  const wobbles = results.some((r) => r.value === null);
  const noLimit = disagree || wobbles;

  return (
    <DemoFrame>
      <div
        ref={containerRef}
        className="w-full touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="The surface z = f(x, y) with a path running to the origin and a bead sliding along it. Rings on the z-axis mark the heights different paths approach."
      />
      <div className="grid grid-cols-1 border-t border-white/5 sm:grid-cols-3">
        <canvas
          ref={map.canvasRef}
          className="block w-full cursor-crosshair touch-none"
          style={{ height: PANEL }}
          role="img"
          aria-label="Top view of f as a heat map with the path to the origin. Drag to choose where the path starts."
          onPointerDown={(e) => {
            const view = mapView.current;
            if (!view) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const [px, py] = pointerPos(e);
            setPath([view.wx(px), view.wy(py)]);
          }}
          onPointerMove={(e) => {
            const view = mapView.current;
            if (!view || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const [px, py] = pointerPos(e);
            setPath([view.wx(px), view.wy(py)]);
          }}
        />
        <canvas
          ref={along.canvasRef}
          className="block w-full sm:border-l sm:border-white/5"
          style={{ height: PANEL }}
          role="img"
          aria-label="The height f seen along each path, against distance to the origin."
        />
        <canvas
          ref={polar.canvasRef}
          className="block w-full sm:border-l sm:border-white/5"
          style={{ height: PANEL }}
          role="img"
          aria-label="The polar view: f on circles of radius 0.3, 0.1 and 0.02 around the origin, against the angle θ."
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(readout.r, 3)} label="bead’s distance to the origin" />
          <DemoStat value={fmt(readout.z, 3)} label="height f at the bead" tone="amber" />
          <DemoStat value={pathLabel(kind, start)} label="current path" />
        </div>
        <DemoCallout tone={noLimit ? 'rose' : results.length ? 'emerald' : undefined}>
          {results.length === 0 ? (
            'Watch the bead arrive. Each path’s final height is recorded here and marked on the z-axis; then try another path.'
          ) : (
            <>
              <span className="mr-1">Paths so far:</span>
              {results.map((r) => (
                <span key={r.label + String(r.value)} className="mr-3 whitespace-nowrap">
                  <span style={{ color: r.color }}>●</span> {r.label} →{' '}
                  {r.value === null ? `keeps swinging between ${fmt(r.range[0])} and ${fmt(r.range[1])}` : fmt(r.value, 3)}
                </span>
              ))}
              <span className="mt-1 block">
                {noLimit
                  ? disagree
                    ? 'Two paths approach different heights, so there is no single number f(x, y) gets close to: the limit at the origin does not exist.'
                    : 'Along this path f never settles down at all, so the limit at the origin does not exist.'
                  : fnId === 'continuous'
                    ? 'Every path agrees. Agreement along paths cannot prove a limit exists, but here it does: |f(x, y)| ≤ |y| → 0.'
                    : results.length === 1
                      ? 'One path, one candidate value. Now try another: if any path disagrees, there is no limit.'
                      : 'Every path so far agrees. That proves nothing yet: try a different kind of path.'}
              </span>
            </>
          )}
        </DemoCallout>
        <OptionGroup<FnId>
          aria-label="Function"
          value={fnId}
          onValueChange={(id) => {
            setFnId(id);
            setResults([]);
            progress.current = 0;
          }}
          options={(Object.keys(FUNCTIONS) as FnId[]).map((id) => ({ value: id, label: FUNCTIONS[id].label }))}
        />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup<PathKind>
            aria-label="Kind of path"
            value={kind}
            onValueChange={(k) => {
              setKind(k);
              setPath(k === 'parabola' ? [0.9, 0.81] : start, k);
            }}
            options={[
              { value: 'line', label: 'Straight line' },
              { value: 'parabola', label: 'Parabola y = kx²' },
              { value: 'spiral', label: 'Spiral' },
            ]}
          />
          <ActionButton
            onClick={() => {
              setResults([]);
              progress.current = 0;
            }}
          >
            Clear results
          </ActionButton>
        </div>
        <DemoNote>
          {FUNCTIONS[fnId].formula}, undefined at the origin. On the map, blue means f &gt; 0 and red means
          f &lt; 0. The bead’s distance shrinks geometrically, to
          0.2% of where it started. The polar panel shows f around circles of shrinking radius: if the
          limit were L, these curves would flatten onto the line at height L. For xy/(x² + y²) they do not
          change at all, sin 2θ / 2 at every radius; for 2x²y/(x⁴ + y²) the spikes narrow but keep their
          height 1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
