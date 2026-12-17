'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { groupDigits } from '@/lib/collatz/input';
import {
  MAX_CHECK_K,
  advanceBijectionCheck,
  bijectionRunning,
  binomial,
  parityVector,
  residueForParity,
  startBijectionCheck,
  type BijectionCheck,
} from '@/lib/collatz/parity';
import { Axes, FONT, PixelSvg, linear, superscript } from '../shared/chart';
import { INK } from '../shared/palette';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';

/**
 * Terras's bijection checked live: run every residue r mod 2ᵏ for k steps of T and record its
 * pattern of parities. All 2ᵏ patterns turn up, each exactly once. The reader can also build any
 * pattern and get the one residue that produces it, digit by digit.
 */

const TABLE_ROWS = 32;
const BUILD_MAX = 16;
const advance = (c: BijectionCheck) => advanceBijectionCheck(c, 20_000);

export function BijectionTable() {
  const [k, setK] = useState(4);
  const [pattern, setPattern] = useState<number[]>(() => [1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0]);
  const box = useRef<HTMLDivElement>(null);
  const start = useMemo(() => startBijectionCheck(k), [k]);
  const check = usePausableRun(box, start, advance, bijectionRunning);
  const size = 2 ** check.k;
  const finished = !bijectionRunning(check);

  const rows = useMemo(
    () =>
      Array.from({ length: Math.min(TABLE_ROWS, 2 ** k) }, (_, r) => ({
        r,
        binary: r.toString(2).padStart(k, '0'),
        bits: parityVector(BigInt(r), k),
      })),
    [k],
  );

  const buildK = Math.min(k, BUILD_MAX);
  const wanted = pattern.slice(0, buildK);
  const built = residueForParity(wanted);
  const builtBits = parityVector(built, buildK);
  const builtOk = builtBits.every((b, j) => b === wanted[j]);

  const callout = finished
    ? `All ${groupDigits(size)} residues mod 2${superscript(k)} checked: ${groupDigits(check.distinct)} different patterns and ${check.collisions} repeats. Every one of the 2${superscript(
        k,
      )} possible patterns of ${k} evens and odds occurs, for exactly one residue. So the number of residues whose first ${k} steps include m odd ones is the binomial coefficient C(${k}, m): the parities behave exactly like ${k} fair coin flips.`
    : `Checking residue ${groupDigits(check.next)} of ${groupDigits(size)}: ${groupDigits(check.distinct)} different patterns so far, ${check.collisions} repeats.`;

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="max-h-64 overflow-auto rounded border border-white/10">
          <table className="w-full font-mono text-xs">
            <thead className="sticky top-0" style={{ background: INK.panel, color: INK.dim }}>
              <tr>
                <th className="px-2 py-1 text-left font-normal">r</th>
                <th className="px-2 py-1 text-left font-normal">r in binary</th>
                <th className="px-2 py-1 text-left font-normal">parities of r, T(r), …</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.r} style={{ background: builtOk && BigInt(row.r) === built && k <= BUILD_MAX ? 'rgba(253,224,71,0.12)' : undefined }}>
                  <td className="px-2 py-0.5">{row.r}</td>
                  <td className="px-2 py-0.5 [overflow-wrap:anywhere]" style={{ color: INK.dim }}>
                    {row.binary}
                  </td>
                  <td className="px-2 py-0.5">
                    <span className="inline-flex gap-px">
                      {row.bits.map((b, j) => (
                        <span key={j} style={{ color: b ? INK.odd : INK.even }}>
                          {b}
                        </span>
                      ))}
                    </span>
                  </td>
                </tr>
              ))}
              {2 ** k > TABLE_ROWS && (
                <tr style={{ color: INK.dim }}>
                  <td colSpan={3} className="px-2 py-1">
                    … and {groupDigits(2 ** k - TABLE_ROWS)} more residues, all checked below
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PixelSvg height={(w) => Math.min(190, Math.max(150, w * 0.3))} label={`Residues mod 2^${k} by the number of odd steps among the first ${k}, against the binomial coefficients.`}>
          {(w, h) => {
            const b = { left: 46, right: w - 8, top: 10, bottom: h - 32 };
            const maxC = binomial(check.k, Math.floor(check.k / 2));
            const x = linear(-0.5, check.k + 0.5, b.left, b.right);
            const y = linear(0, maxC * 1.08, b.bottom, b.top);
            const bw = (b.right - b.left) / (check.k + 1);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[]} yTicks={[0, maxC]} xLabel="odd steps among the first k" formatY={(v) => groupDigits(Math.round(v))} />
                {check.byOdd.map((c, m) => (
                  <g key={m}>
                    <rect x={x(m) - bw * 0.36} y={y(c)} width={bw * 0.72} height={Math.max(0, b.bottom - y(c))} fill={INK.orbit} fillOpacity={0.85} />
                    <rect x={x(m) - bw * 0.36} y={y(binomial(check.k, m))} width={bw * 0.72} height={Math.max(0, b.bottom - y(binomial(check.k, m)))} fill="none" stroke={INK.holds} strokeWidth={1.4} />
                    {(check.k <= 12 || m % 2 === 0) && (
                      <text x={x(m)} y={b.bottom + 12} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle">
                        {m}
                      </text>
                    )}
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <LabeledSlider label="k" value={k} min={1} max={MAX_CHECK_K} onValueChange={(v) => setK(Math.round(v))} />
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Build a pattern for the first {buildK} steps (tap to switch odd and even):</p>
          <div className="flex flex-wrap gap-1">
            {wanted.map((b, j) => (
              <button
                key={j}
                type="button"
                aria-label={`Step ${j + 1}: ${b ? 'odd' : 'even'}`}
                onClick={() => setPattern((p) => p.map((x, i) => (i === j ? 1 - x : x)))}
                className="h-7 w-7 rounded font-mono text-xs font-semibold"
                style={{ background: b ? INK.odd : INK.even, color: INK.background }}
              >
                {b}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <ActionButton onClick={() => setPattern((p) => p.map(() => 1))}>All odd</ActionButton>
            <ActionButton onClick={() => setPattern((p) => p.map(() => 0))}>All even</ActionButton>
            <ActionButton onClick={() => setPattern((p) => p.map((_, i) => (i % 2 === 0 ? 1 : 0)))}>Alternate</ActionButton>
          </div>
          <p className="font-mono text-xs [overflow-wrap:anywhere]" style={{ color: builtOk ? INK.holds : INK.fails }}>
            The residue is {built.toString()} (binary {built.toString(2).padStart(buildK, '0')}); running it gives {builtBits.join('')}
            {builtOk ? ', as asked.' : ', which differs.'}
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={groupDigits(check.distinct)} label={`Different patterns (of 2${superscript(check.k)})`} tone="emerald" />
          <DemoStat value={check.collisions} label="Repeats" alarming={check.collisions > 0} />
          <DemoStat value={`${groupDigits(check.next)} / ${groupDigits(size)}`} label="Residues checked" />
        </div>
        <DemoCallout tone={finished ? 'emerald' : 'blue'}>{callout}</DemoCallout>
        <DemoNote>
          The pattern lists the parity of r, T(r), T²(r), … from left to right: orange 1 for odd, cyan 0 for even. Blue bars: residues counted live; green outlines: the binomial
          coefficients. The builder sets the binary digits of r from the lowest up, each chosen to make the next parity come out right.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
