'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const W = 560;
const H = 430;
const POLE = { x: 250, y: 215, r: 30 };
const CLEARANCE = POLE.r + 12; // rope cannot come closer to the pole center than this
const HAND = { x: 470, y: 215 };
const REGION = { cx: 280, cy: 215, rx: 262, ry: 196 };
const N = 140; // rope resolution
const SUBSTEPS = 4;
const K_SMOOTH = 0.24;
const K_REEL = 0.5;

type Pt = { x: number; y: number };
type Mode = 'pinned' | 'free';
type Status = 'idle' | 'shrinking' | 'stuck' | 'done';

function makeRope(mode: Mode): Pt[] {
  const handDist = Math.hypot(HAND.x - POLE.x, HAND.y - POLE.y);
  const loopR = 78;
  const pts: Pt[] = [];
  const sweep = mode === 'pinned' ? Math.PI * 2 : Math.PI * 2.12;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const base = mode === 'pinned' ? handDist : handDist + (158 - handDist) * t;
    const dip = Math.pow(Math.sin(Math.PI * t), 0.75);
    const r = base - (base - loopR) * dip;
    const theta = sweep * t;
    pts.push({
      x: POLE.x + r * Math.cos(theta),
      y: POLE.y + r * Math.sin(theta),
    });
  }
  pts[0] = { ...HAND };
  if (mode === 'pinned') pts[N - 1] = { ...HAND };
  return pts;
}

function projectOutOfPole(p: Pt): void {
  const dx = p.x - POLE.x;
  const dy = p.y - POLE.y;
  const d = Math.hypot(dx, dy);
  if (d < CLEARANCE) {
    const s = CLEARANCE / (d || 1e-6);
    p.x = POLE.x + dx * s;
    p.y = POLE.y + dy * s;
  }
}

function clampToRegion(p: Pt): void {
  const u = (p.x - REGION.cx) / REGION.rx;
  const v = (p.y - REGION.cy) / REGION.ry;
  const m = Math.hypot(u, v);
  if (m > 0.97) {
    const s = 0.97 / m;
    p.x = REGION.cx + u * s * REGION.rx;
    p.y = REGION.cy + v * s * REGION.ry;
  }
}

function ropeLength(pts: Pt[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return len;
}

/**
 * The book's own image for path induction (HoTT book, section 1.12): a rope
 * looped around a pole. Hold both ends and a loop around the pole is stuck —
 * curve-shortening tautens it against the pole and no further. Let one end
 * go free and the rope can always be gathered in along itself, whatever its
 * shape. The rope is a polyline under repeated smoothing (curve shortening),
 * with a hard collision constraint keeping it outside the pole.
 */
export function RopeAndPole({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ptsRef = useRef<Pt[]>(makeRope('pinned'));
  const modeRef = useRef<Mode>('pinned');
  const statusRef = useRef<Status>('idle');
  const dragRef = useRef<number | null>(null);
  const [mode, setMode] = useState<Mode>('pinned');
  const [status, setStatus] = useState<Status>('idle');

  const applyStatus = useCallback((s: Status) => {
    statusRef.current = s;
    setStatus(s);
  }, []);

  const resetRope = useCallback(
    (m: Mode) => {
      ptsRef.current = makeRope(m);
      applyStatus('idle');
    },
    [applyStatus]
  );

  const selectMode = (m: Mode) => {
    modeRef.current = m;
    setMode(m);
    resetRope(m);
  };

  // Physics + render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;

    const step = () => {
      const pts = ptsRef.current;
      let maxMove = 0;
      for (let s = 0; s < SUBSTEPS; s++) {
        const prev = pts.map((p) => ({ x: p.x, y: p.y }));
        for (let i = 1; i < N - 1; i++) {
          const mx = (prev[i - 1].x + prev[i + 1].x) / 2;
          const my = (prev[i - 1].y + prev[i + 1].y) / 2;
          pts[i].x += K_SMOOTH * (mx - prev[i].x);
          pts[i].y += K_SMOOTH * (my - prev[i].y);
        }
        // Endpoints: index 0 is always the hand; the far end reels in only
        // when it is free.
        pts[0] = { ...HAND };
        if (modeRef.current === 'pinned') {
          pts[N - 1] = { ...HAND };
        } else {
          pts[N - 1].x += K_REEL * (prev[N - 2].x - prev[N - 1].x);
          pts[N - 1].y += K_REEL * (prev[N - 2].y - prev[N - 1].y);
        }
        for (let i = 0; i < N; i++) {
          projectOutOfPole(pts[i]);
          clampToRegion(pts[i]);
        }
        for (let i = 0; i < N; i++) {
          const m = Math.hypot(pts[i].x - prev[i].x, pts[i].y - prev[i].y);
          if (m > maxMove) maxMove = m;
        }
      }
      const len = ropeLength(pts);
      if (len < 14) {
        applyStatus('done');
      } else if (maxMove < 0.045) {
        applyStatus(len > 40 ? 'stuck' : 'done');
      }
    };

    const draw = () => {
      const pts = ptsRef.current;
      const st = statusRef.current;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      // The region (a disc with a puncture)
      ctx.beginPath();
      ctx.ellipse(REGION.cx, REGION.cy, REGION.rx, REGION.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#10102a';
      ctx.fill();
      ctx.strokeStyle = '#2b2b4d';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // The pole
      ctx.beginPath();
      ctx.arc(POLE.x, POLE.y, POLE.r, 0, Math.PI * 2);
      ctx.fillStyle = '#3b3b58';
      ctx.fill();
      ctx.strokeStyle = '#8b8bb5';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(POLE.x, POLE.y, POLE.r * 0.45, 0, Math.PI * 2);
      ctx.strokeStyle = '#55557a';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.font = '12px monospace';
      ctx.fillStyle = '#8b8bb5';
      ctx.textAlign = 'center';
      ctx.fillText('pole', POLE.x, POLE.y + POLE.r + 16);

      // The rope
      const ropeColor = st === 'stuck' ? '#f59e0b' : st === 'done' ? '#34d399' : '#a78bfa';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < N; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.strokeStyle = ropeColor;
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = ropeColor;
      ctx.shadowBlur = st === 'stuck' ? 10 : 6;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // The hand (basepoint)
      ctx.beginPath();
      ctx.arc(HAND.x, HAND.y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#c4b5fd';
      ctx.fill();
      ctx.fillStyle = '#c4b5fd';
      ctx.fillText('hand (a)', HAND.x + 2, HAND.y - 14);

      // The free end
      if (modeRef.current === 'free') {
        const end = pts[N - 1];
        ctx.beginPath();
        ctx.arc(end.x, end.y, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fb7185';
        ctx.fill();
        if (st !== 'done') {
          ctx.fillStyle = '#fb7185';
          ctx.fillText('free end', end.x + 4, end.y + 20);
        }
      }

      if (st === 'done') {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, 10, 0, Math.PI * 2);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.textAlign = 'start';
    };

    const loop = () => {
      if (statusRef.current === 'shrinking') step();
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [applyStatus]);

  // Dragging: reshape the rope with a soft gaussian brush around the grabbed point
  const canvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): Pt => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = canvasPoint(e);
    const pts = ptsRef.current;
    let best = -1;
    let bestD = 26;
    for (let i = 4; i < N - 4; i++) {
      const d = Math.hypot(pts[i].x - p.x, pts[i].y - p.y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best >= 0) {
      dragRef.current = best;
      if (statusRef.current !== 'idle') applyStatus('idle');
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const i = dragRef.current;
    if (i === null) return;
    const p = canvasPoint(e);
    const pts = ptsRef.current;
    const dx = p.x - pts[i].x;
    const dy = p.y - pts[i].y;
    const sigma = 8;
    for (let j = 1; j < N - 1; j++) {
      const w = Math.exp(-((j - i) * (j - i)) / (2 * sigma * sigma));
      pts[j].x += dx * w;
      pts[j].y += dy * w;
      projectOutOfPole(pts[j]);
      clampToRegion(pts[j]);
    }
    pts[0] = { ...HAND };
    if (modeRef.current === 'pinned') pts[N - 1] = { ...HAND };
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const statusText: Record<Status, string> = {
    idle: 'Drag the rope to reshape it, then press Shrink.',
    shrinking: 'Shrinking…',
    stuck:
      mode === 'pinned'
        ? 'Stuck. The rope is taut around the pole — with both ends in your hand, the loop cannot contract.'
        : 'Snagged — keep shrinking or drag the rope clear.',
    done:
      mode === 'pinned'
        ? 'Contracted to a point — this shape never actually wound around the pole.'
        : 'Contracted to a point. With one end free, the rope always reels in along itself.',
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap gap-2 items-center">
        {(
          [
            ['pinned', 'Both ends pinned'],
            ['free', 'One end free'],
          ] as [Mode, string][]
        ).map(([m, label]) => (
          <ToggleButton
            pressed={mode === m}
            onPressedChange={() => selectMode(m)}
            size="default"
            key={m}
          >
            {label}
          </ToggleButton>
        ))}
        <div className="ml-auto flex gap-2">
          <ActionButton
            primary
            size="default"
            onClick={() =>
              applyStatus(status === 'shrinking' ? 'idle' : 'shrinking')
            }
          >
            {status === 'shrinking' ? 'Stop' : 'Shrink'}
          </ActionButton>
          <ActionButton onClick={() => resetRope(mode)} size="default">
            Reset rope
          </ActionButton>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="w-full max-w-[560px] mx-auto rounded-lg border border-border cursor-grab active:cursor-grabbing touch-none"
      />

      <p
        aria-live="polite"
        className={`text-sm text-center min-h-[1.5rem] ${
          status === 'stuck'
            ? 'text-amber-600 dark:text-amber-400'
            : status === 'done'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-muted-foreground'
        }`}
      >
        {statusText[status]}
      </p>

      <p className="text-xs text-muted-foreground">
        The rope shortens by honest curve-shortening: each point relaxes toward its
        neighbors, and the pole is a hard obstacle. Pinned at both ends, a loop that winds
        the pole tautens against it and stops. Free at one end, the same rope gathers in
        every time &mdash; try snagging it around the pole first.
      </p>
    </div>
  );
}
