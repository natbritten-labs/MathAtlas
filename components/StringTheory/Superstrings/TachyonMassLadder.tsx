'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

// ---------------------------------------------------------------------------
// Tachyon Mass Ladder
// ---------------------------------------------------------------------------
// Side-by-side mass-squared ladders: the bosonic string (lowest rung below
// zero — the tachyon, an instability) and the superstring (tachyon deleted
// by the GSO projection). Toggling SUSY animates the transition.
// ---------------------------------------------------------------------------

interface Rung {
  level: number; // alpha' * M^2 (open-string units)
  label: string;
  tachyon?: boolean;
}

const BOSONIC_RUNGS: Rung[] = [
  { level: -1, label: 'tachyon', tachyon: true },
  { level: 0, label: 'massless (photon-like, graviton)' },
  { level: 1, label: 'first massive level' },
  { level: 2, label: 'second massive level' },
  { level: 3, label: 'third massive level' },
];

const SUPER_RUNGS: Rung[] = [
  { level: 0, label: 'massless (bosons + fermions)' },
  { level: 1, label: 'first massive level' },
  { level: 2, label: 'second massive level' },
  { level: 3, label: 'third massive level' },
];

export function TachyonMassLadder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const susyOnRef = useRef(false);
  const progressRef = useRef(0); // animated 0 (bosonic only) -> 1 (super built)

  const [susyOn, setSusyOn] = useState(false);

  useEffect(() => { susyOnRef.current = susyOn; }, [susyOn]);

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

      const target = susyOnRef.current ? 1 : 0;
      progressRef.current += (target - progressRef.current) * 0.05;
      const p = progressRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      const pad = { top: 50, right: 30, bottom: 36, left: 60 };
      const plotH = H - pad.top - pad.bottom;
      // Mass-squared axis: alpha' M^2 from -1.5 to 3.5
      const mMin = -1.5;
      const mMax = 3.5;
      const toY = (m: number) => pad.top + (1 - (m - mMin) / (mMax - mMin)) * plotH;

      const colW = (W - pad.left - pad.right) / 2;
      const ladder1X = pad.left + colW * 0.5;
      const ladder2X = pad.left + colW * 1.5;
      const rungW = Math.min(colW * 0.55, 190);

      // Zero line (dashed)
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(pad.left - 10, toY(0));
      ctx.lineTo(W - pad.right, toY(0));
      ctx.stroke();
      ctx.setLineDash([]);

      // Axis labels
      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      for (let m = -1; m <= 3; m++) {
        ctx.fillText(m.toString(), pad.left - 16, toY(m) + 4);
      }
      ctx.save();
      ctx.translate(16, (pad.top + H - pad.bottom) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      fillMathText(ctx, 'α′ × M²', 0, 0);
      ctx.restore();

      // "instability zone" shading below zero
      ctx.fillStyle = 'rgba(239, 68, 68, 0.05)';
      ctx.fillRect(pad.left - 10, toY(0), W - pad.left - pad.right + 10, toY(mMin) - toY(0));

      // Titles
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('Bosonic string (26D)', ladder1X, 24);
      ctx.fillStyle = `rgba(129, 140, 248, ${0.35 + 0.65 * p})`;
      ctx.fillText('Superstring (10D)', ladder2X, 24);
      ctx.font = '10px sans-serif';
      ctx.fillStyle = '#6b7280';
      ctx.fillText('no fermions, unstable', ladder1X, 40);
      ctx.fillStyle = `rgba(107, 114, 128, ${0.35 + 0.65 * p})`;
      ctx.fillText('bosons + fermions, stable', ladder2X, 40);

      // --- Bosonic ladder ---
      for (const rung of BOSONIC_RUNGS) {
        const y = toY(rung.level);
        if (rung.tachyon) {
          const pulse = 0.5 + 0.5 * Math.sin(t * 5);
          // Red glow
          ctx.fillStyle = `rgba(239, 68, 68, ${0.15 + 0.15 * pulse})`;
          ctx.fillRect(ladder1X - rungW / 2 - 6, y - 8, rungW + 12, 16);
          ctx.strokeStyle = `rgba(239, 68, 68, ${0.7 + 0.3 * pulse})`;
          ctx.lineWidth = 4;
        } else {
          ctx.strokeStyle = rung.level === 0 ? '#fbbf24' : '#9ca3af';
          ctx.lineWidth = rung.level === 0 ? 3 : 2;
        }
        ctx.beginPath();
        ctx.moveTo(ladder1X - rungW / 2, y);
        ctx.lineTo(ladder1X + rungW / 2, y);
        ctx.stroke();

        ctx.fillStyle = rung.tachyon ? '#f87171' : '#6b7280';
        ctx.font = rung.tachyon ? 'bold 10px sans-serif' : '10px sans-serif';
        ctx.textAlign = 'center';
        fillMathText(ctx, rung.tachyon ? 'TACHYON — m^2 < 0 (instability!)' : rung.label,
          ladder1X,
          y - 8,
        );
      }

      // --- Superstring ladder (builds in with p) ---
      SUPER_RUNGS.forEach((rung, i) => {
        const appear = Math.min(Math.max(p * (SUPER_RUNGS.length + 1) - i, 0), 1);
        if (appear <= 0.01) return;
        const y = toY(rung.level);
        ctx.globalAlpha = appear;
        ctx.strokeStyle = rung.level === 0 ? '#818cf8' : '#9ca3af';
        ctx.lineWidth = rung.level === 0 ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(ladder2X - (rungW / 2) * appear, y);
        ctx.lineTo(ladder2X + (rungW / 2) * appear, y);
        ctx.stroke();
        ctx.fillStyle = '#6b7280';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(rung.label, ladder2X, y - 8);
        ctx.globalAlpha = 1;
      });

      // Deleted tachyon marker on superstring side
      if (p > 0.3) {
        const a = Math.min((p - 0.3) / 0.4, 1);
        const y = toY(-1);
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(ladder2X - rungW / 2, y);
        ctx.lineTo(ladder2X + rungW / 2, y);
        ctx.stroke();
        ctx.setLineDash([]);
        // Red X
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ladder2X - 10, y - 10);
        ctx.lineTo(ladder2X + 10, y + 10);
        ctx.moveTo(ladder2X + 10, y - 10);
        ctx.lineTo(ladder2X - 10, y + 10);
        ctx.stroke();
        ctx.fillStyle = '#f87171';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('removed by GSO projection', ladder2X, y + 24);
        ctx.globalAlpha = 1;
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

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 420 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton pressed={susyOn} onPressedChange={() => setSusyOn(!susyOn)} size="default">
            {susyOn ? 'Supersymmetry applied' : 'Apply supersymmetry'}
          </ToggleButton>
          <div className="flex gap-4 text-xs font-mono">
            <span className="text-amber-500">dims: {susyOn ? '10' : '26'}</span>
            <span className={susyOn ? 'text-indigo-400' : 'text-red-400'}>
              tachyon: {susyOn ? 'removed' : 'present'}
            </span>
            <span className={susyOn ? 'text-indigo-400' : 'text-gray-500'}>
              fermions: {susyOn ? 'yes' : 'none'}
            </span>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          The bosonic string&apos;s lowest state has negative mass-squared — a <strong className="text-red-400">tachyon</strong>,
          signaling that the vacuum itself is unstable. Applying supersymmetry (the GSO projection)
          deletes the tachyon rung, adds spacetime fermions at every level, and lowers the critical
          dimension from 26 to 10. Units: open-string levels, alpha&apos; M&sup2; = N &minus; 1 (bosonic)
          vs N (superstring).
        </p>
      </div>
    </div>
  );
}
