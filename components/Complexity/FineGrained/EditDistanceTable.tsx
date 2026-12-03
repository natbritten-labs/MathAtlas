'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  type AlignMode,
  type AlignOp,
  type Move,
  alignTable,
  cellAt,
  randomString,
  tableResult,
  traceback,
} from '@/lib/complexity/edit-distance';
import {
  FONT,
  INK,
  drawAxes,
  drawCurve,
  disc,
  label,
  makePlot,
  pointerPos,
  superscript,
  useAnimationLoop,
  useCanvas,
} from '../shared/canvas';

/**
 * The Wagner–Fischer table, filled one cell at a time. Each cell looks at three
 * neighbours — diagonal, above, left — and keeps the best; the arrows record
 * which, and following them back from the corner reads off an optimal
 * alignment. (n+1)(m+1) cells: quadratic, and SETH says essentially no better.
 */

const HEIGHT = 440;
const CHART_HEIGHT = 190;
const MAX_WORD = 24;

type Source = 'words' | 'dna';

const MOVE_COLOUR: Record<Move, string> = {
  start: INK.muted,
  match: INK.yes,
  sub: INK.warm,
  del: INK.no,
  ins: INK.cool,
};

const MOVE_CLASS: Record<AlignOp['op'], string> = {
  match: 'text-emerald-400',
  sub: 'text-amber-400',
  del: 'text-rose-400',
  ins: 'text-sky-400',
};

/** Speed slider 0..100 → cells per second, logarithmically from 2 to 1000. */
const speedFromSlider = (p: number) => Math.round(2 * 500 ** (p / 100));

interface Geometry {
  c: number;
  left: number;
  top: number;
}

function geometry(width: number, height: number, n: number, m: number): Geometry {
  const c = Math.max(6, Math.min(40, Math.floor(Math.min((width - 12) / (m + 2), (height - 12) / (n + 2)))));
  const left = Math.max(6, (width - c * (m + 2)) / 2);
  const top = Math.max(6, (height - c * (n + 2)) / 2);
  return { c, left, top };
}

export function EditDistanceTable() {
  const [source, setSource] = useState<Source>('words');
  const [wordS, setWordS] = useState('INTENTION');
  const [wordT, setWordT] = useState('EXECUTION');
  const [dnaLength, setDnaLength] = useState(16);
  const [seed, setSeed] = useState(3);
  const [mode, setMode] = useState<AlignMode>('edit');
  const [speedP, setSpeedP] = useState(45);
  const [filled, setFilled] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hover, setHover] = useState<[number, number] | null>(null);
  const filledRef = useRef(0);
  const geoRef = useRef<Geometry | null>(null);

  const [s, t] = useMemo<[string, string]>(() => {
    if (source === 'words') return [wordS, wordT];
    const rng = mulberry32(seed * 7919 + dnaLength);
    return [randomString(dnaLength, rng), randomString(dnaLength, rng)];
  }, [source, wordS, wordT, dnaLength, seed]);
  const n = s.length;
  const m = t.length;
  const table = useMemo(() => alignTable(s, t, mode), [s, t, mode]);
  const total = (n + 1) * (m + 1);
  const shown = Math.min(total, Math.floor(filled));
  const done = shown >= total;
  const trace = useMemo(() => traceback(table), [table]);
  const pathSet = useMemo(() => new Set(trace.path.map(([i, j]) => `${i},${j}`)), [trace]);
  const result = tableResult(table);
  const speed = speedFromSlider(speedP);

  const restart = (play = true) => {
    filledRef.current = 0;
    setFilled(0);
    setPlaying(play);
    setHover(null);
  };

  const pauseAt = (k: number) => {
    const v = Math.min(total, k);
    setPlaying(false);
    filledRef.current = v;
    setFilled(v);
  };

  useAnimationLoop((dt) => {
    filledRef.current = Math.min(total, filledRef.current + dt * speed);
    setFilled(filledRef.current);
    if (filledRef.current >= total) setPlaying(false);
  }, playing && !done);

  // the cell being explained: hovered, or the most recently filled one
  const focus: [number, number] | null = hover ?? (shown > 0 && !done ? cellAt(shown - 1, m) : null);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const geo = geometry(width, height, n, m);
      geoRef.current = geo;
      const { c, left, top } = geo;
      const ox = left + c; // x of column j = 0
      const oy = top + c; // y of row i = 0
      const big = c >= 18;
      const maxVal = Math.max(1, mode === 'edit' ? Math.max(n, m) : Math.min(n, m));

      // headers
      const headFont = `${Math.min(15, Math.max(9, c * 0.5)).toFixed(0)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      if (c >= 10) {
        label(ctx, 'ε', ox + c / 2, top + c / 2, INK.dim, 'center', headFont);
        label(ctx, 'ε', left + c / 2, oy + c / 2, INK.dim, 'center', headFont);
        for (let j = 0; j < m; j++) label(ctx, t[j], ox + (j + 1.5) * c, top + c / 2, INK.text, 'center', headFont);
        for (let i = 0; i < n; i++) label(ctx, s[i], left + c / 2, oy + (i + 1.5) * c, INK.text, 'center', headFont);
      }

      const focusKey = focus ? `${focus[0]},${focus[1]}` : '';
      const preds = new Set<string>();
      if (focus && focus[0] > 0 && focus[1] > 0) {
        preds.add(`${focus[0] - 1},${focus[1] - 1}`);
        preds.add(`${focus[0] - 1},${focus[1]}`);
        preds.add(`${focus[0]},${focus[1] - 1}`);
      } else if (focus && focus[0] > 0) preds.add(`${focus[0] - 1},${focus[1]}`);
      else if (focus && focus[1] > 0) preds.add(`${focus[0]},${focus[1] - 1}`);

      const valueFont = `${Math.min(14, Math.max(8, c * 0.42)).toFixed(0)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      for (let i = 0; i <= n; i++) {
        for (let j = 0; j <= m; j++) {
          const k = i * (m + 1) + j;
          const x = ox + j * c;
          const y = oy + i * c;
          const key = `${i},${j}`;
          if (k >= shown) {
            ctx.strokeStyle = 'rgba(148,163,184,0.12)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, c - 1, c - 1);
            continue;
          }
          const val = table.value[i][j];
          const a = 0.08 + 0.32 * (val / maxVal);
          ctx.fillStyle = `rgba(232,121,249,${a.toFixed(3)})`;
          ctx.fillRect(x + 0.5, y + 0.5, c - 1, c - 1);
          if (done && pathSet.has(key)) {
            ctx.fillStyle = 'rgba(232,121,249,0.35)';
            ctx.fillRect(x + 0.5, y + 0.5, c - 1, c - 1);
          }
          // arrow toward the predecessor
          const mv = table.move[i][j];
          if (mv !== 'start' && c >= 12) {
            const [dx, dy] = mv === 'match' || mv === 'sub' ? [-1, -1] : mv === 'del' ? [0, -1] : [-1, 0];
            const cx = x + c / 2;
            const cy = y + c / 2;
            const len = c * 0.42;
            const ex = cx + dx * len;
            const ey = cy + dy * len;
            ctx.strokeStyle = MOVE_COLOUR[mv];
            ctx.globalAlpha = done && !pathSet.has(key) ? 0.35 : 0.85;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(cx + dx * len * 0.45, cy + dy * len * 0.45);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
          if (big) label(ctx, String(val), x + c / 2 + (c >= 26 ? 3 : 0), y + c / 2 + (c >= 26 ? 3 : 0), INK.text, 'center', valueFont);
          if (preds.has(key)) {
            ctx.strokeStyle = INK.warm;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 1, y + 1, c - 2, c - 2);
          }
        }
      }

      // the traceback path
      if (done && trace.path.length > 1) {
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = Math.max(1.5, c * 0.08);
        ctx.lineJoin = 'round';
        ctx.beginPath();
        trace.path.forEach(([i, j], idx) => {
          const px = ox + (j + 0.5) * c;
          const py = oy + (i + 0.5) * c;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        for (const [i, j] of trace.path) disc(ctx, ox + (j + 0.5) * c, oy + (i + 0.5) * c, Math.max(1.5, c * 0.08), INK.accent);
      }

      if (focus) {
        const [i, j] = focus;
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(ox + j * c, oy + i * c, c, c);
      }
      if (!focusKey && !done && shown === 0) {
        label(ctx, 'press Play to fill the table', width / 2, height - 14, INK.dim, 'center', FONT);
      }
    },
    [table, shown, done, trace, pathSet, focus?.[0], focus?.[1], n, m, mode]
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 10], [0, 20], { left: 46, right: 16, top: 12, bottom: 36 });
      drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10], [0, 5, 10, 15, 20], {
        xLabel: 'string length (log scale)',
        yLabel: 'table cells',
        fmtX: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
        fmtY: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
      });
      const pts: [number, number][] = [];
      for (let x = 0; x <= 10; x += 0.1) pts.push([x, 2 * Math.log10(10 ** x + 1)]);
      drawCurve(ctx, plot, pts, INK.brute, 2);
      const len = Math.max(1, n, m);
      const markers: [number, number, string, string][] = [
        [Math.log10(len), Math.log10(total), `these strings: ${total.toLocaleString('en-US')} cells`, INK.accent],
        [3, 6, '1,000 letters: 1 million cells', INK.warm],
        [Math.log10(3e9), Math.log10(9e18), 'two 3-billion-letter genomes: 9 × 10¹⁸', INK.no],
      ];
      for (const [x, y, text, col] of markers) {
        const px = plot.x(x);
        const py = plot.y(y);
        disc(ctx, px, py, 5, col);
        const right = px < plot.left + plot.width * 0.55;
        label(ctx, text, px + (right ? 9 : -9), py - (right ? 0 : 0), col, right ? 'left' : 'right', FONT);
      }
      label(ctx, 'slope 2 on log–log axes: quadratic', plot.left + 8, plot.top + 10, INK.dim, 'left', FONT);
    },
    [n, m, total]
  );

  const pickCell = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] | null => {
    const geo = geoRef.current;
    if (!geo) return null;
    const [px, py] = pointerPos(e);
    const j = Math.floor((px - geo.left - geo.c) / geo.c);
    const i = Math.floor((py - geo.top - geo.c) / geo.c);
    if (i < 0 || i > n || j < 0 || j > m) return null;
    if (i * (m + 1) + j >= shown) return null;
    return [i, j];
  };

  // live explanation of the focused cell
  let explain: React.ReactNode = null;
  if (focus) {
    const [i, j] = focus;
    const V = table.value;
    const name = mode === 'edit' ? 'D' : 'L';
    if (i === 0 || j === 0) {
      explain =
        mode === 'edit' ? (
          <>
            {name}[{i}][{j}] = {i + j}: turning {i === 0 ? 'the empty string' : `“${s.slice(0, i)}”`} into{' '}
            {j === 0 ? 'the empty string' : `“${t.slice(0, j)}”`} takes {i + j} {i === 0 ? 'insertion' : 'deletion'}
            {i + j === 1 ? '' : 's'}.
          </>
        ) : (
          <>
            {name}[{i}][{j}] = 0: nothing is common to an empty string.
          </>
        );
    } else {
      const same = s[i - 1] === t[j - 1];
      explain =
        mode === 'edit' ? (
          <>
            <span className="font-mono">
              {name}[{i}][{j}] = min({V[i - 1][j - 1]} + {same ? 0 : 1}, {V[i - 1][j]} + 1, {V[i][j - 1]} + 1) ={' '}
              {V[i][j]}
            </span>
            <br />
            Comparing {s[i - 1]} with {t[j - 1]}: {same ? 'a match, free along the diagonal' : 'a substitution costs 1'}.
            The arrow points to the cheapest of the three amber neighbours.
          </>
        ) : (
          <>
            <span className="font-mono">
              {name}[{i}][{j}] ={' '}
              {same ? `${V[i - 1][j - 1]} + 1` : `max(${V[i - 1][j]}, ${V[i][j - 1]})`} = {V[i][j]}
            </span>
            <br />
            {same
              ? `${s[i - 1]} = ${t[j - 1]}: extend the common subsequence along the diagonal.`
              : `${s[i - 1]} ≠ ${t[j - 1]}: drop a letter from one string, keeping the longer subsequence.`}
          </>
        );
    }
  } else if (done) {
    explain =
      mode === 'edit' ? (
        <>
          Distance {result}: the fuchsia path from the corner back to the start is an optimal alignment. Every one of the{' '}
          {total.toLocaleString('en-US')} cells had to be filled to be sure of it.
        </>
      ) : (
        <>
          Longest common subsequence: {result} letters. Equivalently, {n + m - 2 * result} insertions and deletions turn
          one string into the other.
        </>
      );
  }

  const counts = { match: 0, sub: 0, del: 0, ins: 0 };
  for (const o of trace.ops) counts[o.op]++;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair touch-none"
        style={{ height: HEIGHT }}
        aria-label="The dynamic programming table for edit distance, filling cell by cell, with arrows to each cell’s chosen predecessor"
        onPointerMove={(e) => e.pointerType === 'mouse' && setHover(pickCell(e))}
        onPointerLeave={() => setHover(null)}
        onPointerDown={(e) => setHover(pickCell(e))}
      />
      {done && (
        <div className="overflow-x-auto border-t px-4 py-3">
          <div className="inline-block font-mono text-sm leading-tight">
            <div className="flex">
              {trace.ops.map((o, k) => (
                <span key={k} className={`w-[1.1em] text-center ${MOVE_CLASS[o.op]}`}>
                  {o.i >= 0 ? s[o.i] : '-'}
                </span>
              ))}
            </div>
            <div className="flex text-xs text-muted-foreground">
              {trace.ops.map((o, k) => (
                <span key={k} className={`w-[1.1em] text-center ${MOVE_CLASS[o.op]}`}>
                  {o.op === 'match' ? '|' : o.op === 'sub' ? '*' : o.op === 'del' ? 'd' : 'i'}
                </span>
              ))}
            </div>
            <div className="flex">
              {trace.ops.map((o, k) => (
                <span key={k} className={`w-[1.1em] text-center ${MOVE_CLASS[o.op]}`}>
                  {o.j >= 0 ? t[o.j] : '-'}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
      <canvas
        ref={chartRef}
        className="block w-full border-t"
        style={{ height: CHART_HEIGHT }}
        aria-label="Log–log chart of table cells against string length: a straight line of slope 2"
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Strings"
            value={source}
            onValueChange={(v) => {
              setSource(v);
              restart();
            }}
            options={[
              { value: 'words', label: 'Words' },
              { value: 'dna', label: 'Random DNA' },
            ]}
          />
          <OptionGroup
            aria-label="Problem"
            value={mode}
            onValueChange={(v) => {
              setMode(v);
              restart();
            }}
            options={[
              { value: 'edit', label: 'Edit distance' },
              { value: 'lcs', label: 'Longest common subsequence' },
            ]}
          />
        </div>
        {source === 'words' ? (
          <div className="flex flex-wrap gap-3">
            {[
              ['s', wordS, setWordS],
              ['t', wordT, setWordT],
            ].map(([name, val, set]) => (
              <label key={name as string} className="flex items-center gap-2 text-xs text-muted-foreground">
                {name as string}
                <input
                  value={val as string}
                  maxLength={MAX_WORD}
                  onChange={(e) => {
                    (set as (x: string) => void)(e.target.value.toUpperCase().slice(0, MAX_WORD));
                    restart();
                  }}
                  className="w-44 rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground"
                  spellCheck={false}
                  aria-label={`String ${name as string}`}
                />
              </label>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <LabeledSlider
              className="min-w-48 flex-1"
              label="Length of each string"
              value={dnaLength}
              min={4}
              max={40}
              onValueChange={(x) => {
                setDnaLength(x);
                restart();
              }}
            />
            <ActionButton
              onClick={() => {
                setSeed((x) => x + 1);
                restart();
              }}
            >
              New strings
            </ActionButton>
          </div>
        )}
        <div className="flex flex-wrap items-end gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (done) restart();
              else setPlaying((p) => !p);
            }}
          >
            {done ? 'Replay' : playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => pauseAt(shown + 1)} disabled={done}>
            Step
          </ActionButton>
          <ActionButton onClick={() => pauseAt((Math.floor(shown / (m + 1)) + 1) * (m + 1))} disabled={done}>
            Next row
          </ActionButton>
          <ActionButton onClick={() => pauseAt(total)} disabled={done}>
            Fill all
          </ActionButton>
          <ActionButton onClick={() => restart(false)}>Clear</ActionButton>
          <LabeledSlider
            className="min-w-40 flex-1"
            label="Speed"
            value={speedP}
            min={0}
            max={100}
            displayValue={`${speed} cells/s`}
            onValueChange={setSpeedP}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${shown.toLocaleString('en-US')} / ${total.toLocaleString('en-US')}`} label={`cells filled = (${n}+1)(${m}+1)`} />
          <DemoStat
            value={done ? result : '…'}
            label={mode === 'edit' ? 'edit distance' : 'LCS length'}
            tone="emerald"
          />
          <DemoStat
            value={done ? `${counts.match} / ${counts.sub}` : '…'}
            label="matches / substitutions"
          />
          <DemoStat value={done ? `${counts.del} / ${counts.ins}` : '…'} label="deletions / insertions" />
        </div>
        {explain && <DemoCallout>{explain}</DemoCallout>}
        <DemoNote>
          Cell (i, j) holds the answer for the first i letters of s and the first j letters of t, computed from its
          three neighbours above and to the left (outlined amber). Arrows show the choice: green diagonal = match, amber
          diagonal = substitution, rose up = delete, sky left = insert. When the table is full the fuchsia path traces
          back an optimal alignment, shown above the chart. Hover or tap any filled cell to see its calculation.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

