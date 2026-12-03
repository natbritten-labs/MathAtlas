'use client';

import React, { useMemo, useState } from 'react';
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
  binomial,
  bosonicStates,
  dispersion,
  fockEnergy,
  fockMomentum,
  labelledAssignments,
  makeChain,
  occupationOf,
  zeroPointEnergy,
  zeroPointEnergyPerSite,
} from '@/lib/qft/oscillators';
import { INK, MONO, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { num, piTicks } from './shared';

/**
 * Each normal mode of a ring is a quantum oscillator with levels (n + ½)ω.
 * The reader adds and removes quanta on the ladders; a quantum in mode k is a
 * particle of momentum k and energy ω_k. The counting panel underneath lists
 * the states of a few quanta as a field counts them and as labelled balls
 * would be counted.
 */

const MAX_QUANTA = 5;
const LADDER_H = 330;
const CURVE_H = 260;
const OMEGA_AXIS = 2.6;
const LADDER_MARGIN = { left: 44, right: 10, top: 14, bottom: 40 };

const SIZES = [8, 12].map((n) => ({ value: n, label: `N = ${n} modes` }));
const QUANTA = [2, 3].map((n) => ({ value: n, label: `${n} quanta` }));
const BOXES = [2, 3, 4].map((n) => ({ value: n, label: `${n} modes` }));
const LETTERS = ['A', 'B', 'C'];

const zeroIndex = (n: number) => Math.floor((n - 1) / 2);

function startingState(n: number): number[] {
  const occ = new Array<number>(n).fill(0);
  occ[zeroIndex(n) + 2] = 1;
  occ[zeroIndex(n) - 1] = 2;
  return occ;
}

/** Bring a lattice momentum back into (−π, π]. */
function fold(p: number): number {
  const f = p - 2 * Math.PI * Math.ceil((p - Math.PI) / (2 * Math.PI) - 1e-9);
  return Math.abs(f) < 1e-9 ? 0 : f;
}

export function QuantaOfAMode() {
  const [n, setN] = useState(8);
  const [m2, setM2] = useState(0.25);
  const [occ, setOcc] = useState<number[]>(() => startingState(8));
  const [quanta, setQuanta] = useState(2);
  const [boxes, setBoxes] = useState(3);

  const chain = useMemo(() => makeChain(n, m2, 'ring'), [n, m2]);
  const modes = chain.modes;
  const energy = fockEnergy(occ, modes);
  const momentum = fockMomentum(occ, modes);
  const count = occ.reduce((a, b) => a + b, 0);
  const zeroPoint = zeroPointEnergy(modes);
  const perSiteLimit = useMemo(() => zeroPointEnergyPerSite(m2), [m2]);
  const eTop = (MAX_QUANTA + 0.5) * dispersion(Math.PI, m2) * 1.04;

  const change = (j: number, delta: number) =>
    setOcc((prev) => prev.map((v, i) => (i === j ? Math.max(0, Math.min(MAX_QUANTA, v + delta)) : v)));

  const ladderPlot = (width: number, height: number) => makePlot(width, height, [0, n], [0, eTop], LADDER_MARGIN);

  const ladderRef = useCanvas(
    (ctx, width, height) => {
      const plot = ladderPlot(width, height);
      const yTicks = [0, 2, 4, 6, 8, 10, 12, 14].filter((v) => v <= eTop);
      drawAxes(ctx, plot, [], yTicks, { yLabel: 'energy of the mode' });
      const col = plot.width / n;
      const half = Math.min(18, col * 0.36);
      modes.forEach((mode, j) => {
        const cx = plot.x(j + 0.5);
        const level = (k: number) => plot.y((k + 0.5) * mode.omega);
        // the zero-point half-rung
        ctx.strokeStyle = INK.uv;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, plot.y(0));
        ctx.lineTo(cx, level(0));
        ctx.stroke();
        // the part of the ladder that has been climbed
        if (occ[j] > 0) {
          ctx.strokeStyle = INK.particle;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx, level(0));
          ctx.lineTo(cx, level(occ[j]));
          ctx.stroke();
        }
        for (let k = 0; k <= MAX_QUANTA; k++) {
          const on = k === occ[j];
          ctx.strokeStyle = on ? (k === 0 ? INK.text : INK.particle) : INK.axis;
          ctx.lineWidth = on ? 2.5 : 1;
          ctx.beginPath();
          ctx.moveTo(cx - half, level(k));
          ctx.lineTo(cx + half, level(k));
          ctx.stroke();
        }
        if (occ[j] > 0) {
          disc(ctx, cx, level(occ[j]), Math.min(8, half * 0.7), INK.particle);
          ctx.fillStyle = INK.background;
          ctx.font = 'bold 10px ui-sans-serif, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(occ[j]), cx, level(occ[j]) + 0.5);
        }
        const jj = j - zeroIndex(n);
        label(ctx, jj < 0 ? `−${-jj}` : String(jj), cx, plot.top + plot.height + 12, INK.dim, 'center');
      });
      label(ctx, 'mode number j   (k = 2πj/N)', plot.left + plot.width / 2, height - 9, INK.text, 'center');
    },
    [chain, occ, eTop]
  );

  const tapLadder = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const plot = ladderPlot(e.currentTarget.clientWidth, LADDER_H);
    const j = Math.floor(plot.xInv(px));
    if (j < 0 || j >= n) return;
    const current = plot.y((occ[j] + 0.5) * modes[j].omega);
    change(j, py < current ? 1 : -1);
  };

  const curveRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-Math.PI, Math.PI], [0, OMEGA_AXIS]);
      const { ticks, fmt } = piTicks(-Math.PI, Math.PI);
      drawAxes(ctx, plot, ticks, [0, 1, 2], { fmtX: fmt, xLabel: 'momentum p = k', yLabel: 'energy E = ω' });
      const lattice: [number, number][] = [];
      const continuum: [number, number][] = [];
      for (let i = 0; i <= 160; i++) {
        const k = -Math.PI + (2 * Math.PI * i) / 160;
        lattice.push([k, dispersion(k, m2)]);
        continuum.push([k, Math.sqrt(k * k + m2)]);
      }
      drawCurve(ctx, plot, continuum, INK.ir, 1.5, [5, 4]);
      drawCurve(ctx, plot, lattice, INK.exact, 2);
      modes.forEach((mode, j) => {
        const x = plot.x(mode.k);
        const y = plot.y(mode.omega);
        if (occ[j] === 0) {
          disc(ctx, x, y, 3, INK.background);
          ctx.strokeStyle = INK.exact;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, 2 * Math.PI);
          ctx.stroke();
        }
      });
      modes.forEach((mode, j) => {
        if (occ[j] === 0) return;
        const x = plot.x(mode.k);
        const y = plot.y(mode.omega);
        disc(ctx, x, y, 5 + 1.5 * occ[j], INK.particleSoft);
        disc(ctx, x, y, 5, INK.particle);
        if (occ[j] > 1) label(ctx, `×${occ[j]}`, x + 9, y - 9, INK.particle, 'left', MONO);
      });
      label(ctx, 'E^2 = m^2 + p^2', plot.left + plot.width / 2, plot.top + 12, INK.ir, 'center');
    },
    [chain, occ]
  );

  // ---- counting ------------------------------------------------------------
  const counting = useMemo(() => {
    const states = bosonicStates(boxes, quanta);
    const labelled = labelledAssignments(boxes, quanta);
    const rows = states.map((state) => ({
      state,
      arrangements: labelled.filter((a) => occupationOf(a, boxes).join() === state.join()),
    }));
    return { rows, labelled: labelled.length, bosonic: states.length };
  }, [boxes, quanta]);
  const together = boxes; // states with every quantum in the same mode

  const arrangementText = (a: number[]) =>
    Array.from({ length: boxes }, (_, b) => {
      const inside = a.map((box, i) => (box === b ? LETTERS[i] : '')).join('');
      return inside || '·';
    }).join(' | ');

  return (
    <DemoFrame>
      <div style={{ background: INK.background }} className="grid lg:grid-cols-[3fr_2fr]">
        <canvas
          ref={ladderRef}
          className="block w-full cursor-pointer"
          style={{ height: LADDER_H }}
          role="img"
          aria-label="One energy ladder for each mode. Tap above a ladder’s marked rung to add a quantum, below it to remove one."
          onClick={tapLadder}
        />
        <canvas
          ref={curveRef}
          className="block w-full"
          style={{ height: CURVE_H }}
          role="img"
          aria-label="Energy against momentum. Each occupied mode is a point on the curve."
        />
      </div>
      <DemoControls>
        <div
          className="overflow-x-auto rounded-md px-3 py-2 font-mono text-sm whitespace-nowrap"
          style={{ background: INK.background, color: INK.text }}
          aria-label="The state as occupation numbers"
        >
          | {occ.join(', ')} ⟩{count === 0 && <span style={{ color: INK.dim }}> the vacuum</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={SIZES}
            value={n}
            onValueChange={(v) => {
              setN(v);
              setOcc(startingState(v));
            }}
            aria-label="Number of modes"
          />
          <ActionButton onClick={() => setOcc(new Array<number>(n).fill(0))}>Vacuum</ActionButton>
          <ActionButton
            onClick={() => setOcc(new Array<number>(n).fill(0).map((_, i) => (i === zeroIndex(n) + 1 ? 1 : 0)))}
          >
            One quantum
          </ActionButton>
          <ActionButton
            onClick={() =>
              setOcc(new Array<number>(n).fill(0).map((_, i) => (Math.abs(i - zeroIndex(n)) === 2 ? 1 : 0)))
            }
          >
            Opposite pair
          </ActionButton>
          <ActionButton
            onClick={() => setOcc(new Array<number>(n).fill(0).map((_, i) => (i === zeroIndex(n) + 1 ? 3 : 0)))}
          >
            Three in one mode
          </ActionButton>
        </div>
        <LabeledSlider
          label="Pinning spring strength m^2"
          value={m2}
          displayValue={`${num(m2)}  (m = ${num(Math.sqrt(m2))})`}
          min={0.05}
          max={2}
          step={0.05}
          onValueChange={setM2}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count} label="quanta (particles)" tone="amber" />
          <DemoStat value={num(energy, 3)} label="energy above the vacuum, Σ n_k ω_k" tone="amber" />
          <DemoStat
            value={num(fold(momentum), 3)}
            label={`total momentum Σ n_k k, folded into (−π, π]${Math.abs(fold(momentum) - momentum) > 1e-9 ? ` from ${num(momentum, 3)}` : ''}`}
            tone="amber"
          />
          <DemoStat
            value={num(zeroPoint, 3)}
            label={`zero-point energy ½ Σ ω_k for N = ${n}: ${num(zeroPoint / n, 3)} per site`}
            tone="fuchsia"
          />
        </div>
        <DemoCallout>
          {count === 0 ? (
            <>
              No quanta anywhere: this is the vacuum. Every oscillator still sits on its lowest rung, half a step above
              zero, and those half steps add up to {num(zeroPoint, 3)}.
            </>
          ) : count === 1 ? (
            <>
              One quantum: a single particle with momentum {num(momentum, 3)} and energy {num(energy, 3)}. It sits on
              the curve, and for long waves that curve is E<sup>2</sup> = m<sup>2</sup> + p<sup>2</sup>.
            </>
          ) : (
            <>
              {count} particles. The state is fully described by how many quanta each mode holds; there is no further
              fact about which quantum is which.
            </>
          )}{' '}
          The zero-point energy grows in step with the number of oscillators: an endless chain has{' '}
          {num(perSiteLimit, 3)} per site, and a continuous field has infinitely many sites in every stretch of space.
          See also: The Vacuum Is Not Empty.
        </DemoCallout>

        <div className="space-y-3 border-t pt-4">
          <div className="text-sm font-medium">Counting states: field quanta against labelled balls</div>
          <div className="flex flex-wrap items-center gap-2">
            <OptionGroup options={QUANTA} value={quanta} onValueChange={setQuanta} aria-label="Number of quanta" />
            <span className="text-xs text-muted-foreground">in</span>
            <OptionGroup options={BOXES} value={boxes} onValueChange={setBoxes} aria-label="Number of modes to share" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat
              value={counting.bosonic}
              label={`states of ${quanta} field quanta: C(M + n − 1, n)`}
              tone="amber"
            />
            <DemoStat value={counting.labelled} label={`arrangements of ${quanta} labelled balls: M^n`} tone="cyan" />
            <DemoStat
              value={num(counting.labelled / counting.bosonic, 2)}
              label="labelled arrangements per field state, on average"
            />
            <DemoStat
              value={`${together}/${counting.bosonic} vs ${together}/${counting.labelled}`}
              label="share of states with all quanta in one mode: field, then balls"
            />
          </div>
          <div className="max-h-80 overflow-auto rounded-md border">
            <table className="w-full min-w-[420px] text-left text-xs">
              <thead className="sticky top-0 bg-card">
                <tr className="border-b">
                  <th className="px-3 py-2 font-medium">Field state (how many in each mode)</th>
                  <th className="px-3 py-2 font-medium">Labelled arrangements that look the same</th>
                </tr>
              </thead>
              <tbody>
                {counting.rows.map((row) => (
                  <tr key={row.state.join()} className="border-b align-top last:border-b-0">
                    <td className="px-3 py-2 font-mono whitespace-nowrap" style={{ color: INK.particle }}>
                      | {row.state.join(', ')} ⟩
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1.5">
                        {row.arrangements.map((a) => (
                          <span
                            key={a.join()}
                            className="rounded border px-1.5 py-0.5 font-mono whitespace-nowrap"
                            style={{ color: INK.antiparticle, borderColor: INK.antiparticleSoft }}
                          >
                            {arrangementText(a)}
                          </span>
                        ))}
                        <span className="self-center text-muted-foreground">({row.arrangements.length})</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <DemoNote>
            {binomial(boxes + quanta - 1, quanta)} = C({boxes + quanta - 1}, {quanta}) field states against {boxes}
            <sup>{quanta}</sup> = {counting.labelled} labelled arrangements. Balls A, B, C can be told apart, so
            swapping two of them makes a new arrangement. Quanta of a field cannot: the left-hand column is the
            complete list of states, and nature’s photons and phonons are counted that way.
          </DemoNote>
        </div>
        <DemoNote>
          Units: ħ = 1 and lattice spacing 1, so a quantum’s energy is its mode’s frequency ω and its momentum is the
          wavenumber k. Amber marks quanta; the fuchsia stub under each ladder is the zero-point half step ½ω. The
          emerald curve is the ring’s exact energy–momentum relation and the dashed teal curve is the relativistic one
          it approaches at small p. Ladders are cut off at {MAX_QUANTA} quanta only to fit the picture. On a lattice,
          momentum is defined up to multiples of 2π. The pinning strength stops just short of zero because a ring with
          no pinning has a k = 0 mode with no restoring force, which is not an oscillator.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
