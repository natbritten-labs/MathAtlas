'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ENGLISH_FREQUENCIES } from '@/lib/crypto/english';
import { chooseLength, primitiveKey, shiftedCounts, solveColumn, splitColumns } from '@/lib/crypto/vigenere';
import { RunText } from '../Classical/shared';
import { INK, MONO, drawAxes, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { ALPHABET, MAX_KEY_LENGTH, fmt } from './shared';

/**
 * Solving the columns. With a key length L, column k (letters k, k + L, k + 2L, …) is a Caesar cipher.
 * The reader slides the column's letter counts against English, or presses Auto for the shift with the
 * smallest chi-squared; each solved column fills in one key letter and every L-th letter of the message.
 * Solve all walks through every column, sweeping all 26 shifts of each.
 */

/** Seconds to sweep the 26 shifts of one column in Solve all. */
const SWEEP_SECONDS = 0.9;

function ColumnChart({ counts, shift }: { counts: number[]; shift: number }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      const total = counts.reduce((s, c) => s + c, 0);
      if (total === 0) {
        label(ctx, 'This column is empty.', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const freq = counts.map((c) => c / total);
      const top = Math.max(0.15, Math.ceil(Math.max(...freq) * 20) / 20);
      const plot = makePlot(w, h, [0, 26], [0, top], { left: 40, right: 8, top: 22, bottom: 24 });
      const yTicks: number[] = [];
      for (let t = 0; t <= top + 1e-9; t += 0.05) yTicks.push(Number(t.toFixed(2)));
      drawAxes(ctx, plot, [], yTicks, { fmtY: (t) => `${Math.round(t * 100)}%` });
      const bw = plot.width / 26;
      for (let i = 0; i < 26; i++) {
        const y = plot.y(freq[i]);
        ctx.fillStyle = INK.attack;
        ctx.fillRect(plot.x(i) + bw * 0.2, y, bw * 0.6, plot.y(0) - y);
        // English, as an outline.
        const ye = plot.y(ENGLISH_FREQUENCIES[i]);
        ctx.strokeStyle = INK.plain;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(plot.x(i) + bw * 0.12, ye, bw * 0.76, plot.y(0) - ye);
        ctx.font = MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = INK.plain;
        ctx.fillText(ALPHABET[i].toLowerCase(), plot.x(i + 0.5), plot.y(0) + 3);
      }
      label(ctx, `column letters moved back by ${shift} (key letter ${ALPHABET[shift]})`, plot.left + 4, 10, INK.attack, 'left');
    },
    [counts, shift],
  );
  return (
    <canvas
      ref={ref}
      className="h-[200px] w-full"
      role="img"
      aria-label={`The column's letter frequencies, moved back by ${shift}, in red, against English letter frequencies outlined in blue.`}
    />
  );
}

function ChiChart({ chi, shift }: { chi: number[]; shift: number }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      const finite = chi.filter((c) => Number.isFinite(c));
      if (finite.length === 0) return;
      const hi = Math.max(...finite);
      let best = 0;
      for (let k = 1; k < 26; k++) if (chi[k] < chi[best]) best = k;
      const plot = makePlot(w, h, [0, 26], [0, hi * 1.08 || 1], { left: 40, right: 8, top: 18, bottom: 24 });
      drawAxes(ctx, plot, [], [0], { fmtY: () => '0' });
      const bw = plot.width / 26;
      for (let k = 0; k < 26; k++) {
        const y = plot.y(chi[k]);
        ctx.fillStyle = k === shift ? INK.key : k === best ? INK.accent : 'rgba(203, 213, 225, 0.35)';
        ctx.fillRect(plot.x(k) + bw * 0.2, y, bw * 0.6, plot.y(0) - y);
        ctx.font = MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = k === shift ? INK.key : INK.dim;
        ctx.fillText(ALPHABET[k], plot.x(k + 0.5), plot.y(0) + 3);
      }
      label(ctx, 'chi-squared for each key letter (smallest fits English best)', plot.left + 4, 8, INK.measured, 'left');
    },
    [chi, shift],
  );
  return (
    <canvas
      ref={ref}
      className="h-[150px] w-full"
      role="img"
      aria-label="Chi-squared against English for each of the 26 possible key letters of this column; the smallest bar is the best fit."
    />
  );
}

export function SolvePanel({
  cipherLetters,
  plainLetters,
  textLength,
  onTextLength,
  secretKey,
  reveal,
}: {
  cipherLetters: string;
  plainLetters: string;
  textLength: number;
  onTextLength: (n: number) => void;
  secretKey: string;
  reveal: boolean;
}) {
  const full = cipherLetters.length;
  const used = useMemo(() => cipherLetters.slice(0, Math.min(full, textLength)), [cipherLetters, full, textLength]);
  const choice = useMemo(() => chooseLength(used, MAX_KEY_LENGTH), [used]);
  const [override, setOverride] = useState<number | null>(null);
  const L = Math.max(1, Math.min(MAX_KEY_LENGTH, override ?? choice?.length ?? 1));

  const columns = useMemo(() => splitColumns(used, L), [used, L]);
  const solutions = useMemo(() => columns.map(solveColumn), [columns]);

  // The reader's shifts, reset when the length or the text changes (column 0 starts solved, as an example).
  const signature = `${L}|${used}`;
  const [state, setState] = useState<{ signature: string; shifts: (number | null)[] }>({ signature: '', shifts: [] });
  const shifts: (number | null)[] =
    state.signature === signature ? state.shifts : Array.from({ length: L }, (_, k) => (k === 0 ? solutions[0]?.shift ?? null : null));
  const setShifts = (next: (number | null)[]) => setState({ signature, shifts: next });
  const setShift = (k: number, v: number | null) => setShifts(shifts.map((s, i) => (i === k ? v : s)));

  const [selected, setSelected] = useState(0);
  const col = Math.min(selected, L - 1);

  // Solve all: sweep column `walk.col` through the shifts, then settle on the best and move on.
  const [running, setRunning] = useState(false);
  const walk = useRef({ col: 0, t: 0 });
  const [sweep, setSweep] = useState<number | null>(null);
  useAnimationLoop((dt) => {
    const w = walk.current;
    w.t += dt / SWEEP_SECONDS;
    if (w.t < 1) {
      setSelected(w.col);
      setSweep(Math.min(25, Math.floor(w.t * 26)));
      return;
    }
    const best = solutions[w.col]?.shift ?? null;
    const next = shifts.map((s, i) => (i === w.col ? best : s));
    setShifts(next);
    // Next unsolved column, or stop.
    let c = w.col + 1;
    while (c < L && next[c] !== null) c++;
    if (c >= L) {
      setRunning(false);
      setSweep(null);
      return;
    }
    walk.current = { col: c, t: 0 };
  }, running);

  const startWalk = () => {
    let c = 0;
    while (c < L && shifts[c] !== null) c++;
    if (c >= L) {
      // Everything is filled in: start again from scratch.
      setShifts(Array.from({ length: L }, () => null));
      c = 0;
    }
    walk.current = { col: c, t: 0 };
    setRunning(true);
  };
  const stepWalk = () => {
    let c = 0;
    while (c < L && shifts[c] !== null) c++;
    if (c < L) {
      setSelected(c);
      setShift(c, solutions[c]?.shift ?? null);
    }
  };

  const trial = sweep ?? shifts[col] ?? 0;
  const counts = useMemo(() => shiftedCounts(columns[col] ?? '', trial), [columns, col, trial]);
  const solved = shifts.filter((s) => s !== null).length;
  const recovered = shifts.map((s) => (s === null ? '?' : ALPHABET[s])).join('');
  const complete = solved === L;
  const decrypt = useMemo(() => {
    let out = '';
    for (let i = 0; i < used.length; i++) {
      const s = shifts[i % L];
      out += s === null ? '·' : ALPHABET[(used.charCodeAt(i) - 65 - s + 26) % 26];
    }
    return out;
  }, [used, shifts, L]);
  const correctLetters = useMemo(() => {
    let n = 0;
    for (let i = 0; i < decrypt.length; i++) if (decrypt[i] === plainLetters[i]) n++;
    return n;
  }, [decrypt, plainLetters]);

  const isMultiple = complete && primitiveKey(recovered).length < L && primitiveKey(recovered) === primitiveKey(secretKey);
  const keyMatches = complete && primitiveKey(recovered) === primitiveKey(secretKey);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <LabeledSlider
          label="Key length L"
          value={L}
          min={1}
          max={MAX_KEY_LENGTH}
          onValueChange={(v) => {
            setRunning(false);
            setSweep(null);
            setOverride(v);
          }}
          displayValue={choice && L === choice.length ? `${L} (Eve’s estimate)` : String(L)}
          tone="rose"
        />
        <LabeledSlider
          label="Ciphertext letters used"
          value={Math.min(full, textLength)}
          min={Math.min(40, full)}
          max={Math.max(Math.min(40, full) + 1, full)}
          disabled={full <= 40}
          onValueChange={(v) => {
            setRunning(false);
            setSweep(null);
            setOverride(null);
            onTextLength(v);
          }}
          displayValue={`${Math.min(full, textLength).toLocaleString('en-GB')} of ${full.toLocaleString('en-GB')}`}
          tone="rose"
        />
      </div>
      <div>
        <div className="mb-1 text-xs text-muted-foreground">Key letters, one per column (tap a column to work on it):</div>
        <div className="relative flex flex-wrap gap-1 overflow-x-auto">
          {shifts.map((s, k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setRunning(false);
                setSweep(null);
                setSelected(k);
              }}
              aria-pressed={k === col}
              aria-label={`Column ${k + 1}: ${s === null ? 'unsolved' : `key letter ${ALPHABET[s]}`}`}
              className="flex w-8 flex-col items-center rounded-md border py-0.5 font-mono"
              style={k === col ? { borderColor: INK.key, boxShadow: `0 0 0 1px ${INK.key}` } : undefined}
            >
              <span className="text-[9px] text-muted-foreground">{k + 1}</span>
              <span className="text-sm font-bold" style={{ color: s === null ? INK.dim : INK.attack }}>
                {s === null ? '?' : ALPHABET[s]}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-2 lg:grid-cols-2">
        <ColumnChart counts={counts} shift={trial} />
        <ChiChart chi={solutions[col]?.chi ?? []} shift={trial} />
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <LabeledSlider
          label={`Shift for column ${col + 1}`}
          value={trial}
          min={0}
          max={25}
          onValueChange={(v) => {
            setRunning(false);
            setSweep(null);
            setShift(col, v);
          }}
          displayValue={`${trial} (key letter ${ALPHABET[trial]})`}
          tone="amber"
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setRunning(false);
              setSweep(null);
              setShift(col, solutions[col]?.shift ?? null);
            }}
          >
            Auto (best chi-squared)
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              setSweep(null);
              setShift(col, null);
            }}
          >
            Clear column
          </ActionButton>
        </div>
      </div>
      <SimButtons
        running={running}
        onToggle={() => (running ? (setRunning(false), setSweep(null)) : startWalk())}
        onStep={stepWalk}
        onReset={() => {
          setRunning(false);
          setSweep(null);
          setShifts(Array.from({ length: L }, () => null));
        }}
        resetLabel="Clear all"
      >
        <span className="text-xs text-muted-foreground">Solve all:</span>
      </SimButtons>
      <div>
        <div className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">
          Eve’s decryption so far ({solved} of {L} columns)
        </div>
        <div className="relative max-h-40 overflow-y-auto whitespace-pre-wrap break-all rounded-lg border border-border/60 p-3 font-mono text-[13px] leading-relaxed">
          <RunText
            text={decrypt}
            styleOf={(i) => (decrypt[i] === '·' ? 'gap' : i % L === col ? 'col' : 'on')}
            styles={{ gap: { color: INK.dim }, on: { color: INK.plain }, col: { color: INK.plain, background: INK.keySoft } }}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DemoStat value={recovered} label="key so far" tone="rose" />
        <DemoStat value={fmt(solutions[col]?.chi[trial], 1)} label={`chi-squared of column ${col + 1} at this shift`} tone="amber" />
        <DemoStat value={(columns[col]?.length ?? 0).toLocaleString('en-GB')} label="letters in this column" />
        <DemoStat
          value={reveal ? `${used.length ? Math.round((100 * correctLetters) / used.length) : 0}%` : '—'}
          label={reveal ? 'letters right (checked against the message)' : 'letters right: reveal the keyword to check'}
          tone="cyan"
        />
      </div>
      <DemoCallout tone="rose">
        {used.length < 6
          ? 'Too few letters to attack: give Alice a longer message.'
          : !complete
            ? `Each column is one Caesar cipher on about ${Math.round(used.length / L)} letters. Slide its letters until the red bars sit inside the blue English outlines (a tall e, t and a; almost no j, q, x, z), or press Auto.${
                Math.round(used.length / L) < 25 ? ' Columns this short are only a few dozen letters of English: the best fit can be the wrong one.' : ''
              }`
            : reveal
              ? keyMatches
                ? isMultiple
                  ? `Recovered ${recovered}: the keyword ${secretKey} repeated, because ${L} is a multiple of its length. The message is fully decrypted.`
                  : `Recovered ${recovered}, and the true keyword is ${secretKey}: a match, found from the ciphertext alone.`
                : `Recovered ${recovered}, but the true keyword is ${secretKey}. ${
                    L % secretKey.length !== 0
                      ? `A length of ${L} is wrong, so the columns mix shifts and no single shift fits.`
                      : 'Some columns are too short for chi-squared to pick the right shift.'
                  }`
              : `All ${L} columns are filled in: the key reads ${recovered}. Does the decryption read as English? Reveal the keyword to check.`}
      </DemoCallout>
      <Legend>
        <Key colour={INK.attack}>the column’s letters (Eve’s guess)</Key>
        <Key colour={INK.plain}>English letter frequencies, and recovered plaintext</Key>
        <Key colour={INK.key}>the shift being tried</Key>
        <Key colour={INK.accent}>best chi-squared</Key>
      </Legend>
    </div>
  );
}
