'use client';

import React, { useMemo } from 'react';
import { fmt, type Matrix } from '@/lib/linear-algebra/dense';
import { cofactorDet, cofactorMultiplications, cofactorTree, factorial, formatCount, type CofactorNode } from '@/lib/linear-algebra/determinants';
import { MatrixView } from '../shared/MatrixView';
import { INK } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { useStepper } from './stepper';

/**
 * Cofactor expansion along the first row as a growing tree of minors: each step opens one more level
 * (an n × n matrix becomes n signed entries times (n − 1) × (n − 1) minors) until the minors are
 * 2 × 2, then a last step adds everything back up. Shown in full for n ≤ 4; beyond that the tree is
 * too big to draw, so the panel counts it instead (and computes it anyway).
 */

const BEAT = 1.6;
const paren = (x: number) => (x < 0 ? `(${fmt(x, 3)})` : fmt(x, 3));

/** One node: its matrix, and either its value (once revealed) or its children (once opened). */
function NodeView({ node, depth, open, values }: { node: CofactorNode; depth: number; open: number; values: boolean }) {
  const n = node.matrix.length;
  const isLeaf = node.children.length === 0;
  const opened = !isLeaf && depth < open;
  const showValue = values;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">det</span>
        <MatrixView entries={node.matrix} size="sm" highlightRow={opened ? 0 : undefined} />
        {isLeaf && n === 2 && showValue && (
          <span className="font-mono text-xs text-slate-300">
            = {paren(node.matrix[0][0])}·{paren(node.matrix[1][1])} − {paren(node.matrix[0][1])}·{paren(node.matrix[1][0])}
          </span>
        )}
        {showValue && (
          <span className="font-mono text-sm" style={{ color: INK.projection }}>
            = {fmt(node.value, 3)}
          </span>
        )}
      </div>
      {opened && (
        <div className="space-y-2 border-l border-slate-700 pl-3 sm:pl-5">
          {node.children.map((c) => (
            <div key={c.column} className="flex items-start gap-2">
              <span className="mt-1 whitespace-nowrap font-mono text-sm">
                <span style={{ color: c.sign < 0 ? INK.negative : INK.positive }}>{c.sign < 0 ? '−' : '+'}</span>{' '}
                <span className="text-slate-100">{paren(c.entry)}</span>
                <span className="text-muted-foreground"> ×</span>
              </span>
              <NodeView node={c.node} depth={depth + 1} open={open} values={values} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Tree({ matrix }: { matrix: Matrix }) {
  const tree = useMemo(() => cofactorTree(matrix), [matrix]);
  const n = matrix.length;
  // Levels to open: an n × n opens down to 2 × 2 minors in n − 2 steps; then one step to add up.
  const levels = Math.max(0, n - 2);
  const total = levels + 1;
  const { k, running, toggle, step, reset } = useStepper(total, BEAT);
  const values = k >= total;

  let caption: string;
  if (k === 0) caption = n <= 2 ? 'A 2 × 2 determinant is ad − bc. Press Step to evaluate it.' : 'Press Play or Step to expand along the first row.';
  else if (!values) {
    const size = n - k;
    caption = `Each entry of the first row times the determinant of the ${size} × ${size} minor left when its row and column are crossed out, with signs alternating + − + …`;
  } else caption = 'Now add everything back up, from the 2 × 2 leaves to the top.';

  return (
    <div className="space-y-3">
      <div className="min-h-[2.5rem] text-sm text-slate-300" aria-live="polite">
        {caption}
      </div>
      <div className="max-h-[440px] overflow-auto rounded border border-slate-800 p-2">
        <NodeView node={tree} depth={0} open={k} values={values} />
      </div>
      <SimButtons running={running} onToggle={toggle} onStep={step} onReset={reset} />
    </div>
  );
}

export function CofactorPanel({ matrix }: { matrix: Matrix }) {
  const n = matrix.length;
  const result = useMemo(() => cofactorDet(matrix), [matrix]);
  const chain = Array.from({ length: n }, (_, i) => n - i).join(' × ');

  return (
    <div className="space-y-3 rounded-lg border border-slate-700 p-3" style={{ background: INK.background }}>
      <div className="text-xs text-muted-foreground">
        det A = a<sub>11</sub>C<sub>11</sub> + a<sub>12</sub>C<sub>12</sub> + … , where each cofactor C<sub>1j</sub> is ± the determinant of a minor.
      </div>
      {n <= 4 ? (
        <Tree matrix={matrix} />
      ) : (
        <div className="space-y-2 text-sm text-slate-300">
          <p>
            A {n} × {n} matrix opens into {n} minors of size {n - 1}, each of those into {n - 1} of size {n - 2}, and so on: {chain} ={' '}
            <span className="font-mono text-rose-300">{formatCount(factorial(n))}</span> products of {n} entries in all. That tree is too big to draw.
          </p>
          <p>
            Expanding all the way down to single entries takes <span className="font-mono text-rose-300">{formatCount(result.multiplications)}</span>{' '}
            multiplications. It was computed anyway, giving det A = <span className="font-mono text-emerald-300">{fmt(result.value, 0)}</span>.
          </p>
        </div>
      )}
      <div className="font-mono text-xs text-slate-400">
        n = {n}: {formatCount(factorial(n))} products of {n} entries, {formatCount(cofactorMultiplications(n))} multiplications
      </div>
    </div>
  );
}
