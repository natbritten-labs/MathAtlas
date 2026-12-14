'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ONE } from '@/lib/collatz/core';
import { parseStart, shortNumber } from '@/lib/collatz/input';
import { coefficientStoppingTime, oddCounts, parityVector, tStoppingTime } from '@/lib/collatz/parity';
import { superscript, WRAP_STAT } from '../shared/chart';
import { NumberField } from '../shared/NumberField';
import { INK } from '../shared/palette';
import { MathText } from '@/components/shared/MathText';

/**
 * The first k parities of n under T(n) = n/2 or (3n + 1)/2 depend only on n mod 2ᵏ. The reader's n
 * is shown beside n + 2ᵏ and n + 5·2ᵏ, which share all k parities, and n + 2ᵏ⁻¹, which agrees for
 * k − 1 steps and differs at the last. Below, the coefficient 3ᵐ/2ʲ after each step.
 */

const MAX_K = 24;

function Strip({ bits, against, coeffFrom }: { bits: number[]; against?: number[]; coeffFrom?: number | null }) {
  return (
    <div className="flex gap-px" aria-hidden>
      {bits.map((b, j) => {
        const differs = against !== undefined && against[j] !== b;
        return (
          <span
            key={j}
            className="flex h-5 flex-1 items-center justify-center rounded-sm font-mono text-[10px] font-semibold"
            style={{
              minWidth: 9,
              background: b ? INK.odd : INK.even,
              color: INK.background,
              outline: differs ? `2px solid ${INK.fails}` : coeffFrom !== undefined && coeffFrom !== null && j + 1 === coeffFrom ? `2px solid ${INK.holds}` : undefined,
              outlineOffset: -1,
            }}
          >
            {b}
          </span>
        );
      })}
    </div>
  );
}

export function ParityExplorer() {
  const [text, setText] = useState('27');
  const [k, setK] = useState(10);
  const parsed = useMemo(() => parseStart(text), [text]);

  const data = useMemo(() => {
    if (!parsed.ok) return null;
    const n = parsed.value;
    const M = ONE << BigInt(k);
    const rows = [
      { label: 'n', value: n },
      { label: 'n + 2ᵏ', value: n + M },
      { label: 'n + 5·2ᵏ', value: n + BigInt(5) * M },
      { label: 'n + 2ᵏ⁻¹', value: n + (M >> ONE) },
    ].map((r) => ({ ...r, bits: parityVector(r.value, k) }));
    const counts = oddCounts(rows[0].bits);
    const tau = coefficientStoppingTime(parityVector(n, 600));
    const sigma = n > ONE ? tStoppingTime(n, 100_000) : null;
    return { n, M, rows, counts, tau, sigma, residue: n % M };
  }, [parsed, k]);

  let callout = 'Type a whole number of at least 1, up to 300 digits.';
  if (data) {
    const [mine, plus, plus5, half] = data.rows;
    const same = plus.bits.every((b, j) => b === mine.bits[j]) && plus5.bits.every((b, j) => b === mine.bits[j]);
    const firstDiff = half.bits.findIndex((b, j) => b !== mine.bits[j]);
    callout = `${shortNumber(data.n)} ≡ ${shortNumber(data.residue)} (mod 2${superscript(k)}). ${
      same ? `Adding 2${superscript(k)} or 5·2${superscript(k)} changes none of the first ${k} parities.` : 'Unexpectedly, adding a multiple of 2ᵏ changed a parity.'
    } Adding 2${superscript(k - 1)} instead flips the highest binary digit of the residue, and the pattern agrees for ${firstDiff < 0 ? k : firstDiff} step${firstDiff === 1 ? '' : 's'} and then differs${
      firstDiff === k - 1 ? ', exactly at the last one' : ''
    } (rose). `;
    if (data.tau !== null && data.tau <= k)
      callout += `After ${data.tau} steps, ${data.counts[data.tau]} of them odd, the coefficient 3${superscript(data.counts[data.tau])}/2${superscript(data.tau)} is below 1 (green outline), so every large enough number ≡ ${shortNumber(
        data.n % (ONE << BigInt(data.tau)),
      )} (mod 2${superscript(data.tau)}) drops below itself at step ${data.tau}.${data.sigma === data.tau ? ` ${shortNumber(data.n)} does: its stopping time under T is ${data.sigma}.` : ''}`;
    else if (data.tau !== null) callout += `The coefficient first drops below 1 at step ${data.tau}, beyond k; slide k up to see it.`;
    else callout += 'Within 600 steps the coefficient never drops below 1.';
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        {data &&
          data.rows.map((r, i) => (
            <div key={r.label} className="space-y-1">
              <div className="flex flex-wrap justify-between gap-x-3 text-xs">
                <span style={{ color: i === 0 ? INK.highlight : INK.dim }}>{r.label}</span>
                <span className="font-mono [overflow-wrap:anywhere]" style={{ color: INK.dim }}>
                  {shortNumber(r.value, 30)}
                </span>
              </div>
              <Strip bits={r.bits} against={i === 3 ? data.rows[0].bits : undefined} coeffFrom={i === 0 ? data.tau : undefined} />
            </div>
          ))}
        {data && (
          <div className="overflow-x-auto">
            <table className="w-full font-mono text-[11px]" style={{ color: INK.dim }}>
              <tbody>
                <tr>
                  <th className="pr-2 text-left font-normal">step j</th>
                  {data.counts.slice(1).map((_, j) => (
                    <td key={j} className="px-0.5 text-center">
                      {j + 1}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="pr-2 text-left font-normal">3ᵐ/2ʲ</th>
                  {data.counts.slice(1).map((m, j) => {
                    const c = 3 ** m / 2 ** (j + 1);
                    return (
                      <td key={j} className="px-0.5 text-center" style={{ color: c < 1 ? INK.holds : INK.odd }}>
                        {c < 10 ? c.toFixed(1) : c < 1000 ? c.toFixed(0) : '≫'}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
      <DemoControls>
        <NumberField label="n" value={text} onChange={setText} error={parsed.ok ? null : parsed.error} />
        <div className="flex flex-wrap gap-2">
          {['27', '7', '11', '255', '2^100 - 1', '10^80 + 7'].map((t) => (
            <ActionButton key={t} onClick={() => setText(t)}>
              <MathText>{t.replace(' - ', ' − ')}</MathText>
            </ActionButton>
          ))}
        </div>
        <LabeledSlider label="k, the number of steps" value={k} min={1} max={MAX_K} onValueChange={(v) => setK(Math.round(v))} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={data ? shortNumber(data.residue, 10) : '—'} label={`n mod 2${superscript(k)}`} className={WRAP_STAT} />
          <DemoStat value={data?.tau ?? '—'} label="Coefficient stopping time" tone="emerald" />
          <DemoStat value={data?.sigma ?? '—'} label="Stopping time under T" />
        </div>
        <DemoCallout tone={data ? 'blue' : 'rose'}>{callout}</DemoCallout>
        <DemoNote>
          Each cell is one step of T: orange 1 for odd (then (3n + 1)/2), cyan 0 for even (then n/2). After j steps with m of them odd, Tʲ(n) = (3ᵐ/2ʲ)·n + a constant fixed
          by the residue; the second row shows that coefficient, green once it is below 1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
