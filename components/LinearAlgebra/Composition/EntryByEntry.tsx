'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { makeBoard } from '@/components/Geometry/shared/board';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { column, fmt, type Matrix } from '@/lib/linear-algebra/dense';
import { formatDotProduct, productColumn, productTrace } from '@/lib/linear-algebra/composition';
import { MatrixInput, MatrixView } from '../shared/MatrixView';
import { BASIS, INK, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * Multiplying entry by entry: row i of A meets column j of B, the dot product is written out, and
 * the number drops into place in AB. The column view shows the same product a column at a time:
 * column j of AB is A times column j of B, a combination of A's columns, drawn tip to tail when A
 * has two rows.
 */

type SizeId = '2x2' | '2x3' | '3x2' | '3x3' | 'mismatch';

const SIZES: Record<SizeId, { label: string; a: Matrix; b: Matrix }> = {
  '2x2': {
    label: '2×2 · 2×2',
    a: [[2, 3], [1, -1]],
    b: [[1, 2], [-1, 1]],
  },
  '2x3': {
    label: '2×3 · 3×2',
    a: [[1, 2, 0], [-1, 1, 3]],
    b: [[2, 1], [0, -1], [1, 2]],
  },
  '3x2': {
    label: '3×2 · 2×3',
    a: [[1, 2], [0, 1], [-1, 1]],
    b: [[2, 0, 1], [1, -1, 3]],
  },
  '3x3': {
    label: '3×3 · 3×3',
    a: [[1, 0, 2], [-1, 3, 1], [2, 1, 0]],
    b: [[1, 2, 0], [0, 1, -1], [3, 0, 1]],
  },
  mismatch: {
    label: '2×3 · 2×2',
    a: [[1, 2, 0], [-1, 1, 3]],
    b: [[2, 1], [0, -1]],
  },
};

const SIZE_OPTIONS = (Object.keys(SIZES) as SizeId[]).map((id) => ({ value: id, label: SIZES[id].label }));

type ViewId = 'entries' | 'columns';

/** Seconds per half-step (highlight, then drop the number in). */
const BEAT = 0.75;

const copy = (m: Matrix) => m.map((r) => r.slice());

function randomLike(m: Matrix, seed: number): Matrix {
  const rng = seededRng(seed);
  return m.map((r) => r.map(() => Math.floor(rng() * 9) - 4));
}

function Size({ m, n, bad }: { m: number; n: number; bad: 'rows' | 'cols' | null }) {
  const red = 'font-semibold text-rose-400';
  return (
    <span className="font-mono text-xs text-muted-foreground">
      <span className={bad === 'rows' ? red : undefined}>{m}</span> × <span className={bad === 'cols' ? red : undefined}>{n}</span>
    </span>
  );
}

export function EntryByEntry() {
  const [size, setSize] = useState<SizeId>('2x2');
  const [a, setA] = useState<Matrix>(() => copy(SIZES['2x2'].a));
  const [b, setB] = useState<Matrix>(() => copy(SIZES['2x2'].b));
  const [view, setView] = useState<ViewId>('entries');
  const [s, setS] = useState(3);
  const [running, setRunning] = useState(false);
  const [col, setCol] = useState(0);
  const clock = useRef(0);

  const trace = useMemo(() => productTrace(a, b), [a, b]);
  const total = trace ? trace.entries.length * 2 : 0;

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < BEAT) return;
    clock.current = 0;
    if (s + 1 >= total) setRunning(false);
    setS(Math.min(total, s + 1));
  }, running && view === 'entries' && total > 0);

  const pickSize = (id: SizeId) => {
    setSize(id);
    setA(copy(SIZES[id].a));
    setB(copy(SIZES[id].b));
    setS(id === 'mismatch' ? 0 : 3);
    setRunning(false);
    setCol(0);
  };
  const edit = (setter: (m: Matrix) => void) => (m: Matrix) => {
    setter(m);
    setRunning(false);
  };
  const shuffle = () => {
    const seed = freshSeed();
    setA(randomLike(a, seed));
    setB(randomLike(b, seed + 1));
    setRunning(false);
  };

  const m = a.length;
  const n = a[0].length;
  const p = b[0].length;

  return (
    <DemoFrame>
      <DemoControls className="border-t-0 border-b">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Sizes:</span>
          <OptionGroup<SizeId> aria-label="Sizes of A and B" options={SIZE_OPTIONS} value={size} onValueChange={pickSize} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Show:</span>
          <OptionGroup<ViewId>
            aria-label="How to read the product"
            options={[
              { value: 'entries', label: 'Entry by entry' },
              { value: 'columns', label: 'Column by column' },
            ]}
            value={view}
            onValueChange={(v) => {
              setView(v);
              setRunning(false);
            }}
          />
        </div>
      </DemoControls>

      <div className="space-y-4 p-4" style={{ background: INK.background }}>
        {!trace ? (
          <MismatchPanel a={a} b={b} />
        ) : view === 'entries' ? (
          <EntriesPanel a={a} b={b} trace={trace} s={s} />
        ) : (
          <ColumnsPanel a={a} b={b} col={Math.min(col, p - 1)} />
        )}
      </div>

      <DemoControls>
        {trace && view === 'entries' && (
          <SimButtons
            running={running}
            onToggle={() => {
              if (!running && s >= total) setS(0);
              clock.current = BEAT;
              setRunning(!running);
            }}
            onStep={() => setS((cur) => (cur >= total ? 1 : cur + 1))}
            onReset={() => {
              setRunning(false);
              setS(0);
            }}
          />
        )}
        {trace && view === 'columns' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Column of AB:</span>
            <OptionGroup<number>
              aria-label="Which column of AB"
              options={Array.from({ length: p }, (_, j) => ({ value: j, label: `Column ${j + 1}` }))}
              value={Math.min(col, p - 1)}
              onValueChange={setCol}
            />
          </div>
        )}
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <MatrixInput label="A =" value={a} onChange={edit(setA)} columnColours={view === 'columns' ? BASIS : undefined} ariaLabel="Entries of A" />
          <MatrixInput label="B =" value={b} onChange={edit(setB)} ariaLabel="Entries of B" />
          <ActionButton onClick={shuffle}>New numbers</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${m} × ${n}`} label="size of A (rows × columns)" />
          <DemoStat value={`${b.length} × ${p}`} label="size of B" />
          <DemoStat value={trace ? `${m} × ${p}` : '—'} label="size of AB" alarming={!trace} />
        </div>
        <DemoNote>
          Entry (i, j) of AB pairs row i of A with column j of B: multiply matching entries and add. That only works when A has as many columns as B has rows.
          In the column view, A’s columns are coloured sky, amber and fuchsia, and the result is lime.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function MismatchPanel({ a, b }: { a: Matrix; b: Matrix }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4">
        <div className="space-y-1 text-center">
          <MatrixView label="A" entries={a} />
          <Size m={a.length} n={a[0].length} bad="cols" />
        </div>
        <span className="text-lg text-muted-foreground">·</span>
        <div className="space-y-1 text-center">
          <MatrixView label="B" entries={b} />
          <Size m={b.length} n={b[0].length} bad="rows" />
        </div>
      </div>
      <DemoCallout tone="rose">
        The inner sizes must agree. A row of A has {a[0].length} numbers but a column of B has {b.length}, so there is nothing to pair the last one with: AB is
        not defined. (Here BA would be: B has {b[0].length} columns and A has {a.length} rows.)
      </DemoCallout>
    </div>
  );
}

function EntriesPanel({
  a,
  b,
  trace,
  s,
}: {
  a: Matrix;
  b: Matrix;
  trace: NonNullable<ReturnType<typeof productTrace>>;
  s: number;
}) {
  const placed = Math.floor(s / 2);
  const k = Math.ceil(s / 2) - 1;
  const entry = k >= 0 ? trace.entries[k] : null;
  const dropped = s % 2 === 0;
  const m = trace.product.length;
  const p = trace.product[0].length;
  const shown = trace.product.map((row, i) => row.map((x, j) => (i * p + j < placed ? fmt(x, 2) : '·')));
  const rowColours = entry ? a.map((_, i) => (i === entry.i ? INK.text : INK.muted)) : undefined;
  const colColours = entry ? b[0].map((_, j) => (j === entry.j ? INK.accent : INK.muted)) : undefined;
  const sub = (x: number) => String(x + 1).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <MatrixView label="A" entries={a} rowColours={rowColours} highlightRow={entry?.i} size="lg" />
        <span className="text-lg text-muted-foreground">·</span>
        <MatrixView label="B" entries={b} columnColours={colColours} size="lg" />
        <span className="text-lg text-muted-foreground">=</span>
        <MatrixView
          label="AB"
          entries={shown}
          highlightCell={entry ? [entry.i, entry.j] : undefined}
          size="lg"
          ariaLabel={`The product AB, ${placed} of ${m * p} entries filled in`}
        />
      </div>
      <div className="min-h-[3.5rem] rounded-lg border border-slate-700 bg-slate-900/60 p-3 font-mono text-sm text-slate-200" aria-live="polite">
        {entry ? (
          <>
            <div className="font-sans text-xs text-muted-foreground">
              Entry ({entry.i + 1}, {entry.j + 1}): row {entry.i + 1} of A · column {entry.j + 1} of B
            </div>
            <div className="mt-1 break-words">
              (AB){sub(entry.i)}
              {sub(entry.j)} = {dropped ? formatDotProduct(entry.terms, entry.value) : `${formatDotProduct(entry.terms, entry.value).split(' = ')[0]} = ?`}
            </div>
          </>
        ) : (
          <div className="font-sans text-xs text-muted-foreground">Press Play or Step to fill in AB one entry at a time.</div>
        )}
      </div>
      <Legend>
        <Key colour={INK.text}>the row of A in use</Key>
        <Key colour={INK.accent}>the column of B in use</Key>
      </Legend>
    </div>
  );
}

function ColumnsPanel({ a, b, col }: { a: Matrix; b: Matrix; col: number }) {
  const coeffs = column(b, col);
  const result = productColumn(a, b, col) ?? [];
  const aCols = a[0].map((_, k) => column(a, k));
  const asColumn = (v: readonly number[]) => v.map((x) => [x]);
  return (
    <div className="space-y-4">
      <div className="text-sm text-muted-foreground">
        Column {col + 1} of AB = A times column {col + 1} of B = a combination of A’s columns, with B’s column as the weights:
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {aCols.map((c, k) => (
          <React.Fragment key={k}>
            {k > 0 && <span className="text-muted-foreground">+</span>}
            <span className="font-mono text-sm" style={{ color: BASIS[k] }}>
              {coeffs[k] < 0 ? `(${fmt(coeffs[k], 2)})` : fmt(coeffs[k], 2)}·
            </span>
            <MatrixView entries={asColumn(c)} columnColours={[BASIS[k]]} ariaLabel={`Column ${k + 1} of A`} />
          </React.Fragment>
        ))}
        <span className="text-muted-foreground">=</span>
        <MatrixView entries={asColumn(result)} columnColours={[INK.image]} ariaLabel={`Column ${col + 1} of AB`} />
      </div>
      {a.length === 2 ? (
        <TipToTail aCols={aCols} coeffs={coeffs} result={result} />
      ) : (
        <p className="text-xs text-muted-foreground">With three rows the columns live in space; pick a size where A has two rows to see the combination drawn.</p>
      )}
    </div>
  );
}

function TipToTail({ aCols, coeffs, result }: { aCols: number[][]; coeffs: number[]; result: number[] }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const pts = [{ x: 0, y: 0 }];
      aCols.forEach((c, k) => {
        const last = pts[pts.length - 1];
        pts.push({ x: last.x + coeffs[k] * c[0], y: last.y + coeffs[k] * c[1] });
      });
      let reach = 2;
      for (const q of [...pts, ...aCols.map((c) => ({ x: c[0], y: c[1] }))]) reach = Math.max(reach, Math.abs(q.x), Math.abs(q.y));
      const half = Math.min(40, reach * 1.15 + 0.5);
      const bd = makeBoard(ctx, width, height, { xMin: -half, xMax: half, yMin: -half, yMax: half });
      bd.grid(half > 12 ? 5 : 1, INK.gridBefore);
      bd.axes(undefined, INK.axis);
      aCols.forEach((c, k) => {
        bd.segment({ x: 0, y: 0 }, { x: c[0], y: c[1] }, { colour: BASIS[k], width: 1.25, dash: [4, 4] });
        bd.text({ x: c[0], y: c[1] }, `a_${k + 1}`, { colour: BASIS[k], dx: 6, dy: -6 });
      });
      aCols.forEach((_, k) => bd.arrow(pts[k], pts[k + 1], BASIS[k], 2.5));
      bd.arrow({ x: 0, y: 0 }, { x: result[0], y: result[1] }, INK.image, 3);
      bd.point({ x: result[0], y: result[1] }, INK.image, 4);
    },
    [aCols, coeffs, result],
  );
  return (
    <div className="space-y-2">
      <canvas
        ref={ref}
        role="img"
        aria-label="A's columns, scaled by the entries of B's column and placed tip to tail, end at the column of AB"
        className="h-[280px] w-full rounded-md"
      />
      <Legend>
        <Key colour={INK.e1} dashed>
          A’s columns as they are
        </Key>
        <Key colour={INK.e1}>scaled and placed tip to tail</Key>
        <Key colour={INK.image}>the column of AB</Key>
      </Legend>
    </div>
  );
}
