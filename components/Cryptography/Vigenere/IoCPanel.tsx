'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ENGLISH_IOC, RANDOM_IOC, averageIoCByLength, chooseLength, friedmanEstimate } from '@/lib/crypto/vigenere';
import { INK, MONO, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { MAX_KEY_LENGTH, fmt } from './shared';

/**
 * Friedman's index of coincidence. The reader picks a length L and sees the ciphertext dealt into L
 * columns with each column's IoC; the chart shows the average column IoC for every L from 1 to 20, high
 * (English) at the key length and its multiples, low (near random) elsewhere.
 */

const ROWS = 8;

/** A column's IoC as a colour between random (dim) and English (bright emerald). */
function iocColour(v: number | null): string {
  if (v === null) return INK.dim;
  const t = Math.max(0, Math.min(1, (v - RANDOM_IOC) / (ENGLISH_IOC - RANDOM_IOC)));
  return t > 0.75 ? INK.accent : t > 0.45 ? '#a3e635' : INK.muted;
}

export function IoCPanel({ cipherLetters, trueLength }: { cipherLetters: string; trueLength: number | null }) {
  const [length, setLength] = useState(1);
  const rows = useMemo(() => averageIoCByLength(cipherLetters, MAX_KEY_LENGTH), [cipherLetters]);
  const choice = useMemo(() => chooseLength(cipherLetters, MAX_KEY_LENGTH), [cipherLetters]);
  const friedman = useMemo(() => friedmanEstimate(cipherLetters), [cipherLetters]);
  const row = rows[length - 1];
  const N = cipherLetters.length;
  const columnSize = Math.ceil(N / length);

  const ref = useCanvas(
    (ctx, w, h) => {
      if (N < 2) {
        label(ctx, 'Too few letters to measure.', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      let top = 0.075;
      for (const r of rows) if (r.average !== null) top = Math.max(top, r.average + 0.005);
      const plot = makePlot(w, h, [0.5, MAX_KEY_LENGTH + 0.5], [0.03, top], { left: 46, right: 10, top: 16, bottom: 36 });
      const narrow = w < 460;
      const xTicks: number[] = [];
      for (let L = 1; L <= MAX_KEY_LENGTH; L++) if (!narrow || L % 2 === 1) xTicks.push(L);
      drawAxes(ctx, plot, xTicks, [0.03, 0.04, 0.05, 0.06, 0.07].filter((t) => t <= top), {
        xLabel: 'number of columns L',
        yLabel: 'average column IoC',
        fmtY: (t) => t.toFixed(2),
      });
      const bw = plot.width / MAX_KEY_LENGTH;
      for (const r of rows) {
        if (r.average === null) continue;
        const x = plot.x(r.length) - bw * 0.32;
        const y = plot.y(Math.max(0.03, r.average));
        ctx.fillStyle = r.length === length ? INK.attack : 'rgba(248, 113, 113, 0.4)';
        ctx.fillRect(x, y, bw * 0.64, plot.y(0.03) - y);
        if (trueLength === r.length) label(ctx, '▲', plot.x(r.length), plot.y(0.03) - 7, INK.key, 'center');
      }
      drawCurve(ctx, plot, [[0.5, ENGLISH_IOC], [MAX_KEY_LENGTH + 0.5, ENGLISH_IOC]], INK.plain, 1.5, [5, 4]);
      drawCurve(ctx, plot, [[0.5, RANDOM_IOC], [MAX_KEY_LENGTH + 0.5, RANDOM_IOC]], INK.muted, 1.5, [5, 4]);
      label(ctx, 'English', plot.x(MAX_KEY_LENGTH + 0.5) - 2, plot.y(ENGLISH_IOC) - 8, INK.plain, 'right');
      label(ctx, 'random', plot.x(MAX_KEY_LENGTH + 0.5) - 2, plot.y(RANDOM_IOC) + 9, INK.muted, 'right');
      if (row?.average != null) {
        label(ctx, fmt(row.average), plot.x(length), Math.max(plot.top + 6, plot.y(row.average) - 9), INK.attack, 'center', MONO);
      }
    },
    [rows, length, trueLength, N],
  );

  const shownRows = Math.min(ROWS, columnSize);
  const grid: string[][] = [];
  for (let r = 0; r < shownRows; r++) {
    const line: string[] = [];
    for (let c = 0; c < length; c++) line.push(cipherLetters[r * length + c] ?? '');
    grid.push(line);
  }

  const looksEnglish = row?.average != null && choice !== null && row.average >= choice.bar;

  return (
    <div className="space-y-3">
      <LabeledSlider
        label="Columns L (a guess at the key length)"
        value={length}
        min={1}
        max={MAX_KEY_LENGTH}
        onValueChange={setLength}
        tone="rose"
      />
      <div className="relative overflow-x-auto rounded-lg border border-border/60 p-2">
        <table className="mx-auto border-separate border-spacing-0.5 font-mono text-[12px]">
          <thead>
            <tr>
              {Array.from({ length }, (_, c) => (
                <th key={c} className="px-0.5 text-center text-[9px] font-normal text-muted-foreground">
                  {c + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((line, r) => (
              <tr key={r}>
                {line.map((ch, c) => (
                  <td
                    key={c}
                    className="h-5 w-5 rounded-sm text-center"
                    style={{ color: INK.cipher, background: c % 2 ? 'rgba(251, 113, 133, 0.08)' : 'rgba(251, 113, 133, 0.16)' }}
                  >
                    {ch}
                  </td>
                ))}
              </tr>
            ))}
            {columnSize > shownRows && (
              <tr>
                <td colSpan={length} className="text-center text-[10px] text-muted-foreground">
                  … {(columnSize - shownRows).toLocaleString('en-GB')} more rows
                </td>
              </tr>
            )}
            <tr>
              {(row?.columns ?? []).map((v, c) => (
                <td key={c} className="pt-1 text-center align-top text-[9px] leading-tight" style={{ color: iocColour(v) }}>
                  {v === null ? '—' : v.toFixed(3).slice(1)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <div className="mt-1 text-center text-[10px] text-muted-foreground">
          The ciphertext written in rows of {length}; the bottom line is each column’s IoC (.066 is English, .038 random)
        </div>
      </div>
      <canvas
        ref={ref}
        className="h-[230px] w-full"
        role="img"
        aria-label="The average index of coincidence of the columns for each number of columns from 1 to 20, with the English and random levels marked."
      />
      <div className="grid grid-cols-3 gap-3">
        <DemoStat value={fmt(row?.average)} label={`average IoC of ${length} column${length === 1 ? '' : 's'}`} tone="rose" />
        <DemoStat value={choice ? choice.length : '—'} label="smallest length whose columns look English" tone="rose" />
        <DemoStat value={friedman === null ? '—' : friedman.toFixed(1)} label="Friedman’s estimate from the whole text (rough)" tone="rose" />
      </div>
      <DemoCallout tone="rose">
        {N < 6
          ? 'There are too few letters to measure: give Alice a longer message.'
          : length === 1
            ? `One column is the whole ciphertext. Its IoC of ${fmt(row?.average)} sits between English and random: several alphabets are mixed together. Slide L up and watch for the bar that jumps.`
            : looksEnglish
              ? `With ${length} columns every column looks like English (average ${fmt(row?.average)}): each holds letters enciphered by one shift, a Caesar cipher. ${
                  choice && choice.length < length && length % choice.length === 0
                    ? `${length} is a multiple of ${choice.length}, which works too: the key simply appears ${length / choice.length} times over.`
                    : 'This is the key length, or a multiple of it.'
                }`
              : `With ${length} columns the average is ${fmt(row?.average)}, nearer random: each column still mixes letters from several shifts. ${
                  columnSize < 25 ? `Each column has only about ${columnSize} letters, so its IoC is noisy.` : ''
                }`}
        {friedman === null && N >= 6 ? ' Friedman’s formula gives no estimate here: the text is as flat as random letters.' : ''}
      </DemoCallout>
      <Legend>
        <Key colour={INK.attack}>average column IoC</Key>
        <Key colour={INK.plain} dashed>
          English, {fmt(ENGLISH_IOC)}
        </Key>
        <Key colour={INK.muted} dashed>
          random, 1/26 ≈ {fmt(RANDOM_IOC)}
        </Key>
        {trueLength !== null && <Key colour={INK.key}>▲ true length</Key>}
      </Legend>
    </div>
  );
}
