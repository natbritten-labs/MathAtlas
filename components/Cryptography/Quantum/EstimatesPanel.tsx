'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { QUANTUM_DEVICES, QUANTUM_RECORDS, RESOURCE_ESTIMATES } from '@/lib/crypto/quantum-threat';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Dark, qubitWords } from './shared';

/**
 * Published estimates of the physical qubits a quantum computer needs to break RSA-2048 (and one for
 * 256-bit elliptic curves), on a log scale against the year, beside the largest real devices, whose
 * qubits are of a different kind (noisy, mostly not error-corrected) and not directly comparable.
 * Tap a point for its assumptions.
 */

const SMALL = '10px ui-sans-serif, system-ui, sans-serif';
const MARGIN = { left: 46, right: 14, top: 16, bottom: 36 };
const X_RANGE: [number, number] = [2010, 2027];
const Y_RANGE: [number, number] = [1, 10];

type Point = { id: string; year: number; qubits: number; kind: 'rsa' | 'ecc' | 'device'; short: string; align: CanvasTextAlign; dy: number };

const POINTS: Point[] = [
  ...RESOURCE_ESTIMATES.filter((e) => e.physicalQubits !== null).map((e, i): Point => {
    const surname = e.authors.split(/[ ,]/)[0];
    return {
      id: `e${i}`,
      year: e.year,
      qubits: e.physicalQubits as number,
      kind: e.target === 'RSA-2048' ? 'rsa' : 'ecc',
      short: `${surname} ${e.year}${e.target === 'ECC-256' ? ' (curves)' : ''}`,
      align: e.year < 2020 ? 'left' : 'right',
      dy: e.target === 'ECC-256' ? -12 : e.year === 2026 ? 13 : -12,
    };
  }),
  ...QUANTUM_DEVICES.map(
    (d, i): Point => ({ id: `d${i}`, year: d.year, qubits: d.qubits, kind: 'device', short: d.name, align: 'right', dy: d.qubits < 500 ? 12 : -12 }),
  ),
];

function detail(id: string): { title: string; body: string } {
  const i = Number(id.slice(1));
  if (id.startsWith('d')) {
    const d = QUANTUM_DEVICES[i];
    return { title: `${d.name} (${d.year}): ${d.qubits.toLocaleString('en-GB')} physical qubits`, body: `${d.kind}. Real hardware, for scale only: these qubits are noisy and not the error-corrected machine the estimates assume.` };
  }
  const e = RESOURCE_ESTIMATES.filter((r) => r.physicalQubits !== null)[i];
  return {
    title: `${e.authors} (${e.year}), ${e.target === 'RSA-2048' ? 'factoring RSA-2048' : '256-bit elliptic-curve discrete logarithms'}`,
    body: `${e.caveat}; ${e.time}. Assumes ${e.assumptions}. ${e.source}.`,
  };
}

export function EstimatesPanel() {
  const [selected, setSelected] = useState('e2');
  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, X_RANGE, Y_RANGE, MARGIN);
      drawAxes(ctx, plot, [2010, 2015, 2020, 2025], [2, 4, 6, 8, 10], {
        xLabel: 'year published (tap a point)',
        yLabel: 'physical qubits',
        fmtY: (v) => `10^${v}`,
      });
      const rsa = POINTS.filter((p) => p.kind === 'rsa').sort((a, b) => a.year - b.year);
      drawCurve(
        ctx,
        plot,
        rsa.map((p) => [p.year, Math.log10(p.qubits)]),
        'rgba(232, 121, 249, 0.45)',
        1.5,
      );
      for (const p of POINTS) {
        const px = plot.x(p.year);
        const py = plot.y(Math.log10(p.qubits));
        const active = p.id === selected;
        if (p.kind === 'device') {
          ctx.fillStyle = INK.measured;
          const s = active ? 6 : 4.5;
          ctx.fillRect(px - s, py - s, 2 * s, 2 * s);
        } else if (p.kind === 'ecc') {
          ctx.strokeStyle = INK.quantum;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, active ? 7 : 5, 0, 2 * Math.PI);
          ctx.stroke();
        } else {
          disc(ctx, px, py, active ? 7 : 5, INK.quantum);
        }
        if (active) {
          ctx.strokeStyle = INK.handle;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, 11, 0, 2 * Math.PI);
          ctx.stroke();
        }
        const dx = p.align === 'left' ? 9 : -9;
        label(ctx, p.short, px + dx, py + p.dy, p.kind === 'device' ? INK.dim : INK.text, p.align, SMALL);
      }
    },
    [selected],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [mx, my] = pointerPos(e);
    const plot = makePlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight, X_RANGE, Y_RANGE, MARGIN);
    let best: string | null = null;
    let bestD = 30;
    for (const p of POINTS) {
      const d = Math.hypot(plot.x(p.year) - mx, plot.y(Math.log10(p.qubits)) - my);
      if (d < bestD) {
        bestD = d;
        best = p.id;
      }
    }
    if (best) setSelected(best);
  };

  const info = detail(selected);
  const rsa = RESOURCE_ESTIMATES.filter((r) => r.target === 'RSA-2048');
  const first = rsa[0];
  const latest = rsa[rsa.length - 1];
  const largestShor = Math.max(...QUANTUM_RECORDS.filter((r) => r.number !== null).map((r) => Number(r.number)));
  return (
    <>
      <Dark>
        <canvas
          ref={ref}
          className="h-[260px] w-full rounded-md"
          aria-label="Estimates of physical qubits needed to factor RSA-2048, falling from a billion in 2012 to under 100,000 in 2026, beside real devices"
          onPointerDown={pick}
        />
        <Legend>
          <Key colour={INK.quantum}>estimate for RSA-2048 (dot) or 256-bit curves (ring)</Key>
          <Key colour={INK.measured}>a real device (square): different, noisier qubits</Key>
        </Legend>
        <div className="relative overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="pr-2 font-normal">year</th>
                <th className="pr-2 font-normal">number</th>
                <th className="font-normal">factored on quantum hardware: how, by whom</th>
              </tr>
            </thead>
            <tbody className="text-slate-300">
              {QUANTUM_RECORDS.map((r) => (
                <tr key={`${r.year}-${r.bits}`} className="align-top">
                  <td className="pr-2">{r.year}</td>
                  <td className="pr-2 font-mono" style={{ color: INK.attack }}>
                    {r.number ?? `${r.bits}-bit`}
                  </td>
                  <td>
                    {r.method}; {r.who}. <span className="text-slate-500">Caveat: {r.caveat}. {r.source}.</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Dark>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={qubitWords(first.physicalQubits as number)} label={`physical qubits for RSA-2048, ${first.year} estimate`} tone="fuchsia" />
          <DemoStat value={`< ${qubitWords(latest.physicalQubits as number)}`} label={`the ${latest.year} estimate (a preprint)`} tone="fuchsia" />
          <DemoStat value={`${Math.round((first.physicalQubits as number) / (latest.physicalQubits as number)).toLocaleString('en-GB')}×`} label={`fewer qubits in ${latest.year - first.year} years`} />
          <DemoStat value={`${largestShor}`} label="largest number factored by Shor’s algorithm on hardware" tone="rose" />
        </div>
        <DemoCallout tone="fuchsia">
          <strong>{info.title}.</strong> {info.body}
        </DemoCallout>
        <DemoNote>
          The estimates fall because of better algorithms and error-correcting codes, not because hardware has caught up: they assume error rates around 10⁻³
          sustained across the whole machine, and the largest real devices hold thousands of physical qubits at most. Sources and assumptions as published, as
          of November 2026.
        </DemoNote>
      </DemoControls>
    </>
  );
}
