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
import { makeRng } from '@/lib/qft/numerics';
import {
  FLOW_CHECKS,
  FLOW_START,
  countBelow,
  deform,
  flowFromCounts,
  flowSlice,
  hermitianWilsonDirac,
  integerCharge,
  maxPlaquetteAngle,
  roughDeformation,
  smoothDeformation,
  tridiagonaliseSteps,
  uniformFlux,
  type FlowSlice,
  type GaugeField,
  type SpectralFlow,
  type Tridiagonal,
} from '@/lib/qft/topology';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, verticalMarker } from '../Vacuum/plot';
import { PanelHeading } from './PanelHeading';

/**
 * The index theorem on a small torus. For gauge fields of chosen winding
 * number, the eigenvalues of the Hermitian Wilson–Dirac operator
 * H(m) = γ5 (D_W − m) are followed as m rises; the net number that cross zero
 * is compared with the topological charge read from the plaquettes.
 */

const SIZES = [6, 8, 10].map((value) => ({ value, label: `${value} × ${value}` }));
const CHARGES = [-2, -1, 0, 1, 2];
const CHARGE_OPTIONS = CHARGES.map((value) => ({ value, label: value === 0 ? '0' : value > 0 ? `+${value}` : `−${-value}` }));
const M_MIN = FLOW_START;
const M_MAX = 2.6;
const SLICES = 61;
const WINDOW = 7;

function signed(n: number): string {
  return n === 0 ? '0' : n > 0 ? `+${n}` : `−${Math.abs(n)}`;
}

interface Row {
  built: number;
  field: GaugeField;
  charge: number;
  largest: number;
  /** Negative-eigenvalue counts at FLOW_START and at each of FLOW_CHECKS, as they arrive. */
  negatives: number[];
  flow: SpectralFlow | null;
}

interface Task {
  field: GaugeField;
  m: number;
  done: (t: Tridiagonal) => void;
}

interface Job {
  rows: Row[];
  slices: FlowSlice[];
  tasks: Task[];
  next: number;
  current: Generator<number, Tridiagonal, void> | null;
}

function createJob(L: number, selected: number, smooth: number, rough: number, seed: number): Job {
  const smoothNoise = smoothDeformation(L, makeRng(seed));
  const roughNoise = roughDeformation(L, makeRng(seed + 500));
  const rows: Row[] = CHARGES.map((built) => {
    const field = deform(deform(uniformFlux(L, built), smoothNoise, smooth), roughNoise, rough);
    return { built, field, charge: integerCharge(field), largest: maxPlaquetteAngle(field), negatives: [], flow: null };
  });
  const job: Job = { rows, slices: [], tasks: [], next: 0, current: null };
  const chosen = rows.find((row) => row.built === selected) ?? rows[2];
  // The table first (it is cheap), then the eigenvalue lines of the chosen field.
  for (const row of rows) {
    for (const m of [FLOW_START, ...FLOW_CHECKS]) {
      job.tasks.push({
        field: row.field,
        m,
        done: (t) => {
          row.negatives.push(countBelow(t, 0));
          if (row.negatives.length === FLOW_CHECKS.length + 1) row.flow = flowFromCounts(row.negatives[0], row.negatives.slice(1));
        },
      });
    }
  }
  for (let i = 0; i < SLICES; i++) {
    const m = M_MIN + ((M_MAX - M_MIN) * i) / (SLICES - 1);
    job.tasks.push({ field: chosen.field, m, done: (t) => job.slices.push(flowSlice(t, m, WINDOW)) });
  }
  return job;
}

export function SpectralFlowPanel() {
  const [L, setL] = useState(8);
  const [selected, setSelected] = useState(1);
  const [smooth, setSmooth] = useState(0.3);
  const [rough, setRough] = useState(0);
  const [seed, setSeed] = useState(4);
  const [tick, setTick] = useState(0);

  const job = useMemo(() => createJob(L, selected, smooth, rough, seed), [L, selected, smooth, rough, seed]);
  const total = job.tasks.length;
  const running = job.next < total;

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      while (job.next < job.tasks.length && performance.now() - start < budgetMs) {
        const task = job.tasks[job.next];
        if (!job.current) job.current = tridiagonaliseSteps(hermitianWilsonDirac(task.field, task.m));
        let step = job.current.next();
        while (!step.done && performance.now() - start < budgetMs) step = job.current.next();
        if (step.done) {
          task.done(step.value);
          job.current = null;
          job.next++;
        }
      }
      setTick((t) => t + 1);
    },
    running,
    { budgetMs: 8 },
  );

  const row = job.rows.find((r) => r.built === selected) ?? job.rows[2];
  const size = 2 * L * L;

  const flowRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [M_MIN, M_MAX], [-0.9, 0.9], { left: 48, right: 12, top: 26, bottom: 38 });
      // The window in which the count is read.
      ctx.fillStyle = INK.exactSoft;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(plot.x(FLOW_CHECKS[0]), plot.top, plot.x(FLOW_CHECKS[FLOW_CHECKS.length - 1]) - plot.x(FLOW_CHECKS[0]), plot.height);
      ctx.globalAlpha = 1;
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2, 2.5], [-0.8, -0.4, 0, 0.4, 0.8], {
        xLabel: 'mass parameter m',
        yLabel: 'eigenvalues of H(m)',
        fmtY: (v) => fixed(v, 1),
      });
      drawCurve(ctx, plot, [[M_MIN, 0], [M_MAX, 0]], INK.axis, 1.25);
      verticalMarker(ctx, plot, 0, INK.muted);
      verticalMarker(ctx, plot, 2, INK.uv);
      const slices = job.slices;
      for (let line = 0; line < 2 * WINDOW; line++) {
        const pts = slices.map((s) => [s.m, s.central[line]] as [number, number]);
        // A line that starts below zero and is above it in the window (or the reverse) has crossed.
        const startsNegative = line < WINDOW;
        const inWindow = slices.find((s) => s.m >= FLOW_CHECKS[1]);
        const crossed = inWindow ? inWindow.central[line] > 0 === startsNegative : false;
        drawCurve(ctx, plot, pts, crossed ? INK.accent : startsNegative ? INK.negative : INK.positive, crossed ? 2.25 : 1.1);
      }
      label(ctx, 'count read here', plot.x(FLOW_CHECKS[1]), plot.top + 10, INK.exact, 'center');
      label(ctx, 'doublers cross near m = 2', plot.x(2) + 4, plot.top + plot.height - 10, INK.uv);
      label(ctx, `the ${2 * WINDOW} eigenvalues nearest the middle of the spectrum`, plot.left + 2, plot.top - 13, INK.dim);
    },
    [job, tick, L],
  );

  const flowText = row.flow ? (row.flow.ambiguous ? row.flow.counts.map(signed).join(', ') : signed(row.flow.counts[0])) : '…';
  const agrees = row.flow && !row.flow.ambiguous && row.flow.counts[0] === row.charge;

  return (
    <DemoFrame>
      <PanelHeading step="2" title="The index theorem: levels that cross count the winding">
        Choose a winding number and compare the violet lines that cross zero with Q. Then raise the rough noise until
        the two ways of counting stop agreeing.
      </PanelHeading>
      <div className="grid lg:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas
          ref={flowRef}
          className="h-[300px] w-full sm:h-[360px]"
          role="img"
          aria-label={`Eigenvalues of the Hermitian Wilson–Dirac operator against the mass parameter on a ${L} by ${L} torus with topological charge ${row.charge}. Net eigenvalues crossing zero: ${flowText}.`}
        />
        <div className="overflow-x-auto p-3">
          <table className="w-full min-w-[300px] text-left text-xs text-slate-200">
            <thead className="text-[10px] uppercase tracking-wide text-slate-400">
              <tr>
                <th className="py-1 pr-2 font-medium">Built with</th>
                <th className="py-1 pr-2 font-medium">Q from plaquettes</th>
                <th className="py-1 pr-2 font-medium">Levels crossing zero</th>
                <th className="py-1 font-medium">Verdict</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {job.rows.map((r) => {
                const ok = r.flow && !r.flow.ambiguous && r.flow.counts[0] === r.charge;
                return (
                  <tr
                    key={r.built}
                    className={`cursor-pointer border-t border-slate-700/60 ${r.built === selected ? 'bg-violet-500/15' : ''}`}
                    onClick={() => setSelected(r.built)}
                  >
                    <td className="py-1.5 pr-2">n = {signed(r.built)}</td>
                    <td className="py-1.5 pr-2">{signed(r.charge)}</td>
                    <td className="py-1.5 pr-2">
                      {r.flow ? (r.flow.ambiguous ? r.flow.counts.map(signed).join(', ') : signed(r.flow.counts[0])) : '…'}
                    </td>
                    <td className={`py-1.5 font-sans ${!r.flow ? 'text-slate-400' : ok ? 'text-emerald-400' : r.flow.ambiguous ? 'text-amber-400' : 'text-rose-400'}`}>
                      {!r.flow ? 'computing' : ok ? 'equal' : r.flow.ambiguous ? 'ambiguous' : 'differ'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] leading-snug text-slate-400">
            The same noise is added to all five fields. An ambiguous row lists the count read at m ={' '}
            {FLOW_CHECKS.map((m) => m.toFixed(1)).join(', ')}: on a rough field the answer depends on where the flow is
            stopped.
          </p>
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={CHARGE_OPTIONS} value={selected} onValueChange={setSelected} aria-label="Uniform flux of the field shown" />
          <OptionGroup options={SIZES} value={L} onValueChange={setL} aria-label="Lattice size" />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New noise</ActionButton>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Smooth noise (largest change of a plaquette angle)"
            value={smooth}
            displayValue={`${smooth.toFixed(2)} rad`}
            min={0}
            max={0.6}
            step={0.02}
            onValueChange={setSmooth}
          />
          <LabeledSlider
            label="Rough noise (independent change of each link, up to)"
            value={rough}
            displayValue={`± ${rough.toFixed(2)} rad`}
            min={0}
            max={1.6}
            step={0.02}
            tone="rose"
            onValueChange={setRough}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`Q = ${signed(row.charge)}`} label="topological charge, from the plaquette angles" tone="emerald" />
          <DemoStat
            value={flowText}
            label="net eigenvalues of H(m) crossing zero, from counts of negative eigenvalues"
            tone={!row.flow || agrees ? undefined : row.flow.ambiguous ? 'amber' : 'rose'}
          />
          <DemoStat value={`${fixed(row.largest / Math.PI, 2)} π`} label="largest plaquette angle of this field" alarming={row.largest > 0.85 * Math.PI} />
          <DemoStat
            value={running ? `${job.next} / ${total}` : `${total}`}
            label={`eigen-solves of a ${size} × ${size} Hermitian matrix${running ? ' (running)' : ''}`}
          />
        </div>

        <DemoCallout tone={!row.flow || agrees ? 'violet' : row.flow.ambiguous ? 'amber' : 'rose'}>
          {!row.flow ? (
            <>Computing the spectrum…</>
          ) : agrees ? (
            <>
              The gauge field has Q = {signed(row.charge)}, a number read from plaquette angles with no fermion in
              sight. The Dirac operator has {row.charge === 0 ? 'no' : Math.abs(row.charge)} net{' '}
              {Math.abs(row.charge) === 1 ? 'level' : 'levels'} crossing zero
              {row.charge === 0 ? '' : row.charge > 0 ? ', upwards' : ', downwards'}, a number read from eigenvalues with
              no plaquette in sight. They agree: the index theorem, on a lattice small enough to diagonalise. Near m = 2
              the two doublers cross the other way.
            </>
          ) : row.flow.ambiguous ? (
            <>
              This field is too rough for a clean answer. Levels are still crossing zero inside the window, so the count
              is {row.flow.counts.map(signed).join(', ')} depending on where it is read, and the plaquettes say Q ={' '}
              {signed(row.charge)}. Neither definition is wrong; the lattice field simply has no unambiguous topology.
              Lower the rough noise and the two settle on the same integer.
            </>
          ) : (
            <>
              The two counts disagree: the plaquettes give Q = {signed(row.charge)} and the eigenvalues give{' '}
              {signed(row.flow.counts[0])}. The rough noise has pushed a plaquette through ±π, or moved a crossing out of
              the window. Different definitions of lattice topological charge agree only on smooth fields.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Two Euclidean dimensions, lattice units, gauge group U(1). D<sub>W</sub> is the Wilson–Dirac operator with r =
          1, γ<sub>5</sub> = σ<sub>z</sub>, and H(m) = γ<sub>5</sub>(D<sub>W</sub> − m) is Hermitian. Sign convention:
          the count is the number of eigenvalues crossing zero upwards minus the number crossing downwards as m rises
          from {fixed(FLOW_START, 1)} to the shaded window; it is computed exactly, as the fall in the number of
          negative eigenvalues, and with these conventions it equals +Q. Violet lines are levels that have crossed; sky
          blue ones began negative and amber ones positive. Each matrix is reduced to tridiagonal form by Householder
          reflections and its eigenvalues found by bisection, a few milliseconds at a time; lattices are capped at 10 ×
          10. Click a row of the table to see that field’s flow.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
