'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BARBERO_IMMIRZI } from '@/lib/loop-quantum-gravity/constants';
import { areaGap } from '@/lib/loop-quantum-gravity/spectra';
import {
  bekensteinHawking,
  countHorizonStates,
  gammaFromFullCount,
  gammaFromSpinHalfCount,
  spinHalfEntropy,
} from '@/lib/loop-quantum-gravity/black-hole';
import { formatSpin } from '@/lib/loop-quantum-gravity/spin-network';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 620;
const CANVAS_H = 330;
const PAD_L = 58;
const PAD_R = 16;
const PAD_T = 22;
const PAD_B = 44;
const PLOT_W = CANVAS_W - PAD_L - PAD_R;
const PLOT_H = CANVAS_H - PAD_T - PAD_B;

const BAR_W = 620;
const BAR_H = 120;

/** How far up the spin ladder the count runs, and how finely the area axis is binned. */
const J_MAX = 4;
const RESOLUTION = 0.02;
/** The area at which the entropy density is read off, and the plot's right-hand edge. */
const AREA_MAX = 200;
const SAMPLES = 26;

/** The value quoted in the literature for the constrained count. */
const LITERATURE_GAMMA = BARBERO_IMMIRZI;

function spinColourCss(j: number): string {
  const twoJ = Math.round(2 * j);
  if (twoJ <= 1) return '#34d399';
  if (twoJ === 2) return '#22d3ee';
  if (twoJ === 3) return '#a78bfa';
  if (twoJ === 4) return '#fbbf24';
  if (twoJ === 5) return '#fb923c';
  return '#fb7185';
}

/**
 * Counting the states of a horizon of fixed area.
 *
 * The punctures sit at distinguishable points of the boundary, so the object to
 * count is an ordered sequence of spins whose areas add up to the horizon area,
 * with each puncture of spin j weighted by its 2j+1 orientations. That count
 * obeys the recursion N(A) = sum_j (2j+1) N(A - a_j), it grows exponentially in
 * A, and therefore log N is linear in A. That linearity is the whole point:
 * entropy proportional to area, out of a state count, with nobody putting it in.
 * The slope, however, is a function of gamma, and gamma is free. Fixing it by
 * demanding the slope equal 1/4 is the standard move, and this plot is that move
 * performed by hand. What the library computes here is the count without the
 * horizon projection constraint, which lands near 0.25 rather than the 0.2375 of
 * the constrained calculation in the literature.
 */
export function MicrostateCounting({ className = '' }: { className?: string }) {
  const plotRef = useRef<HTMLCanvasElement>(null);
  const barsRef = useRef<HTMLCanvasElement>(null);
  const [gamma, setGamma] = useState(0.36);
  const [solved, setSolved] = useState<number | null>(null);
  const [solving, setSolving] = useState(false);

  const gammaHalf = gammaFromSpinHalfCount();

  // The curve: log N against area, recomputed whenever gamma moves.
  const curve = useMemo(() => {
    const points: { area: number; logStates: number }[] = [];
    for (let k = 1; k <= SAMPLES; k++) {
      const area = (AREA_MAX * k) / SAMPLES;
      points.push({
        area,
        logStates: countHorizonStates(area, gamma, J_MAX, RESOLUTION).logStates,
      });
    }
    return points;
  }, [gamma]);

  const atMax = useMemo(
    () => countHorizonStates(AREA_MAX, gamma, J_MAX, RESOLUTION),
    [gamma]
  );

  /** The chord density log N(A) / A, which is what the library's `slope` reports. */
  const chordDensity = atMax.slope;
  /** The local derivative at the right-hand edge: the count's asymptotic entropy density. */
  const localDensity = useMemo(() => {
    const a = curve[curve.length - 2];
    const b = curve[curve.length - 1];
    return (b.logStates - a.logStates) / (b.area - a.area);
  }, [curve]);

  const target = bekensteinHawking(AREA_MAX);
  const onTarget = Math.abs(chordDensity - 0.25) < 0.002;

  const yMax = Math.max(target, atMax.logStates) * 1.15;

  useEffect(() => {
    const canvas = plotRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const xOf = (area: number) => PAD_L + (area / AREA_MAX) * PLOT_W;
    const yOf = (value: number) => PAD_T + PLOT_H - (value / yMax) * PLOT_H;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.font = '10px ui-monospace, monospace';

    // Grid.
    ctx.textAlign = 'right';
    const yStep = yMax > 120 ? 25 : yMax > 60 ? 10 : 5;
    for (let v = 0; v <= yMax; v += yStep) {
      const y = yOf(v);
      ctx.strokeStyle = 'rgba(148,163,184,0.13)';
      ctx.beginPath();
      ctx.moveTo(PAD_L, y + 0.5);
      ctx.lineTo(CANVAS_W - PAD_R, y + 0.5);
      ctx.stroke();
      ctx.fillStyle = 'rgba(148,163,184,0.75)';
      ctx.fillText(String(v), PAD_L - 6, y + 3);
    }
    ctx.textAlign = 'center';
    for (let a = 0; a <= AREA_MAX; a += 40) {
      const x = xOf(a);
      ctx.strokeStyle = 'rgba(148,163,184,0.13)';
      ctx.beginPath();
      ctx.moveTo(x + 0.5, PAD_T);
      ctx.lineTo(x + 0.5, PAD_T + PLOT_H);
      ctx.stroke();
      ctx.fillStyle = 'rgba(148,163,184,0.75)';
      ctx.fillText(String(a), x, PAD_T + PLOT_H + 15);
    }
    ctx.fillStyle = 'rgba(148,163,184,0.75)';
    ctx.fillText('horizon area, in Planck areas', PAD_L + PLOT_W / 2, CANVAS_H - 8);
    ctx.save();
    ctx.translate(13, PAD_T + PLOT_H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('entropy, in nats', 0, 0);
    ctx.restore();

    // The target: S = A/4.
    ctx.strokeStyle = 'rgba(251,191,36,0.85)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(xOf(0), yOf(0));
    ctx.lineTo(xOf(AREA_MAX), yOf(target));
    ctx.stroke();
    ctx.setLineDash([]);

    // The spin-half-only count at this gamma: N ln 2, exactly linear.
    ctx.strokeStyle = 'rgba(167,139,250,0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(xOf(0), yOf(0));
    ctx.lineTo(xOf(AREA_MAX), yOf(spinHalfEntropy(AREA_MAX, gamma)));
    ctx.stroke();

    // The full count.
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(xOf(0), yOf(0));
    for (const p of curve) ctx.lineTo(xOf(p.area), yOf(p.logStates));
    ctx.stroke();

    ctx.fillStyle = '#6ee7b7';
    for (const p of curve) {
      ctx.beginPath();
      ctx.arc(xOf(p.area), yOf(p.logStates), 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // The reading point.
    ctx.strokeStyle = onTarget ? '#34d399' : '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(xOf(AREA_MAX), yOf(atMax.logStates), 5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(251,191,36,0.9)';
    ctx.fillText('dashed: the target, S = A/4', PAD_L + 8, PAD_T + 12);
    ctx.fillStyle = '#6ee7b7';
    ctx.fillText('solid: log of the horizon state count', PAD_L + 8, PAD_T + 25);
    ctx.fillStyle = 'rgba(167,139,250,0.9)';
    ctx.fillText('thin: spin 1/2 punctures only, N ln 2', PAD_L + 8, PAD_T + 38);
  }, [curve, atMax, yMax, target, gamma, onTarget]);

  // The bar chart of spin weights.
  useEffect(() => {
    const canvas = barsRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, BAR_W, BAR_H);

    const weights = atMax.spinWeights;
    const maxWeight = Math.max(...weights.map((w) => w.weight), 1e-6);
    const slotW = (BAR_W - 24) / weights.length;
    const baseline = BAR_H - 22;

    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    weights.forEach((w, i) => {
      const x = 12 + i * slotW;
      const h = (w.weight / maxWeight) * (baseline - 20);
      ctx.fillStyle = spinColourCss(w.spin);
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x + slotW * 0.18, baseline - h, slotW * 0.64, h);
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(148,163,184,0.8)';
      ctx.fillText(`j=${formatSpin(w.spin)}`, x + slotW / 2, BAR_H - 8);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(`${(w.weight * 100).toFixed(1)}%`, x + slotW / 2, baseline - h - 5);
    });
  }, [atMax]);

  const runSolve = () => {
    setSolving(true);
    // Let the button repaint before the bisection blocks the thread.
    window.setTimeout(() => {
      const g = gammaFromFullCount(AREA_MAX, J_MAX, RESOLUTION);
      setSolved(g);
      setGamma(g);
      setSolving(false);
    }, 20);
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <canvas
        ref={plotRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <label className="mt-3 flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-32">Barbero-Immirzi γ</span>
        <RangeInput
          min={0.08}
          max={0.7}
          step={0.001}
          value={gamma}
          onChange={(e) => {
            setGamma(parseFloat(e.target.value));
          }}
          className="flex-1"
        />
        <span className={`font-mono w-32 text-right ${onTarget ? 'text-emerald-300' : 'text-gray-300'}`}>
          γ = {gamma.toFixed(4)}
        </span>
      </label>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <ActionButton onClick={runSolve} disabled={solving}>
          {solving ? 'bisecting…' : 'solve for γ'}
        </ActionButton>
        <ActionButton onClick={() => setGamma(gammaHalf)}>
          γ from the spin 1/2 count
        </ActionButton>
        <ActionButton onClick={() => setGamma(LITERATURE_GAMMA)}>
          γ = {LITERATURE_GAMMA}, the literature value
        </ActionButton>
      </div>

      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            log N at A = {AREA_MAX}
          </div>
          <div className="text-emerald-300">{atMax.logStates.toFixed(2)}</div>
          <div className="text-gray-500 text-[10px]">target A/4 = {target.toFixed(1)}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            density log N / A
          </div>
          <div className={onTarget ? 'text-emerald-300' : 'text-amber-300'}>
            {chordDensity.toFixed(4)}
          </div>
          <div className="text-gray-500 text-[10px]">wanted: 0.2500</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            local slope at the edge
          </div>
          <div className="text-gray-200">{localDensity.toFixed(4)}</div>
          <div className="text-gray-500 text-[10px]">the asymptotic density</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">area gap here</div>
          <div className="text-gray-200">{areaGap(gamma).toFixed(3)} ℓ<sub>P</sub>²</div>
          <div className="text-gray-500 text-[10px]">γ moves every spectrum</div>
        </div>
      </div>

      <div className="mt-3 text-[11px] font-mono text-gray-500">
        which spins carry the count, at γ = {gamma.toFixed(4)}
      </div>
      <canvas
        ref={barsRef}
        width={BAR_W}
        height={BAR_H}
        className="mt-1 w-full rounded-md select-none"
      />

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            spin 1/2 only: ln2/(π√3)
          </div>
          <div className="text-emerald-300">{gammaHalf.toFixed(4)}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            this unconstrained count
          </div>
          <div className="text-emerald-300">
            {solved === null ? 'press solve for γ' : solved.toFixed(4)}
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            literature, with the projection constraint
          </div>
          <div className="text-amber-300">{LITERATURE_GAMMA}</div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Two things are happening here and they are worth separating. The first is that the green
        curve is a straight line: the number of horizon states grows exponentially with the area,
        so its logarithm grows linearly, so entropy is proportional to area rather than volume.
        Nothing about the construction forced that, and it is a genuine result. The second is that
        the line has the wrong slope until you drag γ, and dragging γ is exactly what fixing the
        Barbero-Immirzi parameter means. The bars show that spin 1/2 dominates the count without
        monopolising it, which is why the spin-half-only shortcut gives{' '}
        {gammaHalf.toFixed(4)} while the full count gives a larger value. Two honest caveats: this
        count omits the horizon projection constraint, so it lands near 0.25 rather than the
        published {LITERATURE_GAMMA}, and log N / A is only a chord, still creeping up towards the
        local slope shown beside it. Neither caveat touches the conclusion, which is that the
        coefficient 1/4 is an input to this calculation and not an output of it.
      </p>
    </div>
  );
}
