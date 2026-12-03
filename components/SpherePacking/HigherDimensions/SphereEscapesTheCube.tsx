'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { innerSphereRadius, logUnitBallVolume } from '@/lib/sphere-packing/highdim';
import { formatFromLog10, superscript } from './format';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// The Sphere That Escapes The Cube
// ---------------------------------------------------------------------------
// Cube [−2, 2]^n. In every corner, a sphere of radius 1 — 2^n of them, each
// tangent to its neighbours and to the walls. One more sphere at the origin,
// grown until it touches all of them: radius √n − 1, because a corner centre
// sits at distance √n.
//
// At n = 9 that radius is exactly 2, the half-width of the cube. Past nine
// dimensions the sphere nestled *between* the corner spheres reaches through
// the walls of the box that contains them all.
// ---------------------------------------------------------------------------

const N_MIN = 2;
const N_MAX = 20;
const ESCAPE_DIMENSION = 9;
const CANVAS_H = 380;
/** Fixed world half-extent, so the cube never rescales as the sphere grows. */
const VIEW_HALF = 3.95;
const RULER_MAX = 4.7;

type Status = 'contained' | 'touching' | 'escaped';

function statusOf(n: number): Status {
  if (n < ESCAPE_DIMENSION) return 'contained';
  if (n === ESCAPE_DIMENSION) return 'touching';
  return 'escaped';
}

const STATUS_TEXT: Record<Status, string> = {
  contained: 'Inside the box',
  touching: 'Exactly touching the walls',
  escaped: 'Poking outside the box',
};

const STATUS_CLASS: Record<Status, string> = {
  contained: 'bg-primary text-primary-foreground',
  touching: 'bg-amber-500 text-gray-900',
  escaped: 'bg-rose-600 text-white',
};

function drawScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  radius: number,
  n: number,
) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2;
  const scale = (0.94 * Math.min(w, h)) / (2 * VIEW_HALF);
  const X = (x: number) => cx + x * scale;
  const Y = (y: number) => cy - y * scale;

  // Axes, very faint.
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(X(-VIEW_HALF), Y(0));
  ctx.lineTo(X(VIEW_HALF), Y(0));
  ctx.moveTo(X(0), Y(-VIEW_HALF));
  ctx.lineTo(X(0), Y(VIEW_HALF));
  ctx.stroke();

  // The four corner spheres visible in this slice — outlines only, because
  // their true separation from the centre is √n, not √2.
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.5;
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(X(sx), Y(sy), scale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.10)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);

  const escaped = radius > 2;

  // The inner sphere. Everything outside the cube is drawn in rose; the part
  // inside is clipped and repainted in violet.
  ctx.beginPath();
  ctx.arc(X(0), Y(0), radius * scale, 0, Math.PI * 2);
  ctx.fillStyle = escaped ? 'rgba(244, 63, 94, 0.42)' : 'rgba(167, 139, 250, 0.40)';
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.rect(X(-2), Y(2), 4 * scale, 4 * scale);
  ctx.clip();
  ctx.beginPath();
  ctx.arc(X(0), Y(0), radius * scale, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(167, 139, 250, 0.40)';
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(X(0), Y(0), radius * scale, 0, Math.PI * 2);
  ctx.strokeStyle = escaped ? '#fb7185' : '#c4b5fd';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Radius spoke.
  ctx.beginPath();
  ctx.moveTo(X(0), Y(0));
  ctx.lineTo(X(0), Y(radius));
  ctx.strokeStyle = escaped ? 'rgba(251, 113, 133, 0.9)' : 'rgba(196, 181, 253, 0.9)';
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(X(0), Y(0), 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();

  // The cube.
  ctx.strokeStyle = escaped ? 'rgba(248, 250, 252, 0.95)' : 'rgba(226, 232, 240, 0.8)';
  ctx.lineWidth = escaped ? 2.5 : 2;
  ctx.strokeRect(X(-2), Y(2), 4 * scale, 4 * scale);

  // Labels.
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('cube of side 4', 12, 20);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
  ctx.fillText('corner spheres, radius 1', 12, 36);
  ctx.fillStyle = escaped ? '#fb7185' : '#c4b5fd';
  ctx.fillText(`inner sphere, radius √n − 1 = ${radius.toFixed(3)}`, 12, 52);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748b';
  ctx.fillText(`slice through 2 of the ${n} axes`, w - 12, h - 14);
}

export function SphereEscapesTheCube() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const nRef = useRef(N_MIN);
  const radiusRef = useRef(innerSphereRadius(N_MIN));
  const viewRef = useRef({ w: 0, h: CANVAS_H });

  const [n, setN] = useState(N_MIN);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    nRef.current = n;
  }, [n]);

  // ---- animation ----------------------------------------------------------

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
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrapEl);

    const frame = () => {
      animRef.current = requestAnimationFrame(frame);
      const target = innerSphereRadius(nRef.current);
      radiusRef.current += (target - radiusRef.current) * 0.12;
      if (Math.abs(target - radiusRef.current) < 0.0005) radiusRef.current = target;
      const { w, h } = viewRef.current;
      drawScene(ctx, w, h, radiusRef.current, nRef.current);
    };
    animRef.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animRef.current);
      observer.disconnect();
    };
  }, []);

  // ---- auto-advance -------------------------------------------------------

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setN((prev) => (prev >= N_MAX ? N_MIN : prev + 1));
    }, 850);
    return () => window.clearInterval(id);
  }, [playing]);

  // ---- derived numbers ----------------------------------------------------

  const radius = innerSphereRadius(n);
  const status = statusOf(n);
  const cornerCount = Math.pow(2, n);

  const logVolumeShare = useMemo(() => {
    // (volume of the inner ball) ÷ (volume of the cube), in log10.
    const nats = logUnitBallVolume(n) + n * Math.log(radius) - n * Math.log(4);
    return nats / Math.LN10;
  }, [n, radius]);

  // ---- ruler --------------------------------------------------------------

  const RW = 560;
  const RH = 88;
  const rulerPad = { l: 26, r: 26 };
  const toX = (v: number) =>
    rulerPad.l + (v / RULER_MAX) * (RW - rulerPad.l - rulerPad.r);
  const baseY = 50;
  const chord = Math.sqrt(n);
  const wallX = toX(2);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          Dimension {n} — inner radius √{n} − 1 = {radius.toFixed(3)}
        </span>
        <span
          className={`px-3 py-0.5 rounded-full text-xs font-bold ${STATUS_CLASS[status]}`}
        >
          {STATUS_TEXT[status]}
        </span>
      </div>

      <div ref={wrapRef} className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="block w-full" style={{ height: CANVAS_H }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        {/* The rigorous picture: one radial line out from the centre. */}
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${RW} ${RH}`}
            className="w-full"
            style={{ minWidth: 320 }}
            role="img"
            aria-label="Radial diagram from the cube centre out to a corner sphere"
          >
            <line
              x1={rulerPad.l}
              x2={RW - rulerPad.r}
              y1={baseY}
              y2={baseY}
              stroke="currentColor"
              className="text-gray-300 dark:text-gray-600"
              strokeWidth={1}
            />

            {/* inner sphere radius, split at the wall */}
            <line
              x1={toX(0)}
              x2={toX(Math.min(radius, 2))}
              y1={baseY}
              y2={baseY}
              stroke="#8b5cf6"
              strokeWidth={9}
              strokeLinecap="butt"
            />
            {radius > 2 && (
              <line
                x1={wallX}
                x2={toX(radius)}
                y1={baseY}
                y2={baseY}
                stroke="#f43f5e"
                strokeWidth={9}
                strokeLinecap="butt"
              />
            )}
            {/* the corner sphere's own radius, the last unit of the trip */}
            <line
              x1={toX(chord - 1)}
              x2={toX(chord)}
              y1={baseY}
              y2={baseY}
              stroke="#38bdf8"
              strokeWidth={4}
              strokeLinecap="butt"
              strokeOpacity={0.85}
            />

            {/* wall marker */}
            <line
              x1={wallX}
              x2={wallX}
              y1={baseY - 24}
              y2={baseY + 18}
              stroke="#e2e8f0"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <text
              x={wallX}
              y={baseY - 29}
              textAnchor="middle"
              fontSize="10"
              fill="currentColor"
              className="text-foreground/80"
            >
              cube wall at 2
            </text>

            {/* endpoints */}
            <circle cx={toX(0)} cy={baseY} r={3.5} fill="currentColor" className="text-foreground" />
            <circle cx={toX(chord)} cy={baseY} r={3.5} fill="#38bdf8" />

            <text
              x={toX(0)}
              y={baseY + 30}
              textAnchor="start"
              fontSize="10"
              fill="currentColor"
              className="text-muted-foreground"
            >
              centre
            </text>
            <text
              x={toX(chord)}
              y={baseY + 30}
              textAnchor="middle"
              fontSize="10"
              fill="#38bdf8"
            >
              corner centre at √n = {chord.toFixed(3)}
            </text>
            <text
              x={toX(Math.min(radius, 2) / 2)}
              y={baseY - 10}
              textAnchor="middle"
              fontSize="10"
              fill={radius > 2 ? '#f43f5e' : '#a78bfa'}
            >
              √n − 1 = {radius.toFixed(3)}
            </text>
          </svg>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">Inner radius</div>
            <div
              className={`font-mono text-lg font-semibold ${
                radius > 2
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-module'
              }`}
            >
              {radius.toFixed(3)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Cube half-width</div>
            <div className="font-mono text-lg text-foreground">2.000</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Corner spheres</div>
            <div className="font-mono text-lg text-cyan-600 dark:text-cyan-400">
              2{superscript(n)} = {cornerCount.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Inner ball ÷ cube</div>
            <div className="font-mono text-lg text-foreground">
              {formatFromLog10(logVolumeShare)}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Dimension n = {n}
          </label>
          <input
            type="range"
            min={N_MIN}
            max={N_MAX}
            step={1}
            value={n}
            onChange={(e) => {
              setPlaying(false);
              setN(Number(e.target.value));
            }}
            className="w-full accent-primary"
          />
          <div className="flex justify-between text-xs text-muted-foreground font-mono mt-1">
            <span>2</span>
            <span>9 — the crossover</span>
            <span>20</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={playing}
            onPressedChange={() => setPlaying((p) => !p)}
            size="default"
          >
            {playing ? 'Pause' : 'Climb the dimensions'}
          </ToggleButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setN(ESCAPE_DIMENSION);
            }}
            size="default"
          >
            Jump to n = 9
          </ActionButton>
          <span className="text-xs font-mono text-muted-foreground">
            radius ÷ half-width = {(radius / 2).toFixed(3)}
          </span>
        </div>

        <p className="text-xs text-gray-500">
          A corner centre sits at distance √n from the middle of the cube, so the sphere
          squeezed between the corner spheres has radius √n − 1 — unbounded, while the box
          holding it never changes size. The square above is a slice through two of the n
          axes: it draws the cube and the radii truthfully, but it cannot show the corner
          spheres at their real distance, which is exactly the information two dimensions
          cannot hold. The radial diagram is the honest one. And note the last figure: even
          in dimension 20, where the sphere reaches far outside the cube, its volume is a
          vanishing fraction of the cube it escapes from.
        </p>
      </div>
    </div>
  );
}
