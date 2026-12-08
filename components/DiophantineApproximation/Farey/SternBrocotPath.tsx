'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { runLengths, sternBrocotPath, sternBrocotTree } from '@/lib/diophantine/farey';
import { numberCF, numberValue, NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { decimalString } from '@/lib/diophantine/real';
import { NumberPicker } from '../shared/NumberPicker';
import { INK, disc, label, useCanvas } from '../shared/canvas';

/**
 * The Stern–Brocot tree (Moritz Stern 1858, Achille Brocot 1861) holds every positive fraction once.
 * Each node is the mediant of its nearest ancestors to the left and right. Walking down towards α,
 * turning right when α is larger and left when smaller, the run lengths of the turns are α’s partial
 * quotients.
 */

const OPTIONS: readonly NumberId[] = ['phi', 'sqrt2', 'sqrt3', 'pi', 'e', 'log2'];
const PATH_STEPS = 60;

export function SternBrocotPath() {
  const [id, setId] = useState<NumberId>('sqrt2');
  const [depth, setDepth] = useState(5);
  const terms = useMemo(() => numberCF(id, 80).slice(0, 40).map(Number), [id]);
  const value = useMemo(() => decimalString(numberValue(id, 80), 8), [id]);
  const tree = useMemo(() => sternBrocotTree(depth), [depth]);
  const path = useMemo(() => sternBrocotPath(terms, PATH_STEPS), [terms]);
  const onTree = path.steps.slice(0, depth + 1);
  const pathKey = new Set(onTree.map((s) => `${s.node.p}/${s.node.q}`));
  const runs = runLengths(path.steps.map((s) => s.dir));
  // A number below 1 starts with zero right turns, so a₀ = 0 is not a run.
  const cfRuns = terms[0] === 0 ? terms.slice(1) : terms;
  const shown = path.steps.slice(0, depth + 1);

  const ref = useCanvas(
    (ctx, width, height) => {
      const D = depth;
      const slots = 2 ** (D + 1) - 1;
      const left = 14;
      const w = width - 28;
      const X = (order: number) => left + ((order + 0.5) / slots) * w;
      const top = 20;
      const rowH = (height - 40) / Math.max(1, D);
      const Y = (d: number) => top + d * rowH;
      const byOrder = new Map(tree.map((t) => [t.order, t]));
      // edges
      for (const t of tree) {
        if (t.depth === D) continue;
        const off = 2 ** (D - t.depth - 1);
        for (const co of [t.order - off, t.order + off]) {
          const c = byOrder.get(co);
          if (!c) continue;
          const onPath = pathKey.has(`${t.p}/${t.q}`) && pathKey.has(`${c.p}/${c.q}`);
          ctx.strokeStyle = onPath ? INK.convergent : INK.grid;
          ctx.lineWidth = onPath ? 2.5 : 1;
          ctx.beginPath();
          ctx.moveTo(X(t.order), Y(t.depth));
          ctx.lineTo(X(c.order), Y(c.depth));
          ctx.stroke();
        }
      }
      const r = Math.max(1.5, Math.min(5, w / slots / 2.5));
      for (const t of tree) {
        const on = pathKey.has(`${t.p}/${t.q}`);
        disc(ctx, X(t.order), Y(t.depth), on ? r + 1.5 : r, on ? INK.convergent : INK.muted);
      }
      // labels: the shallow levels if there is room, and the path
      const room = w / 2 ** Math.min(D, 3);
      for (const t of tree) {
        const on = pathKey.has(`${t.p}/${t.q}`);
        if (on || (t.depth <= 3 && room > 48 && w / 2 ** t.depth > 44)) {
          label(ctx, `${t.p}/${t.q}`, X(t.order), Y(t.depth) - 11, on ? INK.convergent : INK.dim, 'center');
        }
      }
    },
    [tree, depth, pathKey]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label={`The Stern–Brocot tree to depth ${depth}, with the path towards ${NUMBERS[id].name}`} />
        <div className="break-all font-mono text-xs">
          <span className="text-muted-foreground">path to {NUMBERS[id].label} = {value}…: </span>
          {path.steps.map((s, i) => (
            <span key={i} className={i <= depth ? 'text-teal-700 dark:text-teal-300' : 'text-muted-foreground'}>
              {s.dir}
              {i + 1 < path.steps.length && path.steps[i + 1].dir !== s.dir ? ' ' : ''}
            </span>
          ))}
          {path.steps.length >= PATH_STEPS ? ' …' : ''}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={runs.slice(0, 8).join(', ') + (runs.length > 8 ? ', …' : '')} label={`run lengths of the first ${path.steps.length} turns`} tone="teal" />
          <DemoStat value={`[${terms[0]}; ${terms.slice(1, 8).join(', ')}${terms.length > 8 ? ', …' : ''}]`} label="continued fraction" />
          <DemoStat value={shown.length ? `${shown[shown.length - 1].node.p}/${shown[shown.length - 1].node.q}` : '—'} label={`deepest node drawn (depth ${depth})`} />
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={OPTIONS} />
        <LabeledSlider label="tree depth" min={2} max={8} step={1} value={depth} onValueChange={setDepth} />
        <Legend>
          <Key colour={INK.convergent}>the path towards {NUMBERS[id].label}</Key>
          <Key colour={INK.muted}>other fractions</Key>
        </Legend>
        <TreeCallout id={id} runs={runs} cfRuns={cfRuns} steps={path.steps.length} />
        <DemoNote>
          The tree starts at 1/1 between 0/1 and 1/0. Each node’s children are the mediants with its nearest ancestors on either side, so every positive
          fraction appears exactly once, in lowest terms. The path is generated from the partial quotients and drawn for the first {depth + 1} turns.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function TreeCallout({ id, runs, cfRuns, steps }: { id: NumberId; runs: number[]; cfRuns: number[]; steps: number }) {
  const name = NUMBERS[id].label;
  // The last run may be cut short by the step limit.
  const complete = runs.slice(0, -1);
  const match = complete.every((r, i) => r === cfRuns[i]);
  if (id === 'phi') {
    return (
      <DemoCallout tone="teal">
        φ = [1; 1, 1, 1, …], so its path zigzags R L R L forever, turning at every step. It passes through 1/1, 2/1, 3/2, 5/3, 8/5, …: ratios of
        Fibonacci numbers, its convergents, the fractions closest to φ for their size.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="teal">
      The first {steps} turns towards {name} come in runs of {complete.slice(0, 6).join(', ')}
      {complete.length > 6 ? ', …' : ''}, which {match ? 'are exactly' : 'should be'} the partial quotients{' '}
      {cfRuns.slice(0, Math.min(6, complete.length)).join(', ')}.{' '}
      {id === 'pi' ? 'π heads right 3 times, then left 7 times, then right 15 times: a long straight run means a large partial quotient and a very good fraction at its end.' : 'The node where each run ends is a convergent; the nodes along a run are semiconvergents.'}
    </DemoCallout>
  );
}
