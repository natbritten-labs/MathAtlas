'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { HEXAGONAL_DENSITY } from '@/lib/sphere-packing/constants';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Density Is A Limit
// ---------------------------------------------------------------------------
// A fixed hexagonal packing of unit circles, measured through a square window
// that grows. The ratio (covered area / window area) is computed exactly —
// including the slivers of circles cut by the window edge — and plotted against
// the window size. Small windows give wild answers; the curve only settles down
// once the boundary layer stops being a big share of the picture.
// ---------------------------------------------------------------------------

const S_MIN = 0.15;
const S_MAX = 24;
const CANVAS_H = 320;
const SAMPLES = 170;

/** Area of disk(0, r) ∩ [0,x] × [0,y], for x, y ≥ 0. */
function quadrantArea(r: number, x: number, y: number): number {
  if (x <= 0 || y <= 0) return 0;
  const xc = Math.min(x, r);
  const yc = Math.min(y, r);
  if (xc * xc + yc * yc <= r * r) return xc * yc;
  const a = Math.sqrt(Math.max(0, r * r - yc * yc));
  const F = (u: number) =>
    0.5 *
    (u * Math.sqrt(Math.max(0, r * r - u * u)) +
      r * r * Math.asin(Math.min(1, Math.max(-1, u / r))));
  return a * yc + F(xc) - F(a);
}

function signedArea(r: number, x: number, y: number): number {
  return Math.sign(x) * Math.sign(y) * quadrantArea(r, Math.abs(x), Math.abs(y));
}

/** Exact area of a disk of radius r at (cx, cy) inside the square [−s, s]². */
function diskInWindow(r: number, cx: number, cy: number, s: number): number {
  if (Math.abs(cx) + r <= s && Math.abs(cy) + r <= s) return Math.PI * r * r;
  if (Math.abs(cx) - r >= s || Math.abs(cy) - r >= s) return 0;
  const x1 = -s - cx;
  const x2 = s - cx;
  const y1 = -s - cy;
  const y2 = s - cy;
  return (
    signedArea(r, x2, y2) -
    signedArea(r, x1, y2) -
    signedArea(r, x2, y1) +
    signedArea(r, x1, y1)
  );
}

/** Hexagonal lattice of unit circles: basis (2, 0) and (1, √3), origin at 0. */
function latticeCenters(halfX: number, halfY: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const rowH = Math.sqrt(3);
  const jMin = Math.ceil(-halfY / rowH);
  const jMax = Math.floor(halfY / rowH);
  for (let j = jMin; j <= jMax; j++) {
    const y = j * rowH;
    const shift = j % 2 === 0 ? 0 : 1;
    const iMin = Math.ceil((-halfX - shift) / 2);
    const iMax = Math.floor((halfX - shift) / 2);
    for (let i = iMin; i <= iMax; i++) {
      out.push({ x: 2 * i + shift, y });
    }
  }
  return out;
}

function ratioAt(s: number): number {
  const centers = latticeCenters(s + 1.001, s + 1.001);
  let covered = 0;
  for (const c of centers) covered += diskInWindow(1, c.x, c.y, s);
  return covered / (4 * s * s);
}

interface WindowStats {
  interior: number;
  boundary: number;
}

function statsAt(s: number): WindowStats {
  const centers = latticeCenters(s + 1.001, s + 1.001);
  let interior = 0;
  let boundary = 0;
  for (const c of centers) {
    if (Math.abs(c.x) + 1 <= s && Math.abs(c.y) + 1 <= s) interior++;
    else if (Math.abs(c.x) - 1 < s && Math.abs(c.y) - 1 < s) boundary++;
  }
  return { interior, boundary };
}

const sliderToS = (t: number) => S_MIN * Math.pow(S_MAX / S_MIN, t);
const sToSlider = (s: number) => Math.log(s / S_MIN) / Math.log(S_MAX / S_MIN);

export function DensityIsALimit() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const sRef = useRef(1);
  const viewRef = useRef({ w: 0, h: CANVAS_H });
  const playingRef = useRef(false);
  const dirtyRef = useRef(true);

  const [s, setS] = useState(1);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  const curve = useMemo(() => {
    const pts: { s: number; ratio: number }[] = [];
    for (let i = 0; i < SAMPLES; i++) {
      const sv = sliderToS(i / (SAMPLES - 1));
      pts.push({ s: sv, ratio: ratioAt(sv) });
    }
    return pts;
  }, []);

  const ratio = useMemo(() => ratioAt(s), [s]);
  const stats = useMemo(() => statsAt(s), [s]);

  // ---- canvas -------------------------------------------------------------

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapEl = wrapRef.current;
    if (!canvas || !wrapEl) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const w = Math.max(160, wrapEl.clientWidth);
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

    let lastSync = 0;
    let lastFrame = performance.now();

    const frame = (now: number) => {
      animRef.current = requestAnimationFrame(frame);
      const dt = Math.min((now - lastFrame) / 1000, 0.1);
      lastFrame = now;

      if (playingRef.current) {
        let t = sToSlider(sRef.current) + dt * 0.16;
        if (t >= 1) t = 0;
        sRef.current = sliderToS(t);
        dirtyRef.current = true;
        if (now - lastSync > 90) {
          lastSync = now;
          setS(sRef.current);
        }
      }
      if (!dirtyRef.current) return;
      dirtyRef.current = false;

      const { w, h } = viewRef.current;
      const sNow = sRef.current;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      // Keep the window at a constant share of the frame: as it grows, the
      // circles shrink and the boundary ring visibly thins out.
      const scale = (0.74 * Math.min(w, h)) / (2 * sNow);
      const halfX = w / (2 * scale);
      const halfY = h / (2 * scale);
      const rPx = scale;

      const centers = latticeCenters(halfX + 1, halfY + 1);
      const thin = rPx < 2.5;
      for (const c of centers) {
        const inside = Math.abs(c.x) + 1 <= sNow && Math.abs(c.y) + 1 <= sNow;
        const touching = !inside && Math.abs(c.x) - 1 < sNow && Math.abs(c.y) - 1 < sNow;
        ctx.beginPath();
        ctx.arc(cx + c.x * scale, cy + c.y * scale, rPx, 0, Math.PI * 2);
        if (inside) {
          ctx.fillStyle = 'rgba(139, 92, 246, 0.45)';
        } else if (touching) {
          ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
        } else {
          ctx.fillStyle = 'rgba(100, 116, 139, 0.16)';
        }
        ctx.fill();
        if (!thin) {
          ctx.lineWidth = 1;
          ctx.strokeStyle = inside
            ? 'rgba(167, 139, 250, 0.8)'
            : touching
              ? 'rgba(253, 224, 71, 0.75)'
              : 'rgba(148, 163, 184, 0.25)';
          ctx.stroke();
        }
      }

      // The measuring window.
      const wpx = 2 * sNow * scale;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - wpx / 2, cy - wpx / 2, wpx, wpx);

      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#e5e7eb';
      ctx.fillText(`window side = ${(2 * sNow).toFixed(2)} radii`, 12, 20);
      ctx.fillStyle = '#a78bfa';
      ctx.fillText('fully inside', 12, h - 26);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('cut by the edge', 12, h - 10);
    };
    animRef.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animRef.current);
      observer.disconnect();
    };
  }, []);

  // ---- chart geometry -----------------------------------------------------

  const chart = useMemo(() => {
    const W = 420;
    const H = 180;
    const pad = { l: 44, r: 12, t: 14, b: 28 };
    const yMin = Math.min(...curve.map((p) => p.ratio), HEXAGONAL_DENSITY) - 0.03;
    const yMax = 1.03;
    const px = (sv: number) =>
      pad.l + (sToSlider(sv) * (W - pad.l - pad.r));
    const py = (v: number) =>
      pad.t + (1 - (v - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);
    const d = curve
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${px(p.s).toFixed(2)},${py(p.ratio).toFixed(2)}`)
      .join(' ');
    const yTicks: number[] = [];
    for (let v = Math.ceil(yMin / 0.05) * 0.05; v <= yMax; v += 0.05) {
      yTicks.push(Math.round(v * 100) / 100);
    }
    return { W, H, pad, yMin, yMax, px, py, d, yTicks };
  }, [curve]);

  const ticks = [0.25, 0.5, 1, 2, 4, 8, 16, 24].filter((v) => v >= S_MIN && v <= S_MAX);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div ref={wrapRef} className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="block w-full" style={{ height: CANVAS_H }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chart.W} ${chart.H}`}
            className="w-full"
            style={{ minWidth: 300 }}
            role="img"
            aria-label="Covered fraction against window size, converging to pi over root twelve"
          >
            {/* asymptote */}
            <line
              x1={chart.pad.l}
              x2={chart.W - chart.pad.r}
              y1={chart.py(HEXAGONAL_DENSITY)}
              y2={chart.py(HEXAGONAL_DENSITY)}
              stroke="#22c55e"
              strokeWidth={1.25}
              strokeDasharray="5 4"
            />
            <text
              x={chart.W - chart.pad.r}
              y={chart.py(HEXAGONAL_DENSITY) - 5}
              textAnchor="end"
              fontSize="10"
              fill="#22c55e"
            >
              π/√12 = {(HEXAGONAL_DENSITY * 100).toFixed(2)}%
            </text>

            {/* axes */}
            <line
              x1={chart.pad.l}
              x2={chart.pad.l}
              y1={chart.pad.t}
              y2={chart.H - chart.pad.b}
              stroke="currentColor"
              className="text-gray-300 dark:text-gray-600"
              strokeWidth={1}
            />
            <line
              x1={chart.pad.l}
              x2={chart.W - chart.pad.r}
              y1={chart.H - chart.pad.b}
              y2={chart.H - chart.pad.b}
              stroke="currentColor"
              className="text-gray-300 dark:text-gray-600"
              strokeWidth={1}
            />
            {chart.yTicks
              .map((v) => (
                <text
                  key={v}
                  x={chart.pad.l - 6}
                  y={chart.py(v) + 3}
                  textAnchor="end"
                  fontSize="9"
                  fill="currentColor"
                  className="text-muted-foreground"
                >
                  {(v * 100).toFixed(0)}%
                </text>
              ))}
            {ticks.map((v) => (
              <text
                key={v}
                x={chart.px(v)}
                y={chart.H - chart.pad.b + 13}
                textAnchor="middle"
                fontSize="9"
                fill="currentColor"
                className="text-muted-foreground"
              >
                {v}
              </text>
            ))}
            <text
              x={(chart.pad.l + chart.W - chart.pad.r) / 2}
              y={chart.H - 3}
              textAnchor="middle"
              fontSize="9"
              fill="currentColor"
              className="text-muted-foreground"
            >
              window half-width, in circle radii (log scale)
            </text>

            <path d={chart.d} fill="none" stroke="#8b5cf6" strokeWidth={1.75} />

            <line
              x1={chart.px(s)}
              x2={chart.px(s)}
              y1={chart.pad.t}
              y2={chart.H - chart.pad.b}
              stroke="#f8fafc"
              strokeOpacity={0.35}
              strokeWidth={1}
            />
            <circle cx={chart.px(s)} cy={chart.py(ratio)} r={4} fill="#c4b5fd" />
          </svg>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">Covered fraction</div>
            <div className="font-mono text-lg font-semibold text-module">
              {(ratio * 100).toFixed(2)}%
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Whole circles</div>
            <div className="font-mono text-lg text-foreground">
              {stats.interior.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Cut by the edge</div>
            <div className="font-mono text-lg text-amber-600 dark:text-amber-400">
              {stats.boundary.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Boundary share</div>
            <div className="font-mono text-lg text-foreground">
              {stats.interior + stats.boundary > 0
                ? ((stats.boundary / (stats.interior + stats.boundary)) * 100).toFixed(0)
                : '100'}
              %
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Window half-width: {s.toFixed(2)} radii
          </label>
          <RangeInput
            min={0}
            max={1}
            step={0.001}
            value={sToSlider(s)}
            onChange={(e) => {
              setPlaying(false);
              const next = sliderToS(Number(e.target.value));
              sRef.current = next;
              dirtyRef.current = true;
              setS(next);
            }}
            className="w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={playing}
            onPressedChange={() => setPlaying((p) => !p)}
            size="default"
          >
            {playing ? 'Pause' : 'Grow the window'}
          </ToggleButton>
          <span className="text-xs font-mono text-muted-foreground">
            error from π/√12: {((ratio - HEXAGONAL_DENSITY) * 100).toFixed(2)} pts
          </span>
        </div>

        <p className="text-xs text-gray-500">
          The packing never changes; only the window does. Sitting inside a single circle the
          answer is 100%, and a window a few radii across still swings by tens of percent as
          its edge slices through different circles. Those swings are boundary effects: the
          cut circles live in a ring of fixed thickness, so their share falls off like 1/s
          while the interior grows like s². That is why density is defined as a limit &mdash; the
          value as the window grows without bound, which no finite picture ever quite shows you.
        </p>
      </div>
    </div>
  );
}
