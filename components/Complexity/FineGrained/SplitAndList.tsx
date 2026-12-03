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
import {
  type Formula,
  countSolutions,
  formatClause,
  formatLiteral,
  mulberry32,
  plantedKCnf,
  randomKCnf,
  subscript,
} from '@/lib/complexity/cnf';
import { type OVInstance, combine, dotMatrix, overlap, reduceToOV } from '@/lib/complexity/orthogonal-vectors';
import { FONT, INK, MONO, label, pointerPos, superscript, useAnimationLoop, useCanvas } from '../shared/canvas';

/**
 * Williams’s split and list. Each half-assignment becomes a row (A) or column
 * (B) of clause bits — 1 where that half leaves the clause unsatisfied — and
 * the N_A × N_B grid shows every pair: green when the vectors are orthogonal,
 * which happens exactly when the combined assignment satisfies the formula.
 */

const HEIGHT = 500;
const SCAN_SECONDS = 4;

type Kind = 'planted' | 'random';

function makeFormula(n: number, kind: Kind, seed: number): Formula {
  const rng = mulberry32(seed * 1009 + n);
  const m = 3 * n;
  return kind === 'planted' ? plantedKCnf(n, m, 3, rng).formula : randomKCnf(n, m, 3, rng);
}

interface Layout {
  g: number;
  labelLeft: number;
  vecLeft: number;
  vecTop: number;
  x0: number;
  y0: number;
}

function computeLayout(width: number, height: number, inst: OVInstance): Layout {
  const NA = inst.U.length;
  const NB = inst.V.length;
  const m = inst.d;
  const labelW = inst.aVars.length * 7.5 + 14;
  const gap = 8;
  const top = 44;
  const g = Math.max(
    3,
    Math.min(22, Math.floor(Math.min((width - labelW - 16 - gap) / (m + NB), (height - top - 12 - gap) / (m + NA))))
  );
  const total = labelW + (m + NB) * g + gap;
  const labelLeft = Math.max(4, (width - total) / 2);
  const vecLeft = labelLeft + labelW;
  const x0 = vecLeft + m * g + gap;
  const vecTop = top;
  const y0 = vecTop + m * g + gap;
  return { g, labelLeft, vecLeft, vecTop, x0, y0 };
}

const bitsText = (values: boolean[]) => values.map((v) => (v ? '1' : '0')).join('');

export function SplitAndList() {
  const [n, setN] = useState(8);
  const [kind, setKind] = useState<Kind>('planted');
  const [seed, setSeed] = useState(1);
  const formula = useMemo(() => makeFormula(n, kind, seed), [n, kind, seed]);
  const inst = useMemo(() => reduceToOV(formula), [formula]);
  const products = useMemo(() => dotMatrix(inst), [inst]);
  const solutions = useMemo(() => countSolutions(formula), [formula]);
  const NA = inst.U.length;
  const NB = inst.V.length;
  const total = NA * NB;
  const maxP = Math.max(1, ...products);
  const orthogonal = products.filter((p) => p === 0).length;
  const firstOrth = products.indexOf(0);

  const [pinned, setPinned] = useState<[number, number] | null>(null);
  const [hover, setHover] = useState<[number, number] | null>(null);
  const [revealed, setRevealed] = useState(Infinity);
  const [scanning, setScanning] = useState(false);
  const revealRef = useRef(0);
  const layoutRef = useRef<Layout | null>(null);

  const defaultPair: [number, number] = firstOrth >= 0 ? [Math.floor(firstOrth / NB), firstOrth % NB] : [0, 0];
  const scanCell = scanning ? Math.min(total - 1, Math.floor(revealed)) : -1;
  const [ai, bi] = scanning
    ? [Math.floor(scanCell / NB), scanCell % NB]
    : (hover ?? (pinned && pinned[0] < NA && pinned[1] < NB ? pinned : defaultPair));
  const u = inst.U[ai].bits;
  const v = inst.V[bi].bits;
  const shared = overlap(u, v);
  const sharedSet = new Set(shared);
  const combined = combine(inst, ai, bi);
  const foundSoFar = Number.isFinite(revealed)
    ? products.slice(0, Math.floor(revealed)).filter((p) => p === 0).length
    : orthogonal;

  const reset = () => {
    setPinned(null);
    setHover(null);
    setScanning(false);
    setRevealed(Infinity);
  };

  useAnimationLoop((dt) => {
    revealRef.current += (dt * total) / SCAN_SECONDS;
    if (revealRef.current >= total) {
      setScanning(false);
      setRevealed(Infinity);
      return;
    }
    setRevealed(revealRef.current);
  }, scanning);

  const startScan = () => {
    revealRef.current = 0;
    setRevealed(0);
    setHover(null);
    setScanning(true);
  };

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const L = computeLayout(width, height, inst);
      layoutRef.current = L;
      const { g, labelLeft, vecLeft, vecTop, x0, y0 } = L;
      const m = inst.d;
      const cell = Math.max(1, g - (g >= 6 ? 1 : 0));

      // headings
      label(ctx, `half B: ${inst.bVars.map((x) => formatLiteral(x)).join('')} — one column per β (${NB})`, x0, 12, INK.dim);
      label(ctx, `half A: ${inst.aVars.map((x) => formatLiteral(x)).join('')}`, labelLeft, 12, INK.dim);
      label(ctx, `one row per α (${NA})`, labelLeft, 28, INK.dim);

      // corner: what the bit strips mean
      ctx.save();
      ctx.font = FONT;
      ctx.fillStyle = INK.dim;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (m * g > 90) {
        ctx.fillText('clause bits', vecLeft + (m * g) / 2, vecTop + (m * g) / 2 - 8);
        ctx.fillText('1 = unsatisfied', vecLeft + (m * g) / 2, vecTop + (m * g) / 2 + 8);
      }
      ctx.restore();

      // overlap strips: clauses that neither half satisfies
      for (const j of shared) {
        ctx.fillStyle = 'rgba(232,121,249,0.12)';
        ctx.fillRect(vecLeft + j * g, y0, g, NA * g);
        ctx.fillRect(x0, vecTop + j * g, NB * g, g);
        // a guide joining the two strips through the corner
        ctx.fillStyle = 'rgba(232,121,249,0.08)';
        ctx.fillRect(vecLeft + j * g, vecTop + j * g, g, (m - j) * g);
        ctx.fillRect(vecLeft + j * g, vecTop + j * g, (m - j) * g, g);
      }

      // A vectors (rows)
      for (let r = 0; r < NA; r++) {
        const bits = inst.U[r].bits;
        const sel = r === ai;
        for (let j = 0; j < m; j++) {
          const x = vecLeft + j * g;
          const y = y0 + r * g;
          if (bits[j]) ctx.fillStyle = sel ? (sharedSet.has(j) ? INK.accent : INK.no) : 'rgba(251,113,133,0.55)';
          else ctx.fillStyle = sel ? 'rgba(148,163,184,0.25)' : 'rgba(148,163,184,0.08)';
          ctx.fillRect(x, y, cell, cell);
        }
      }
      // B vectors (columns)
      for (let c = 0; c < NB; c++) {
        const bits = inst.V[c].bits;
        const sel = c === bi;
        for (let j = 0; j < m; j++) {
          const x = x0 + c * g;
          const y = vecTop + j * g;
          if (bits[j]) ctx.fillStyle = sel ? (sharedSet.has(j) ? INK.accent : INK.no) : 'rgba(251,113,133,0.55)';
          else ctx.fillStyle = sel ? 'rgba(148,163,184,0.25)' : 'rgba(148,163,184,0.08)';
          ctx.fillRect(x, y, cell, cell);
        }
      }

      // the pair grid
      const shown = Number.isFinite(revealed) ? Math.floor(revealed) : total;
      for (let r = 0; r < NA; r++) {
        for (let c = 0; c < NB; c++) {
          const k = r * NB + c;
          const x = x0 + c * g;
          const y = y0 + r * g;
          if (k >= shown) {
            ctx.fillStyle = 'rgba(148,163,184,0.06)';
          } else if (products[k] === 0) {
            ctx.fillStyle = INK.yes;
          } else {
            ctx.fillStyle = `rgba(251,113,133,${(0.12 + (0.6 * products[k]) / maxP).toFixed(3)})`;
          }
          ctx.fillRect(x, y, cell, cell);
        }
      }

      // crosshair and selection
      ctx.strokeStyle = 'rgba(232,121,249,0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(vecLeft - 0.5, y0 + ai * g - 0.5, m * g + 8 + NB * g, g);
      ctx.strokeRect(x0 + bi * g - 0.5, vecTop - 0.5, g, m * g + 8 + NA * g);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 + bi * g - 1, y0 + ai * g - 1, g + 1, g + 1);

      // labels for the selected α and β
      label(ctx, bitsText(inst.U[ai].values), vecLeft - 6, y0 + ai * g + g / 2, INK.accent, 'right', MONO);
      const bx = Math.min(width - 30, Math.max(x0 + 20, x0 + bi * g + g / 2));
      label(ctx, `β = ${bitsText(inst.V[bi].values)}`, bx, 30, INK.accent, 'center', MONO);
      if (g >= 12) {
        for (let r = 0; r < NA; r++) {
          if (r !== ai) label(ctx, bitsText(inst.U[r].values), vecLeft - 6, y0 + r * g + g / 2, INK.muted, 'right', MONO);
        }
      }
    },
    [inst, products, maxP, ai, bi, revealed, shared.join(',')]
  );

  const cellAtPointer = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] | null => {
    const L = layoutRef.current;
    if (!L) return null;
    const [px, py] = pointerPos(e);
    const c = Math.floor((px - L.x0) / L.g);
    const r = Math.floor((py - L.y0) / L.g);
    if (r < 0 || r >= NA || c < 0 || c >= NB) return null;
    return [r, c];
  };

  const satisfied = shared.length === 0;
  const assignmentText = combined
    .slice(1)
    .map((val) => (val ? '1' : '0'))
    .join('');

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair touch-none"
        style={{ height: HEIGHT }}
        aria-label="Half-assignment vectors for each half of the variables, and a grid of every pair coloured green when the two vectors are orthogonal"
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' && !scanning) setHover(cellAtPointer(e));
        }}
        onPointerLeave={() => setHover(null)}
        onPointerDown={(e) => {
          if (scanning) return;
          const hit = cellAtPointer(e);
          if (hit) {
            setPinned(hit);
            setHover(null);
          }
        }}
      />
      <DemoControls>
        <div className="font-mono text-xs leading-relaxed text-muted-foreground">
          {formula.clauses.map((c, j) => {
            const aSat = !u[j];
            const bSat = !v[j];
            const cls = aSat || bSat ? 'text-emerald-400' : 'text-fuchsia-400 font-bold';
            return (
              <span key={j} className={cls} title={aSat && bSat ? 'both halves' : aSat ? 'satisfied by A' : bSat ? 'satisfied by B' : 'neither half'}>
                {j > 0 && <span className="text-muted-foreground"> ∧ </span>}
                {`C${subscript(j + 1)}`}
                {formatClause(c)}
              </span>
            );
          })}
        </div>
        <DemoCallout tone={satisfied ? 'emerald' : undefined}>
          <span className="font-mono">
            α = {bitsText(inst.U[ai].values)}, β = {bitsText(inst.V[bi].values)} → x = {assignmentText}
          </span>
          <br />
          {satisfied ? (
            <>
              u<sub>α</sub> · v<sub>β</sub> = 0: every clause gets a true literal from one half or the other, so this
              assignment satisfies the formula. Orthogonal pair = satisfying assignment.
            </>
          ) : (
            <>
              u<sub>α</sub> · v<sub>β</sub> = {shared.length}: clause{shared.length > 1 ? 's' : ''}{' '}
              {shared.map((j) => `C${subscript(j + 1)}`).join(', ')} {shared.length > 1 ? 'are' : 'is'} left
              unsatisfied by both halves (fuchsia), so this assignment fails.
            </>
          )}
        </DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={`${NA} × ${NB}`} label={`vectors per half (2${superscript(inst.aVars.length)} × 2${superscript(inst.bVars.length)})`} />
          <DemoStat value={total.toLocaleString('en-US')} label={`pairs = 2${superscript(n)} assignments`} />
          <DemoStat value={inst.d} label="dimension d = clauses" />
          <DemoStat
            value={scanning ? `${foundSoFar}…` : orthogonal}
            label={scanning ? `orthogonal so far (${Math.floor(revealed)} checked)` : 'orthogonal pairs'}
            tone="emerald"
          />
          <DemoStat
            value={`${solutions} ${orthogonal === solutions ? '✓' : '✗'}`}
            label="satisfying assignments (brute force)"
            tone="emerald"
            alarming={orthogonal !== solutions}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Variables n"
            value={n}
            min={6}
            max={10}
            displayValue={`n = ${n}, m = ${3 * n}`}
            onValueChange={(x) => {
              setN(x);
              reset();
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <OptionGroup
              aria-label="Formula type"
              value={kind}
              onValueChange={(k) => {
                setKind(k);
                reset();
              }}
              options={[
                { value: 'planted', label: 'Planted solution' },
                { value: 'random', label: 'Uniform random' },
              ]}
            />
            <ActionButton
              onClick={() => {
                setSeed((s) => s + 1);
                reset();
              }}
            >
              New formula
            </ActionButton>
            <ActionButton
              primary
              onClick={() => {
                if (!scanning) return startScan();
                setScanning(false);
                setRevealed(Infinity);
              }}
            >
              {scanning ? 'Show all' : 'Check every pair'}
            </ActionButton>
          </div>
        </div>
        <DemoNote>
          Rows on the left are the 2{superscript(inst.aVars.length)} assignments α to the first half of the variables;
          columns on top are the assignments β to the second half. Each carries one bit per clause, rose when that half
          leaves the clause unsatisfied. Grid cells are green when u<sub>α</sub> · v<sub>β</sub> = 0, and redder the
          more clauses both halves miss. Hover or tap a cell; the fuchsia strips mark the clauses neither half
          satisfies. In the clause list, green clauses are satisfied by the selected pair.
          {n % 2 === 1 && ' With n odd, the split is uneven: B gets one variable more than A.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
