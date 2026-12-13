'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type Base, type DigitRule, type Expansion, MAX_ROWS, diagonalReport, digitAt, expansionText, sampleRows, trapRows } from '@/lib/proofs/diagonal';
import { seededRandom } from '@/lib/topology/plane-curves';
import { INK } from '../shared/palette';

/**
 * Cantor’s diagonal on a list the reader edits. Click a digit to change it. The diagonal digits
 * are outlined in yellow; the new expansion D (amber) changes each one by the chosen rule, so it
 * differs from row i at position i. Comparing as numbers, exactly, exposes the 0.4999… = 0.5000…
 * trap when the rule can produce 9s or 0s; the rule “5, or 4 if the digit is 5” avoids it.
 */

type Mode = 'binary' | 'decimal';

const LABEL_W = 30;
const TAIL_W = 46;
const TOP = 26;

const RULE_TEXT: Record<DigitRule, string> = { flip: '1 − d', 'nine-minus': '9 − d', 'five-four': '5, or 4 if d = 5' };

const randomRows = (n: number, base: Base, seed: number) => sampleRows(n, base, seededRandom(seed * 101 + base));

export function CantorDiagonal() {
  const [mode, setMode] = useState<Mode>('decimal');
  const [rule, setRule] = useState<DigitRule>('five-four');
  const [seed, setSeed] = useState(1);
  const [rows, setRows] = useState<Expansion[]>(() => randomRows(6, 10, 1));
  const [lastEdit, setLastEdit] = useState<[number, number | 'tail'] | null>(null);
  const [added, setAdded] = useState(0);

  const base: Base = mode === 'binary' ? 2 : 10;
  const activeRule: DigitRule = mode === 'binary' ? 'flip' : rule;
  const report = diagonalReport(rows, activeRule, base);
  const n = rows.length;
  const cell = Math.min(36, (400 - LABEL_W - TAIL_W - 8) / n);
  const rowH = Math.min(26, 230 / (n + 1));
  const height = TOP + (n + 1) * rowH + 30;

  const setMode2 = (m: Mode) => {
    setMode(m);
    setRows(randomRows(n, m === 'binary' ? 2 : 10, seed));
    setAdded(0);
    setLastEdit(null);
  };
  const bump = (i: number, j: number | 'tail') => {
    setLastEdit([i, j]);
    setAdded(0);
    setRows((rs) =>
      rs.map((r, k) =>
        k !== i ? r : j === 'tail' ? { ...r, tail: (r.tail + 1) % base } : { ...r, digits: r.digits.map((d, c) => (c === j ? (d + 1) % base : d)) },
      ),
    );
  };
  const addDiagonal = () => {
    if (n >= MAX_ROWS) return;
    const d = report.diagonal;
    // Every row gets one more visible digit (its tail digit), and D joins as the last row.
    setRows((rs) => [...rs.map((r) => ({ digits: [...r.digits, r.tail], tail: r.tail })), { digits: [...d.digits, d.tail], tail: d.tail }]);
    setAdded((a) => a + 1);
    setLastEdit(null);
  };

  const xOf = (j: number) => LABEL_W + j * cell;
  const equalRow = report.equalAsNumbers[0];
  const twin = report.equalAsNumbers.length > 0;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 400 ${height}`} width="100%" role="img" aria-label={`A list of ${n} ${mode === 'binary' ? 'binary sequences' : 'decimal expansions'} and the diagonal ${expansionText(report.diagonal)}.`}>
          <text x={8} y={14} fontSize={10} fill={INK.dim}>
            click a digit to change it · yellow: the diagonal · amber: D
          </text>
          {rows.map((r, i) => {
            const y = TOP + i * rowH;
            const same = report.equalAsNumbers.includes(i);
            return (
              <g key={i}>
                <text x={4} y={y + rowH * 0.68} fontSize={10} fill={same ? INK.fails : INK.dim}>
                  r{i + 1}
                </text>
                {r.digits.map((d, j) => (
                  <g key={j} onClick={() => bump(i, j)} style={{ cursor: 'pointer' }}>
                    <rect
                      x={xOf(j) + 1}
                      y={y + 1}
                      width={cell - 2}
                      height={rowH - 2}
                      rx={3}
                      fill={INK.panel}
                      stroke={i === j ? INK.highlight : same ? INK.fails : 'transparent'}
                      strokeWidth={i === j ? 2 : 1}
                    />
                    <text x={xOf(j) + cell / 2} y={y + rowH * 0.68} fontSize={Math.min(13, rowH * 0.55)} fill={INK.text} textAnchor="middle" fontFamily="monospace">
                      {d}
                    </text>
                  </g>
                ))}
                <g onClick={() => bump(i, 'tail')} style={{ cursor: 'pointer' }}>
                  <rect x={xOf(n) + 3} y={y + 1} width={TAIL_W - 6} height={rowH - 2} rx={3} fill={INK.panel} stroke={same ? INK.fails : 'transparent'} />
                  <text x={xOf(n) + TAIL_W / 2} y={y + rowH * 0.68} fontSize={Math.min(12, rowH * 0.5)} fill={INK.dim} textAnchor="middle" fontFamily="monospace">
                    {`${r.tail}${r.tail}${r.tail}…`}
                  </text>
                </g>
              </g>
            );
          })}
          {(() => {
            const y = TOP + n * rowH + 8;
            return (
              <g>
                <text x={4} y={y + rowH * 0.68} fontSize={10} fill={INK.second} fontWeight={600}>
                  D
                </text>
                {report.diagonal.digits.map((d, j) => (
                  <g key={j}>
                    <rect x={xOf(j) + 1} y={y + 1} width={cell - 2} height={rowH - 2} rx={3} fill="rgba(251, 191, 36, 0.15)" stroke={INK.second} />
                    <text x={xOf(j) + cell / 2} y={y + rowH * 0.68} fontSize={Math.min(13, rowH * 0.55)} fill={INK.second} textAnchor="middle" fontFamily="monospace">
                      {d}
                    </text>
                  </g>
                ))}
                <text x={xOf(n) + TAIL_W / 2} y={y + rowH * 0.68} fontSize={Math.min(12, rowH * 0.5)} fill={INK.second} textAnchor="middle" fontFamily="monospace">
                  {`${report.diagonal.tail}${report.diagonal.tail}${report.diagonal.tail}…`}
                </text>
                <text x={8} y={y + rowH + 16} fontSize={9} fill={INK.muted}>
                  D’s digit j = rule applied to row j’s digit j; after the list, the rule applied to 0
                </text>
              </g>
            );
          })()}
        </svg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="What the list holds"
          options={[
            { value: 'binary', label: 'Binary sequences' },
            { value: 'decimal', label: 'Decimal numbers' },
          ]}
          value={mode}
          onValueChange={setMode2}
        />
        {mode === 'decimal' && (
          <OptionGroup
            aria-label="Digit rule"
            options={[
              { value: 'five-four', label: 'Rule: 5, or 4 if the digit is 5' },
              { value: 'nine-minus', label: 'Rule: 9 − d' },
            ]}
            value={rule}
            onValueChange={setRule}
          />
        )}
        <LabeledSlider
          label="Rows in the list"
          min={2}
          max={8}
          value={Math.min(8, n)}
          onValueChange={(v) => {
            setRows(randomRows(v, base, seed));
            setAdded(0);
            setLastEdit(null);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setRows(randomRows(n, base, seed + 1));
              setAdded(0);
              setLastEdit(null);
            }}
          >
            Random list
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRows(trapRows(n, base));
              setAdded(0);
              setLastEdit(null);
            }}
          >
            The 0.4999… list
          </ActionButton>
          <ActionButton primary onClick={addDiagonal} disabled={n >= MAX_ROWS}>
            Add D to the list
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${report.differsOnDiagonal.filter(Boolean).length} of ${n}`} label="Rows D differs from at their own position" />
          <DemoStat value={twin ? `r${equalRow + 1}` : 'none'} label="Rows equal to D as numbers" alarming={twin} />
          <DemoStat value={RULE_TEXT[activeRule]} label="Rule for D’s digits" />
        </div>
        <DemoCallout tone={twin ? (mode === 'binary' ? 'amber' : 'rose') : 'emerald'}>
          {twin && mode === 'decimal' ? (
            <>
              D = {expansionText(report.diagonal)} differs from row {equalRow + 1} at position {equalRow + 1} as a string of digits, yet it is the same number: row {equalRow + 1} is{' '}
              {expansionText(rows[equalRow])}, and 0.x999… = 0.(x+1)000…. With the rule 9 − d the proof breaks here. Switch to “5, or 4 if the digit is 5”: D then has no 0s or 9s,
              only one decimal expansion, and differs from every row as a number.
            </>
          ) : twin ? (
            <>
              As a sequence of bits D is new: it differs from every row on the diagonal. Read as binary fractions, D = {expansionText(report.diagonal)} equals row {equalRow + 1},{' '}
              {expansionText(rows[equalRow])}. Cantor’s 1891 argument is about sequences, where this cannot happen; for real numbers the digits need the care of the decimal rule.
            </>
          ) : added > 0 ? (
            <>
              D was added as row {n}. The diagonal now runs through it too and makes a new D, different from all {n} rows. Adding the missing number never closes the gap: every list,
              however it is extended, misses its own diagonal.
            </>
          ) : (
            <>
              {lastEdit && lastEdit[0] === lastEdit[1] && lastEdit[0] < n
                ? `You changed row ${lastEdit[0] + 1}’s diagonal digit to ${digitAt(rows[lastEdit[0]], lastEdit[0])}, and D’s digit ${lastEdit[0] + 1} moved with it, to ${report.diagonal.digits[lastEdit[0]]}. `
                : lastEdit
                  ? 'That digit is off the diagonal, so D did not change. '
                  : ''}
              D differs from row 1 at digit 1, from row 2 at digit 2, and so on down the list, so D is not on it.{' '}
              {mode === 'decimal' && rule === 'five-four' ? 'D uses only the digits 4 and 5, so it has one expansion and differs from every row as a number too. ' : ''}
              The same works on any list, finite or infinite: no list of {mode === 'binary' ? 'binary sequences' : 'real numbers'} can contain them all.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each row is an infinite expansion: the digits shown, then the last column’s digit repeated forever. The list is treated as continuing with 0.000… rows, so D continues with the
          rule applied to 0. Rows are compared with D exactly, as fractions.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
