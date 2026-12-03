'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { freshSeed, randomInt, seededRng } from '@/lib/crypto/random';
import { antidiagonal, differences, expansion, flipDigit, type DigitMode } from '@/lib/set-theory/diagonal';
import { INK } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useSteps } from './useSteps';

/**
 * Demo 1, "Diagonalise any list". A list of infinite binary sequences (or decimal expansions), of
 * which the first few digits are shown. Play walks down the diagonal: digit n of row n lights up in
 * yellow, is changed, and the changed digit is written into a new row underneath. Then the new row is
 * compared with each row in turn, and the digit where they must differ is joined by a line. "Add the
 * new row" puts it at the top of the list and runs the diagonal again: the list never catches up.
 * Every cell is a button (tap to change the digit); a row can also be typed.
 */

const WIDTH = 16; // digits stored per row, and the most rows the window holds
const START_ROWS = 10;
const CELL = 24;
const LABEL_W = 46;
const VERDICT_W = 70;
const HEAD = 22;
const GAP = 16;

type Preset = 'random' | 'fractions' | 'same' | 'counting';

function makeRows(preset: Preset, mode: DigitMode, seed: number): number[][] {
  const base = mode === 'binary' ? 2 : 10;
  if (preset === 'random') {
    const rng = seededRng(seed);
    return Array.from({ length: START_ROWS }, () => Array.from({ length: WIDTH }, () => randomInt(rng, base)));
  }
  if (preset === 'fractions') return Array.from({ length: 12 }, (_, k) => expansion(k, 12, base, WIDTH)!);
  if (preset === 'same') {
    const row = expansion(1, mode === 'binary' ? 3 : 7, base, WIDTH)!;
    return Array.from({ length: START_ROWS }, () => row.slice());
  }
  // Row k is the number k written in the base, units digit first: every pattern that ends in 0s appears.
  return Array.from({ length: START_ROWS }, (_, k) => {
    const row = new Array(WIDTH).fill(0);
    let v = k;
    for (let i = 0; v > 0 && i < WIDTH; i++) {
      row[i] = v % base;
      v = Math.floor(v / base);
    }
    return row;
  });
}

export function DiagonaliseAnyList() {
  const [mode, setMode] = useState<DigitMode>('binary');
  const [preset, setPreset] = useState<Preset>('random');
  const [seed, setSeed] = useState(20240);
  const [rows, setRows] = useState<number[][]>(() => makeRows('random', 'binary', 20240));
  const [added, setAdded] = useState(0);
  const [edited, setEdited] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [typed, setTyped] = useState('');

  const R = rows.length;
  const walk = useSteps(2 * R, 3);
  const done = walk.step >= 2 * R;
  const diagDone = Math.min(walk.step, R);
  const compared = Math.max(0, walk.step - R);

  const fresh = useMemo(() => antidiagonal(rows, mode) ?? [], [rows, mode]);
  const diffs = useMemo(() => differences(rows, fresh), [rows, fresh]);
  const base = mode === 'binary' ? 2 : 10;

  const load = (p: Preset, m: DigitMode, s: number) => {
    setRows(makeRows(p, m, s));
    setAdded(0);
    setEdited(false);
    setEditing(null);
    setTyped('');
    walk.finish();
  };

  const changeCell = (r: number, c: number) => {
    setRows((old) => old.map((row, i) => (i === r ? row.map((d, j) => (j === c ? (d + 1) % base : d)) : row)));
    setEdited(true);
    walk.finish();
  };

  const typeRow = (text: string) => {
    setTyped(text);
    if (editing === null) return;
    const digits = text
      .replace(/^0[.,]/, '')
      .split('')
      .filter((ch) => /\d/.test(ch))
      .map(Number)
      .filter((d) => d < base)
      .slice(0, WIDTH);
    setRows((old) => old.map((row, i) => (i === editing ? row.map((d, j) => (j < digits.length ? digits[j] : d)) : row)));
    setEdited(true);
    walk.finish();
  };

  const addFresh = () => {
    const row = fresh.concat(new Array(WIDTH - fresh.length).fill(0));
    setRows((old) => [row, ...old]);
    setAdded((a) => a + 1);
    setEditing(null);
    walk.reset();
    walk.toggle();
  };

  // Geometry of the SVG (view-box units).
  const width = LABEL_W + (R + 1) * CELL + VERDICT_W;
  const freshY = HEAD + R * CELL + GAP;
  const height = freshY + CELL + 8;
  const cx = (c: number) => LABEL_W + c * CELL + CELL / 2;
  const cy = (r: number) => HEAD + r * CELL + CELL / 2;

  const current = walk.step === 0 || done ? null : walk.step <= R ? { kind: 'diag' as const, n: walk.step - 1 } : { kind: 'cmp' as const, n: walk.step - R - 1 };

  const callout = (() => {
    if (done)
      return preset === 'counting' && added === 0 && !edited
        ? `The new row differs from all ${R} rows. Continued for ever, this list holds every pattern that ends in endless 0s, yet the new row is ${
            mode === 'binary' ? '1111…' : '5555…'
          }, which never settles into 0s: row k is the number k − 1, which has fewer than k digits, so digit k of row k is always 0.`
        : `The new row differs from all ${R} rows, each at its own diagonal digit. On paper the list goes on for ever and the same move works on every row, so no list of infinite sequences can contain them all.`;
    if (!current)
      return `Press Play or Step. The diagonal reads digit 1 of row 1, digit 2 of row 2, and so on, changing each digit it reads${
        mode === 'decimal' ? ' (to 5, or to 4 if it was 5)' : ' (0 becomes 1, 1 becomes 0)'
      }, and writes the changed digits into a new row.`;
    const n = current.n;
    if (current.kind === 'diag')
      return `Row ${n + 1}, digit ${n + 1} is ${rows[n][n]}, so digit ${n + 1} of the new row is ${flipDigit(rows[n][n], mode)}. Whatever comes later, the new row already differs from row ${n + 1}.`;
    const first = diffs[n];
    return `Row ${n + 1} has ${rows[n][n]} at digit ${n + 1}; the new row has ${fresh[n]}. They differ, so the new row is not row ${n + 1}${
      first !== null && first < n ? ` (they first differ even earlier, at digit ${first + 1})` : ''
    }.`;
  })();

  return (
    <DemoFrame>
      <div className="space-y-3 border-b p-3">
        <OptionGroup
          aria-label="Digits"
          options={[
            { value: 'binary', label: 'Binary sequences' },
            { value: 'decimal', label: 'Decimal expansions' },
          ]}
          value={mode}
          onValueChange={(m) => {
            setMode(m);
            load(preset, m, seed);
          }}
        />
        <OptionGroup
          aria-label="Start from a list"
          options={[
            { value: 'random', label: 'Random list' },
            { value: 'fractions', label: 'Twelfths k/12' },
            { value: 'same', label: 'All rows equal' },
            { value: 'counting', label: 'Every finite pattern' },
          ]}
          value={preset}
          onValueChange={(p) => {
            const s = p === 'random' ? freshSeed() : seed;
            setSeed(s);
            setPreset(p);
            load(p, mode, s);
          }}
        />
        {preset === 'random' && (
          <ActionButton
            onClick={() => {
              const s = freshSeed();
              setSeed(s);
              load('random', mode, s);
            }}
          >
            New random list
          </ActionButton>
        )}
      </div>

      <div className="overflow-x-auto" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto block w-full" style={{ maxWidth: width * 1.5 }} role="group" aria-label="The list, one row per line, with the new row underneath">
          {/* Column numbers */}
          {Array.from({ length: R }, (_, c) => (
            <text key={c} x={cx(c)} y={14} textAnchor="middle" fontSize={10} fill={INK.muted}>
              {c + 1}
            </text>
          ))}
          <text x={cx(R)} y={14} textAnchor="middle" fontSize={10} fill={INK.muted}>
            …
          </text>

          {rows.map((row, r) => {
            const ruledOut = r < compared;
            const isCurrentCmp = current?.kind === 'cmp' && current.n === r;
            return (
              <g key={r}>
                <rect
                  x={2}
                  y={cy(r) - CELL / 2 + 2}
                  width={LABEL_W - 6}
                  height={CELL - 4}
                  rx={4}
                  fill={editing === r ? INK.accentSoft : 'transparent'}
                  stroke={editing === r ? INK.handle : 'transparent'}
                  role="button"
                  tabIndex={0}
                  aria-label={`Row ${r + 1}${editing === r ? ', being edited' : ''}. Press to type this row.`}
                  aria-pressed={editing === r}
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    setEditing(editing === r ? null : r);
                    setTyped(editing === r ? '' : row.join(''));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setEditing(editing === r ? null : r);
                      setTyped(editing === r ? '' : row.join(''));
                    }
                  }}
                />
                <text x={8} y={cy(r) + 4} fontSize={11} fill={r < added ? INK.diagonal : INK.muted} pointerEvents="none">
                  {r + 1}
                  {mode === 'decimal' ? '  0.' : ''}
                </text>
                {row.slice(0, R).map((d, c) => {
                  const onDiag = c === r;
                  const flipped = onDiag && r < diagDone;
                  const isNow = onDiag && current?.kind === 'diag' && current.n === r;
                  const witness = onDiag && (isCurrentCmp || ruledOut);
                  return (
                    <g
                      key={c}
                      role="button"
                      tabIndex={0}
                      aria-label={`Row ${r + 1}, digit ${c + 1}: ${d}. Press to change it.`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => changeCell(r, c)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          changeCell(r, c);
                        }
                      }}
                    >
                      <rect
                        x={cx(c) - CELL / 2 + 1.5}
                        y={cy(r) - CELL / 2 + 1.5}
                        width={CELL - 3}
                        height={CELL - 3}
                        rx={3}
                        fill={isNow ? INK.diagonal : flipped ? INK.diagonalSoft : onDiag ? 'rgba(250, 204, 21, 0.07)' : INK.universeSoft}
                        stroke={witness && isCurrentCmp ? INK.diagonal : 'transparent'}
                        strokeWidth={2}
                      />
                      <text
                        x={cx(c)}
                        y={cy(r) + 4.5}
                        textAnchor="middle"
                        fontSize={13}
                        fontFamily="ui-monospace, monospace"
                        fill={isNow ? INK.background : flipped ? INK.diagonal : INK.text}
                        fontWeight={onDiag ? 700 : 400}
                        pointerEvents="none"
                      >
                        {d}
                      </text>
                    </g>
                  );
                })}
                <text x={cx(R)} y={cy(r) + 4} textAnchor="middle" fontSize={12} fill={INK.dim}>
                  …
                </text>
                {ruledOut && (
                  <text x={LABEL_W + (R + 1) * CELL + 6} y={cy(r) + 4} fontSize={10} fill={isCurrentCmp ? INK.diagonal : INK.good}>
                    ≠ at {r + 1}
                  </text>
                )}
              </g>
            );
          })}

          {/* The new row */}
          <line x1={LABEL_W} x2={LABEL_W + R * CELL} y1={freshY - GAP / 2} y2={freshY - GAP / 2} stroke={INK.grid} />
          <text x={8} y={freshY + CELL / 2 + 4} fontSize={11} fill={INK.diagonal} fontWeight={700}>
            new{mode === 'decimal' ? ' 0.' : ''}
          </text>
          {Array.from({ length: R }, (_, c) => {
            const shown = c < diagDone;
            const ringed = current?.kind === 'cmp' && current.n === c;
            return (
              <g key={c}>
                <rect
                  x={cx(c) - CELL / 2 + 1.5}
                  y={freshY + 1.5}
                  width={CELL - 3}
                  height={CELL - 3}
                  rx={3}
                  fill={shown ? INK.diagonalSoft : 'transparent'}
                  stroke={ringed ? INK.diagonal : INK.grid}
                  strokeWidth={ringed ? 2 : 1}
                  strokeDasharray={shown ? undefined : '3 3'}
                />
                {shown && (
                  <text x={cx(c)} y={freshY + CELL / 2 + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fontFamily="ui-monospace, monospace" fill={INK.diagonal}>
                    {fresh[c]}
                  </text>
                )}
              </g>
            );
          })}
          {diagDone === R && (
            <text x={cx(R)} y={freshY + CELL / 2 + 4} textAnchor="middle" fontSize={12} fill={INK.dim}>
              …
            </text>
          )}

          {/* The connecting highlight for the row being compared */}
          {current?.kind === 'cmp' && (
            <line
              x1={cx(current.n)}
              x2={cx(current.n)}
              y1={cy(current.n) + CELL / 2 - 1}
              y2={freshY + 1}
              stroke={INK.diagonal}
              strokeWidth={2}
              strokeDasharray="4 3"
            />
          )}
        </svg>
      </div>

      <DemoControls>
        <SimButtons running={walk.running} onToggle={walk.toggle} onStep={walk.stepOnce} onReset={walk.reset}>
          <ActionButton onClick={addFresh} disabled={!done || R >= WIDTH} primary={done && R < WIDTH}>
            Add the new row to the top
          </ActionButton>
        </SimButtons>
        <DemoCallout tone="amber">{callout}</DemoCallout>
        {editing !== null && (
          <label className="flex flex-wrap items-center gap-2 text-sm">
            <span>Type row {editing + 1}:</span>
            <input
              value={typed}
              onChange={(e) => typeRow(e.target.value)}
              inputMode="numeric"
              className="w-full max-w-xs rounded-md border bg-background px-2 py-1 font-mono text-sm"
              aria-label={`Digits for row ${editing + 1}, ${mode === 'binary' ? '0 and 1 only' : '0 to 9'}`}
            />
          </label>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={R} label="rows in the list (window)" />
          <DemoStat value={`${diagDone} of ${R}`} label="diagonal digits changed" />
          <DemoStat value={`${compared} of ${R}`} label="rows checked: all differ" tone={compared === R ? 'emerald' : undefined} />
          <DemoStat value={added} label="new rows added so far" />
        </div>
        {R >= WIDTH && done && (
          <DemoNote>The window is full at {WIDTH} rows. On paper there is no last row, and the move works on every one of them.</DemoNote>
        )}
        <Legend>
          <Key colour={INK.diagonal}>the diagonal, the changed digits, and the new row</Key>
          <Key colour={INK.good}>rows the new row has been checked against</Key>
        </Legend>
        <DemoNote>
          Tap any digit to change it, or tap a row number to type that row. Each row goes on for ever; only its first digits are shown, and the diagonal needs only
          digit n of row n. A new row added to the list continues with 0s (any continuation would do).{' '}
          {mode === 'decimal'
            ? 'In decimals the new digits are only 4s and 5s: 0.4999… and 0.5000… are the same number, but an expansion made of 4s and 5s is the only one its number has, so a different expansion really is a different number.'
            : 'Read as binary fractions 0.b₁b₂b₃…, the rows are points of [0, 1].'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
