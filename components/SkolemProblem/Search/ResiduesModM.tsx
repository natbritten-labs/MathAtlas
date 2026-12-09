'use client';

import React, { useMemo, useState } from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { isZeroSequence, makeRecurrence } from '@/lib/skolem/recurrence';
import { obstructingModulus, residueCycle } from '@/lib/skolem/residues';
import { INK, useCanvas } from '../shared/canvas';
import { RecurrenceEditor, specOf, type RecurrenceSpec } from '../shared/RecurrenceEditor';

/**
 * The residues of a recurrence modulo m repeat. If 0 is not among them, no term can be zero: a proof
 * that needs only a finite computation. The cycle is drawn as a row of cells, the pre-period first.
 */

const PRESETS = ['lucas', 'fibonacci', 'berstel', 'tribonacci', 'order-five-wall'];
const MAX_CELLS = 360;

export function ResiduesModM() {
  const [spec, setSpec] = useState<RecurrenceSpec>(specOf('lucas'));
  const [m, setM] = useState(4);
  const [scan, setScan] = useState<{ m: number | null; limit: number } | null>(null);
  const rec = useMemo(() => makeRecurrence(spec.coeffs, spec.init), [spec]);
  const cycle = useMemo(() => residueCycle(rec, m), [rec, m]);
  const allZero = isZeroSequence(rec);

  const ref = useCanvas(
    (ctx, width, height) => {
      if (!cycle) return;
      const cells = Math.min(MAX_CELLS, cycle.residues.length);
      const cols = Math.max(1, Math.min(cells, Math.floor(width / 16)));
      const size = Math.min(34, (width - 8) / cols, (height - 8) / Math.ceil(cells / cols));
      const rows = Math.ceil(cells / cols);
      const top = Math.max(6, (height - rows * size) / 2);
      for (let i = 0; i < cells; i++) {
        const x = (width - cols * size) / 2 + (i % cols) * size;
        const y = top + Math.floor(i / cols) * size;
        const r = cycle.residues[i];
        const pre = i < cycle.preperiod;
        ctx.fillStyle = r === 0 ? INK.zero : pre ? 'rgba(148, 163, 184, 0.35)' : `rgba(251, 191, 36, ${0.25 + 0.6 * (r / Math.max(1, m - 1))})`;
        ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
        if (size >= 18) {
          ctx.fillStyle = r === 0 || pre ? INK.text : INK.background;
          ctx.font = '10px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(r), x + size / 2, y + size / 2);
        }
      }
    },
    [cycle, m]
  );

  const runScan = () => {
    const found = obstructingModulus(rec, 200);
    setScan({ m: found ? found.m : null, limit: 200 });
    if (found) setM(found.m);
  };

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
        <canvas ref={ref} className="h-[170px] w-full rounded" role="img" aria-label={`The residues of the sequence modulo ${m} over one full cycle, zeros in rose`} />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={cycle ? cycle.period : '–'} label={`period mod ${m}`} />
          <DemoStat value={cycle ? cycle.preperiod : '–'} label="terms before the cycle starts" />
          <DemoStat value={cycle ? cycle.zeroIndices.length : '–'} label="zeros mod m in one cycle" tone="rose" />
          <DemoStat value={cycle && cycle.zeroIndices.length === 0 && !allZero ? 'none' : 'possible'} label="zeros of u(n) allowed" tone={cycle && cycle.zeroIndices.length === 0 ? 'emerald' : undefined} />
        </div>
      </div>
      <DemoControls>
        <RecurrenceEditor
          value={spec}
          onChange={(s) => {
            setSpec(s);
            setScan(null);
          }}
          presets={PRESETS}
        />
        <LabeledSlider label="modulus m" min={2} max={60} step={1} value={m} onValueChange={setM} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={runScan}>Find a modulus with no zero residue</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.term}>u(n) mod m, brighter for larger residues</Key>
          <Key colour={INK.muted}>before the cycle starts</Key>
          <Key colour={INK.zero}>u(n) ≡ 0 (mod m)</Key>
        </Legend>
        <ResidueCallout m={m} cycle={cycle} allZero={allZero} scan={scan} />
        <DemoNote>
          The state (k consecutive residues) can take at most mᵏ values, so the residues repeat; the cycle is found by remembering every state seen. Showing up to{' '}
          {MAX_CELLS} cells.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ResidueCallout({
  m,
  cycle,
  allZero,
  scan,
}: {
  m: number;
  cycle: ReturnType<typeof residueCycle>;
  allZero: boolean;
  scan: { m: number | null; limit: number } | null;
}) {
  if (allZero) return <DemoCallout tone="violet">Every starting value is zero, so every term is zero.</DemoCallout>;
  if (!cycle) return <DemoCallout>The cycle modulo {m} is too long to find here.</DemoCallout>;
  if (scan && scan.m === null) {
    return (
      <DemoCallout tone="violet">
        No modulus up to {scan.limit} works. Either the sequence has a zero (every modulus then sees it) or the obstruction needs a larger modulus. Skolem
        conjectured in 1937 that for a simple sequence (no repeated roots) with no zeros at any integer n, negative ones included, some modulus always works; see{' '}
        <ModuleLink href="/skolem-problem/skolem-meets-schanuel">
          Skolem Meets Schanuel
        </ModuleLink>
        .
      </DemoCallout>
    );
  }
  if (cycle.zeroIndices.length === 0) {
    return (
      <DemoCallout tone="emerald">
        Modulo {m} the residues cycle with period {cycle.period} and 0 never appears. So u(n) is never divisible by {m}, and in particular never zero: a complete
        proof, from a finite computation.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      Modulo {m}, u(n) ≡ 0 at n = {cycle.zeroIndices.slice(0, 8).join(', ')}
      {cycle.zeroIndices.length > 8 ? ', …' : ''} in each cycle{cycle.preperiod ? ' (counting the terms before it)' : ''}. That allows a zero but does not prove one:
      a zero is divisible by every m, but a multiple of {m} need not be zero. Try other moduli, or let the button search.
    </DemoCallout>
  );
}
