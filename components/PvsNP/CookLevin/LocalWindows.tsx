'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { EQUAL_BLOCKS, INCREMENT, PALINDROME, statesOf, symbolsOf, type TuringMachine } from '@/lib/pnp/turing';
import {
  headCell,
  illegalWindows,
  legalWindows,
  runTableau,
  startsCorrectly,
  tableauAccepts,
  windowAt,
  windowKey,
  type Cell,
  type Tableau,
} from '@/lib/pnp/cook-levin';
import { INK, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { CELL_FONT, WindowChip, drawCell, showCell, showSymbol } from './shared';

/**
 * The space–time tableau of a run, and the fact the Cook–Levin theorem
 * rests on: whether a grid of symbols is a genuine computation can be
 * checked through 2 × 3 windows, one at a time. The reader points at a cell
 * to see the three cells that determine it, then damages the tableau and
 * watches exactly the windows around the damage fail.
 */

const MACHINE_CHOICES: Array<{ machine: TuringMachine; input: string }> = [
  { machine: PALINDROME, input: '0110' },
  { machine: INCREMENT, input: '1011' },
  { machine: EQUAL_BLOCKS, input: 'aabb' },
];
const MACHINE_OPTIONS = MACHINE_CHOICES.map((c, i) => ({ value: i, label: c.machine.name }));
const MAX_INPUT = 6;
const MAX_LISTED = 600;

const ROW_H = 22;
const TOP = 22;
const LEFT = 36;
const RIGHT = 8;

function grid(width: number, cols: number) {
  const cellW = Math.min(84, (width - LEFT - RIGHT) / cols);
  const x0 = LEFT + (width - LEFT - RIGHT - cellW * cols) / 2;
  return { cellW, x0 };
}

export function LocalWindows() {
  const [which, setWhich] = useState(0);
  const [input, setInput] = useState(MACHINE_CHOICES[0].input);
  const [edits, setEdits] = useState<Record<string, Cell>>({});
  const [selected, setSelected] = useState<{ t: number; c: number }>({ t: 1, c: 1 });
  const [mode, setMode] = useState<'inspect' | 'corrupt'>('inspect');
  const [paintSymbol, setPaintSymbol] = useState('1');
  const [paintState, setPaintState] = useState('');
  const [listAll, setListAll] = useState(false);
  const [pulse, setPulse] = useState(0);

  const machine = MACHINE_CHOICES[which].machine;
  const symbols = useMemo(() => symbolsOf(machine), [machine]);
  const states = useMemo(() => statesOf(machine), [machine]);
  const colourOf = useMemo(
    () => (state: string) => (state === machine.accept ? INK.yes : state === machine.reject ? INK.hard : INK.accent),
    [machine],
  );

  const legal = useMemo(() => legalWindows(machine), [machine]);
  /** For each top row of a window, the contents the rule table allows directly below its middle cell. */
  const allowedBelow = useMemo(() => {
    const map = new Map<string, Set<Cell>>();
    for (const w of legal.values()) {
      const key = windowKey(w.slice(0, 3));
      if (!map.has(key)) map.set(key, new Set());
      map.get(key)!.add(w[4]);
    }
    return map;
  }, [legal]);

  const base = useMemo(() => runTableau(machine, input), [machine, input]);
  const tab: Tableau = useMemo(
    () => ({
      lo: base.lo,
      rows: base.rows.map((row, t) => row.map((cell, c) => edits[`${t},${c}`] ?? cell)),
    }),
    [base, edits],
  );
  const rows = tab.rows.length;
  const cols = tab.rows[0].length;
  const bad = useMemo(() => illegalWindows(legal, tab), [legal, tab]);
  const startOk = startsCorrectly(machine, input, tab);
  const valid = startOk && bad.length === 0;
  const accepted = tableauAccepts(machine, base);
  const edited = Object.keys(edits).length;

  /** The distinct windows of the genuine run, in order of first use. */
  const used = useMemo(() => {
    const map = new Map<string, Cell[]>();
    for (let t = 0; t + 1 < base.rows.length; t++) {
      for (let c = 0; c < base.rows[0].length; c++) {
        const w = windowAt(base, t, c);
        if (!map.has(windowKey(w))) map.set(windowKey(w), w);
      }
    }
    return map;
  }, [base]);
  const listed = useMemo(() => {
    const first = [...used.entries()].map(([key, cells]) => ({ key, cells, used: true }));
    if (!listAll) return first;
    const rest = [...legal.entries()].filter(([key]) => !used.has(key)).map(([key, cells]) => ({ key, cells, used: false }));
    return [...first, ...rest].slice(0, MAX_LISTED);
  }, [used, legal, listAll]);

  const sel = { t: Math.min(selected.t, rows - 1), c: Math.min(selected.c, cols - 1) };
  const selWindow = sel.t > 0 ? windowAt(tab, sel.t - 1, sel.c) : null;
  const selLegal = selWindow ? legal.has(windowKey(selWindow)) : true;
  const selAllowed = selWindow ? [...(allowedBelow.get(windowKey(selWindow.slice(0, 3))) ?? [])] : [];

  useAnimationLoop((dt) => setPulse((p) => (p + dt * 3) % (2 * Math.PI)), !valid);

  const canvasRef = useCanvas(
    (ctx, width) => {
      const { cellW, x0 } = grid(width, cols);
      const xOf = (c: number) => x0 + c * cellW;
      const yOf = (t: number) => TOP + t * ROW_H;

      // Column and row headings.
      ctx.font = `10px ${CELL_FONT}`;
      ctx.fillStyle = INK.dim;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      for (let c = 0; c < cols; c++) ctx.fillText(String(tab.lo + c), xOf(c) + cellW / 2, TOP - 10);
      ctx.textAlign = 'right';
      for (let t = 0; t < rows; t++) {
        if (rows <= 16 || t % 2 === 0 || t === rows - 1) ctx.fillText(`t=${t}`, x0 - 5, yOf(t) + ROW_H / 2);
      }

      for (let t = 0; t < rows; t++) {
        for (let c = 0; c < cols; c++) {
          drawCell(ctx, xOf(c), yOf(t), cellW, ROW_H, tab.rows[t][c], colourOf);
          if (edits[`${t},${c}`] !== undefined) {
            ctx.fillStyle = INK.witness;
            ctx.beginPath();
            ctx.moveTo(xOf(c) + cellW - 9, yOf(t) + 1);
            ctx.lineTo(xOf(c) + cellW - 1, yOf(t) + 1);
            ctx.lineTo(xOf(c) + cellW - 1, yOf(t) + 9);
            ctx.fill();
          }
        }
      }

      // Illegal windows pulse in rose.
      const glow = 0.45 + 0.4 * Math.sin(pulse);
      ctx.save();
      for (const [t, c] of bad) {
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = INK.hard;
        ctx.fillRect(xOf(c), yOf(t + 1), cellW, ROW_H);
      }
      ctx.globalAlpha = glow;
      ctx.strokeStyle = INK.hard;
      ctx.lineWidth = 2;
      for (const [t, c] of bad) {
        const from = Math.max(0, c - 1);
        const to = Math.min(cols - 1, c + 1);
        ctx.strokeRect(xOf(from) + 1, yOf(t) + 1, (to - from + 1) * cellW - 2, 2 * ROW_H - 2);
      }
      if (!startOk) ctx.strokeRect(xOf(0) + 1, yOf(0) + 1, cols * cellW - 2, ROW_H - 2);
      ctx.restore();

      // The selected cell, the three above it, and the window they sit in.
      ctx.save();
      if (sel.t > 0) {
        const from = Math.max(0, sel.c - 1);
        const to = Math.min(cols - 1, sel.c + 1);
        ctx.fillStyle = INK.easySoft;
        ctx.fillRect(xOf(from), yOf(sel.t - 1), (to - from + 1) * cellW, ROW_H);
        ctx.strokeStyle = INK.easy;
        ctx.lineWidth = 2;
        ctx.strokeRect(xOf(from) + 1, yOf(sel.t - 1) + 1, (to - from + 1) * cellW - 2, ROW_H - 2);
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = selLegal ? INK.accent : INK.hard;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(xOf(from) - 1.5, yOf(sel.t - 1) - 1.5, (to - from + 1) * cellW + 3, 2 * ROW_H + 3);
        ctx.setLineDash([]);
      }
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.strokeRect(xOf(sel.c) + 2, yOf(sel.t) + 2, cellW - 4, ROW_H - 4);
      ctx.restore();
    },
    [tab, edits, bad, startOk, sel.t, sel.c, selLegal, colourOf, pulse, rows, cols],
  );

  const cellAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const { cellW, x0 } = grid(e.currentTarget.clientWidth, cols);
    const c = Math.floor((px - x0) / cellW);
    const t = Math.floor((py - TOP) / ROW_H);
    return c >= 0 && c < cols && t >= 0 && t < rows ? { t, c } : null;
  };

  const choose = (index: number) => {
    setWhich(index);
    setInput(MACHINE_CHOICES[index].input);
    setEdits({});
    setSelected({ t: 1, c: 1 });
    setPaintSymbol(MACHINE_CHOICES[index].machine.inputAlphabet[0]);
    setPaintState('');
  };

  const paint = paintState === '' ? paintSymbol : headCell(paintState, paintSymbol);

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className={`block w-full ${mode === 'corrupt' ? 'cursor-crosshair' : 'cursor-pointer'}`}
          style={{ height: TOP + rows * ROW_H + 8 }}
          role="img"
          aria-label={`Space–time tableau of the machine ${machine.name} on input ${input || 'empty'}: ${rows} rows by ${cols} columns. ${
            valid ? 'Every window is legal.' : `${bad.length} windows are illegal.`
          }`}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse' || mode !== 'inspect') return;
            const hit = cellAt(e);
            if (hit && (hit.t !== sel.t || hit.c !== sel.c)) setSelected(hit);
          }}
          onPointerDown={(e) => {
            const hit = cellAt(e);
            if (!hit) return;
            setSelected(hit);
            if (mode === 'corrupt') {
              const key = `${hit.t},${hit.c}`;
              setEdits((prev) => {
                const next = { ...prev };
                if (paint === base.rows[hit.t][hit.c]) delete next[key];
                else next[key] = paint;
                return next;
              });
            }
          }}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          <OptionGroup options={MACHINE_OPTIONS} value={which} onValueChange={choose} aria-label="Machine" />
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Input
            <input
              type="text"
              value={input}
              maxLength={MAX_INPUT}
              spellCheck={false}
              autoCapitalize="off"
              onChange={(e) => {
                const next = [...e.target.value].filter((ch) => machine.inputAlphabet.includes(ch)).join('').slice(0, MAX_INPUT);
                setInput(next);
                setEdits({});
              }}
              className="h-8 w-28 rounded-md border bg-background px-2 font-mono text-sm text-foreground"
              aria-label={`Input string, up to ${MAX_INPUT} symbols from ${machine.inputAlphabet.join(' and ')}`}
            />
          </label>
          <OptionGroup
            options={[
              { value: 'inspect', label: 'Inspect' },
              { value: 'corrupt', label: 'Corrupt a cell', tone: 'rose' },
            ]}
            value={mode}
            onValueChange={setMode}
            aria-label="What tapping a cell does"
          />
          <ActionButton onClick={() => setEdits({})} disabled={edited === 0}>
            Repair
          </ActionButton>
        </div>

        {mode === 'corrupt' && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <span>Tap a cell to overwrite it with</span>
            <OptionGroup
              options={symbols.map((s) => ({ value: s, label: showSymbol(s) }))}
              value={paintSymbol}
              onValueChange={setPaintSymbol}
              aria-label="Symbol to write"
            />
            <label className="flex items-center gap-2">
              head
              <select
                value={paintState}
                onChange={(e) => setPaintState(e.target.value)}
                className="h-8 rounded-md border bg-background px-2 text-sm text-foreground"
                aria-label="State of a head to place on the cell, if any"
              >
                <option value="">none</option>
                {states.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${rows} × ${cols}`} label="tableau: time steps × tape cells" tone="cyan" />
          <DemoStat value={(rows - 1) * cols} label="windows checked, one per cell below row 0" tone="cyan" />
          <DemoStat value={`${used.size} of ${legal.size.toLocaleString('en-US')}`} label="of this machine’s legal windows appear in the run" />
          <DemoStat value={bad.length} label="illegal windows right now" alarming={bad.length > 0} tone="emerald" />
        </div>

        <DemoCallout tone={!selLegal ? 'rose' : 'cyan'}>
          {sel.t === 0 ? (
            <>
              Row 0 has nothing above it. It is checked against the input instead: the machine in state{' '}
              <code>{machine.start}</code> on the first symbol, the rest of the input to its right, blanks beyond.{' '}
              {startOk ? 'It matches.' : 'It no longer matches, so this is not a run on this input.'}
            </>
          ) : (
            <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
              {selWindow && <WindowChip cells={selWindow} colourOf={colourOf} tone={selLegal ? 'used' : 'bad'} />}
              <span className="min-w-0 flex-1 basis-56">
                The cell at time {sel.t}, position {tab.lo + sel.c} holds <code>{showCell(tab.rows[sel.t][sel.c])}</code>.
                The three cells above it read{' '}
                <code>{selWindow!.slice(0, 3).map(showCell).join('  ')}</code>, and with that above, the rule table
                allows{' '}
                {selAllowed.length === 0 ? (
                  <>nothing at all below (no genuine row looks like that).</>
                ) : (
                  <>
                    only <code>{selAllowed.map(showCell).join(' or ')}</code> below the middle.
                  </>
                )}{' '}
                {selLegal ? 'This window is legal.' : 'No step of this machine produces this window.'}
              </span>
            </span>
          )}
        </DemoCallout>

        <DemoCallout tone={valid ? 'emerald' : 'rose'}>
          {valid ? (
            <>
              Row 0 is the start configuration and all {(rows - 1) * cols} windows are legal, so this grid is a genuine
              run: the machine {accepted ? 'accepts' : 'rejects'} after {rows - 1} steps. No check looked at more than
              six cells.
            </>
          ) : (
            <>
              {edited} edited {edited === 1 ? 'cell' : 'cells'}: {bad.length} illegal{' '}
              {bad.length === 1 ? 'window' : 'windows'}
              {startOk ? '' : ' and a wrong first row'}. Every failing window touches an edited cell; the rest of the
              grid still passes. One failed local check is enough to reject the whole tableau.
            </>
          )}
        </DemoCallout>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {listAll
                ? `Legal windows of this machine${legal.size > MAX_LISTED ? ` (first ${MAX_LISTED} of ${legal.size.toLocaleString('en-US')})` : ` (${legal.size})`}, the ones this run uses first, outlined in sky`
                : `The ${used.size} different windows this run uses`}
            </span>
            <OptionGroup
              options={[
                { value: 0, label: 'Used in this run' },
                { value: 1, label: `All ${legal.size.toLocaleString('en-US')} legal` },
              ]}
              value={listAll ? 1 : 0}
              onValueChange={(v) => setListAll(v === 1)}
              aria-label="Which windows to list"
            />
          </div>
          <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto rounded-lg border p-2" style={{ background: INK.background }}>
            {listed.map((w) => (
              <WindowChip key={w.key} cells={w.cells} colourOf={colourOf} tone={w.used ? 'used' : 'plain'} />
            ))}
          </div>
        </div>

        <DemoNote>
          Row t is the tape at time t; time runs downwards. The tinted cell is under the head and names the
          machine’s state (emerald once it accepts, rose if it rejects); □ is a blank. The sky bar marks the three
          cells that determine the selected one, and the dashed box is the 2 × 3 window around them. Cells beyond the
          edge of the grid count as blank. Inputs are capped at {MAX_INPUT} symbols so that the whole run fits on
          screen.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
