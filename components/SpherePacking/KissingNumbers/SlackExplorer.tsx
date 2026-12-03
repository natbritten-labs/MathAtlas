'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// The Slack Explorer
// ---------------------------------------------------------------------------
// Two pictures of the same question, one dial apart.
//
// In the plane, six circles surround one and their 60° arcs tile the rim
// exactly: 6 × 60° = 360°, with nothing left over. The answer is forced, and a
// child can see it.
//
// On a sphere, each neighbour hides a cap of angular radius 30°, which is
// (1 − cos 30°)/2 ≈ 6.70% of the surface. Twelve of them cover 80.38% and leave
// 19.62% bare — almost three times what a thirteenth needs. The right-hand
// panel is a Lambert azimuthal equal-area map of the central sphere, so every
// region on the disk has exactly the area it has on the sphere. The free amber
// is real, and it is still not enough.
// ---------------------------------------------------------------------------

type V3 = [number, number, number];

const CAP_ANGLE = Math.PI / 6; // 30°
const CAP_FRACTION = (1 - Math.cos(CAP_ANGLE)) / 2; // ≈ 0.066987
const COVERAGE_3D = 12 * CAP_FRACTION; // ≈ 0.803848
const FREE_3D = 1 - COVERAGE_3D; // ≈ 0.196152
const HOLE_3D = 45; // degrees: the deepest hole in the cuboctahedral arrangement
const HOLE_2D = 0; // degrees of unused rim in the plane

const CANVAS_H = 360;

function norm(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
}
function dot(a: V3, b: V3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function cross(a: V3, b: V3): V3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/** The 12 cuboctahedral directions — the cannonball arrangement. */
const DIRS_12: V3[] = [
  [1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0],
  [1, 0, 1], [1, 0, -1], [-1, 0, 1], [-1, 0, -1],
  [0, 1, 1], [0, 1, -1], [0, -1, 1], [0, -1, -1],
].map((v) => norm(v as V3));

/** The deepest hole: a square-face direction, 45° from its four neighbours. */
const HOLE_DIR: V3 = [-1, 0, 0];

// Map centre chosen so the point at the rim of the projection (the antipode)
// lies in open space — then every cap draws as one simple closed curve.
const MAP_CENTRE: V3 = norm([-1, -1, -1]);
const MAP_E1: V3 = norm(cross(MAP_CENTRE, [0, 0, 1]));
const MAP_E2: V3 = cross(MAP_CENTRE, MAP_E1);

/** Lambert azimuthal equal-area projection: the whole sphere onto a disk of radius 2. */
function projectEqualArea(p: V3): [number, number] {
  const c = Math.max(-1, Math.min(1, dot(p, MAP_CENTRE)));
  const r = Math.sqrt(Math.max(0, 2 * (1 - c)));
  const a = dot(p, MAP_E1);
  const b = dot(p, MAP_E2);
  const len = Math.hypot(a, b);
  if (len < 1e-9) return [0, 0];
  return [(r * a) / len, (r * b) / len];
}

/** Boundary of the spherical cap of radius `alpha` about `centre`, projected. */
function capOutline(centre: V3, alpha: number, steps = 96): [number, number][] {
  let u = cross(centre, [0, 0, 1]);
  if (Math.hypot(u[0], u[1], u[2]) < 1e-6) u = cross(centre, [0, 1, 0]);
  u = norm(u);
  const v = cross(centre, u);
  const ca = Math.cos(alpha);
  const sa = Math.sin(alpha);
  const pts: [number, number][] = [];
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const ct = Math.cos(t) * sa;
    const st = Math.sin(t) * sa;
    const p: V3 = [
      centre[0] * ca + u[0] * ct + v[0] * st,
      centre[1] * ca + u[1] * ct + v[1] * st,
      centre[2] * ca + u[2] * ct + v[2] * st,
    ];
    pts.push(projectEqualArea(p));
  }
  return pts;
}

const CAP_OUTLINES = DIRS_12.map((d) => capOutline(d, CAP_ANGLE));
const HOLE_OUTLINE = capOutline(HOLE_DIR, CAP_ANGLE);
const HOLE_REACH = capOutline(HOLE_DIR, (HOLE_3D * Math.PI) / 180);

export function SlackExplorer() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const dialRef = useRef(0);
  const attemptRef = useRef(false);
  const viewRef = useRef({ w: 0, h: CANVAS_H });
  const dirtyRef = useRef(true);

  const [dial, setDial] = useState(0);
  const [attempt, setAttempt] = useState(false);

  useEffect(() => {
    dialRef.current = dial;
    dirtyRef.current = true;
  }, [dial]);
  useEffect(() => {
    attemptRef.current = attempt;
    dirtyRef.current = true;
  }, [attempt]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapEl = wrapRef.current;
    if (!canvas || !wrapEl) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const w = Math.max(200, wrapEl.clientWidth);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(CANVAS_H * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${CANVAS_H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      viewRef.current = { w, h: CANVAS_H };
      dirtyRef.current = true;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrapEl);

    // ---- the flat picture: six circles, no slack ------------------------
    const drawPlane = (w: number, h: number, t: number) => {
      const cx = w / 2;
      const cy = h / 2 + 6;
      const r = Math.min(w * 0.16, h * 0.17);
      const trying = attemptRef.current;

      // the six neighbours
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 2 * r, cy + Math.sin(a) * 2 * r, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(103, 232, 249, 0.13)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // the doomed seventh, wedged between two of them
      if (trying) {
        const a = Math.PI / 6;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 2 * r, cy + Math.sin(a) * 2 * r, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(248, 113, 113, 0.3)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.95)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // the central circle, with each neighbour's 60° arc of rim
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(139, 92, 246, 0.35)';
      ctx.fill();
      for (let i = 0; i < 6; i++) {
        const mid = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.arc(cx, cy, r, mid - Math.PI / 6 + 0.012, mid + Math.PI / 6 - 0.012);
        ctx.strokeStyle = i % 2 === 0 ? '#a78bfa' : '#7c3aed';
        ctx.lineWidth = Math.max(5, r * 0.16);
        ctx.stroke();
      }

      ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(226, 232, 240, ${0.35 + 0.65 * t})`;
      ctx.fillText('The plane: 6 arcs × 60° = 360°', cx, 26);
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillStyle = `rgba(167, 139, 250, ${0.35 + 0.65 * t})`;
      ctx.fillText('rim covered 100.00%   ·   slack 0.00%', cx, 44);
    };

    // ---- the round picture: an honest, equal-area map --------------------
    const drawSphereMap = (w: number, h: number, t: number) => {
      const cx = w / 2;
      const cy = h / 2 + 12;
      const R = Math.min(w * 0.30, h * 0.36);
      const scale = R / 2; // the projection disk has radius 2
      const trying = attemptRef.current;

      const px = (p: [number, number]) => cx + p[0] * scale;
      const py = (p: [number, number]) => cy - p[1] * scale;

      // free surface first — everything not hidden under a cap
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // the twelve footprints
      for (const outline of CAP_OUTLINES) {
        ctx.beginPath();
        outline.forEach((p, i) => {
          if (i === 0) ctx.moveTo(px(p), py(p));
          else ctx.lineTo(px(p), py(p));
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(91, 33, 182, 0.92)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(196, 181, 253, 0.85)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      if (trying) {
        // how far the deepest hole actually reaches
        ctx.beginPath();
        HOLE_REACH.forEach((p, i) => {
          if (i === 0) ctx.moveTo(px(p), py(p));
          else ctx.lineTo(px(p), py(p));
        });
        ctx.closePath();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        // what a thirteenth would need
        ctx.beginPath();
        HOLE_OUTLINE.forEach((p, i) => {
          if (i === 0) ctx.moveTo(px(p), py(p));
          else ctx.lineTo(px(p), py(p));
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(248, 113, 113, 0.45)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.95)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(226, 232, 240, ${0.35 + 0.65 * t})`;
      ctx.fillText('The sphere: 12 caps × 6.70% = 80.38%', cx, 26);
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillStyle = `rgba(251, 191, 36, ${0.35 + 0.65 * t})`;
      ctx.fillText(
        `surface covered ${(COVERAGE_3D * 100).toFixed(2)}%   ·   slack ${(FREE_3D * 100).toFixed(2)}%`,
        cx,
        44
      );
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
      ctx.fillText('equal-area map — every patch has its true area', cx, h - 12);
    };

    const frame = () => {
      animRef.current = requestAnimationFrame(frame);
      if (!dirtyRef.current) return;
      dirtyRef.current = false;

      const { w, h } = viewRef.current;
      const t = dialRef.current;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#050510';
      ctx.fillRect(0, 0, w, h);

      // the two panels ride past each other as the dial turns
      ctx.save();
      ctx.translate(-t * w, 0);
      ctx.globalAlpha = Math.max(0, 1 - t * 0.85);
      drawPlane(w, h, 1 - t);
      ctx.restore();

      ctx.save();
      ctx.translate((1 - t) * w, 0);
      ctx.globalAlpha = Math.max(0, 0.15 + t * 0.85);
      drawSphereMap(w, h, t);
      ctx.restore();
      ctx.globalAlpha = 1;
    };
    animRef.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animRef.current);
      observer.disconnect();
    };
  }, []);

  const verdict = useMemo(() => {
    if (!attempt) return null;
    if (dial < 0.5) {
      return {
        tone: 'flat' as const,
        text: 'A seventh circle needs 60° of rim and there is none. Jammed against the centre it buries itself 0.97 radii into its neighbours. There is nothing to argue about — which is exactly why nobody ever argued about the plane.',
      };
    }
    return {
      tone: 'round' as const,
      text: `A thirteenth sphere needs a bare cap 60° wide. The largest hole in the arrangement is ${HOLE_3D}° — so it fails, even though ${(FREE_3D * 100).toFixed(2)}% of the surface is free and it only asks for ${(CAP_FRACTION * 100).toFixed(2)}%. The room exists; it is just in the wrong shape, scattered in slivers no single sphere can use.`,
    };
  }, [attempt, dial]);

  const flatActive = dial < 0.5;

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div ref={wrapRef} className="w-full bg-[#050510]">
        <canvas ref={canvasRef} className="block w-full" style={{ height: CANVAS_H }} />
      </div>

      <div className="p-4 border-t border-border space-y-4">
        <div>
          <div className="flex items-center justify-between text-xs font-medium mb-1">
            <span
              className={
                flatActive
                  ? 'text-module'
                  : 'text-muted-foreground'
              }
            >
              2D — rigid, 6
            </span>
            <span
              className={
                !flatActive
                  ? 'text-module'
                  : 'text-muted-foreground'
              }
            >
              3D — slack, 12
            </span>
          </div>
          <RangeInput
            min={0}
            max={1}
            step={0.001}
            value={dial}
            onChange={(e) => setDial(parseFloat(e.target.value))}
            className="w-full"
            aria-label="Dial between the two-dimensional and three-dimensional pictures"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            {
              key: 'flat',
              label: 'Circles around a circle',
              count: '6',
              covered: 100,
              free: 0,
              hole: HOLE_2D,
              on: flatActive,
            },
            {
              key: 'round',
              label: 'Spheres around a sphere',
              count: '12',
              covered: COVERAGE_3D * 100,
              free: FREE_3D * 100,
              hole: HOLE_3D,
              on: !flatActive,
            },
          ].map((col) => (
            <div
              key={col.key}
              className={`rounded-lg border p-3 transition-opacity ${
                col.on
                  ? 'border-primary/30 bg-primary/10 opacity-100'
                  : 'border-border opacity-50'
              }`}
            >
              <div className="text-[11px] text-muted-foreground">
                {col.label}
              </div>
              <div className="font-mono text-2xl font-bold text-module">
                {col.count}
              </div>
              <div className="mt-2 h-2.5 w-full rounded-full bg-amber-400/70 overflow-hidden">
                <div
                  className="h-full bg-violet-600 dark:bg-violet-500"
                  style={{ width: `${col.covered}%` }}
                />
              </div>
              <dl className="mt-2 space-y-0.5 text-[11px] text-foreground/80">
                <div className="flex justify-between">
                  <dt>Covered</dt>
                  <dd className="font-mono">{col.covered.toFixed(2)}%</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Slack</dt>
                  <dd className="font-mono text-amber-600 dark:text-amber-400">
                    {col.free.toFixed(2)}%
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt>Widest gap</dt>
                  <dd className="font-mono">{col.hole.toFixed(0)}° of 60°</dd>
                </div>
              </dl>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={attempt}
            onPressedChange={() => setAttempt((a) => !a)}
            tone="rose"
            size="default"
          >
            {attempt ? 'Take it away' : flatActive ? 'Try a 7th circle' : 'Try a 13th sphere'}
          </ToggleButton>
          <ActionButton onClick={() => setDial(flatActive ? 1 : 0)} size="default">
            {flatActive ? 'Jump to 3D' : 'Jump to 2D'}
          </ActionButton>
        </div>

        {verdict && (
          <div className="rounded-lg px-4 py-3 text-sm bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300">
            {verdict.text}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Turn the dial and the whole character of the problem changes. On the
          left, six neighbours consume the rim exactly and the count is forced.
          On the right, twelve neighbours leave a fifth of the surface bare, and
          that leftover is what kept the question open for 259 years.
        </p>
      </div>
    </div>
  );
}
