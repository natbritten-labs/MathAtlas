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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { formatClause, formatLiteral, mulberry32, randomKCnf } from '@/lib/complexity/cnf';
import type { Formula } from '@/lib/complexity/cnf';
import { clauseStatus, traceDpll, valuesAt } from '@/lib/complexity/dpll-trace';
import type { DpllTrace, TraceNode } from '@/lib/complexity/dpll-trace';
import { FONT, INK, disc, formatPow2, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';

/**
 * The DPLL search tree, drawn as it is explored. Each node is a decision
 * (x_v True or False, lowest-numbered free variable first); small chips under
 * a node list the literals unit propagation forced; leaves end in a conflict
 * (✗) or a solution (✓). Turning unit propagation off shows how much of the
 * tree it prunes.
 */

const HEIGHT = 380;
const MAX_NODES = 2000;
const ALPHA = 4.3;

type PresetKey = 'warmup' | 'chain' | 'pigeons' | 'random';

const PRESETS: Record<Exclude<PresetKey, 'random'>, { label: string; formula: Formula; note: string }> = {
  warmup: {
    label: 'Warm-up (n = 6)',
    note: 'A small satisfiable formula: watch one wrong turn get repaired.',
    formula: {
      n: 6,
      clauses: [
        [1, 2, -3],
        [-1, 3, 4],
        [-1, -4, 5],
        [-2, -4, 5],
        [3, -5, 6],
        [-1, -6],
        [-1, -2, -5],
        [-3, -4, -6],
        [2, 5, -6],
        [-2, 3, -5],
      ],
    },
  },
  chain: {
    label: 'Implication chain (n = 8)',
    note: 'x₁ → x₂ → … → x₈ → ¬x₁: setting x₁ True dooms the search. Unit propagation sees it in one node.',
    formula: {
      n: 8,
      clauses: [
        [-1, 2],
        [-2, 3],
        [-3, 4],
        [-4, 5],
        [-5, 6],
        [-6, 7],
        [-7, 8],
        [-8, -1],
        [1, 3, -5],
        [2, -4, 6],
        [-3, 5, 7],
        [1, -6, -8],
        [4, 6, 8],
      ],
    },
  },
  pigeons: {
    label: 'Pigeonhole 3 → 2 (n = 6)',
    note: 'Three pigeons, two holes. Variable p = (pigeon − 1)·2 + hole. Unsatisfiable, so the whole tree must be refuted.',
    formula: (() => {
      const p = (i: number, h: number) => (i - 1) * 2 + h;
      const clauses: number[][] = [];
      for (let i = 1; i <= 3; i++) clauses.push([p(i, 1), p(i, 2)]);
      for (let h = 1; h <= 2; h++)
        for (let i = 1; i <= 3; i++) for (let j = i + 1; j <= 3; j++) clauses.push([-p(i, h), -p(j, h)]);
      return { n: 6, clauses };
    })(),
  },
};

interface Layout {
  x: Float64Array;
  y: Float64Array;
  r: number;
  dx: number;
}

/** Lay out the first `count` nodes (a DFS prefix): leaves left to right, parents centred. */
function layoutTree(trace: DpllTrace, count: number, width: number, height: number): Layout {
  const x = new Float64Array(count);
  const y = new Float64Array(count);
  let leaves = 0;
  let maxDepth = 0;
  const place = (id: number) => {
    const node = trace.nodes[id];
    maxDepth = Math.max(maxDepth, node.depth);
    const kids = node.children.filter((c) => c < count);
    if (kids.length === 0) {
      x[id] = leaves++;
      return;
    }
    for (const c of kids) place(c);
    x[id] = (x[kids[0]] + x[kids[kids.length - 1]]) / 2;
  };
  place(0);
  const padX = 22;
  const top = 22;
  const bottom = 34;
  const dx = leaves > 1 ? (width - 2 * padX) / (leaves - 1) : 0;
  const dy = maxDepth > 0 ? Math.min(64, (height - top - bottom) / maxDepth) : 0;
  const offset = leaves > 1 ? padX : width / 2;
  for (let i = 0; i < count; i++) {
    x[i] = offset + x[i] * dx;
    y[i] = top + trace.nodes[i].depth * dy;
  }
  const r = Math.max(2.2, Math.min(11, (leaves > 1 ? dx : 40) * 0.38, dy * 0.3 || 11));
  return { x, y, r, dx: leaves > 1 ? dx : 80 };
}

function nodeColour(node: TraceNode): string {
  if (node.status === 'conflict') return INK.no;
  if (node.status === 'sat') return INK.yes;
  if (node.status === 'cut') return INK.muted;
  return '#475569';
}

function chipText(node: TraceNode): string {
  const lits = node.propagated.map((p) => formatLiteral(p.lit));
  return lits.length > 3 ? `${lits.slice(0, 3).join(' ')} +${lits.length - 3}` : lits.join(' ');
}

export function DpllTree() {
  const [preset, setPreset] = useState<PresetKey>('warmup');
  const [n, setN] = useState(10);
  const [seed, setSeed] = useState(1);
  const [up, setUp] = useState(true);
  const [revealed, setRevealed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(4);
  const [selected, setSelected] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const progress = useRef(0);
  const layoutRef = useRef<Layout | null>(null);

  const formula = useMemo<Formula>(() => {
    if (preset !== 'random') return PRESETS[preset].formula;
    return randomKCnf(n, Math.round(ALPHA * n), 3, mulberry32(seed * 7919 + n));
  }, [preset, n, seed]);
  const trace = useMemo(() => traceDpll(formula, { unitPropagation: up, maxNodes: MAX_NODES }), [formula, up]);
  const total = trace.nodes.length;
  const shown = Math.min(revealed, total);
  const done = shown >= total;

  /** Change the formula or the algorithm; the exploration starts again. */
  const restart = (change: () => void) => {
    change();
    setRevealed(1);
    setPlaying(false);
    setSelected(null);
    setHovered(null);
    progress.current = 0;
  };

  const step = () => {
    setSelected(null);
    setRevealed((r) => Math.min(total, r + 1));
  };

  useAnimationLoop((dt) => {
    progress.current += dt * speed;
    const k = Math.floor(progress.current);
    if (k <= 0) return;
    progress.current -= k;
    const next = Math.min(total, revealed + k);
    setRevealed(next);
    if (next >= total) setPlaying(false);
  }, playing && !done);

  const current = selected !== null && selected < shown ? selected : shown - 1;
  const focus = hovered !== null && hovered < shown ? hovered : current;
  const focusNode = trace.nodes[focus];
  const values = useMemo(() => valuesAt(trace, formula.n, focus), [trace, formula.n, focus]);
  const reasons = new Set(focusNode.propagated.map((p) => p.reason));

  let propagations = 0;
  let conflicts = 0;
  for (let i = 0; i < shown; i++) {
    propagations += trace.nodes[i].propagated.length;
    if (trace.nodes[i].status === 'conflict') conflicts++;
  }

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const lay = layoutTree(trace, shown, width, height);
      layoutRef.current = lay;
      const { x, y, r } = lay;
      // edges
      for (let i = 1; i < shown; i++) {
        const node = trace.nodes[i];
        const p = node.parent!;
        ctx.strokeStyle = node.decision! > 0 ? 'rgba(52, 211, 153, 0.55)' : 'rgba(251, 113, 133, 0.55)';
        ctx.lineWidth = r > 5 ? 1.6 : 1;
        ctx.beginPath();
        ctx.moveTo(x[p], y[p]);
        ctx.lineTo(x[i], y[i]);
        ctx.stroke();
      }
      // path from the root to the focus node
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = r > 5 ? 3 : 2;
      ctx.beginPath();
      for (let id: number | null = focus; id !== null; id = trace.nodes[id].parent) {
        if (id === focus) ctx.moveTo(x[id], y[id]);
        else ctx.lineTo(x[id], y[id]);
      }
      ctx.stroke();
      // edge labels when there is room
      if (lay.dx > 26 && r >= 6) {
        for (let i = 1; i < shown; i++) {
          const node = trace.nodes[i];
          const p = node.parent!;
          const mx = (x[p] + x[i]) / 2;
          const my = (y[p] + y[i]) / 2;
          const side = node.decision! > 0 ? -1 : 1;
          label(ctx, formatLiteral(node.decision!), mx + side * 6, my, node.decision! > 0 ? INK.yes : INK.no, side < 0 ? 'right' : 'left');
        }
      }
      // nodes
      for (let i = 0; i < shown; i++) {
        const node = trace.nodes[i];
        disc(ctx, x[i], y[i], r, nodeColour(node));
        if (r >= 6) {
          ctx.save();
          ctx.fillStyle = INK.background;
          ctx.font = `bold ${Math.round(r * 1.2)}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          if (node.status === 'conflict') ctx.fillText('✗', x[i], y[i] + 0.5);
          if (node.status === 'sat') ctx.fillText('✓', x[i], y[i] + 0.5);
          ctx.restore();
        }
        if (node.propagated.length > 0) {
          if (lay.dx > 44 && r >= 6) {
            const text = chipText(node);
            ctx.font = FONT;
            const w = ctx.measureText(text).width + 8;
            ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(x[i] - w / 2, y[i] + r + 3, w, 15, 4);
            ctx.fill();
            ctx.stroke();
            label(ctx, text, x[i], y[i] + r + 10.5, INK.warm, 'center');
          } else {
            // a tick per forced literal
            ctx.fillStyle = INK.warm;
            const k = Math.min(node.propagated.length, 6);
            for (let j = 0; j < k; j++) ctx.fillRect(x[i] - (k * 3) / 2 + j * 3, y[i] + r + 2, 2, 3);
          }
        }
      }
      // focus ring
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x[focus], y[focus], r + 3.5, 0, 2 * Math.PI);
      ctx.stroke();
      if (shown === 1) label(ctx, 'root: nothing decided yet', x[0] + r + 10, y[0], INK.dim);
      label(
        ctx,
        `${shown} of ${total}${trace.aborted ? '+' : ''} nodes · brute force: ${formatPow2(formula.n)} assignments`,
        width - 10,
        height - 12,
        INK.dim,
        'right'
      );
    },
    [trace, shown, focus, formula.n, total]
  );

  const nearest = (e: React.PointerEvent<HTMLCanvasElement>): number | null => {
    const lay = layoutRef.current;
    if (!lay) return null;
    const [px, py] = pointerPos(e);
    let best: number | null = null;
    let bestD = (Math.max(lay.r, 6) + 6) ** 2;
    for (let i = 0; i < shown; i++) {
      const d = (lay.x[i] - px) ** 2 + (lay.y[i] - py) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  };

  const describe = (node: TraceNode) => {
    const parts: string[] = [];
    parts.push(node.decision === null ? 'The root: no decisions yet.' : `Decide ${formatLiteral(node.decision)}.`);
    if (node.propagated.length > 0)
      parts.push(
        `Unit propagation forces ${node.propagated
          .map((p) => `${formatLiteral(p.lit)} (clause ${p.reason + 1})`)
          .join(', ')}.`
      );
    if (node.status === 'conflict')
      parts.push(
        `Conflict: clause ${node.conflict! + 1} ${formatClause(formula.clauses[node.conflict!])} has every literal false — back up.`
      );
    if (node.status === 'sat') parts.push('Every clause is satisfied: a solution (free variables can be anything).');
    if (node.status === 'cut') parts.push('Node budget reached; the search stops here.');
    return parts.join(' ');
  };

  const outcome = !done
    ? null
    : trace.satisfiable === true
      ? `Satisfiable — found after ${total} nodes.`
      : trace.satisfiable === false
        ? `Unsatisfiable — every branch ended in a conflict, refuted with ${total} nodes.`
        : `Stopped at the ${MAX_NODES}-node budget.`;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer touch-none"
        style={{ height: HEIGHT }}
        aria-label="The DPLL search tree"
        onPointerMove={(e) => setHovered(e.pointerType === 'mouse' ? nearest(e) : null)}
        onPointerLeave={() => setHovered(null)}
        onPointerDown={(e) => {
          const id = nearest(e);
          setSelected(id === selected ? null : id);
        }}
      />
      <div className="flex flex-wrap gap-1.5 border-t bg-[#0a0a1a] p-3 font-mono text-xs">
        {formula.clauses.map((c, i) => {
          const status = clauseStatus(c, values);
          const isReason = reasons.has(i);
          const isConflict = focusNode.status === 'conflict' && focusNode.conflict === i;
          const border = isReason
            ? INK.accent
            : status === 'sat'
              ? 'rgba(52, 211, 153, 0.6)'
              : status === 'falsified'
                ? INK.no
                : status === 'unit'
                  ? INK.warm
                  : 'rgba(148, 163, 184, 0.35)';
          const bg = isConflict
            ? INK.noSoft
            : isReason
              ? INK.accentSoft
              : status === 'sat'
                ? 'rgba(52, 211, 153, 0.1)'
                : 'transparent';
          return (
            <span
              key={i}
              className="rounded px-1.5 py-0.5"
              style={{ border: `1px ${status === 'unit' && !isReason ? 'dashed' : 'solid'} ${border}`, background: bg }}
              title={`clause ${i + 1}: ${status}`}
            >
              <span className="mr-1 text-[10px]" style={{ color: INK.muted }}>
                {i + 1}
              </span>
              {c.map((lit, j) => {
                const v = values[Math.abs(lit)];
                const val = lit > 0 ? v : -v;
                return (
                  <React.Fragment key={j}>
                    {j > 0 && <span style={{ color: INK.muted }}> ∨ </span>}
                    <span
                      style={{
                        color: val === 1 ? INK.yes : val === -1 ? INK.no : INK.text,
                        textDecoration: val === -1 ? 'line-through' : undefined,
                        opacity: val === -1 ? 0.7 : 1,
                      }}
                    >
                      {formatLiteral(lit)}
                    </span>
                  </React.Fragment>
                );
              })}
            </span>
          );
        })}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={step} disabled={done}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setPlaying((p) => !p)} disabled={done}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => restart(() => {})}>Reset</ActionButton>
          <ActionButton
            onClick={() => {
              setSelected(null);
              setRevealed(total);
              setPlaying(false);
            }}
            disabled={done}
          >
            Finish
          </ActionButton>
          <ToggleButton pressed={up} onPressedChange={(p) => restart(() => setUp(p))}>
            Unit propagation {up ? 'on' : 'off'}
          </ToggleButton>
          <LabeledSlider
            className="min-w-[160px] flex-1"
            label="Speed"
            value={speed}
            displayValue={`${speed} nodes/s`}
            min={1}
            max={60}
            onValueChange={setSpeed}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Formula"
            value={preset}
            onValueChange={(v) => restart(() => setPreset(v))}
            options={[
              ...(Object.keys(PRESETS) as Exclude<PresetKey, 'random'>[]).map((k) => ({ value: k, label: PRESETS[k].label })),
              { value: 'random' as const, label: 'Random 3-SAT' },
            ]}
          />
        </div>
        {preset === 'random' && (
          <div className="flex flex-wrap items-end gap-3">
            <LabeledSlider
              className="min-w-[180px] flex-1"
              label="Variables n"
              value={n}
              displayValue={`n = ${n}, ${Math.round(ALPHA * n)} clauses`}
              min={6}
              max={14}
              onValueChange={(v) => restart(() => setN(v))}
            />
            <ActionButton onClick={() => restart(() => setSeed((s) => s + 1))}>New formula (seed {seed})</ActionButton>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${shown}${done ? '' : ` / ${total}${trace.aborted ? '+' : ''}`}`} label="search-tree nodes visited" />
          <DemoStat value={propagations} label="literals forced by unit propagation" tone="amber" />
          <DemoStat value={conflicts} label="conflicts (dead ends)" tone="rose" />
          <DemoStat value={formatPow2(formula.n)} label={`brute force: 2ⁿ assignments, n = ${formula.n}`} />
        </div>
        <DemoCallout>
          {hovered !== null || selected !== null ? '' : 'Latest node: '}
          {describe(focusNode)}
          {outcome && <> {outcome} Toggle unit propagation to compare the trees.</>}
        </DemoCallout>
        <DemoNote>
          {preset !== 'random' ? `${PRESETS[preset].note} ` : ''}
          Each step adds one node: a decision on the lowest-numbered free variable, True first. Green edges set a
          variable True, red edges False; amber chips (or ticks, when the tree is crowded) are literals forced by
          unit propagation. ✗ marks a conflict, ✓ a solution. Under the tree, every clause is coloured for the
          highlighted node: green satisfied, red falsified, dashed amber a unit clause that is about to force a
          value, fuchsia the clauses that just did. Hover or tap a node to inspect it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
