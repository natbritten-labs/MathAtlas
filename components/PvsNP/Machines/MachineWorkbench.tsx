'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  BLANK,
  EQUAL_BLOCKS,
  INCREMENT,
  PALINDROME,
  history,
  isHalted,
  readSymbol,
  symbolsOf,
  type Move,
  type Transition,
  type TuringMachine,
} from '@/lib/pnp/turing';
import { createWorstCaseScan, fitSlope, summariseGrowth, type GrowthSummary, type WorstCaseScan } from '@/lib/pnp/machines';
import {
  INK,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { StateDiagram } from './StateDiagram';
import { count, drawCell, drawHead, show, symbolFill } from './shared';

/**
 * A Turing machine the reader can run, watch and reprogram: the tape, the
 * table (as a diagram or an editable grid), the whole computation as one
 * space–time picture, and the machine's worst-case running time measured by
 * trying every input of each length.
 */

const PRESETS: { machine: TuringMachine; input: string }[] = [
  { machine: PALINDROME, input: '0110' },
  { machine: INCREMENT, input: '1011' },
  { machine: EQUAL_BLOCKS, input: 'aabb' },
];

/** The run shown is cut off here; an edited machine may never halt. */
const MAX_STEPS = 400;
const MAX_INPUT = 14;
/** The measurement tries every input up to this length. */
const MAX_N = 12;
const SCAN_CAP = 2000;
const TAPE_HEIGHT = 96;
const TABLEAU_HEIGHT = 250;
const PLOT_HEIGHT = 250;
const CELL = 30;

const SPEEDS = [
  { value: 3, label: 'Slow' },
  { value: 10, label: 'Medium' },
  { value: 40, label: 'Fast' },
];
const VIEWS = [
  { value: 'diagram' as const, label: 'State diagram' },
  { value: 'table' as const, label: 'Rule table (editable)' },
];
const MOVES: { value: Move; label: string }[] = [
  { value: 'L', label: '← left' },
  { value: 'R', label: 'right →' },
  { value: 'S', label: 'stay' },
];

function withRule(m: TuringMachine, state: string, symbol: string, rule: Transition | null): TuringMachine {
  const row = { ...(m.rules[state] ?? {}) };
  if (rule) row[symbol] = [rule];
  else delete row[symbol];
  return { ...m, rules: { ...m.rules, [state]: row } };
}

function formula(g: GrowthSummary): string {
  const term = (k: number, unit: string, first: boolean) => {
    if (k === 0) return '';
    const size = Math.abs(k) === 1 && unit ? '' : String(Math.abs(k));
    return `${first ? (k < 0 ? '−' : '') : k < 0 ? ' − ' : ' + '}${size}${unit}`;
  };
  const build = (a: number, b: number, c: number) => {
    const first = term(a, 'n²', true);
    const second = term(b, 'n', first === '');
    return `${first}${second}${term(c, '', first + second === '')}` || '0';
  };
  if (Number.isInteger(g.a) && Number.isInteger(g.b)) return build(g.a, g.b, g.c);
  return `(${build(2 * g.a, 2 * g.b, 2 * g.c)})/2`;
}

export function MachineWorkbench() {
  const [preset, setPreset] = useState(0);
  const [tm, setTm] = useState<TuringMachine>(PRESETS[0].machine);
  const [input, setInput] = useState(PRESETS[0].input);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(10);
  const [view, setView] = useState<'diagram' | 'table'>('diagram');
  const [selected, setSelected] = useState<{ state: string; symbol: string } | null>(null);
  const [finished, setFinished] = useState<WorstCaseScan | null>(null);
  const [, setTick] = useState(0);

  const edited = tm !== PRESETS[preset].machine;
  const hist = useMemo(() => history(tm, input, MAX_STEPS), [tm, input]);
  const last = hist.length - 1;
  const now = Math.min(t, last);
  const config = hist[now];
  const halted = isHalted(tm, config);
  const cutOff = !isHalted(tm, hist[last]);
  const reading = readSymbol(config);
  const rule: Transition | undefined = halted ? undefined : tm.rules[config.state]?.[reading]?.[0];
  const activeTo = halted ? null : rule ? rule.next : tm.reject;

  const workingStates = useMemo(() => Object.keys(tm.rules), [tm]);
  const symbols = useMemo(() => {
    const all = symbolsOf(tm);
    return [...all.filter((s) => s !== BLANK), BLANK];
  }, [tm]);

  // The stretch of tape the whole run touches, so that neither picture jumps while it plays.
  const extent = useMemo(() => {
    let lo = 0;
    let hi = Math.max(0, input.length - 1);
    for (const c of hist) {
      lo = Math.min(lo, c.head);
      hi = Math.max(hi, c.head);
    }
    return { lo: lo - 1, hi: hi + 1 };
  }, [hist, input]);

  let visitedLo = 0;
  let visitedHi = 0;
  for (let i = 0; i <= now; i++) {
    visitedLo = Math.min(visitedLo, hist[i].head);
    visitedHi = Math.max(visitedHi, hist[i].head);
  }

  const restart = () => {
    setT(0);
    setPlaying(false);
  };
  const changeMachine = (next: TuringMachine) => {
    setTm(next);
    restart();
  };
  const choosePreset = (index: number) => {
    setPreset(index);
    setInput(PRESETS[index].input);
    setSelected(null);
    changeMachine(PRESETS[index].machine);
  };
  const changeInput = (raw: string) => {
    const allowed = new Set(tm.inputAlphabet);
    setInput([...raw].filter((ch) => allowed.has(ch)).join('').slice(0, MAX_INPUT));
    restart();
  };
  const editRule = (patch: Partial<Transition>) => {
    if (!selected) return;
    const base = tm.rules[selected.state]?.[selected.symbol]?.[0] ?? { write: selected.symbol, move: 'R' as Move, next: selected.state };
    changeMachine(withRule(tm, selected.state, selected.symbol, { ...base, ...patch }));
  };
  const addState = () => {
    let k = workingStates.length;
    while (tm.rules[`q${k}`] || `q${k}` === tm.accept || `q${k}` === tm.reject) k++;
    changeMachine({ ...tm, rules: { ...tm.rules, [`q${k}`]: {} } });
    setSelected({ state: `q${k}`, symbol: symbols[0] });
    setView('table');
  };

  const acc = useRef(0);
  useAnimationLoop((dt) => {
    acc.current += dt * speed;
    const steps = Math.floor(acc.current);
    if (steps < 1) return;
    acc.current -= steps;
    const next = Math.min(last, now + steps);
    setT(next);
    if (next >= last) setPlaying(false);
  }, playing);

  // ---- the tape ----
  const tapeRef = useCanvas(
    (ctx, width) => {
      const cells = extent.hi - extent.lo + 1;
      const fits = cells * CELL <= width - 8;
      const xOf = (i: number) => (fits ? (width - cells * CELL) / 2 + (i - extent.lo) * CELL : width / 2 + (i - config.head - 0.5) * CELL);
      const from = fits ? extent.lo : config.head - Math.ceil(width / CELL / 2) - 1;
      const to = fits ? extent.hi : config.head + Math.ceil(width / CELL / 2) + 1;
      const top = 48;
      for (let i = from; i <= to; i++) {
        drawCell(ctx, xOf(i), top, CELL, CELL, config.tape.get(i) ?? BLANK, i === config.head ? INK.accent : null);
      }
      const hx = xOf(config.head) + CELL / 2;
      const colour = config.state === tm.accept ? INK.yes : config.state === tm.reject ? INK.hard : INK.accent;
      drawHead(ctx, hx, top - 2, colour);
      const anchor = hx < 70 ? 'left' : hx > width - 70 ? 'right' : 'center';
      label(ctx, `state: ${config.state}`, anchor === 'center' ? hx : anchor === 'left' ? 8 : width - 8, 24, colour, anchor);
      label(ctx, `step ${now}`, width - 8, TAPE_HEIGHT - 9, INK.dim, 'right');
      label(ctx, 'the tape (blank in both directions)', 8, TAPE_HEIGHT - 9, INK.dim);
    },
    [config, extent, tm, now],
  );

  // ---- the space–time diagram ----
  const tableauRef = useCanvas(
    (ctx, width, height) => {
      const cols = extent.hi - extent.lo + 1;
      const left = 44;
      const top = 22;
      const cw = Math.min(24, (width - left - 10) / cols);
      const rh = Math.min(16, (height - top - 8) / hist.length);
      const x0 = left + Math.max(0, (width - left - 10 - cols * cw) / 2);
      label(ctx, 'tape cells →', x0, 10, INK.dim);
      label(ctx, 'time ↓', 6, 10, INK.dim);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.strokeRect(x0 - 0.5, top - 0.5, cols * cw + 1, hist.length * rh + 1);
      const every = Math.max(1, Math.ceil(14 / rh));
      for (let r = 0; r <= now; r++) {
        const c = hist[r];
        const y = top + r * rh;
        for (let i = extent.lo; i <= extent.hi; i++) {
          const symbol = c.tape.get(i) ?? BLANK;
          const x = x0 + (i - extent.lo) * cw;
          if (rh >= 9 && cw >= 9) drawCell(ctx, x, y, cw, rh, symbol);
          else {
            const fill = symbolFill(symbol);
            if (fill) {
              ctx.fillStyle = fill;
              ctx.fillRect(x, y, cw, rh);
            }
          }
        }
        const hx = x0 + (c.head - extent.lo) * cw;
        const headColour = c.state === tm.accept ? INK.yes : c.state === tm.reject ? INK.hard : INK.accent;
        if (rh >= 9 && cw >= 9) {
          ctx.strokeStyle = headColour;
          ctx.lineWidth = 2;
          ctx.strokeRect(hx + 1, y + 1, cw - 2, rh - 2);
        } else {
          ctx.fillStyle = headColour;
          ctx.fillRect(hx, y, cw, Math.max(rh, 1.5));
        }
        if (r % every === 0 || r === last) label(ctx, String(r), left - 8, y + rh / 2, r === now ? INK.text : INK.dim, 'right');
      }
    },
    [hist, now, extent, tm],
  );

  // ---- measuring the machine: every input of every length ----
  const scan = useMemo(() => createWorstCaseScan(tm, MAX_N, SCAN_CAP), [tm]);
  const scanning = finished !== scan;
  useChunkedLoop(
    (budgetMs) => {
      const started = performance.now();
      let more = true;
      while (more && performance.now() - started < budgetMs) more = scan.advance(64);
      setTick((v) => v + 1);
      return more;
    },
    scanning,
    { budgetMs: 8, onDone: () => setFinished(scan) },
  );

  const rows = scan.rows;
  const worst = rows.map((r) => r.worst);
  const growth = useMemo(() => summariseGrowth(worst), [rows.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const slope = useMemo(
    () => fitSlope(rows.filter((r) => r.n >= 4).map((r) => [r.n, r.worst] as const)),
    [rows.length], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const unhalted = rows.reduce((sum, r) => sum + r.unhalted, 0);
  const thisLength = rows[input.length];

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(10, ...worst, cutOff ? 0 : last) * 1.12;
      const plot = makePlot(width, height, [0, MAX_N], [0, top]);
      const stepY = top > 800 ? 500 : top > 200 ? 50 : top > 80 ? 20 : top > 30 ? 10 : 5;
      const yTicks: number[] = [];
      for (let v = 0; v <= top; v += stepY) yTicks.push(v);
      drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10, 12], yTicks, { xLabel: 'input length n', yLabel: 'worst-case steps' });
      if (!scanning && growth.kind !== 'other') {
        const pts: [number, number][] = [];
        for (let n = 0; n <= MAX_N; n += 0.25) pts.push([n, growth.a * n * n + growth.b * n + growth.c]);
        drawCurve(ctx, plot, pts, INK.easySoft, 6);
      }
      drawCurve(ctx, plot, rows.map((r) => [r.n, r.worst]), INK.easy, 1.5);
      for (const r of rows) disc(ctx, plot.x(r.n), plot.y(r.worst), 3.5, r.unhalted ? INK.hard : INK.easy);
      if (!cutOff && input.length <= MAX_N) {
        const px = plot.x(input.length);
        const py = plot.y(last);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 6.5, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, `your input: ${last} steps`, px + (input.length > 7 ? -11 : 11), py + (py < 30 ? 14 : -10), INK.accent, input.length > 7 ? 'right' : 'left');
      }
    },
    [scan, rows.length, scanning, growth, last, cutOff, input.length],
  );

  const selectedRule = selected ? tm.rules[selected.state]?.[selected.symbol]?.[0] : undefined;
  const nextOptions = [...workingStates, tm.accept, tm.reject].map((s) => ({ value: s, label: s }));
  const verdict = config.state === tm.accept ? 'accepted' : config.state === tm.reject ? 'rejected' : null;

  return (
    <DemoFrame>
      <canvas
        ref={tapeRef}
        className="block w-full"
        style={{ height: TAPE_HEIGHT }}
        role="img"
        aria-label={`The tape after ${now} steps. The machine is in state ${config.state} reading ${reading === BLANK ? 'a blank' : reading}.`}
      />

      <div className="space-y-3 border-t p-3">
        <OptionGroup aria-label="How to show the machine’s rules" options={VIEWS} value={view} onValueChange={setView} />
        {view === 'diagram' ? (
          <StateDiagram machine={tm} current={config.state} activeTo={activeTo} />
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[340px] border-collapse text-center font-mono text-xs">
                <thead>
                  <tr className="text-muted-foreground">
                    <th className="p-1 text-left font-sans font-normal">state ↓ reading →</th>
                    {symbols.map((s) => (
                      <th key={s} className="p-1 font-semibold">
                        {show(s)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {workingStates.map((state) => (
                    <tr key={state}>
                      <th className="p-1 text-left font-semibold">
                        {state}
                        {state === tm.start && <span className="ml-1 font-sans font-normal text-muted-foreground">(start)</span>}
                      </th>
                      {symbols.map((symbol) => {
                        const r = tm.rules[state]?.[symbol]?.[0];
                        const applies = !halted && state === config.state && symbol === reading;
                        const chosen = selected?.state === state && selected.symbol === symbol;
                        return (
                          <td key={symbol} className="p-0.5">
                            <button
                              type="button"
                              onClick={() => setSelected(chosen ? null : { state, symbol })}
                              aria-pressed={chosen}
                              aria-label={`Rule for state ${state} reading ${symbol === BLANK ? 'blank' : symbol}`}
                              className={`w-full whitespace-nowrap rounded border px-1 py-1.5 transition-colors ${
                                chosen ? 'border-primary bg-primary/25' : 'border-border hover:border-primary/60'
                              } ${applies ? 'ring-2 ring-primary' : ''} ${r ? '' : 'text-muted-foreground/60'}`}
                            >
                              {r ? `${show(r.write)} ${r.move} ${r.next}` : '—'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {selected ? (
              <div className="space-y-2 rounded-lg border p-3 text-xs">
                <div className="text-muted-foreground">
                  In state <span className="font-mono text-foreground">{selected.state}</span>, reading{' '}
                  <span className="font-mono text-foreground">{show(selected.symbol)}</span>
                  {selectedRule ? ':' : ': no rule, so the machine rejects. Choose something below to add one.'}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-12 text-muted-foreground">write</span>
                  <OptionGroup
                    aria-label="Symbol to write"
                    options={symbols.map((s) => ({ value: s, label: show(s) }))}
                    value={selectedRule?.write ?? ''}
                    onValueChange={(write) => editRule({ write })}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-12 text-muted-foreground">move</span>
                  <OptionGroup
                    aria-label="Direction to move the head"
                    options={MOVES}
                    value={selectedRule?.move ?? ('' as Move)}
                    onValueChange={(move) => editRule({ move })}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-12 text-muted-foreground">go to</span>
                  <OptionGroup
                    aria-label="Next state"
                    options={nextOptions}
                    value={selectedRule?.next ?? ''}
                    onValueChange={(next) => editRule({ next })}
                  />
                </div>
                <ActionButton
                  onClick={() => changeMachine(withRule(tm, selected.state, selected.symbol, null))}
                  disabled={!selectedRule}
                >
                  Remove this rule
                </ActionButton>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Each cell reads: symbol to write, direction to move, state to enter. Tap a cell to change it. An empty
                cell means reject.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={addState}>Add a state</ActionButton>
              <ActionButton onClick={() => choosePreset(preset)} disabled={!edited}>
                Undo my edits
              </ActionButton>
            </div>
          </div>
        )}
      </div>

      <canvas
        ref={tableauRef}
        className="block w-full border-t"
        style={{ height: TABLEAU_HEIGHT }}
        role="img"
        aria-label={`Space–time diagram: one row for the tape at each of the first ${now} steps, with the head’s cell outlined.`}
      />

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Machine"
            options={PRESETS.map((p, i) => ({ value: i, label: p.machine.name }))}
            value={preset}
            onValueChange={choosePreset}
          />
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Input
            <input
              value={input}
              onChange={(e) => changeInput(e.target.value)}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              inputMode={tm.inputAlphabet.includes('0') ? 'numeric' : 'text'}
              placeholder="(empty)"
              aria-label={`Input: a string of the symbols ${tm.inputAlphabet.join(' and ')}, at most ${MAX_INPUT} long`}
              className="h-8 w-40 rounded-md border bg-background px-2 font-mono text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (now >= last) setT(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : now >= last ? 'Play again' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => { setPlaying(false); setT(Math.min(last, now + 1)); }} disabled={now >= last}>
            Step
          </ActionButton>
          <ActionButton onClick={() => { setPlaying(false); setT(last); }} disabled={now >= last}>
            Run to the end
          </ActionButton>
          <ActionButton onClick={restart} disabled={now === 0}>
            Reset
          </ActionButton>
          <OptionGroup aria-label="Speed" options={SPEEDS} value={speed} onValueChange={setSpeed} />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count(now)} label="steps so far" />
          <DemoStat value={visitedHi - visitedLo + 1} label="tape cells visited" />
          <DemoStat value={config.state} label="state" tone={verdict === 'accepted' ? 'emerald' : verdict === 'rejected' ? 'rose' : undefined} />
          <DemoStat
            value={cutOff ? `> ${MAX_STEPS}` : count(last)}
            label={cutOff ? 'steps: still running when we stopped' : 'steps for the whole run'}
            alarming={cutOff}
          />
        </div>

        <DemoCallout tone={verdict === 'accepted' ? 'emerald' : verdict === 'rejected' ? 'rose' : undefined}>
          {verdict ? (
            <>
              The machine {verdict} {input === '' ? 'the empty input' : <span className="font-mono">{input}</span>} after{' '}
              {count(now)} steps. {tm.description}
            </>
          ) : rule ? (
            <>
              In state <span className="font-mono">{config.state}</span> reading{' '}
              <span className="font-mono">{show(reading)}</span>: write <span className="font-mono">{show(rule.write)}</span>,{' '}
              {rule.move === 'S' ? 'stay put' : `move ${rule.move === 'L' ? 'left' : 'right'}`}, go to state{' '}
              <span className="font-mono">{rule.next}</span>. That is one step, and it is all the machine ever does.
            </>
          ) : (
            <>
              State <span className="font-mono">{config.state}</span> has no rule for{' '}
              <span className="font-mono">{show(reading)}</span>, so the next step rejects.
            </>
          )}
          {cutOff && now >= last && <> The run is cut off at {MAX_STEPS} steps; this machine may never halt on this input.</>}
        </DemoCallout>
      </DemoControls>

      <div className="border-t">
        <div className="px-4 pt-4 text-sm font-medium">
          How long can it take? Every input of every length up to {MAX_N}
        </div>
        <canvas
          ref={plotRef}
          className="block w-full"
          style={{ height: PLOT_HEIGHT }}
          role="img"
          aria-label={`Worst-case number of steps against input length, measured for lengths 0 to ${rows.length - 1}.`}
        />
        <div className="space-y-4 p-4 pt-2">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat
              value={scanning ? `${Math.floor((100 * scan.done) / scan.total)}%` : count(scan.total)}
              label={scanning ? 'of the inputs run so far' : 'inputs run, every one to the end'}
              tone="cyan"
            />
            <DemoStat
              value={thisLength ? count(thisLength.worst) : '…'}
              label={`worst case for length ${input.length}${thisLength && thisLength.worstInput ? `, on ${thisLength.worstInput}` : ''}`}
              tone="cyan"
            />
            <DemoStat value={rows.length > MAX_N ? count(rows[MAX_N].worst) : '…'} label={`worst case for length ${MAX_N}`} tone="cyan" />
            <DemoStat
              value={scanning ? '…' : growth.kind === 'other' ? (Number.isFinite(slope) ? slope.toFixed(2) : '—') : formula(growth)}
              label={growth.kind === 'other' ? 'fitted exponent (slope on log–log axes, n ≥ 4)' : 'exact fit to all 13 points'}
              tone="cyan"
            />
          </div>
          {!scanning && (
            <DemoCallout tone={unhalted ? 'rose' : 'cyan'}>
              {unhalted ? (
                <>
                  On {count(unhalted)} of the inputs this machine was still running after {count(SCAN_CAP)} steps (rose
                  dots). A machine that never halts has no running time at all, and there is no general way to tell in
                  advance which machines those are.
                </>
              ) : growth.kind === 'quadratic' ? (
                <>
                  The worst cases lie exactly on a parabola, {formula(growth)}: double the input and the work roughly
                  quadruples. This curve, the worst case as a function of the input’s length, is what “time
                  complexity” means.
                </>
              ) : growth.kind === 'linear' ? (
                <>
                  The worst cases lie exactly on a straight line, {formula(growth)}: double the input and the work
                  doubles. This curve, the worst case as a function of the input’s length, is what “time complexity”
                  means.
                </>
              ) : growth.kind === 'constant' ? (
                <>The worst case is {formula(growth)} steps whatever the length: this machine never looks at most of its input.</>
              ) : (
                <>
                  The worst cases do not lie exactly on a line or a parabola, but on log–log axes they climb with a
                  slope of about {slope.toFixed(2)}, so the work grows roughly like n to that power. This curve is the
                  machine’s time complexity.
                </>
              )}
            </DemoCallout>
          )}
          <DemoNote>
            Top: the tape, with the head’s cell framed in indigo and blank cells left empty. Bottom: the same run with
            time going down the page, one row per step, the head’s cell marked in each. The chart runs the machine on
            all {count(scan.total)} inputs of lengths 0 to {MAX_N} and plots the slowest of each length in sky; the ring
            is the input in the box above. The measured points settle nothing beyond length {MAX_N} on their own. For
            the palindrome machine the formula can be proved for every length by following the head’s zig-zag. The run
            shown stops after {MAX_STEPS} steps and the measurement after {count(SCAN_CAP)} per input.
          </DemoNote>
        </div>
      </div>
    </DemoFrame>
  );
}
