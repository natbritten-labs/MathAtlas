'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const W = 560;
const H = 430;
const REGION = { cx: 280, cy: 215, rx: 262, ry: 196 };
const BASE = { x: 168, y: 252 }; // the basepoint a
const HOLE = { x: 336, y: 172, r: 34 };
const HOLE_CLEAR = HOLE.r + 12;
const M = 110; // points per path
const COUNT = 26; // paths per scatter

type Pt = { x: number; y: number };
type Status = 'empty' | 'scattered' | 'contracting' | 'done';

interface Spaghetto {
  pts: Pt[];
  /** fraction of the path still present, 1 → 0 while contracting */
  progress: number;
  speed: number;
  hue: number;
}

function insideRegion(p: Pt, margin: number): boolean {
  const u = (p.x - REGION.cx) / (REGION.rx - margin);
  const v = (p.y - REGION.cy) / (REGION.ry - margin);
  return u * u + v * v < 1;
}

function clampToRegion(p: Pt): void {
  const u = (p.x - REGION.cx) / REGION.rx;
  const v = (p.y - REGION.cy) / REGION.ry;
  const m = Math.hypot(u, v);
  if (m > 0.955) {
    const s = 0.955 / m;
    p.x = REGION.cx + u * s * REGION.rx;
    p.y = REGION.cy + v * s * REGION.ry;
  }
}

function projectOutOfHole(p: Pt): void {
  const dx = p.x - HOLE.x;
  const dy = p.y - HOLE.y;
  const d = Math.hypot(dx, dy);
  if (d < HOLE_CLEAR) {
    const s = HOLE_CLEAR / (d || 1e-6);
    p.x = HOLE.x + dx * s;
    p.y = HOLE.y + dy * s;
  }
}

function randomEndpoint(hole: boolean): Pt {
  for (let tries = 0; tries < 200; tries++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random());
    const p = {
      x: REGION.cx + Math.cos(a) * r * (REGION.rx - 24),
      y: REGION.cy + Math.sin(a) * r * (REGION.ry - 24),
    };
    const nearBase = Math.hypot(p.x - BASE.x, p.y - BASE.y) < 40;
    const inHole = hole && Math.hypot(p.x - HOLE.x, p.y - HOLE.y) < HOLE_CLEAR + 10;
    if (!nearBase && !inHole && insideRegion(p, 20)) return p;
  }
  return { x: REGION.cx, y: REGION.cy - 100 };
}

/** A wiggly path from the basepoint to `end`: lerp plus smooth sinusoidal drift. */
function wigglyPath(end: Pt): Pt[] {
  const pts: Pt[] = [];
  const dx = end.x - BASE.x;
  const dy = end.y - BASE.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const amps = [0, 1, 2].map((k) => ((Math.random() - 0.5) * 130) / (k + 1));
  const phases = [0, 1, 2].map(() => Math.random() * Math.PI * 2);
  for (let i = 0; i < M; i++) {
    const t = i / (M - 1);
    let off = 0;
    for (let k = 0; k < 3; k++) {
      off += amps[k] * Math.sin((k + 1) * Math.PI * t + phases[k]) * Math.sin(Math.PI * t);
    }
    pts.push({
      x: BASE.x + dx * t + nx * off,
      y: BASE.y + dy * t + ny * off,
    });
  }
  return pts;
}

/** A path that deliberately winds once around the hole before reaching `end`. */
function windingPath(end: Pt): Pt[] {
  const pts: Pt[] = [];
  const rA = Math.hypot(BASE.x - HOLE.x, BASE.y - HOLE.y);
  const rE = Math.hypot(end.x - HOLE.x, end.y - HOLE.y);
  const thA = Math.atan2(BASE.y - HOLE.y, BASE.x - HOLE.x);
  const thE = Math.atan2(end.y - HOLE.y, end.x - HOLE.x);
  let dTh = thE - thA;
  while (dTh > Math.PI) dTh -= Math.PI * 2;
  while (dTh < -Math.PI) dTh += Math.PI * 2;
  dTh += Math.random() < 0.5 ? Math.PI * 2 : -Math.PI * 2;
  const ring = HOLE_CLEAR + 10 + Math.random() * 26;
  for (let i = 0; i < M; i++) {
    const t = i / (M - 1);
    const mix = rA + (rE - rA) * t;
    const r = mix + (ring - mix) * Math.pow(Math.sin(Math.PI * t), 0.8);
    const th = thA + dTh * t;
    pts.push({ x: HOLE.x + r * Math.cos(th), y: HOLE.y + r * Math.sin(th) });
  }
  pts[0] = { ...BASE };
  pts[M - 1] = { ...end };
  return pts;
}

function makeSpaghetto(hole: boolean): Spaghetto {
  const end = randomEndpoint(hole);
  const pts = hole && Math.random() < 0.4 ? windingPath(end) : wigglyPath(end);
  for (let i = 1; i < M - 1; i++) {
    if (hole) projectOutOfHole(pts[i]);
    clampToRegion(pts[i]);
  }
  // A few smoothing passes to relax kinks left by the projections
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < M - 1; i++) {
      pts[i].x = pts[i].x * 0.5 + (pts[i - 1].x + pts[i + 1].x) * 0.25;
      pts[i].y = pts[i].y * 0.5 + (pts[i - 1].y + pts[i + 1].y) * 0.25;
      if (hole) projectOutOfHole(pts[i]);
    }
  }
  return {
    pts,
    progress: 1,
    speed: 0.006 + Math.random() * 0.004,
    hue: 235 + Math.random() * 80,
  };
}

/**
 * The based path space made visible. Scatter fills the region with paths that
 * all start at the basepoint a and end wherever their free end happens to
 * land; Contract reels every free end back along its own path to a,
 * simultaneously — the whole spaghetti collapses to the constant path. The
 * space of paths-with-a-free-end is contractible, and that is exactly the
 * fact that makes path induction valid. Toggling a hole into the region
 * changes nothing: an end retreating along its own path cannot get snagged.
 */
export function PathSpaghetti({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pathsRef = useRef<Spaghetto[]>([]);
  const statusRef = useRef<Status>('empty');
  const holeRef = useRef(false);
  const [status, setStatus] = useState<Status>('empty');
  const [hole, setHole] = useState(false);

  const applyStatus = useCallback((s: Status) => {
    statusRef.current = s;
    setStatus(s);
  }, []);

  const scatter = useCallback(() => {
    pathsRef.current = Array.from({ length: COUNT }, () => makeSpaghetto(holeRef.current));
    applyStatus('scattered');
  }, [applyStatus]);

  const contract = () => {
    if (pathsRef.current.length === 0) return;
    if (statusRef.current === 'done') {
      for (const s of pathsRef.current) s.progress = 1;
    }
    applyStatus('contracting');
  };

  const reset = useCallback(() => {
    pathsRef.current = [];
    applyStatus('empty');
  }, [applyStatus]);

  const toggleHole = () => {
    holeRef.current = !holeRef.current;
    setHole(holeRef.current);
    if (pathsRef.current.length > 0) scatter();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;

    const step = () => {
      let allDone = true;
      for (const s of pathsRef.current) {
        if (s.progress > 0) {
          s.progress = Math.max(0, s.progress - s.speed);
          if (s.progress > 0) allDone = false;
        }
      }
      if (allDone) applyStatus('done');
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      // The region A
      ctx.beginPath();
      ctx.ellipse(REGION.cx, REGION.cy, REGION.rx, REGION.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#10102a';
      ctx.fill();
      ctx.strokeStyle = '#2b2b4d';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // The optional hole
      if (holeRef.current) {
        ctx.beginPath();
        ctx.arc(HOLE.x, HOLE.y, HOLE.r, 0, Math.PI * 2);
        ctx.fillStyle = '#3b3b58';
        ctx.fill();
        ctx.strokeStyle = '#8b8bb5';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '12px monospace';
        ctx.fillStyle = '#8b8bb5';
        ctx.textAlign = 'center';
        ctx.fillText('hole', HOLE.x, HOLE.y + 4);
      }

      // The spaghetti
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (const s of pathsRef.current) {
        const n = s.progress * (M - 1);
        const last = Math.floor(n);
        if (n <= 0.001) continue;
        ctx.beginPath();
        ctx.moveTo(s.pts[0].x, s.pts[0].y);
        for (let i = 1; i <= last; i++) ctx.lineTo(s.pts[i].x, s.pts[i].y);
        let tip = s.pts[last];
        if (last < M - 1) {
          const f = n - last;
          tip = {
            x: s.pts[last].x + (s.pts[last + 1].x - s.pts[last].x) * f,
            y: s.pts[last].y + (s.pts[last + 1].y - s.pts[last].y) * f,
          };
          ctx.lineTo(tip.x, tip.y);
        }
        ctx.strokeStyle = `hsla(${s.hue}, 75%, 72%, 0.7)`;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // The free end
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#fb7185';
        ctx.fill();
      }

      // The basepoint a
      ctx.beginPath();
      ctx.arc(BASE.x, BASE.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#c4b5fd';
      ctx.fill();
      if (statusRef.current === 'done') {
        ctx.beginPath();
        ctx.arc(BASE.x, BASE.y, 11, 0, Math.PI * 2);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.font = '13px monospace';
      ctx.fillStyle = '#c4b5fd';
      ctx.textAlign = 'center';
      ctx.fillText('a', BASE.x - 14, BASE.y + 4);
      ctx.textAlign = 'start';
    };

    const loop = () => {
      if (statusRef.current === 'contracting') step();
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [applyStatus]);

  const statusText: Record<Status, string> = {
    empty: 'Press Scatter to fill the based path space with paths out of a.',
    scattered:
      'Every path starts at a; every free end lands wherever it likes. Now press Contract.',
    contracting: 'Every free end retreats along its own path, all at once…',
    done: hole
      ? 'All of them made it home — even the ones that wound around the hole. Retreating along your own path cannot get snagged.'
      : 'All of them made it home. The space of paths-with-a-free-end is contractible.',
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap gap-2 items-center">
        <ActionButton primary size="default" onClick={scatter}>
          Scatter
        </ActionButton>
        <ActionButton
          primary
          size="default"
          onClick={contract}
          disabled={status === 'empty' || status === 'contracting'}
        >
          Contract
        </ActionButton>
        <ActionButton onClick={reset} size="default" disabled={status === 'empty'}>
          Reset
        </ActionButton>
        <ToggleButton
          pressed={hole}
          onPressedChange={() => toggleHole()}
          size="default"
          className="ml-auto"
        >
          {hole ? 'Hole: on' : 'Hole: off'}
        </ToggleButton>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="w-full max-w-[560px] mx-auto rounded-lg border border-border"
      />

      <p
        aria-live="polite"
        className={`text-sm text-center min-h-[1.5rem] ${
          status === 'done'
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-muted-foreground'
        }`}
      >
        {statusText[status]}
      </p>

      <p className="text-xs text-muted-foreground">
        This is the based path space &Sigma;(x : A)(a = x): all paths out of a, with the far
        endpoint free. Contracting it to the constant path at a is what it means for that space
        to be contractible &mdash; and that contractibility is exactly why path induction is a
        valid rule. Turn the hole on and scatter again: some paths now snake or even wind around
        it, but contraction still succeeds every time, because a free end retreating along its
        own path never has to cross anything.
      </p>
    </div>
  );
}
