'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { parseRational } from '@/lib/collatz/cycles';
import { binaryDigits, conjugacyFailures, cycleStructure, invertPermutation, isPermutation, parityCodeMod, parityPermutation, rationalMod2k, stepMod } from '@/lib/collatz/twoadic';
import { NumberField } from '../shared/NumberField';
import { FONT, PixelSvg, linear, superscript } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * The 2-adic picture. A number with an odd denominator has a binary expansion running off to the
 * left; its last k digits decide its first k parities. Q, the map from a 2-adic integer to its
 * parity vector, is a bijection mod 2ᵏ, and it turns T into the shift. Everything is computed on
 * all 2ᵏ residues for k up to 16.
 */

const K_MIN = 6;
const K_MAX = 16;
const ROWS = 8;
const PLOT_K = 9;
const PRESETS = ['-1', '1/3', '-1/3', '27', '-5', '1/5'];

const fmt = (p: bigint, q: bigint) => (q === BigInt(1) ? String(p) : `${p}/${q}`).replace('-', '−');

export function TwoAdic() {
  const [text, setText] = useState('1/3');
  const [k, setK] = useState(12);
  const parsed = useMemo(() => parseRational(text), [text]);

  const table = useMemo(() => {
    const q = parityPermutation(k);
    const structure = cycleStructure(invertPermutation(q));
    return { q, bijective: isPermutation(q), structure, failures: conjugacyFailures(k) };
  }, [k]);
  const plotK = Math.min(k, PLOT_K);
  const plotTable = useMemo(() => parityPermutation(plotK), [plotK]);

  const reader = useMemo(() => {
    if (!parsed.ok) return null;
    const r = rationalMod2k(parsed.p, parsed.q, k);
    const rows: { value: bigint; precision: number }[] = [];
    let x = r;
    for (let j = 0; j < Math.min(ROWS, k - 1); j++) {
      rows.push({ value: x, precision: k - j });
      x = stepMod(x, k - j);
    }
    const code = parityCodeMod(Number(r), k);
    const t = stepMod(r, k);
    const codeOfT = parityCodeMod(Number(t), k - 1);
    return { r, rows, code, codeOfT, fixed: code === Number(r) };
  }, [parsed, k]);

  const special = useMemo(
    () =>
      [
        { label: '0', r: 0 },
        { label: '−1', r: 2 ** plotK - 1 },
        { label: '1/3', r: Number(rationalMod2k(BigInt(1), BigInt(3), plotK)) },
      ] as const,
    [plotK],
  );

  const codeText = reader ? binaryDigits(reader.code, k) : '';
  const codeOfTText = reader ? binaryDigits(reader.codeOfT, k - 1) : '';
  let callout = 'Type a whole number or a fraction with an odd denominator.';
  if (parsed.ok && reader) {
    const shiftOk = codeText.slice(0, -1) === codeOfTText;
    callout = `${fmt(parsed.p, parsed.q)} ends …${binaryDigits(reader.r, Math.min(k, 16))} in binary. Its first ${k} parities, read right to left, are …${codeText}. ${
      shiftOk ? `One step of T drops the last of them: the parities of T(x) are …${codeOfTText}, the same string with its final digit removed. That is the shift. ` : ''
    }${
      reader.fixed
        ? 'Here the parity string equals the number’s own digits: x is a fixed point of Q at this precision. 0, −1 and 1/3 are fixed points at every precision.'
        : `Q sends it to a different 2-adic integer, …${binaryDigits(reader.code, Math.min(k, 16))}.`
    }`;
  }

  const lengths = [...table.structure.lengths.entries()].sort((a, b) => a[0] - b[0]);
  const longest = lengths[lengths.length - 1]?.[0] ?? 1;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <div className="min-w-0 space-y-1 font-mono text-xs">
          <p style={{ color: INK.dim }}>x, T(x), T²(x), … : last digits known, last digit is the parity</p>
          {reader?.rows.map(({ value, precision }, j) => {
            const digits = binaryDigits(value, precision);
            const odd = digits.endsWith('1');
            return (
              <div key={j} className="flex gap-2 whitespace-nowrap">
                <span className="w-10 shrink-0 text-right" style={{ color: INK.dim }}>
                  T{superscript(j)}
                </span>
                <span className="overflow-hidden text-ellipsis">
                  <span style={{ color: INK.dim }}>{'·'.repeat(j)}…</span>
                  {digits.slice(0, -1)}
                  <span style={{ color: odd ? INK.odd : INK.even, fontWeight: 700 }}>{digits.slice(-1)}</span>
                </span>
              </div>
            );
          })}
          {reader && (
            <div className="space-y-1 pt-2">
              <p>
                <span style={{ color: INK.dim }}>Q(x) = …</span>
                <span style={{ color: INK.orbit }}>{codeText}</span>
              </p>
              <p>
                <span style={{ color: INK.dim }}>Q(T(x)) = …</span>
                <span style={{ color: INK.orbit }}>{codeOfTText}</span>
              </p>
            </div>
          )}
        </div>
        <PixelSvg height={(w) => Math.min(w, 340)} label={`The parity vector map Q mod 2 to the ${plotK}: each residue r plotted against Q(r)`}>
          {(w, h) => {
            const size = Math.min(w, h) - 34;
            const left = (w - size) / 2 + 10;
            const top = 6;
            const n = 2 ** plotK;
            const sx = linear(0, n, left, left + size);
            const sy = linear(0, n, top + size, top);
            const dot = Math.max(1.2, size / n / 1.5);
            const mine = reader ? Number(reader.r % BigInt(n)) : -1;
            return (
              <g>
                <rect x={left} y={top} width={size} height={size} fill="none" stroke={INK.axis} />
                {Array.from(plotTable, (qr, r) => (
                  <circle key={r} cx={sx(r + 0.5)} cy={sy(qr + 0.5)} r={dot} fill={INK.orbit} opacity={0.75} />
                ))}
                {special.map((s) => (
                  <circle key={s.label} cx={sx(s.r + 0.5)} cy={sy(plotTable[s.r] + 0.5)} r={dot + 3} fill="none" stroke={INK.holds} strokeWidth={2} />
                ))}
                {mine >= 0 && <circle cx={sx(mine + 0.5)} cy={sy(plotTable[mine] + 0.5)} r={dot + 5} fill="none" stroke={INK.highlight} strokeWidth={2} />}
                <text x={left + size / 2} y={top + size + 20} textAnchor="middle" fontSize={FONT.label} fill={INK.dim}>
                  x mod 2{superscript(plotK)}
                </text>
                <text x={left - 8} y={top + size / 2} textAnchor="middle" fontSize={FONT.label} fill={INK.dim} transform={`rotate(-90 ${left - 8} ${top + size / 2})`}>
                  Q(x) mod 2{superscript(plotK)}
                </text>
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <NumberField label="A 2-adic integer (a whole number, or a fraction with odd denominator)" value={text} onChange={setText} error={parsed.ok ? null : parsed.error} />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((s) => (
            <ActionButton key={s} onClick={() => setText(s)}>
              {s.replace('-', '−')}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider label="Precision k (binary digits)" value={k} min={K_MIN} max={K_MAX} displayValue={String(k)} onValueChange={(v) => setK(Math.round(v))} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={table.bijective ? 'yes' : 'no'} label={`Q is a bijection of all ${(2 ** k).toLocaleString('en-US')} residues`} tone="emerald" />
          <DemoStat value={table.failures} label="Residues where Q(T(x)) is not the shift of Q(x)" alarming={table.failures > 0} />
          <DemoStat value={`2${superscript(k - 4)}`} label={`Order of Φ = Q⁻¹ mod 2${superscript(k)} (measured: ${table.structure.order})`} />
          <DemoStat value={longest} label="Longest cycle of Φ" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Each row is one step of T on x mod 2ᵏ; a step loses a digit, so the row is known to one place fewer. Orange marks an odd last digit, cyan an even one. In the plot, every
          residue r mod 2{superscript(plotK)} sits at (r, Q(r)): one dot in every row and every column, which is what a bijection looks like. Emerald rings mark 0, −1 and 1/3;
          yellow marks your number. The order of Φ is the least m with Φᵐ the identity, the lcm of its cycle lengths.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

