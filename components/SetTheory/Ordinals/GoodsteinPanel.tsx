'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { endBaseDegree2, goodsteinRun, hereditaryText, ordinalText, type GoodsteinRow } from '@/lib/set-theory/well-orders';
import { formatBig } from '@/lib/set-theory/counting';
import { INK, disc, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * Demo 3, first tab: Goodstein sequences. Write n in hereditary base 2, replace every 2 by 3,
 * subtract 1, write the answer in hereditary base 3, replace every 3 by 4, subtract 1, and so on. The
 * values climb (the chart shows their number of digits on a log scale) while the ordinal obtained by
 * writing ω for the base falls at every step, so the sequence must reach 0. The run is carried on
 * symbolically by `goodsteinRun`, so the forms and ordinals continue past the point where the values
 * are too long to write. For a form a·b² + c·b + d the end can be counted exactly (`endBaseDegree2`),
 * which gives the famous figure for G(4).
 */

const MAX_STEPS = 2000;
const WINDOW = 10;
const CHART_H = 200;

function digitsOf(row: GoodsteinRow): number | null {
  if (row.value !== null) return row.value === BigInt(0) ? 0 : row.value.toString().length;
  return row.log10 === null ? null : Math.floor(row.log10) + 1;
}

function valueText(row: GoodsteinRow): string {
  if (row.value !== null && row.value.toString().length <= 21) return formatBig(row.value);
  const d = digitsOf(row);
  return d === null ? 'too large to say' : `a ${formatBig(BigInt(d))}-digit number`;
}

/** A base given as odd·2^pow − 1: exact when small, otherwise in that form. */
function endText(odd: bigint, pow: bigint, minus: number): string {
  if (pow < BigInt(60)) return formatBig((odd << pow) - BigInt(minus));
  return `${odd === BigInt(1) ? '' : `${odd}·`}2^${pow.toString()} − ${minus}`;
}

export function GoodsteinPanel() {
  const [n, setN] = useState(4);
  const run = useMemo(() => goodsteinRun(n, MAX_STEPS), [n]);
  const last = run.rows.length - 1;
  const [shown, setShown] = useState(6);
  const s = Math.min(shown, last);
  const [running, setRunning] = useState(false);
  const [fast, setFast] = useState(false);
  const carry = useRef(0);

  useAnimationLoop((dt) => {
    carry.current += Math.min(dt, 0.1) * (fast ? 40 : 3);
    if (carry.current < 1) return;
    const add = Math.floor(carry.current);
    carry.current -= add;
    const next = Math.min(last, s + add);
    setShown(next);
    if (next >= last) setRunning(false);
  }, running);

  const choose = (k: number) => {
    setN(k);
    setShown(k <= 3 ? 0 : 6);
    setRunning(false);
  };

  const row = run.rows[s];
  const next = s < last ? run.rows[s + 1] : null;
  const end = useMemo(() => endBaseDegree2(row.form, row.base), [row]);
  const endDigits = end ? Math.floor(Math.log10(Number(end.odd)) + Number(end.pow) * Math.log10(2)) + 1 : 0;

  const ref = useCanvas(
    (ctx, width) => {
      const rows = run.rows.slice(0, s + 1);
      const ds = rows.map(digitsOf);
      const known = ds.filter((d): d is number => d !== null && d > 0);
      const yMax = Math.max(1, Math.ceil(Math.log10(Math.max(10, ...known)) + 0.15));
      const xMax = Math.max(10, s);
      const plot = makePlot(width, CHART_H, [0, xMax], [0, yMax], { left: 46, right: 16, top: 22, bottom: 34 });
      // Axes by hand so the tick labels can use real superscripts.
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let k = 0; k <= yMax; k++) {
        const y = plot.y(k);
        ctx.beginPath();
        ctx.moveTo(plot.left, y);
        ctx.lineTo(plot.left + plot.width, y);
        ctx.stroke();
        label(ctx, k === 0 ? '1' : k === 1 ? '10' : `10^${k}`, plot.left - 6, y, INK.dim, 'right');
      }
      // About six step labels, at 1, 2 or 5 times a power of ten.
      const raw = xMax / 6;
      const mag = Math.pow(10, Math.floor(Math.log10(raw)));
      const xStep = Math.max(1, ([1, 2, 5, 10].find((m) => m * mag >= raw) ?? 10) * mag);
      for (let x = 0; x <= xMax; x += xStep) {
        label(ctx, String(x), plot.x(x), plot.top + plot.height + 14, INK.dim, 'center');
      }
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(plot.left, plot.top, plot.width, plot.height);
      label(ctx, 'digits in the value (log scale)', plot.left + 4, 12, INK.muted, 'left');
      label(ctx, 'step', plot.left + plot.width, plot.top + plot.height + 28, INK.muted, 'right');

      ctx.strokeStyle = INK.b;
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      ds.forEach((d, i) => {
        if (d === null || d === 0) {
          started = false;
          return;
        }
        const x = plot.x(i);
        const y = plot.y(Math.log10(d));
        if (!started) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        started = true;
      });
      ctx.stroke();
      // Values too large even to count digits: marks along the top.
      ds.forEach((d, i) => {
        if (d === null) disc(ctx, plot.x(i), plot.top + 4, 2.5, INK.bad);
      });
      const d = ds[s];
      if (d === 0) {
        disc(ctx, plot.x(s), plot.y(0), 6, INK.good);
        label(ctx, 'reached 0', plot.x(s), plot.y(0) - 14, INK.good, 'center');
      } else if (d !== null) disc(ctx, plot.x(s), plot.y(Math.log10(d)), 5, INK.result);
      else label(ctx, 'too large to plot', plot.x(s), plot.top + 18, INK.bad, 'center');
    },
    [run, s],
  );

  const from = Math.max(0, s - WINDOW + 1);
  const visible = run.rows.slice(from, s + 1);

  let status: string;
  if (row.value === BigInt(0)) status = `Reached 0 at step ${s}, when the base was ${row.base}. The ordinal column fell at every step until it reached 0 too.`;
  else if (end)
    status = `From here the value has the form a·b^2 + c·b + d, and the remaining steps can be counted exactly: the sequence first reaches 0 when the base is ${endText(end.odd, end.pow, 1)}, after ${endText(end.odd, end.pow, 3)} steps in all${
      end.pow >= BigInt(60) ? ` (a number with about ${formatBig(BigInt(endDigits))} digits)` : ''
    }. Each step only subtracts 1, so the base grows by 1 each time.`;
  else if (run.stalled && s === last)
    status = 'The hereditary form now has more than 400 terms, too long to list here. The values keep growing, but the ordinal keeps falling, so the sequence still reaches 0.';
  else if (s === last) status = `${MAX_STEPS} steps in and nowhere near 0: the values are still growing. But the ordinal has fallen at every step, so Goodstein’s theorem says 0 is coming.`;
  else status = 'The values climb, but the ordinal (write ω for the base) is smaller at every step. Ordinals cannot fall for ever, so the sequence must reach 0.';

  return (
    <>
      <div className="space-y-2 border-b p-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Starting values">
          <span className="text-xs text-muted-foreground">Start at</span>
          {[3, 4, 5, 16].map((k) => (
            <ActionButton key={k} onClick={() => choose(k)} primary={n === k}>
              {k}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider label="Starting value n" value={n} min={1} max={20} onValueChange={choose} />
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="block w-full"
          style={{ height: CHART_H }}
          role="img"
          aria-label={`The number of digits in the Goodstein sequence of ${n}, step by step, up to step ${s}: ${valueText(row)}.`}
        />
      </div>
      <div className="max-w-full overflow-x-auto border-t">
        <table className="w-full min-w-[34rem] text-left text-xs">
          <thead className="text-muted-foreground">
            <tr>
              <th className="px-2 py-1 font-normal">step</th>
              <th className="px-2 py-1 font-normal">base b</th>
              <th className="px-2 py-1 font-normal">in hereditary base b</th>
              <th className="px-2 py-1 font-normal">value</th>
              <th className="px-2 py-1 font-normal">ordinal (ω for b)</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {visible.map((r) => (
              <tr key={r.step} style={{ background: r.step === s ? INK.resultSoft : undefined }}>
                <td className="px-2 py-1">{r.step}</td>
                <td className="px-2 py-1">{r.base.toString()}</td>
                <td className="px-2 py-1">
                  <MathText>{hereditaryText(r.form, r.base, 4)}</MathText>
                </td>
                <td className="px-2 py-1" style={{ color: INK.b }}>
                  {valueText(r)}
                </td>
                <td className="px-2 py-1" style={{ color: INK.ordinal }}>
                  <MathText>{ordinalText(r.ordinal, 3)}</MathText>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && s >= last) setShown(0);
            setRunning((r) => !r);
          }}
          onStep={() => setShown(Math.min(last, s + 1))}
          onReset={() => {
            setRunning(false);
            setShown(0);
          }}
        >
          <ToggleButton pressed={fast} onPressedChange={setFast}>
            Faster
          </ToggleButton>
        </SimButtons>
        {next && (
          <DemoCallout>
            <span className="block">
              Step {s} → {s + 1}: in base {row.base.toString()} the value is <MathText>{hereditaryText(row.form, row.base, 4)}</MathText>.
            </span>
            <span className="block">
              Write every {row.base.toString()} as {(row.base + BigInt(1)).toString()}: <MathText>{hereditaryText(row.form, row.base + BigInt(1), 4)}</MathText>
              {next.value !== null && next.value.toString().length <= 21 ? ` = ${formatBig(next.value + BigInt(1))}` : ''}.
            </span>
            <span className="block">
              Subtract 1: {valueText(next)}, which is <MathText>{hereditaryText(next.form, next.base, 4)}</MathText>. Its ordinal{' '}
              <MathText>{ordinalText(next.ordinal, 3)}</MathText> is smaller than <MathText>{ordinalText(row.ordinal, 3)}</MathText>.
            </span>
          </DemoCallout>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(s)} label="step" />
          <DemoStat value={row.base.toString()} label="base" />
          <DemoStat value={valueText(row)} label="value" />
          <DemoStat value={<MathText>{ordinalText(row.ordinal, 2)}</MathText>} label="its ordinal" />
        </div>
        <DemoCallout tone={row.value === BigInt(0) ? 'emerald' : undefined}>{status}</DemoCallout>
        <Legend>
          <Key colour={INK.b}>the value (its number of digits)</Key>
          <Key colour={INK.ordinal}>the ordinal, falling</Key>
          <Key colour={INK.bad}>too large even to count the digits</Key>
        </Legend>
        <DemoNote>
          Step 0 is n in base 2, and step s is in base s + 2. Hereditary base means the exponents are written in base b too, all the way down, so that every b
          can be replaced. Long sums are cut short with “…”. The run here stops after {MAX_STEPS} steps.
        </DemoNote>
      </DemoControls>
    </>
  );
}
