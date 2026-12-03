'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Information Paradox Timeline
// ---------------------------------------------------------------------------
// Scrub through the life of an evaporating black hole on a schematic
// Penrose-style diagram (time runs upward): matter falls in, Hawking quanta
// leak out, and the horizon shrinks to nothing. On the right, the Page curve
// draws itself: Hawking's 1976 calculation predicts the radiation entropy
// rises forever (information lost), while unitarity — now supported by the
// 2019 "island" computations — demands it turn over at the Page time and
// return to zero. Diagram and curves are schematic.
// ---------------------------------------------------------------------------

const S0 = 1; // horizon entropy scale (arbitrary units)
const PAGE_U = 1.3 / 2.3; // where 1.3*(1-u) = u, with u = (1-t)^(2/3)
const T_PAGE = 1 - Math.pow(PAGE_U, 1.5);

function horizonEntropy(t: number): number {
  return S0 * Math.pow(Math.max(1 - t, 0), 2 / 3);
}

function hawkingEntropy(t: number): number {
  return 1.3 * S0 * (1 - Math.pow(Math.max(1 - t, 0), 2 / 3));
}

function pageCurve(t: number): number {
  return Math.min(hawkingEntropy(t), horizonEntropy(t));
}

function horizonRadius(t: number): number {
  return Math.pow(Math.max(1 - t, 0), 1 / 3);
}

export function InfoParadoxTimeline() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const intervalRef = useRef<number>(0);

  const [t, setT] = useState(0.25);
  const [isPlaying, setIsPlaying] = useState(false);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const h = 440;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    // ================= Left panel: evaporation spacetime diagram ============
    const L = { x0: 20, y0: 30, w: Math.min(w * 0.48, 380), h: h - 80 };
    const diagCx = L.x0 + L.w / 2;
    const w0 = L.w * 0.22; // initial horizon half-width in px
    const timeToY = (tv: number) => L.y0 + L.h - tv * L.h; // t=0 bottom, t=1 top

    // Full horizon envelope (faint outline of the whole history)
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const tv = i / 60;
        const px = diagCx + sgn * w0 * horizonRadius(tv);
        const py = timeToY(tv);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Filled black-hole region up to current time
    ctx.beginPath();
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const tv = (i / steps) * t;
      const px = diagCx - w0 * horizonRadius(tv);
      const py = timeToY(tv);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    for (let i = steps; i >= 0; i--) {
      const tv = (i / steps) * t;
      ctx.lineTo(diagCx + w0 * horizonRadius(tv), timeToY(tv));
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Singularity (wavy line up the middle, inside the filled region)
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const singTop = Math.min(t, 0.985);
    for (let i = 0; i <= 40; i++) {
      const tv = 0.03 + (i / 40) * (singTop - 0.03);
      if (tv <= 0.03) continue;
      const px = diagCx + Math.sin(i * 1.1) * 3;
      const py = timeToY(tv);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Infalling matter (two 45-degree lines converging at the bottom)
    ctx.strokeStyle = '#a5b4fc';
    ctx.lineWidth = 1.5;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(diagCx + sgn * (w0 + 55), timeToY(0) + 14);
      ctx.lineTo(diagCx + sgn * w0, timeToY(0.02));
      ctx.stroke();
    }

    // Hawking quanta: emitted along the horizon, moving outward at 45 degrees
    const emissions = 14;
    for (let i = 0; i < emissions; i++) {
      const te = 0.04 + (i / emissions) * 0.92;
      if (te >= t || te >= 1) continue;
      const afterPage = te > T_PAGE;
      const rEmit = w0 * horizonRadius(te);
      const travel = (t - te) * L.h; // 45-degree outward in diagram units
      for (const sgn of [-1, 1]) {
        const px = diagCx + sgn * (rEmit + travel * 0.55);
        const py = timeToY(te) - travel * 0.55;
        if (py < L.y0 - 6 || Math.abs(px - diagCx) > L.w / 2 + 30) continue;
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = afterPage ? '#34d399' : '#f59e0b';
        ctx.fill();
      }
      // Infalling partner quantum (dies at the singularity)
      const partnerTravel = Math.min(travel * 0.3, rEmit);
      const ppx = diagCx + (rEmit - partnerTravel) * (i % 2 === 0 ? 1 : -1);
      const ppy = timeToY(te) - travel * 0.2;
      if (partnerTravel < rEmit && ppy > L.y0) {
        ctx.beginPath();
        ctx.arc(ppx, ppy, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
        ctx.fill();
      }
    }

    // Evaporation flash at the end
    if (t > 0.97) {
      const flashR = 10 + (t - 0.97) * 300;
      const fg = ctx.createRadialGradient(diagCx, timeToY(1), 1, diagCx, timeToY(1), flashR);
      fg.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
      fg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.beginPath();
      ctx.arc(diagCx, timeToY(1), flashR, 0, Math.PI * 2);
      ctx.fillStyle = fg;
      ctx.fill();
    }

    // Current-time cursor
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(L.x0, timeToY(t));
    ctx.lineTo(L.x0 + L.w, timeToY(t));
    ctx.stroke();
    ctx.setLineDash([]);

    // Left panel labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('evaporating black hole (time runs upward)', L.x0 + L.w / 2, 18);
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText('infalling matter', L.x0 + L.w / 2, h - 26);
    ctx.fillStyle = '#ef4444';
    ctx.font = '10px sans-serif';
    ctx.fillText('singularity', diagCx, timeToY(Math.max(t * 0.5, 0.08)) - 8);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('early quanta', L.x0 + 4, timeToY(0.18));
    ctx.fillStyle = '#34d399';
    ctx.fillText('late quanta (carry info)', L.x0 + 4, timeToY(0.85));

    // ================= Right panel: the Page curve ==========================
    const R = {
      x0: L.x0 + L.w + 60,
      y0: 40,
      w: w - (L.x0 + L.w + 60) - 24,
      h: h - 110,
    };
    if (R.w < 100) return;

    const yMax = 1.45 * S0;
    const toPx = (tv: number) => R.x0 + tv * R.w;
    const toPy = (s: number) => R.y0 + R.h - (s / yMax) * R.h;

    // Axes
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(R.x0, R.y0);
    ctx.lineTo(R.x0, R.y0 + R.h);
    ctx.lineTo(R.x0 + R.w, R.y0 + R.h);
    ctx.stroke();

    // Hawking prediction (dashed red, full history)
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const tv = i / 80;
      const px = toPx(tv);
      const py = toPy(hawkingEntropy(tv));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Horizon entropy S_BH (faint indigo, full history)
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const tv = i / 80;
      const px = toPx(tv);
      const py = toPy(horizonEntropy(tv));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Page curve, drawn up to the current time (solid emerald)
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const nPts = Math.max(Math.floor(80 * t), 1);
    for (let i = 0; i <= nPts; i++) {
      const tv = (i / 80);
      const px = toPx(tv);
      const py = toPy(pageCurve(tv));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Moving dot on the Page curve
    ctx.beginPath();
    ctx.arc(toPx(t), toPy(pageCurve(t)), 4, 0, Math.PI * 2);
    ctx.fillStyle = '#34d399';
    ctx.fill();

    // Page time marker
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(toPx(T_PAGE), R.y0);
    ctx.lineTo(toPx(T_PAGE), R.y0 + R.h);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#e5e7eb';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Page time', toPx(T_PAGE), R.y0 - 6);

    // Legend and labels
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f87171';
    ctx.fillText('Hawking 1976: rises forever (info lost)', R.x0 + 8, R.y0 + 14);
    ctx.fillStyle = 'rgba(129, 140, 248, 0.9)';
    ctx.fillText('black hole entropy S = A/4', R.x0 + 8, R.y0 + 30);
    ctx.fillStyle = '#34d399';
    ctx.fillText('Page curve: unitarity (info escapes)', R.x0 + 8, R.y0 + 46);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('time', R.x0 + R.w / 2, R.y0 + R.h + 16);
    ctx.save();
    ctx.translate(R.x0 - 12, R.y0 + R.h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('entropy of the radiation', 0, 0);
    ctx.restore();
  }, [t]);

  useEffect(() => {
    draw();
    const handleResize = () => draw();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  // Playback
  useEffect(() => {
    if (!isPlaying) return;
    intervalRef.current = window.setInterval(() => {
      setT((prev) => {
        const next = prev + 0.004;
        if (next >= 1) {
          setIsPlaying(false);
          return 1;
        }
        return next;
      });
    }, 30);
    return () => window.clearInterval(intervalRef.current);
  }, [isPlaying]);

  const stage =
    t < 0.03 ? 'Collapse: matter falls in'
    : t < T_PAGE ? 'Early radiation: looks perfectly thermal'
    : t < 0.97 ? 'Past the Page time: radiation entropy must fall'
    : 'Evaporation complete: all information is out';

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 440 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Evaporation progress: {(t * 100).toFixed(0)}% &mdash;{' '}
            <span className="text-indigo-500 dark:text-indigo-400">{stage}</span>
          </label>
          <RangeInput
            min={0}
            max={1}
            step={0.005}
            value={t}
            onChange={(e) => setT(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={isPlaying}
            onPressedChange={() => {
              if (t >= 1) setT(0);
              setIsPlaying(!isPlaying);
            }}
            size="default"
          >
            {isPlaying ? 'Pause' : 'Play evaporation'}
          </ToggleButton>
          <ActionButton
            onClick={() => {
              setIsPlaying(false);
              setT(0);
            }}
            size="default"
          >
            Reset
          </ActionButton>
        </div>

        <p className="text-xs text-gray-500">
          Left: a schematic spacetime history — the horizon (indigo) shrinks as amber
          Hawking quanta escape, until the hole evaporates in a final flash. Right: the
          entropy of the collected radiation. Hawking&apos;s semiclassical calculation
          (dashed red) climbs forever, implying information is destroyed. Unitary quantum
          mechanics demands the emerald <strong>Page curve</strong>: after the Page time,
          each new quantum is so entangled with the earlier radiation that the entropy
          falls back to zero. In 2019, gravitational-path-integral calculations with
          &quot;islands&quot; reproduced the Page curve, strongly suggesting information
          escapes — though exactly <em>how</em> it gets out is still debated. Both panels
          are schematic.
        </p>
      </div>
    </div>
  );
}
