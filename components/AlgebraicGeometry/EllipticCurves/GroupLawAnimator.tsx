'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  sampleCurve,
  addPoints,
  negatePoint,
  rhsAtX,
  type EllipticCurve,
  type ECPoint,
  PRESET_CURVES,
} from '@/lib/algebraic-geometry/elliptic-curves';
import { ActionButton } from '@/components/shared/DemoControls';

interface AnimState {
  phase: 'idle' | 'draw-line' | 'find-R' | 'reflect' | 'done';
  progress: number;
  P: ECPoint;
  Q: ECPoint;
  R: ECPoint;  // third intersection (before reflection)
  PQ: ECPoint; // P + Q = -R (after reflection)
}

export function GroupLawAnimator({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [curveIdx, setCurveIdx] = useState(0);
  const [animState, setAnimState] = useState<AnimState | null>(null);
  const [pointP, setPointP] = useState<ECPoint>({ x: -1, y: 0 });
  const [pointQ, setPointQ] = useState<ECPoint>({ x: 0, y: 1 });
  const [isAnimating, setIsAnimating] = useState(false);

  const curve: EllipticCurve = {
    a: PRESET_CURVES[curveIdx].a,
    b: PRESET_CURVES[curveIdx].b,
  };

  const xMin = -4, xMax = 4, yMin = -4, yMax = 4;
  const canvasW = 600, canvasH = 500;

  const toScreen = useCallback((px: number, py: number): [number, number] => {
    const sx = ((px - xMin) / (xMax - xMin)) * canvasW;
    const sy = canvasH - ((py - yMin) / (yMax - yMin)) * canvasH;
    return [sx, sy];
  }, []);

  const toMath = useCallback((sx: number, sy: number): [number, number] => {
    const mx = xMin + (sx / canvasW) * (xMax - xMin);
    const my = yMin + ((canvasH - sy) / canvasH) * (yMax - yMin);
    return [mx, my];
  }, []);

  // Find nearest point on curve to a click
  const snapToCurve = useCallback((mx: number, my: number): ECPoint | null => {
    const rhs = rhsAtX(curve, mx);
    if (rhs < 0) {
      // Search nearby for valid x
      for (let dx = 0.05; dx < 2; dx += 0.05) {
        const rhs1 = rhsAtX(curve, mx + dx);
        const rhs2 = rhsAtX(curve, mx - dx);
        if (rhs1 >= 0) {
          const y = my >= 0 ? Math.sqrt(rhs1) : -Math.sqrt(rhs1);
          return { x: mx + dx, y };
        }
        if (rhs2 >= 0) {
          const y = my >= 0 ? Math.sqrt(rhs2) : -Math.sqrt(rhs2);
          return { x: mx - dx, y };
        }
      }
      return null;
    }
    const y = my >= 0 ? Math.sqrt(rhs) : -Math.sqrt(rhs);
    return { x: mx, y };
  }, [curve]);

  const startAnimation = useCallback(() => {
    const R = negatePoint(addPoints(curve, pointP, pointQ));
    const PQ = addPoints(curve, pointP, pointQ);

    if (R.isInfinity || PQ.isInfinity) return;

    setAnimState({
      phase: 'draw-line',
      progress: 0,
      P: pointP,
      Q: pointQ,
      R,
      PQ,
    });
    setIsAnimating(true);
  }, [curve, pointP, pointQ]);

  // Draw
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasW, canvasH);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    for (let x = Math.ceil(xMin); x <= xMax; x++) {
      const [sx] = toScreen(x, 0);
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, canvasH); ctx.stroke();
    }
    for (let y = Math.ceil(yMin); y <= yMax; y++) {
      const [, sy] = toScreen(0, y);
      ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(canvasW, sy); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    const [ax0, ay0] = toScreen(xMin, 0);
    const [ax1] = toScreen(xMax, 0);
    ctx.beginPath(); ctx.moveTo(ax0, ay0); ctx.lineTo(ax1, ay0); ctx.stroke();
    const [bx0, by0] = toScreen(0, yMin);
    const [, by1] = toScreen(0, yMax);
    ctx.beginPath(); ctx.moveTo(bx0, by0); ctx.lineTo(bx0, by1); ctx.stroke();

    // Curve
    const { upper, lower } = sampleCurve(curve, xMin, xMax, 800);

    ctx.strokeStyle = '#8b5cf6';
    ctx.lineWidth = 2.5;

    if (upper.length > 0) {
      ctx.beginPath();
      for (let i = 0; i < upper.length; i++) {
        const [sx, sy] = toScreen(upper[i].x, upper[i].y);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i < lower.length; i++) {
        const [sx, sy] = toScreen(lower[i].x, lower[i].y);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    // Helper: draw labeled point
    const drawPoint = (p: ECPoint, color: string, label: string, labelOffset: [number, number] = [8, -8]) => {
      const [sx, sy] = toScreen(p.x, p.y);
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = 'bold 14px monospace';
      ctx.fillText(label, sx + labelOffset[0], sy + labelOffset[1]);
    };

    // Points P and Q
    drawPoint(pointP, '#f97316', 'P');
    drawPoint(pointQ, '#22d3ee', 'Q');

    // Animation
    if (animState && isAnimating) {
      const { P, Q, R, PQ, phase } = animState;

      if (phase === 'draw-line' || phase === 'find-R' || phase === 'reflect' || phase === 'done') {
        // Draw the secant/tangent line through P and Q (extended)
        const [px, py] = toScreen(P.x, P.y);
        const [qx, qy] = toScreen(Q.x, Q.y);
        const dx = qx - px, dy = qy - py;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        const ext = 2000;

        ctx.strokeStyle = '#f9731680';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(px - (dx / len) * ext, py - (dy / len) * ext);
        ctx.lineTo(px + (dx / len) * ext, py + (dy / len) * ext);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (phase === 'find-R' || phase === 'reflect' || phase === 'done') {
        // Show R (third intersection, before reflection)
        drawPoint(R, '#fbbf24', 'R', [8, 12]);
      }

      if (phase === 'reflect' || phase === 'done') {
        // Draw vertical reflection line
        const [rx, ry] = toScreen(R.x, R.y);
        const [, pqy] = toScreen(PQ.x, PQ.y);

        ctx.strokeStyle = '#22d3ee80';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(rx, Math.min(ry, pqy) - 30);
        ctx.lineTo(rx, Math.max(ry, pqy) + 30);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (phase === 'done') {
        // Show P + Q
        drawPoint(PQ, '#10b981', 'P+Q', [8, -12]);
      }
    }

    // Equation label
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px monospace';
    ctx.fillText(PRESET_CURVES[curveIdx].name, 12, 24);
  }, [curve, curveIdx, pointP, pointQ, animState, isAnimating, toScreen]);

  // Animation loop
  useEffect(() => {
    if (!isAnimating || !animState) return;

    const interval = setInterval(() => {
      setAnimState(prev => {
        if (!prev) return null;
        const speed = 0.03;
        const newProgress = prev.progress + speed;

        if (prev.phase === 'draw-line' && newProgress >= 1) {
          return { ...prev, phase: 'find-R', progress: 0 };
        }
        if (prev.phase === 'find-R' && newProgress >= 1) {
          return { ...prev, phase: 'reflect', progress: 0 };
        }
        if (prev.phase === 'reflect' && newProgress >= 1) {
          setIsAnimating(false);
          return { ...prev, phase: 'done', progress: 1 };
        }
        return { ...prev, progress: newProgress };
      });
    }, 30);

    return () => clearInterval(interval);
  }, [isAnimating, animState]);

  // Render loop
  useEffect(() => {
    const render = () => {
      draw();
      animRef.current = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  // Click to place points
  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (canvasW / rect.width);
    const sy = (e.clientY - rect.top) * (canvasH / rect.height);
    const [mx, my] = toMath(sx, sy);

    const snapped = snapToCurve(mx, my);
    if (!snapped) return;

    // Alternate between P and Q
    if (!animState || animState.phase === 'done') {
      setPointP(snapped);
      setAnimState(null);
      setIsAnimating(false);
    } else {
      setPointQ(snapped);
    }
  }, [toMath, snapToCurve, animState]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[180px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Curve
          </label>
          <select
            value={curveIdx}
            onChange={(e) => {
              setCurveIdx(Number(e.target.value));
              setAnimState(null);
              setIsAnimating(false);
            }}
            className="w-full px-3 py-2 bg-card border border-border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
          >
            {PRESET_CURVES.map((c, i) => (
              <option key={i} value={i}>{c.name}</option>
            ))}
          </select>
        </div>

        <ActionButton primary size="default" onClick={startAnimation}>
          Compute P + Q
        </ActionButton>

        <ActionButton onClick={() => { setAnimState(null); setIsAnimating(false); }} size="default">
          Reset
        </ActionButton>
      </div>

      <canvas
        ref={canvasRef}
        width={canvasW}
        height={canvasH}
        onClick={handleClick}
        className="w-full rounded-lg border border-border cursor-crosshair"
      />

      <div className="flex flex-wrap gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-orange-500" />
          <span className="text-muted-foreground">
            P = ({pointP.x.toFixed(2)}, {pointP.y.toFixed(2)})
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-cyan-400" />
          <span className="text-muted-foreground">
            Q = ({pointQ.x.toFixed(2)}, {pointQ.y.toFixed(2)})
          </span>
        </div>
        {animState?.phase === 'done' && (
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500" />
            <span className="text-muted-foreground">
              P+Q = ({animState.PQ.x.toFixed(2)}, {animState.PQ.y.toFixed(2)})
            </span>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Click on the curve to place P and Q, then click &quot;Compute P + Q&quot; to animate the chord-tangent construction.
      </p>
    </div>
  );
}
