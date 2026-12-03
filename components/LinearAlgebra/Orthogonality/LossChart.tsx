'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fmt } from '@/lib/linear-algebra/dense';
import {
  classicalGramSchmidt,
  formatSci,
  hilbertExperiment,
  lauchli,
  lauchliExperiment,
  worstAngle,
  type LossRow,
} from '@/lib/linear-algebra/orthogonality';
import { hilbert } from '@/lib/linear-algebra/systems';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * ‖QᵀQ − I‖ on a log scale for classical Gram–Schmidt (red), modified Gram–Schmidt (amber) and
 * Householder QR (emerald), as the test matrix gets more ill-conditioned: Hilbert matrices of size
 * n = 2 … 12, or the 4 × 3 Läuchli matrix with ε = 10⁻ᵏ. The dashed line is u·κ(A), the size of loss
 * that modified Gram–Schmidt is known to stay within (up to a modest constant).
 */

type Family = 'hilbert' | 'lauchli';

const U = 2 ** -52;
const Y_MIN = -17;
const Y_MAX = 1;
const FLOOR = 10 ** Y_MIN;
const LAUCHLI_K = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8];
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const power = (e: number) => (e === 0 ? '1' : `10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).replace(/\d/g, (d) => SUP[Number(d)])}`);

const SERIES = [
  { key: 'classical', name: 'classical Gram–Schmidt', colour: INK.error },
  { key: 'modified', name: 'modified Gram–Schmidt', colour: INK.e2 },
  { key: 'householder', name: 'Householder', colour: INK.projection },
] as const;
type SeriesKey = (typeof SERIES)[number]['key'];

const lg = (x: number) => Math.log10(Math.max(FLOOR, x));

function Chart({ rows, family, index, show, reference }: { rows: LossRow[]; family: Family; index: number; show: Record<SeriesKey, boolean>; reference: boolean }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const xs = rows.map((r) => r.x);
      const plot = makePlot(width, height, [xs[0], xs[xs.length - 1]], [Y_MIN, Y_MAX], { left: 50, right: 14, top: 14, bottom: 40 });
      const xTicks = family === 'hilbert' ? [2, 4, 6, 8, 10, 12] : [1, 2, 3, 4, 5, 6, 7, 8];
      drawAxes(ctx, plot, xTicks, [-16, -12, -8, -4, 0], {
        xLabel: family === 'hilbert' ? 'n, the size of the Hilbert matrix' : 'ε in the Läuchli matrix',
        fmtX: family === 'hilbert' ? (v) => String(v) : (v) => power(-v),
        fmtY: power,
      });
      // The rounding level and the u·κ guide.
      drawCurve(ctx, plot, [[xs[0], Math.log10(U)], [xs[xs.length - 1], Math.log10(U)]], 'rgba(148, 163, 184, 0.35)', 1, [2, 4]);
      if (reference) drawCurve(ctx, plot, rows.map((r) => [r.x, Math.log10(U * r.condition)]), 'rgba(203, 213, 225, 0.7)', 1.5, [6, 5]);
      for (const s of SERIES) {
        if (!show[s.key]) continue;
        drawCurve(ctx, plot, rows.map((r) => [r.x, lg(r[s.key])]), s.colour, 2.5);
        for (const r of rows) disc(ctx, plot.x(r.x), plot.y(lg(r[s.key])), 2.5, s.colour);
      }
      // The chosen matrix.
      const sel = rows[index];
      const x = plot.x(sel.x);
      ctx.save();
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.7)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x, plot.top);
      ctx.lineTo(x, plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      for (const s of SERIES) if (show[s.key]) disc(ctx, x, plot.y(lg(sel[s.key])), 5, s.colour);
      label(ctx, 'rounding level', plot.left + 6, plot.y(Math.log10(U)) - 9, INK.muted);
      if (reference) {
        const last = rows[rows.length - 1];
        const yRef = Math.min(Y_MAX - 0.6, Math.log10(U * last.condition));
        label(ctx, 'u·κ(A)', plot.left + plot.width - 6, plot.y(yRef) + 12, INK.data, 'right');
      }
    },
    [rows, family, index, show, reference],
  );
  return (
    <canvas
      ref={ref}
      className="h-[340px] w-full bg-[#0a0a1a]"
      aria-label="Loss of orthogonality on a logarithmic scale for classical Gram–Schmidt, modified Gram–Schmidt and Householder, as the matrix becomes more ill-conditioned"
    />
  );
}

export function LossChart() {
  const [family, setFamily] = useState<Family>('hilbert');
  const [hIndex, setHIndex] = useState(6); // n = 8
  const [lIndex, setLIndex] = useState(12); // ε = 10⁻⁷
  const [show, setShow] = useState<Record<SeriesKey, boolean>>({ classical: true, modified: true, householder: true });
  const [reference, setReference] = useState(true);

  const hilbertRows = useMemo(() => hilbertExperiment(12), []);
  const lauchliRows = useMemo(() => lauchliExperiment(LAUCHLI_K), []);
  const rows = family === 'hilbert' ? hilbertRows : lauchliRows;
  const index = family === 'hilbert' ? hIndex : lIndex;
  const sel = rows[index];

  // How far from perpendicular classical Gram–Schmidt's worst pair of columns is, for the chosen matrix.
  const worst = useMemo(() => {
    const a = family === 'hilbert' ? hilbert(sel.x) : lauchli(10 ** -sel.x);
    return worstAngle(classicalGramSchmidt(a).Q);
  }, [family, sel]);

  const name = family === 'hilbert' ? `the ${sel.x} × ${sel.x} Hilbert matrix` : `the Läuchli matrix with ε = ${formatSci(10 ** -sel.x)}`;
  let story: string;
  if (sel.classical > 0.1)
    story = `On ${name}, classical Gram–Schmidt has fallen apart: two of its supposedly perpendicular columns meet at ${fmt(worst?.degrees ?? 90, 1)}°. Modified Gram–Schmidt is off by ${formatSci(sel.modified)}, and Householder stays at the rounding level.`;
  else if (sel.classical > 1e-10)
    story = `On ${name}, classical Gram–Schmidt is already ${formatSci(sel.classical)} away from orthonormal, while Householder stays at the rounding level. Push the slider further.`;
  else story = `On ${name}, all three methods give columns that are orthonormal to near the rounding level. Push the slider towards harder matrices.`;

  return (
    <>
      <Chart rows={rows} family={family} index={index} show={show} reference={reference} />
      <DemoControls>
        <OptionGroup
          aria-label="Choose the family of test matrices"
          options={[
            { value: 'hilbert', label: 'Hilbert matrices' },
            { value: 'lauchli', label: 'Läuchli matrix' },
          ]}
          value={family}
          onValueChange={setFamily}
        />
        {family === 'hilbert' ? (
          <LabeledSlider label="Size n" value={sel.x} min={2} max={12} step={1} displayValue={`${sel.x} × ${sel.x}`} onValueChange={(v) => setHIndex(Math.round(v) - 2)} />
        ) : (
          <LabeledSlider
            label="ε (smaller is harder)"
            value={index}
            min={0}
            max={LAUCHLI_K.length - 1}
            step={1}
            displayValue={formatSci(10 ** -sel.x)}
            onValueChange={(v) => setLIndex(Math.round(v))}
          />
        )}
        <div className="flex flex-wrap gap-2">
          {SERIES.map((s) => (
            <ToggleButton key={s.key} pressed={show[s.key]} onPressedChange={(p) => setShow((old) => ({ ...old, [s.key]: p }))}>
              <span style={{ color: s.colour }}>{s.name}</span>
            </ToggleButton>
          ))}
          <ToggleButton pressed={reference} onPressedChange={setReference}>
            u·κ(A) guide
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="condition number κ(A)" value={formatSci(sel.condition)} />
          <DemoStat label="classical: ‖QᵀQ − I‖" value={formatSci(sel.classical)} alarming={sel.classical > 1e-6} />
          <DemoStat label="modified: ‖QᵀQ − I‖" value={formatSci(sel.modified)} />
          <DemoStat label="Householder: ‖QᵀQ − I‖" value={formatSci(sel.householder)} />
        </div>
        <DemoCallout tone={sel.classical > 0.1 ? 'rose' : undefined}>{story}</DemoCallout>
        <Legend>
          {SERIES.map((s) => (
            <Key key={s.key} colour={s.colour}>
              {s.name}
            </Key>
          ))}
          <Key colour={INK.data}>u·κ(A), dashed</Key>
        </Legend>
        <DemoNote>
          Each point is computed in your browser: the matrix is orthonormalised three ways and ‖QᵀQ − I‖ measured. 0 would be perfect; about 10⁻¹⁶ is the best double
          precision can do (u = 2⁻⁵² ≈ 2.2 × 10⁻¹⁶). Hilbert entries are 1/(i + j − 1); the Läuchli matrix is a row of 1s above ε times the identity.
        </DemoNote>
      </DemoControls>
    </>
  );
}
