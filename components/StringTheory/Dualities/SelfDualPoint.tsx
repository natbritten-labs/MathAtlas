'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Self-Dual Point
// ---------------------------------------------------------------------------
// Zoomed view around R = sqrt(alpha'). Momentum rungs (n/R) and winding
// rungs (wR) slide as R changes; at the self-dual radius matching rungs
// merge and glow, and the mixed states (n=1,w=1), (n=-1,w=-1) with mass
// proportional to |n/R - wR| descend to zero — the extra massless gauge
// bosons of the enhanced SU(2) x SU(2) symmetry.
// ---------------------------------------------------------------------------

export function SelfDualPoint() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const radiusRef = useRef(1.25);

  const [radius, setRadius] = useState(1.25);
  useEffect(() => { radiusRef.current = radius; }, [radius]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    let W = parent.clientWidth;
    const H = 420;

    const setup = () => {
      W = parent.clientWidth;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
    };
    setup();

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let t = 0;

    const draw = () => {
      animRef.current = requestAnimationFrame(draw);
      t += 1 / 60;

      const R = radiusRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      const pad = { top: 40, right: 40, bottom: 40, left: 64 };
      const plotW = W - pad.left - pad.right;
      const plotH = H - pad.top - pad.bottom;
      const mMax = 3.4;
      const toY = (m: number) => pad.top + (1 - Math.min(m, mMax) / mMax) * plotH;

      // Axis
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, pad.top);
      ctx.lineTo(pad.left, pad.top + plotH);
      ctx.lineTo(pad.left + plotW, pad.top + plotH);
      ctx.stroke();

      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      for (let m = 0; m <= 3; m++) {
        ctx.fillText(m.toString(), pad.left - 8, toY(m) + 4);
        ctx.strokeStyle = '#1e1e3a';
        ctx.beginPath();
        ctx.moveTo(pad.left, toY(m));
        ctx.lineTo(pad.left + plotW, toY(m));
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(18, pad.top + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText('mass (string units)', 0, 0);
      ctx.restore();

      const MOM_COLOR = '#60a5fa';
      const WIND_COLOR = '#c084fc';
      const rungW = plotW * 0.18;
      const momX = pad.left + plotW * 0.10;
      const windX = pad.left + plotW * 0.38;
      const mixedX = pad.left + plotW * 0.68;

      const mergeEps = 0.06;

      // Momentum + winding towers, merging where they coincide
      for (let n = 1; n <= 3; n++) {
        const mMom = n / R;
        const mWind = n * R;
        const merged = Math.abs(mMom - mWind) < mergeEps;

        // Momentum rung
        if (mMom <= mMax) {
          const y = toY(mMom);
          if (merged) {
            const pulse = 0.5 + 0.5 * Math.sin(t * 5);
            ctx.shadowColor = '#fbbf24';
            ctx.shadowBlur = 10 + 8 * pulse;
          }
          ctx.strokeStyle = MOM_COLOR;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(momX, y);
          ctx.lineTo(momX + rungW, y);
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.fillStyle = MOM_COLOR;
          ctx.font = '10px monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`n=${n}`, momX + rungW + 4, y + 3);
        }

        // Winding rung
        if (mWind <= mMax) {
          const y = toY(mWind);
          if (merged) {
            const pulse = 0.5 + 0.5 * Math.sin(t * 5);
            ctx.shadowColor = '#fbbf24';
            ctx.shadowBlur = 10 + 8 * pulse;
          }
          ctx.strokeStyle = WIND_COLOR;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(windX, y);
          ctx.lineTo(windX + rungW, y);
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.fillStyle = WIND_COLOR;
          ctx.font = '10px monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`w=${n}`, windX + rungW + 4, y + 3);
        }
      }

      // Mixed states (n=1, w=1) and (n=-1, w=-1): mass ~ |1/R - R|
      const mMixed = Math.abs(1 / R - R);
      const massless = mMixed < 0.05;
      const yMixed = toY(mMixed);
      const pulse = 0.5 + 0.5 * Math.sin(t * 6);

      for (const dy of [-4, 4]) {
        if (massless) {
          ctx.shadowColor = '#34d399';
          ctx.shadowBlur = 14 + 10 * pulse;
        }
        ctx.strokeStyle = massless ? '#34d399' : '#6ee7b7';
        ctx.lineWidth = massless ? 4 : 2.5;
        ctx.beginPath();
        ctx.moveTo(mixedX, yMixed + dy);
        ctx.lineTo(mixedX + rungW, yMixed + dy);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      ctx.fillStyle = massless ? '#34d399' : '#6ee7b7';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('(n,w)=(1,1),(-1,-1)', mixedX + rungW + 4, yMixed + 3);

      // Column labels
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = MOM_COLOR;
      ctx.fillText('momentum n/R', momX + rungW / 2, H - 14);
      ctx.fillStyle = WIND_COLOR;
      ctx.fillText('winding wR', windX + rungW / 2, H - 14);
      ctx.fillStyle = '#6ee7b7';
      ctx.fillText('mixed states', mixedX + rungW / 2, H - 14);

      // Header / enhanced symmetry badge
      ctx.textAlign = 'left';
      ctx.font = 'bold 12px sans-serif';
      if (massless) {
        ctx.fillStyle = '#34d399';
        ctx.fillText('ENHANCED SYMMETRY: U(1) x U(1)  →  SU(2) x SU(2)', pad.left, 24);
        ctx.font = '10px sans-serif';
        ctx.fillStyle = '#9ca3af';
        ctx.fillText('4 extra massless gauge bosons appear at the self-dual radius', pad.left, 38);
      } else {
        ctx.fillStyle = '#9ca3af';
        ctx.fillText(`gauge symmetry: U(1) x U(1)   —   mixed-state mass: ${mMixed.toFixed(2)}`, pad.left, 24);
      }
    };

    draw();

    const handleResize = () => setup();
    window.addEventListener('resize', handleResize);
    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const atSelfDual = Math.abs(radius - 1) < 0.025;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 420 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Radius R: {radius.toFixed(3)} &radic;&#945;&#8242;
              {atSelfDual && <span className="ml-2 text-emerald-500 font-bold">self-dual!</span>}
            </label>
            <RangeInput
              min={0.6}
              max={1.6}
              step={0.005}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div className="flex gap-3">
            <ActionButton onClick={() => setRadius(1.0)} size="default">
              Jump to R = &radic;&#945;&#8242;
            </ActionButton>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          At the self-dual radius R = &radic;&#945;&#8242;, the momentum tower and winding tower
          coincide rung for rung — and the mixed states carrying both momentum and winding,
          with mass proportional to |n/R &minus; wR|, become exactly massless. Extra massless
          vector states mean extra gauge symmetry: the generic U(1)&times;U(1) is enhanced to
          SU(2)&times;SU(2). This is a purely stringy effect — a point particle has no winding,
          so it can never do this.
        </p>
      </div>
    </div>
  );
}
