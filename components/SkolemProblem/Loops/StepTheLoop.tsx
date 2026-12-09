'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { formatBig } from '@/lib/skolem/bigint';
import type { PositivityCase } from '@/lib/skolem/positivity';
import { type StartVerdict, decideStart, runLoop } from '@/lib/skolem/loops';
import { toMatrix, toVector } from '@/lib/skolem/matrix';
import { INK, disc, label, useCanvas } from '../shared/canvas';
import { IntMatrixInput, IntVectorInput, radialLogBig } from '../MatrixOrbits/IntGrid';
import { LOOP_PRESETS, type LoopPreset } from './presets';

/**
 * Step the loop while (c·x > 0) x = A·x from a chosen start. From that start the loop runs forever
 * exactly when u(n) = c·Aⁿx is positive for every n: a positivity question about a recurrence of
 * order 2, which the checker of lib/skolem/positivity.ts decides.
 */

const MAX_STEPS = 80;

export function StepTheLoop() {
  const [setup, setSetup] = useState<LoopPreset>(LOOP_PRESETS[2]);
  const [shown, setShown] = useState(MAX_STEPS);
  const A = useMemo(() => toMatrix(setup.A), [setup.A]);
  const c = useMemo(() => toVector(setup.c), [setup.c]);
  const x = useMemo(() => toVector(setup.x), [setup.x]);
  const run = useMemo(() => runLoop(A, c, x, MAX_STEPS), [A, c, x]);
  const verdict = useMemo(() => decideStart(A, c, x), [A, c, x]);
  const visible = Math.min(shown, run.states.length - 1);
  const pts = useMemo(() => run.states.map(radialLogBig), [run]);
  const cZero = setup.c.every((v) => v === 0);

  const ref = useCanvas(
    (ctx, width, height) => {
      const R = Math.max(1, ...pts.slice(0, visible + 1).map((p) => Math.hypot(p[0], p[1]))) * 1.15;
      const cx = width / 2;
      const cy = height / 2;
      const s = (Math.min(width, height) / 2 - 12) / R;
      const toPx = (p: number[]) => [cx + p[0] * s, cy - p[1] * s];
      // The half-plane c·x > 0, where the loop keeps going.
      if (!cZero) {
        const [c1, c2] = setup.c;
        const nrm = Math.hypot(c1, c2);
        const ux = -c2 / nrm;
        const uy = c1 / nrm;
        const L = Math.hypot(width, height);
        ctx.fillStyle = INK.termSoft;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.moveTo(cx + ux * L, cy - uy * L);
        ctx.lineTo(cx + ux * L + (c1 / nrm) * L, cy - uy * L - (c2 / nrm) * L);
        ctx.lineTo(cx - ux * L + (c1 / nrm) * L, cy + uy * L - (c2 / nrm) * L);
        ctx.lineTo(cx - ux * L, cy + uy * L);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = INK.axis;
        ctx.beginPath();
        ctx.moveTo(cx + ux * L, cy - uy * L);
        ctx.lineTo(cx - ux * L, cy + uy * L);
        ctx.stroke();
        // Put the label in the canvas corner deepest inside the half-plane, away from the orbit.
        const right = c1 >= 0;
        const topSide = c2 >= 0;
        label(ctx, 'c·x > 0: keep looping', right ? width - 8 : 8, topSide ? 12 : height - 10, INK.term, right ? 'right' : 'left');
      }
      ctx.strokeStyle = INK.dim;
      ctx.lineWidth = 1;
      ctx.beginPath();
      pts.slice(0, visible + 1).forEach((p, i) => {
        const [px, py] = toPx(p);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      pts.slice(0, visible + 1).forEach((p, i) => {
        const [px, py] = toPx(p);
        const exit = run.exitStep === i;
        disc(ctx, px, py, exit ? 5.5 : i === 0 ? 4.5 : 3, exit ? INK.zero : i === 0 ? INK.text : INK.term);
        if (i === 0) label(ctx, 'start', px + 8, py, INK.text, 'left');
        if (exit) label(ctx, `exit after ${i} step${i === 1 ? '' : 's'}`, px + 8, py + 12, INK.zero, 'left');
      });
    },
    [pts, visible, run.exitStep, setup.c, cZero]
  );

  const g = run.guards;

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,230px)]">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label="The states of the loop in the plane, with the half-plane where the loop continues shaded" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={run.exitStep ?? `> ${MAX_STEPS}`} label="iterations before exit" tone={run.exitStep === null ? 'violet' : 'rose'} />
          <DemoStat value={verdictWord(verdict)} label="decided exactly" tone={verdict.status === 'runs-forever' ? 'emerald' : verdict.status === 'terminates' ? 'rose' : 'violet'} />
          <DemoStat value={formatBig(g[Math.min(visible, g.length - 1)], 10)} label={`c·x after ${Math.min(visible, g.length - 1)} steps`} />
          <DemoStat value={CASE_WORD[verdict.positivity.case]} label="c·Aⁿx: one dominant root, sign swings, tie or split" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Loops:</span>
          {LOOP_PRESETS.map((p) => (
            <ActionButton key={p.id} onClick={() => setSetup(p)} title={p.note}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
          <IntMatrixInput name="A" value={setup.A} onChange={(m) => setSetup({ ...setup, id: 'custom', A: m })} />
          <div className="space-y-2">
            <IntVectorInput name="c" value={setup.c} onChange={(v) => setSetup({ ...setup, id: 'custom', c: v })} />
            <IntVectorInput name="x" value={setup.x} range={999} onChange={(v) => setSetup({ ...setup, id: 'custom', x: v })} />
          </div>
        </div>
        <LabeledSlider label="steps drawn" min={0} max={Math.max(1, run.states.length - 1)} value={visible} onValueChange={setShown} />
        <pre className="overflow-x-auto rounded bg-muted/40 p-2 font-mono text-xs text-foreground/80">
          {`x = (${setup.x.join(', ')})\nwhile (${setup.c[0]}·x₁ + ${setup.c[1]}·x₂ > 0)\n  x = (${setup.A[0][0]}·x₁ + ${setup.A[0][1]}·x₂, ${setup.A[1][0]}·x₁ + ${setup.A[1][1]}·x₂)`.replace(/\+ -/g, '− ').replace(/-/g, '−')}
        </pre>
        <Legend>
          <Key colour={INK.term}>states inside the half-plane</Key>
          <Key colour={INK.zero}>the state where the guard fails</Key>
        </Legend>
        <StepCallout verdict={verdict} exitStep={run.exitStep} note={setup.id === 'custom' ? null : setup.note} cZero={cZero} />
        <DemoNote>
          Exact integer arithmetic. Distances from the origin are drawn on a log scale (direction kept, length r drawn as log₁₀(1 + r)), which leaves the half-plane
          exact. The verdict treats u(n) = c·Aⁿx as a recurrence of order 2 (Cayley–Hamilton) and asks whether it stays strictly positive, using the checker from
          the Positivity lesson.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

const CASE_WORD: Record<PositivityCase, string> = {
  zero: 'zero',
  'eventually-zero': 'ends at 0',
  degenerate: 'split',
  unsupported: 'other',
  'no-positive-dominant': 'swings',
  tie: 'tie',
  'dominant-positive': 'dominant',
};

function verdictWord(v: StartVerdict): string {
  if (v.status === 'runs-forever') return 'forever';
  if (v.status === 'terminates') return 'stops';
  return 'undecided';
}

function StepCallout({ verdict, exitStep, note, cZero }: { verdict: StartVerdict; exitStep: number | null; note: string | null; cZero: boolean }) {
  if (cZero) return <DemoCallout tone="violet">With c = 0 the guard 0 &gt; 0 is false at once, so the loop never runs. Choose a nonzero c.</DemoCallout>;
  const why = note ? ` (${note})` : '';
  if (verdict.status === 'runs-forever') {
    return (
      <DemoCallout tone="emerald">
        This start never leaves the half-plane, and that is proved, not just observed
        {verdict.positivity.case === 'dominant-positive'
          ? `: c·Aⁿx has a single dominant positive eigenvalue${why}, so it is positive from n = ${verdict.positivity.threshold} on, and every earlier value was checked.`
          : `: the positivity checker splits c·Aⁿx into subsequences and proves each positive${why}.`}
      </DemoCallout>
    );
  }
  if (verdict.status === 'terminates') {
    return (
      <DemoCallout tone="rose">
        The loop stops after {exitStep ?? verdict.step} iteration{(exitStep ?? verdict.step) === 1 ? '' : 's'}
        {exitStep === null && verdict.step === null ? ' at some point beyond those drawn: no dominant eigenvalue is positive, so c·Aⁿx must turn negative' : ''}
        {why}. Try a start closer to a direction that is preserved by A.
      </DemoCallout>
    );
  }
  return <DemoCallout tone="violet">The positivity checker could not decide this start{why}.</DemoCallout>;
}
