'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  chainEnergy,
  dispersion,
  evolveChain,
  exciteMode,
  makeChain,
  modeEnergies,
  rightMovingMomenta,
  type Boundary,
  type Chain,
} from '@/lib/qft/oscillators';
import {
  INK,
  MONO,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
} from '../shared/canvas';
import { num, piTicks } from './shared';

/**
 * A chain of masses joined by springs, simulated with velocity Verlet. The
 * reader plucks it; underneath, the energy in each normal mode is measured
 * from the running state every frame and stays put, and each mode sits on the
 * dispersion curve ω² = m² + 4 sin²(k/2).
 */

type Preset = 'pluck' | 'pulse' | 'mode' | 'custom';

interface Sim {
  q: Float64Array;
  p: Float64Array;
  t: number;
  /** Energy when the chain was last released, for the drift readout. */
  e0: number;
}

const STEP = 0.01;
const SPEED = 6; // simulated time units per second
const Q_MAX = 1.5;
const OMEGA_AXIS = 2.6;

const PRESETS: Array<{ value: Preset; label: string }> = [
  { value: 'pluck', label: 'Single pluck' },
  { value: 'pulse', label: 'Travelling pulse' },
  { value: 'mode', label: 'One mode' },
];

const BOUNDARIES: Array<{ value: Boundary; label: string }> = [
  { value: 'ring', label: 'Ring' },
  { value: 'fixed', label: 'Fixed ends' },
];

/** The mode the "One mode" preset starts on: the second-longest wave, moving right on a ring. */
function defaultMode(chain: Chain): number {
  if (chain.boundary === 'fixed') return Math.min(1, chain.n - 1);
  const zero = Math.floor((chain.n - 1) / 2);
  return Math.min(chain.n - 1, zero + 2);
}

function build(chain: Chain, preset: Preset, mode: number): Sim {
  const n = chain.n;
  let q: Float64Array = new Float64Array(n);
  let p: Float64Array = new Float64Array(n);
  if (preset === 'pluck') {
    q[Math.floor(n / 3)] = 1.2;
  } else if (preset === 'pulse') {
    const width = Math.max(1.1, n / 14);
    const centre = n / 4;
    for (let x = 0; x < n; x++) q[x] = Math.exp(-((x - centre) ** 2) / (2 * width * width));
    if (chain.boundary === 'ring') {
      p = rightMovingMomenta(chain, q);
    } else {
      // No travelling modes with fixed ends: push the bump with p = −∂q/∂x, exact only for long waves with m = 0.
      for (let x = 0; x < n; x++) p[x] = -((x + 1 < n ? q[x + 1] : 0) - (x > 0 ? q[x - 1] : 0)) / 2;
    }
  } else if (preset === 'mode') {
    const state = exciteMode(chain, mode, 0.9);
    q = state.q;
    p = state.p;
  }
  return { q, p, t: 0, e0: chainEnergy(chain, q, p) };
}

export function SpringsInARow() {
  const [n, setN] = useState(24);
  const [m2, setM2] = useState(0);
  const [boundary, setBoundary] = useState<Boundary>('ring');
  const [preset, setPreset] = useState<Preset>('pluck');
  const [selected, setSelected] = useState<number | null>(null);
  const [running, setRunning] = useState(true);
  const [sim, setSim] = useState<Sim>(() => build(makeChain(24, 0, 'ring'), 'pluck', 0));
  const [, setTick] = useState(0);
  const drag = useRef<{ last: number } | null>(null);

  const chain = useMemo(() => makeChain(n, m2, boundary), [n, m2, boundary]);
  const redraw = () => setTick((t) => (t + 1) % 1_000_000);

  const load = (next: { n?: number; boundary?: Boundary; preset?: Preset; mode?: number }) => {
    const c = makeChain(next.n ?? n, m2, next.boundary ?? boundary);
    const pr = next.preset ?? (preset === 'custom' ? 'pluck' : preset);
    const mode = pr === 'mode' ? Math.min(c.n - 1, next.mode ?? defaultMode(c)) : null;
    setN(c.n);
    setBoundary(c.boundary);
    setPreset(pr);
    setSelected(mode);
    setSim(build(c, pr, mode ?? 0));
    setRunning(true);
  };

  const changeMass = (value: number) => {
    setM2(value);
    const c = makeChain(n, value, boundary);
    if (preset === 'mode' && selected !== null) {
      // keep the chosen mode pure while its frequency changes
      setSim(build(c, 'mode', selected));
      return;
    }
    // Stiffening the pinning springs changes the energy of the state as it stands.
    sim.e0 = chainEnergy(c, sim.q, sim.p);
  };

  useAnimationLoop((dt) => {
    if (drag.current || sim.q.length !== chain.n) return;
    const steps = Math.max(1, Math.round((dt * SPEED) / STEP));
    evolveChain(chain, sim.q, sim.p, STEP, steps);
    sim.t += steps * STEP;
    redraw();
  }, running);

  const ready = sim.q.length === chain.n;
  const energies = ready ? modeEnergies(chain, sim.q, sim.p) : new Float64Array(chain.n);
  const total = ready ? chainEnergy(chain, sim.q, sim.p) : 0;
  const drift = sim.e0 > 0 ? (total - sim.e0) / sim.e0 : 0;
  const carrying = Array.from(energies).filter((e) => total > 0 && e / total > 0.005).length;
  const gap = Math.sqrt(m2);
  const lowest = chain.modes.reduce((a, mode) => Math.min(a, mode.omega), Infinity);

  // ---- the chain -----------------------------------------------------------
  const siteX = (i: number, width: number) => {
    const left = 22;
    const w = width - 44;
    return boundary === 'ring' ? left + ((i + 0.5) / n) * w : left + ((i + 1) / (n + 1)) * w;
  };
  const siteAt = (px: number, width: number) => {
    const left = 22;
    const w = width - 44;
    const i = boundary === 'ring' ? Math.floor(((px - left) / w) * n) : Math.round(((px - left) / w) * (n + 1)) - 1;
    return Math.max(0, Math.min(n - 1, i));
  };
  const CHAIN_H = 230;
  const yScale = (CHAIN_H / 2 - 22) / Q_MAX;

  const chainRef = useCanvas(
    (ctx, width, height) => {
      if (!ready) return;
      const mid = height / 2;
      const y = (v: number) => mid - Math.max(-Q_MAX, Math.min(Q_MAX, v)) * yScale;
      ctx.strokeStyle = INK.grid;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(10, mid);
      ctx.lineTo(width - 10, mid);
      ctx.stroke();
      ctx.setLineDash([]);

      // pinning springs: each mass tied to its own rest position
      if (m2 > 0) {
        ctx.strokeStyle = INK.uv;
        ctx.globalAlpha = 0.25 + 0.3 * Math.min(1, m2 / 2);
        ctx.lineWidth = 1 + m2;
        for (let i = 0; i < n; i++) {
          const x = siteX(i, width);
          ctx.beginPath();
          ctx.moveTo(x, mid);
          ctx.lineTo(x, y(sim.q[i]));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // neighbour springs
      ctx.strokeStyle = INK.dim;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = siteX(i, width);
        if (i === 0) ctx.moveTo(x, y(sim.q[i]));
        else ctx.lineTo(x, y(sim.q[i]));
      }
      ctx.stroke();
      const first = siteX(0, width);
      const last = siteX(n - 1, width);
      if (boundary === 'ring') {
        // the spring that closes the ring leaves one edge and comes back at the other
        const span = first + (width - 44) - last;
        const edge = width - 12 - last;
        const yEdge = y(sim.q[n - 1]) + ((y(sim.q[0]) - y(sim.q[n - 1])) * edge) / span;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(last, y(sim.q[n - 1]));
        ctx.lineTo(width - 12, yEdge);
        ctx.moveTo(12, yEdge);
        ctx.lineTo(first, y(sim.q[0]));
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.beginPath();
        ctx.moveTo(22, mid);
        ctx.lineTo(first, y(sim.q[0]));
        ctx.moveTo(last, y(sim.q[n - 1]));
        ctx.lineTo(width - 22, mid);
        ctx.stroke();
        ctx.fillStyle = INK.axis;
        ctx.fillRect(16, mid - 26, 6, 52);
        ctx.fillRect(width - 22, mid - 26, 6, 52);
      }

      const r = Math.max(2.5, Math.min(7, ((width - 44) / n) * 0.3));
      for (let i = 0; i < n; i++) {
        const v = sim.q[i];
        disc(ctx, siteX(i, width), y(v), r, v > 0.02 ? INK.positive : v < -0.02 ? INK.negative : INK.text);
      }
      label(ctx, `t = ${num(sim.t, 1)}`, 12, 14, INK.dim, 'left', MONO);
      label(
        ctx,
        drag.current ? 'let go to release' : 'drag the masses',
        width - 12,
        14,
        drag.current ? INK.accent : INK.muted,
        'right'
      );
      if (boundary === 'ring') label(ctx, 'ends joined', width - 12, height - 12, INK.muted, 'right');
    },
    [sim, sim.t, n, m2, boundary, ready, drag.current !== null, total]
  );

  const pull = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drag.current || !ready) return;
    const [px, py] = pointerPos(e);
    const width = e.currentTarget.clientWidth;
    const i = siteAt(px, width);
    const v = Math.max(-Q_MAX, Math.min(Q_MAX, (CHAIN_H / 2 - py) / yScale));
    const from = drag.current.last;
    // fill in the masses the pointer swept past
    const lo = Math.min(from, i);
    const hi = Math.max(from, i);
    for (let j = lo; j <= hi; j++) {
      const f = hi === lo ? 1 : Math.abs(j - from) / (hi - lo);
      sim.q[j] = sim.q[from] + (v - sim.q[from]) * f;
    }
    sim.q[i] = v;
    drag.current.last = i;
    redraw();
  };

  // ---- the modes -----------------------------------------------------------
  const kRange: [number, number] = boundary === 'ring' ? [-Math.PI, Math.PI] : [0, Math.PI];
  const MODES_H = 330;
  const SPLIT = 0.56;
  const margins = (height: number) => {
    const split = Math.round(height * SPLIT);
    return {
      top: { left: 44, right: 14, top: 14, bottom: height - split },
      bottom: { left: 44, right: 14, top: split + 16, bottom: 36 },
    };
  };

  const modesRef = useCanvas(
    (ctx, width, height) => {
      const mg = margins(height);
      const { ticks, fmt } = piTicks(kRange[0], kRange[1]);

      // dispersion relation
      const top = makePlot(width, height, kRange, [0, OMEGA_AXIS], mg.top);
      drawAxes(ctx, top, ticks, [0, 1, 2], { fmtX: () => '', yLabel: 'frequency ω' });
      const continuum: [number, number][] = [];
      const lattice: [number, number][] = [];
      for (let i = 0; i <= 160; i++) {
        const k = kRange[0] + ((kRange[1] - kRange[0]) * i) / 160;
        lattice.push([k, dispersion(k, m2)]);
        continuum.push([k, Math.sqrt(k * k + m2)]);
      }
      drawCurve(ctx, top, continuum, INK.ir, 1.5, [5, 4]);
      drawCurve(ctx, top, lattice, INK.exact, 2);
      if (m2 > 0) {
        ctx.strokeStyle = INK.uv;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(top.x(0), top.y(0));
        ctx.lineTo(top.x(0), top.y(gap));
        ctx.stroke();
        label(ctx, `gap m = ${num(gap)}`, top.x(0) + 6, top.y(gap / 2), INK.uv, 'left');
      }
      const peak = Math.max(...Array.from(energies), 1e-12);
      chain.modes.forEach((mode, j) => {
        const share = Math.sqrt(energies[j] / peak);
        const x = top.x(mode.k);
        const yy = top.y(mode.omega);
        if (j === selected) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, yy, 7, 0, 2 * Math.PI);
          ctx.stroke();
        }
        disc(ctx, x, yy, n > 32 ? 2.5 : 3.5, INK.background);
        ctx.globalAlpha = 0.3 + 0.7 * share;
        disc(ctx, x, yy, n > 32 ? 2.5 : 3.5, INK.exact);
        ctx.globalAlpha = 1;
      });
      label(ctx, 'chain: ω^2 = m^2 + 4 sin^2(k/2)', top.left + 8, top.top + 12, INK.exact);
      label(ctx, 'continuum: ω^2 = m^2 + k^2', top.left + 8, top.top + 28, INK.ir);

      // energy in each mode, measured from the running simulation
      const bottom = makePlot(width, height, kRange, [0, peak * 1.15], mg.bottom);
      drawAxes(ctx, bottom, ticks, [], { fmtX: fmt, xLabel: 'wavenumber k', yLabel: 'energy' });
      const barW = Math.max(2, Math.min(14, (bottom.width / n) * 0.6));
      chain.modes.forEach((mode, j) => {
        const x = bottom.x(mode.k);
        const y0 = bottom.y(0);
        const y1 = bottom.y(energies[j]);
        ctx.fillStyle = j === selected ? INK.accent : INK.sampled;
        ctx.fillRect(x - barW / 2, y1, barW, Math.max(energies[j] > 0 ? 1 : 0, y0 - y1));
        ctx.fillStyle = INK.axis;
        ctx.fillRect(x - 0.5, y0, 1, 3);
      });
      if (boundary === 'ring') {
        label(ctx, '← moving left', bottom.left + 6, bottom.top + 10, INK.muted, 'left');
        label(ctx, 'moving right →', bottom.left + bottom.width - 6, bottom.top + 10, INK.muted, 'right');
      } else {
        label(ctx, 'standing waves', bottom.left + bottom.width - 6, bottom.top + 10, INK.muted, 'right');
      }
    },
    [sim, sim.t, chain, selected, total, ready]
  );

  const pickMode = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = makePlot(e.currentTarget.clientWidth, MODES_H, kRange, [0, 1], margins(MODES_H).bottom);
    const k = plot.xInv(px);
    let best = 0;
    chain.modes.forEach((mode, j) => {
      if (Math.abs(mode.k - k) < Math.abs(chain.modes[best].k - k)) best = j;
    });
    load({ preset: 'mode', mode: best });
  };

  const sel = selected !== null && selected < chain.n ? chain.modes[selected] : null;

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={chainRef}
          className="block w-full cursor-grab touch-none"
          style={{ height: CHAIN_H }}
          role="img"
          aria-label="A row of masses joined by springs. Drag masses up or down and let go to set the chain moving."
          onPointerDown={(e) => {
            if (!ready) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const [px] = pointerPos(e);
            sim.p.fill(0);
            drag.current = { last: siteAt(px, e.currentTarget.clientWidth) };
            pull(e);
          }}
          onPointerMove={pull}
          onPointerUp={() => {
            if (!drag.current) return;
            drag.current = null;
            sim.e0 = chainEnergy(chain, sim.q, sim.p);
            setPreset('custom');
            setSelected(null);
            setRunning(true);
            redraw();
          }}
          onPointerCancel={() => {
            drag.current = null;
            redraw();
          }}
        />
        <canvas
          ref={modesRef}
          className="block w-full cursor-pointer"
          style={{ height: MODES_H }}
          role="img"
          aria-label="Top: the frequency of each normal mode against its wavenumber, on the dispersion curve. Bottom: the energy in each mode. Tap a mode to excite it alone."
          onClick={pickMode}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={PRESETS}
            value={preset === 'custom' ? ('' as Preset) : preset}
            onValueChange={(value) => load({ preset: value })}
            aria-label="Starting shape"
          />
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              if (!ready) return;
              evolveChain(chain, sim.q, sim.p, STEP, 10);
              sim.t += 10 * STEP;
              setRunning(false);
              redraw();
            }}
          >
            Step
          </ActionButton>
          <ActionButton onClick={() => load({ mode: selected ?? undefined })}>Reset</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={BOUNDARIES}
            value={boundary}
            onValueChange={(value) => load({ boundary: value })}
            aria-label="Ring or fixed ends"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Number of masses N" value={n} min={4} max={48} onValueChange={(v) => load({ n: v })} />
          <LabeledSlider
            label="Pinning spring strength m^2"
            value={m2}
            displayValue={`${num(m2)}  (m = ${num(gap)})`}
            min={0}
            max={2}
            step={0.05}
            onValueChange={changeMass}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={num(total, 4)} label="total energy" />
          <DemoStat
            value={`${num(drift * 100, 4)}%`}
            label="energy drift since release"
            alarming={Math.abs(drift) > 1e-3}
          />
          <DemoStat value={`${carrying} of ${n}`} label="modes holding over 0.5% of the energy" />
          <DemoStat value={num(lowest, 3)} label="lowest frequency in the chain" tone={m2 > 0 ? 'fuchsia' : undefined} />
        </div>
        <DemoCallout>
          {sel ? (
            <>
              One mode alone: wavenumber k = {num(sel.k, 3)}, frequency ω = {num(sel.omega, 3)}, energy{' '}
              {num(energies[selected ?? 0], 4)}.{' '}
              {boundary === 'ring'
                ? Math.abs(sel.k) < 1e-9
                  ? m2 > 0
                    ? 'Every mass moves together, held only by the pinning springs: this is the mode that vibrates at exactly m.'
                    : 'Every mass is shifted by the same amount and no spring is stretched, so nothing moves and it costs no energy.'
                  : Math.abs(Math.abs(sel.k) - Math.PI) < 1e-9
                    ? 'Neighbours move in opposition: the shortest wave the chain can hold, and it cannot travel.'
                    : `A pure travelling wave moving ${sel.k > 0 ? 'right' : 'left'}. The mode at −k is the same wave going the other way.`
                : 'A standing wave: every mass swings in step at one frequency.'}
            </>
          ) : m2 > 0 ? (
            <>
              The motion looks complicated, but every bar keeps its height: the modes never exchange energy. With the
              pinning springs on, no mode vibrates more slowly than m = {num(gap)}. That gap at k = 0 is what a mass
              looks like in a field.
            </>
          ) : (
            <>
              The motion looks complicated, but every bar keeps its height: the modes never exchange energy. With no
              pinning springs the curve passes through the origin, so long waves all travel at speed 1, the chain’s
              speed of sound.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Units: every mass and neighbour spring constant is 1 and the spacing between masses is 1, so k runs from −π to
          π. Masses above rest are amber, below are sky; fuchsia ties are the pinning springs. The emerald curve is the
          chain’s exact dispersion relation and each dot is one normal mode; the dashed teal curve is the continuum
          relation it approaches for long waves. Lime bars are the energy in each mode, measured from the running
          simulation (velocity Verlet, time step 0.01); they wobble by about one part in ten thousand because the
          integrator is approximate. Tap a dot or a bar to excite that mode alone.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
