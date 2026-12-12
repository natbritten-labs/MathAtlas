'use client';

import { useEffect, useRef } from 'react';
import { ATLASES, getAtlas, type AtlasId } from '@/lib/atlases';

/** One glowing point per module, coloured by the module's accent (as hex) */
export interface GlobeDot {
  atlas: AtlasId;
  color: string;
}

interface AtlasGlobeProps {
  atlas: AtlasId;
  dots: readonly GlobeDot[];
  /** Called when the globe is spun or clicked to another atlas */
  onPick: (atlas: AtlasId) => void;
  size?: number;
}

type Vec = readonly [number, number, number];

const TAU = Math.PI * 2;
/** Each atlas is a continent centred on its own meridian, a quarter-turn apart */
const LONGITUDE: Record<AtlasId, number> = Object.fromEntries(
  ATLASES.map((atlas, i) => [atlas.id, (i * TAU) / ATLASES.length]),
) as Record<AtlasId, number>;
const TILT = -0.32;
const NUDGE_KEY = 'atlas-globe-nudged';

function sphere(lon: number, lat: number): Vec {
  return [Math.cos(lat) * Math.sin(lon), -Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
}

function rotate([x, y, z]: Vec, yaw: number, tilt: number): Vec {
  const X = x * Math.cos(yaw) + z * Math.sin(yaw);
  const Z = -x * Math.sin(yaw) + z * Math.cos(yaw);
  return [X, y * Math.cos(tilt) - Z * Math.sin(tilt), y * Math.sin(tilt) + Z * Math.cos(tilt)];
}

/** Meridians every 30° and parallels every 30°, as polylines */
const GRID: Vec[][] = [
  ...Array.from({ length: 12 }, (_, k) =>
    Array.from({ length: 33 }, (_, i) => sphere((k * Math.PI) / 6, -Math.PI / 2 + (i * Math.PI) / 32)),
  ),
  ...[-60, -30, 0, 30, 60].map((lat) =>
    Array.from({ length: 49 }, (_, i) => sphere((i * TAU) / 48, (lat * Math.PI) / 180)),
  ),
];

/** Spread each atlas's modules over a sunflower-shaped continent around its meridian */
function continents(dots: readonly GlobeDot[]) {
  return ATLASES.flatMap((atlas) => {
    const own = dots.filter((dot) => dot.atlas === atlas.id);
    const radius = 0.16 + 0.06 * Math.sqrt(own.length);
    return own.map((dot, i) => {
      const r = radius * Math.sqrt((i + 0.5) / own.length);
      const angle = i * 2.39996;
      return {
        ...dot,
        point: sphere(LONGITUDE[atlas.id] + 1.15 * r * Math.cos(angle), 0.1 + r * Math.sin(angle)),
        phase: (i * 1.7) % TAU,
      };
    });
  });
}

/** The yaw that faces this atlas, taking the shortest way round from `from` */
function yawFacing(atlas: AtlasId, from: number): number {
  let yaw = -LONGITUDE[atlas];
  while (yaw - from > Math.PI) yaw -= TAU;
  while (from - yaw > Math.PI) yaw += TAU;
  return yaw;
}

function nearestAtlas(yaw: number): AtlasId {
  let best: AtlasId = 'math';
  let bestDistance = Infinity;
  for (const atlas of ATLASES) {
    const distance = Math.abs(yawFacing(atlas.id, yaw) - yaw);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = atlas.id;
    }
  }
  return best;
}

function neighbour(atlas: AtlasId, step: 1 | -1): AtlasId {
  const i = ATLASES.findIndex((a) => a.id === atlas);
  return ATLASES[(i + step + ATLASES.length) % ATLASES.length].id;
}

/**
 * The MathAtlas logo as a live globe: each atlas is a continent of module
 * dots. Drag it to spin to another atlas, or click (or press Enter) to go to
 * the next one; arrow keys step either way.
 */
export function AtlasGlobe({ atlas, dots, onPick, size = 64 }: AtlasGlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({ yaw: yawFacing(atlas, 0), target: yawFacing(atlas, 0), atlas, nudgeStart: -1 });
  const onPickRef = useRef(onPick);
  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  // Turn to face the current atlas, however it was chosen
  useEffect(() => {
    const s = state.current;
    s.atlas = atlas;
    s.target = yawFacing(atlas, s.yaw);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) s.yaw = s.target;
  }, [atlas]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const s = state.current;
    const placed = continents(dots);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // A one-time wiggle on a first visit hints that the globe turns
    let nudged = true;
    try {
      nudged = localStorage.getItem(NUDGE_KEY) !== null;
    } catch {
      // Storage can be blocked; then skip the hint rather than repeat it
    }
    const nudgeTimer = nudged || reduceMotion ? 0 : window.setTimeout(() => {
      s.nudgeStart = performance.now();
      try {
        localStorage.setItem(NUDGE_KEY, '1');
      } catch {
        // As above
      }
    }, 1600);

    // Dragging
    let drag: { x: number; moved: number; velocity: number } | null = null;
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, moved: 0, velocity: 0 };
      canvas.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      drag.x = e.clientX;
      drag.moved += Math.abs(dx);
      drag.velocity = dx * (2.4 / size);
      s.yaw += drag.velocity;
    };
    const up = () => {
      if (!drag) return;
      const { moved, velocity } = drag;
      drag = null;
      // A click goes to the next atlas; a drag lands on the nearest one, with a little momentum
      const next = moved < 4 ? neighbour(s.atlas, 1) : nearestAtlas(s.yaw + velocity * 8);
      s.target = yawFacing(next, s.yaw);
      if (next !== s.atlas) onPickRef.current(next);
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    const r = size / 2 - 3;
    const c = size / 2;
    let frame = 0;
    const draw = (now: number) => {
      if (!drag) s.yaw += (s.target - s.yaw) * 0.08;
      let yaw = s.yaw;
      if (s.nudgeStart >= 0) {
        const t = (now - s.nudgeStart) / 1400;
        if (t >= 1) s.nudgeStart = -1;
        else yaw += 0.7 * Math.sin(t * Math.PI) * Math.sin(t * TAU);
      }
      const tilt = TILT + (reduceMotion ? 0 : 0.03 * Math.sin(now * 0.0006));
      const color = getAtlas(s.atlas).color;

      ctx.clearRect(0, 0, size, size);
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.9;
      for (const line of GRID) {
        let prev = rotate(line[0], yaw, tilt);
        for (let i = 1; i < line.length; i++) {
          const p = rotate(line[i], yaw, tilt);
          const z = (p[2] + prev[2]) / 2;
          if (z > -0.05) {
            ctx.globalAlpha = 0.12 + 0.5 * Math.max(0, z);
            ctx.beginPath();
            ctx.moveTo(c + prev[0] * r, c + prev[1] * r);
            ctx.lineTo(c + p[0] * r, c + p[1] * r);
            ctx.stroke();
          }
          prev = p;
        }
      }
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(c, c, r, 0, TAU);
      ctx.stroke();

      for (const dot of placed) {
        const p = rotate(dot.point, yaw, tilt);
        if (p[2] < 0) continue;
        const own = dot.atlas === s.atlas;
        const twinkle = reduceMotion ? 1 : 0.75 + 0.25 * Math.sin(now * 0.002 + dot.phase);
        ctx.globalAlpha = Math.min(1, p[2] * 2) * (own ? 1 : 0.3) * twinkle;
        ctx.fillStyle = own ? dot.color : '#cbd5e1';
        ctx.beginPath();
        ctx.arc(c + p[0] * r, c + p[1] * r, (own ? 1 : 0.7) * (0.6 + 0.5 * p[2]) * (size / 64), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(nudgeTimer);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
    };
  }, [dots, size]);

  const next = getAtlas(neighbour(atlas, 1));
  return (
    <canvas
      ref={canvasRef}
      role="button"
      tabIndex={0}
      aria-label={`Spin the globe to the ${next.name} atlas`}
      title="Spin the globe"
      style={{ width: size, height: size }}
      className="shrink-0 cursor-grab touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
      onKeyDown={(e) => {
        const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ' ? 1 : 0;
        if (!step) return;
        e.preventDefault();
        const to = neighbour(atlas, step);
        state.current.target = yawFacing(to, state.current.yaw);
        onPick(to);
      }}
    />
  );
}
