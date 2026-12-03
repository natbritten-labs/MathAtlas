'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type RecordKind, RECORDS, SECURITY_LEVELS, budgetLog2, log10YearsFor } from '@/lib/crypto/status';
import { scientific } from '@/lib/crypto/factoring';
import { INK, disc, drawAxes, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Dark, KIND_COLOUR, SMALL, Source } from './shared';

/**
 * The largest public cryptanalytic computations as bits of work (log₂ of the operations), by year,
 * with today's security levels as bands far above them and a budget line the reader sets: so many
 * cores for so many years. Tap a point for what was done and how its figure was obtained.
 */

const X0 = 2007;
const X1 = 2027;
const Y0 = 40;
const Y1 = 270;
const MARGIN = { left: 46, right: 14, top: 14, bottom: 36 };
const KINDS: RecordKind[] = ['factoring', 'finite-field log', 'curve log', 'hash collision'];
const GHZ = 3;

/** Small horizontal offsets so records in the same year do not sit on top of each other. */
const NUDGE: Record<string, number> = { rsa240: -0.25, dlp240: 0.25, shattered: 0, shambles: 0 };

export function RecordsPanel() {
  const [selected, setSelected] = useState('rsa250');
  const [kind, setKind] = useState<RecordKind | 'all'>('all');
  const [logCores, setLogCores] = useState(6);
  const [years, setYears] = useState(10);

  const cores = 10 ** logCores;
  const budget = budgetLog2(cores, years, GHZ);
  const shown = RECORDS.filter((r) => kind === 'all' || r.kind === kind);
  const plotFor = (w: number, h: number) => makePlot(w, h, [X0, X1], [Y0, Y1], MARGIN);

  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      drawAxes(ctx, plot, [2010, 2015, 2020, 2025], [64, 128, 192, 256], { xLabel: 'year', yLabel: 'bits of work', fmtY: (v) => `2^${v}` });
      // Security levels as bands.
      for (const l of SECURITY_LEVELS) {
        const y = plot.y(l.bits);
        ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
        ctx.fillRect(plot.left, y, plot.width, plot.y(l.bits - 8) - y);
        ctx.strokeStyle = INK.public;
        ctx.beginPath();
        ctx.moveTo(plot.left, y);
        ctx.lineTo(plot.left + plot.width, y);
        ctx.stroke();
        label(ctx, `${l.bits}-bit: ${w < 480 ? l.examples.split(',')[0].split(':')[0] : l.examples}`, plot.left + 6, y - 8, INK.public, 'left', SMALL);
      }
      // The reader's budget.
      if (budget !== null && budget >= Y0 && budget <= Y1) {
        const y = plot.y(budget);
        ctx.strokeStyle = INK.handle;
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(plot.left, y);
        ctx.lineTo(plot.left + plot.width, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 1;
        label(ctx, 'your budget', plot.left + plot.width - 4, y + 9, INK.handle, 'right', SMALL);
      }
      for (const r of shown) {
        const x = plot.x(r.year + (NUDGE[r.id] ?? 0));
        const y = plot.y(r.workLog2);
        const isSel = r.id === selected;
        disc(ctx, x, y, isSel ? 7 : 5, KIND_COLOUR[r.kind]);
        if (isSel) {
          ctx.strokeStyle = INK.text;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, 10, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.lineWidth = 1;
          label(ctx, r.name, x + (r.year > 2018 ? -12 : 12), y + 16, INK.text, r.year > 2018 ? 'right' : 'left', SMALL);
        }
      }
    },
    [selected, kind, budget],
  );

  const current = RECORDS.find((r) => r.id === selected) ?? RECORDS[0];
  const best = Math.max(...RECORDS.map((r) => r.workLog2));
  const years128 = log10YearsFor(128, cores, GHZ);
  const years112 = log10YearsFor(112, cores, GHZ);
  const yearsText = (l: number | null) => (l === null ? '—' : l < 0 ? 'under a year' : l < 6 ? `${Math.round(10 ** l).toLocaleString('en-GB')} years` : `${scientific(l)} years`);

  return (
    <>
      <Dark>
        <canvas
          ref={ref}
          className="h-[320px] w-full cursor-pointer rounded-md"
          aria-label="Record cryptanalytic computations as bits of work by year, far below today’s security levels"
          onClick={(e) => {
            const [px, py] = pointerPos(e);
            const plot = plotFor(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
            let bestId = '';
            let bestD = 30;
            for (const r of shown) {
              const d = Math.hypot(plot.x(r.year + (NUDGE[r.id] ?? 0)) - px, plot.y(r.workLog2) - py);
              if (d < bestD) {
                bestD = d;
                bestId = r.id;
              }
            }
            if (bestId) setSelected(bestId);
          }}
        />
        <Legend>
          {KINDS.map((k) => (
            <Key key={k} colour={KIND_COLOUR[k]}>
              {k}
            </Key>
          ))}
          <Key colour={INK.public}>security levels in use</Key>
          <Key colour={INK.handle} dashed>
            your budget
          </Key>
        </Legend>
      </Dark>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup<RecordKind | 'all'>
            aria-label="Kind of record"
            options={[{ value: 'all', label: 'All records' }, ...KINDS.map((k) => ({ value: k, label: k, tone: undefined }))]}
            value={kind}
            onValueChange={setKind}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {shown.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelected(r.id)}
              className={`rounded-md border px-2 py-1 text-xs ${r.id === selected ? 'border-primary bg-primary/15' : 'border-border hover:bg-muted'}`}
            >
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: KIND_COLOUR[r.kind] }} />
              {r.name} ({r.year})
            </button>
          ))}
        </div>
        <DemoCallout>
          <strong>
            {current.name} ({current.year}), {current.kind}:
          </strong>{' '}
          {current.size}; {current.effort}; {current.who}. About 2<sup>{current.workLog2.toFixed(1)}</sup> {current.unit} ({current.basis}).{' '}
          <Source url={current.url} />
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Cores" value={logCores} displayValue={cores >= 1e6 ? `10^${logCores}` : cores.toLocaleString('en-GB')} min={0} max={9} onValueChange={setLogCores} />
          <LabeledSlider label="Years of computing" value={years} min={1} max={100} onValueChange={setYears} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={budget === null ? '—' : `2^${budget.toFixed(1)}`} label={`clock cycles: your budget at ${GHZ} GHz`} tone="emerald" />
          <DemoStat value={`2^${best.toFixed(1)}`} label="the biggest record here" tone="rose" />
          <DemoStat value={yearsText(years112)} label="to reach 112 bits with these cores" />
          <DemoStat value={yearsText(years128)} label="to reach 128 bits with these cores" />
        </div>
        <DemoNote>
          Bits of work = log₂ of the operations, in each record’s own unit: CPU clock cycles for the number field sieve (reported core-years × seconds per year ×
          the reference clock), SHA-1 computations for collisions (as reported), and group operations for curves (Pollard’s rho estimate √(πn/4), a generic
          figure: the real runs used extra tricks). The units are not the same: one SHA-1 computation or curve addition takes many clock cycles, so counted in
          cycles those points would rise by roughly ten bits. That does not change the picture: every record is below 2⁸⁰ on any of these counts, and 112 bits
          is 2³² times more again. Your budget counts clock cycles at 3 GHz.
        </DemoNote>
      </DemoControls>
    </>
  );
}
