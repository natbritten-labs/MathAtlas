'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { type Clause, formatClause, formatLiteral, mulberry32, plantedKCnf, randomKCnf } from '@/lib/complexity/cnf';
import { leafClauseBound, popcount, solutionMask, sparsify, thresholdFor } from '@/lib/complexity/sparsify';
import { INK, MONO, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { MathText } from '@/components/shared/MathText';

/**
 * The sparsification lemma, run for real on a small dense 3-CNF. Each node
 * of the tree is a formula; a node with a large sunflower (many clauses
 * around one heart) branches into "the heart is true" and "every petal is
 * true". Leaves have no large sunflower, hence only linearly many clauses —
 * and together they have exactly the original formula's solutions.
 */

type Kind = 'planted' | 'random';

const TREE_HEIGHT = 320;
const MAX_NODES = 4001;
const SLICE_MS = 10;

interface Layout {
  x: number[];
  depth: number[];
  maxDepth: number;
}

interface Check {
  done: number;
  total: number;
  solutions: number;
  ok: boolean;
  /** Solutions per leaf, indexed by node id (−1 = not yet checked). */
  leafSolutions: Int32Array;
}

export function Sparsification() {
  const [n, setN] = useState(12);
  const [density, setDensity] = useState(8);
  const [kind, setKind] = useState<Kind>('planted');
  const [seed, setSeed] = useState(1);
  const [theta1, setTheta1] = useState(2);
  const [theta2, setTheta2] = useState(4);
  const [expanded, setExpanded] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [check, setCheck] = useState<Check | null>(null);
  const acc = useRef(0);

  const th = useMemo(() => ({ petal1: theta1, petal2: theta2 }), [theta1, theta2]);
  const formula = useMemo(() => {
    const rng = mulberry32(seed * 7919 + n * 131 + density * 17 + (kind === 'planted' ? 1 : 0));
    const m = Math.round(density * n);
    return kind === 'planted' ? plantedKCnf(n, m, 3, rng).formula : randomKCnf(n, m, 3, rng);
  }, [n, density, kind, seed]);
  const result = useMemo(() => sparsify(formula, th, { maxNodes: MAX_NODES }), [formula, th]);
  const internals = useMemo(() => result.nodes.filter((nd) => nd.children.length > 0).map((nd) => nd.id), [result]);
  const totalSteps = internals.length;
  const done = expanded >= totalSteps;
  const visibleMax = 2 * expanded; // node ids 0..2·expanded are on screen (breadth-first ids)
  const nextId = done ? null : internals[expanded];
  const focus =
    selected !== null && selected <= visibleMax && selected < result.nodes.length ? selected : (nextId ?? 0);
  const focusNode = result.nodes[focus];

  useEffect(() => {
    setExpanded(0);
    setSelected(null);
    setPlaying(false);
  }, [result]);

  // tidy-ish layout of the full tree: leaves evenly spaced in depth-first order, parents centred
  const layout: Layout = useMemo(() => {
    const { nodes, leaves } = result;
    const x = new Array<number>(nodes.length).fill(0);
    const depth = nodes.map((nd) => nd.depth);
    const maxDepth = Math.max(1, ...depth);
    let next = 0;
    const L = leaves.length;
    const visit = (id: number) => {
      const nd = nodes[id];
      if (!nd.children.length) {
        x[id] = (next++ + 0.5) / L;
        return;
      }
      for (const c of nd.children) visit(c);
      x[id] = (x[nd.children[0]] + x[nd.children[1]]) / 2;
    };
    visit(0);
    return { x, depth, maxDepth };
  }, [result]);

  // verify: solutions of the original = union of the leaves' solutions, in slices
  useEffect(() => {
    const { nodes, leaves } = result;
    const original = solutionMask(formula);
    const solutions = popcount(original);
    const union = new Uint32Array(original.length);
    const leafSolutions = new Int32Array(nodes.length).fill(-1);
    let i = 0;
    let extra = 0;
    let id = 0;
    setCheck({ done: 0, total: leaves.length, solutions, ok: false, leafSolutions });
    const slice = () => {
      const t0 = performance.now();
      while (i < leaves.length && performance.now() - t0 < SLICE_MS) {
        const leaf = leaves[i++];
        const mask = solutionMask({ n: formula.n, clauses: nodes[leaf].clauses });
        for (let w = 0; w < mask.length; w++) {
          extra |= mask[w] & ~original[w];
          union[w] |= mask[w];
        }
        leafSolutions[leaf] = popcount(mask);
      }
      const finished = i >= leaves.length;
      let ok = false;
      if (finished) ok = extra === 0 && union.every((w, j) => w === original[j]);
      setCheck({ done: i, total: leaves.length, solutions, ok, leafSolutions });
      if (!finished) id = window.setTimeout(slice, 0);
    };
    id = window.setTimeout(slice, 0);
    return () => window.clearTimeout(id);
  }, [result, formula]);

  // play: finish any tree in about eight seconds
  useAnimationLoop((dt) => {
    const rate = Math.max(3, totalSteps / 8);
    acc.current += dt * rate;
    const steps = Math.floor(acc.current);
    if (steps <= 0) return;
    acc.current -= steps;
    setExpanded((e) => Math.min(totalSteps, e + steps));
  }, playing && !done);

  useEffect(() => {
    if (done) setPlaying(false);
  }, [done]);

  const visibleCount = Math.min(result.nodes.length, visibleMax + 1);
  const big = visibleCount > 31;

  const nodePos = (id: number, width: number, height: number): [number, number] => {
    const padX = 18;
    const top = 24;
    const bottom = height - 30;
    return [padX + layout.x[id] * (width - 2 * padX), top + (layout.depth[id] / layout.maxDepth) * (bottom - top)];
  };

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const { nodes } = result;
      // edges
      ctx.lineWidth = big ? 1 : 1.6;
      for (let id = 1; id < visibleCount; id++) {
        const nd = nodes[id];
        const [x1, y1] = nodePos(nd.parent!, width, height);
        const [x2, y2] = nodePos(id, width, height);
        ctx.strokeStyle = nd.branch === 'heart' ? 'rgba(232,121,249,0.6)' : 'rgba(56,189,248,0.6)';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      // nodes
      const r = big ? Math.max(2, Math.min(5, 600 / visibleCount)) : 12;
      for (let id = 0; id < visibleCount; id++) {
        const nd = nodes[id];
        const [x, y] = nodePos(id, width, height);
        const expandedHere = nd.children.length > 0 && nd.children[0] <= visibleMax;
        const finalLeaf = nd.children.length === 0;
        let fill = 'rgba(148,163,184,0.35)';
        if (finalLeaf) {
          const sols = check?.leafSolutions[id] ?? -1;
          fill = nd.conflict ? INK.no : sols > 0 ? INK.yes : sols === 0 ? 'rgba(148,163,184,0.6)' : INK.dim;
        } else if (!expandedHere) {
          fill = INK.background;
        }
        disc(ctx, x, y, r, fill);
        if (!finalLeaf && !expandedHere) {
          ctx.strokeStyle = INK.muted;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, 2 * Math.PI);
          ctx.stroke();
        }
        if (id === nextId) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(x, y, r + 4, 0, 2 * Math.PI);
          ctx.stroke();
        }
        if (id === focus && id !== nextId) {
          ctx.strokeStyle = INK.text;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, r + 3, 0, 2 * Math.PI);
          ctx.stroke();
        }
        if (!big) {
          label(ctx, `${nd.clauses.length}`, x, y, finalLeaf ? INK.background : INK.text, 'center', '10px ui-monospace, monospace');
          if (finalLeaf && visibleCount <= 23) {
            label(ctx, `${(nd.clauses.length / n).toFixed(1)}n`, x, y + r + 10, INK.dim, 'center', '10px ui-monospace, monospace');
          }
        }
      }
      label(ctx, 'heart true', 12, height - 12, INK.accent, 'left', MONO);
      label(ctx, 'every petal true', 100, height - 12, INK.cool, 'left', MONO);
      if (big) label(ctx, `${visibleCount} nodes`, width - 12, height - 12, INK.dim, 'right');
    },
    [result, layout, visibleCount, visibleMax, nextId, focus, check, big, n]
  );

  const onPick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const w = e.currentTarget.clientWidth;
    let best = -1;
    let bestD = 18 * 18;
    for (let id = 0; id < visibleCount; id++) {
      const [x, y] = nodePos(id, w, TREE_HEIGHT);
      const d = (x - px) ** 2 + (y - py) ** 2;
      if (d < bestD) {
        bestD = d;
        best = id;
      }
    }
    if (best >= 0) setSelected(best);
  };

  // stats over the whole tree
  const leaves = result.leaves;
  const liveLeaves = leaves.filter((id) => !result.nodes[id].conflict);
  const maxLeafClauses = Math.max(0, ...leaves.map((id) => result.nodes[id].clauses.length));
  const rootM = result.nodes[0].clauses.length;
  const eps = Math.log2(Math.max(1, leaves.length)) / n;
  const bound = leafClauseBound(n, th) / n;

  // the clause list for the focused node, sunflower first
  const sf = focusNode.sunflower;
  const inFlower = new Set(sf?.clauseIndices ?? []);
  const heartSet = new Set(sf?.heart ?? []);
  const ordered: { c: Clause; flower: boolean }[] = [
    ...(sf?.clauseIndices.map((i) => ({ c: focusNode.clauses[i], flower: true })) ?? []),
    ...focusNode.clauses.filter((_, i) => !inFlower.has(i)).map((c) => ({ c, flower: false })),
  ];
  const focusIsLeaf = focusNode.children.length === 0;
  const focusSols = check?.leafSolutions[focus] ?? -1;

  const stepOnce = () => {
    setPlaying(false);
    setSelected(null);
    setExpanded((e) => Math.min(totalSteps, e + 1));
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer touch-none"
        style={{ height: TREE_HEIGHT }}
        aria-label="Branching tree of the sparsification procedure; tap a node to see its clauses"
        onPointerDown={onPick}
      />
      <div className="border-t px-4 py-3">
        <div className="mb-2 text-xs text-muted-foreground">
          Node {focus} · depth {focusNode.depth}
          {focusNode.branch && <> · {focusNode.branch === 'heart' ? 'heart branch' : 'petals branch'}</>} ·{' '}
          <span className="font-mono text-foreground">
            {focusNode.clauses.length} clauses = <MathText>{(focusNode.clauses.length / n).toFixed(2)}</MathText>n
          </span>
          {sf && (
            <>
              {' '}
              · sunflower: heart{' '}
              <span className="font-mono" style={{ color: INK.accent }}>
                <MathText>{formatClause(sf.heart)}</MathText>
              </span>{' '}
              in {sf.clauseIndices.length} clauses of width {sf.clauseSize} (threshold θ
              {sf.clauseSize - sf.heart.length === 1 ? '₁' : '₂'} ={' '}
              {thresholdFor(sf.clauseSize - sf.heart.length, th)})
            </>
          )}
          {focusIsLeaf && (
            <>
              {' '}
              · leaf:{' '}
              <MathText>{focusNode.conflict
                ? 'contains x and ¬x as unit clauses — no solutions'
                : focusSols >= 0
                  ? `${focusSols} solution${focusSols === 1 ? '' : 's'}`
                  : 'checking…'}</MathText>
            </>
          )}
          {!focusIsLeaf && focus === nextId && <> · press Step to branch on it</>}
        </div>
        <div className="flex max-h-40 flex-wrap gap-1 overflow-y-auto font-mono text-[11px] leading-5">
          {ordered.map(({ c, flower }, i) => (
            <span
              key={i}
              className="rounded px-1"
              style={{
                background: flower ? 'rgba(232,121,249,0.12)' : 'rgba(148,163,184,0.08)',
                color: flower ? undefined : INK.dim,
              }}
            >
              (
              {c.map((l, j) => (
                <React.Fragment key={j}>
                  {j > 0 && ' ∨ '}
                  <span style={flower ? { color: heartSet.has(l) ? INK.accent : INK.cool } : undefined}>
                    <MathText>{formatLiteral(l)}</MathText>
                  </span>
                </React.Fragment>
              ))}
              )
            </span>
          ))}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={() => (done ? (setExpanded(0), setPlaying(true)) : setPlaying((p) => !p))}>
            {playing ? 'Pause' : done ? 'Replay' : 'Play'}
          </ActionButton>
          <ActionButton onClick={stepOnce} disabled={done}>
            Step
          </ActionButton>
          <ActionButton onClick={() => (setPlaying(false), setExpanded(totalSteps))} disabled={done}>
            Finish
          </ActionButton>
          <ActionButton onClick={() => (setPlaying(false), setExpanded(0), setSelected(null))}>Reset</ActionButton>
          <OptionGroup<Kind>
            aria-label="Formula"
            value={kind}
            onValueChange={setKind}
            options={[
              { value: 'planted', label: 'Satisfiable (planted)' },
              { value: 'random', label: 'Random' },
            ]}
          />
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New formula</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Variables n" value={n} min={10} max={14} onValueChange={setN} />
          <LabeledSlider
            label="Density (clauses per variable)"
            value={density}
            min={3}
            max={10}
            onValueChange={setDensity}
            displayValue={`m = ${Math.round(density * n)} = ${density}n`}
          />
          <LabeledSlider
            label="θ₁: clauses allowed around a heart with one-literal petals"
            value={theta1}
            min={1}
            max={5}
            onValueChange={(v) => {
              setTheta1(v);
              if (theta2 <= v) setTheta2(v + 1);
            }}
          />
          <LabeledSlider
            label="θ₂: clauses allowed around a single-literal heart (two-literal petals)"
            value={theta2}
            min={2}
            max={12}
            onValueChange={(v) => {
              setTheta2(v);
              if (theta1 >= v) setTheta1(v - 1);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={`${leaves.length} = 2^(${eps.toFixed(2)}n)`}
            label={`leaves (${liveLeaves.length} not contradictory), vs 2ⁿ = ${(2 ** n).toLocaleString('en-US')} assignments`}
          />
          <DemoStat value={`${(maxLeafClauses / n).toFixed(2)}n`} label={`most clauses in a leaf (the root has ${(rootM / n).toFixed(1)}n)`} />
          <DemoStat value={`≤ ${bound.toFixed(1)}n`} label="guaranteed by the thresholds, for any leaf" tone="cyan" />
          <DemoStat
            value={check && check.done === check.total ? (check.ok ? '✓' : '✗') : `${check?.done ?? 0}/${check?.total ?? 0}`}
            label="original solutions = union of leaves’ solutions"
            tone="emerald"
            alarming={!!check && check.done === check.total && !check.ok}
          />
        </div>
        <DemoCallout tone={check?.ok ? 'emerald' : undefined}>
          {check && check.done === check.total ? (
            check.ok ? (
              <>
                Checked by brute force over all <MathText>{(2 ** n).toLocaleString('en-US')}</MathText> assignments: the original formula has{' '}
                {check.solutions} solution{check.solutions === 1 ? '' : 's'}, and the {leaves.length} leaves have exactly
                those between them.{' '}
              </>
            ) : (
              <>The union check failed — this should never happen. </>
            )
          ) : (
            <>Checking every leaf against the original… </>
          )}
          One dense formula with {rootM} clauses became an OR of {leaves.length} formulas with at most{' '}
          {maxLeafClauses} clauses each. Lower the thresholds and the leaves get sparser but more numerous; raise them
          and the tree shrinks.
          {result.truncated && <> (Tree capped at {MAX_NODES} nodes.)</>}
        </DemoCallout>
        <DemoNote>
          Each disc is a formula, labelled with its clause count; pink edges add the heart as a clause, blue edges
          replace the sunflower by its petals. In the clause list the heart is pink and the petals blue. Leaves are
          green if they have solutions, grey if not, rose if they contain a unit clause and its negation. Hollow discs
          are waiting to branch. Our threshold rule is a small-scale version of IPZ’s: it bounds every leaf by
          2n·θ₂/3 + n·θ₁ + 2n clauses. At n = 12 the leaf count is large compared with 2ⁿ; the lemma’s 2<sup>εn</sup> is an
          asymptotic guarantee, with constants that only pay off for much larger n.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
