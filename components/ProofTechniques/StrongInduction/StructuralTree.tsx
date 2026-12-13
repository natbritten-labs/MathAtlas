'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { MAX_DEPTH, MAX_INTERNAL, brackets, grow, internal, layout, leaves, parseBrackets, prune, subtreeAt, type Tree } from '@/lib/proofs/binaryTrees';
import { INK } from '../shared/palette';

/**
 * Structural induction on full binary trees the reader builds. Every tree has one more leaf than
 * internal node; the proof follows the tree's own recursive definition, and the same recursion
 * turns the tree into a balanced bracket string. Click leaves to grow them, nodes to prune them,
 * or switch to inspecting a subtree to see the inductive step computed on it.
 */

type Mode = 'build' | 'inspect';

const START = parseBrackets('(()())()');
const INITIAL: Tree = START.ok ? START.tree : { kind: 'leaf' };

export function StructuralTree() {
  const [tree, setTree] = useState<Tree>(INITIAL);
  const [mode, setMode] = useState<Mode>('build');
  const [selected, setSelected] = useState('');
  const [text, setText] = useState(brackets(INITIAL));
  const [error, setError] = useState<string | null>(null);

  const update = (t: Tree) => {
    setTree(t);
    setText(brackets(t));
    setError(null);
    if (!subtreeAt(t, selected)) setSelected('');
  };

  const nodes = layout(tree);
  const maxY = Math.max(...nodes.map((n) => n.y));
  const width = 400;
  const stepX = nodes.length > 1 ? (width - 40) / (nodes.length - 1) : 0;
  const px = (slot: number) => (nodes.length > 1 ? 20 + slot * stepX : width / 2);
  const py = (d: number) => 24 + d * 44;
  const height = py(maxY) + 26;
  const byPath = new Map(nodes.map((n) => [n.path, n]));
  const r = Math.max(6, Math.min(12, stepX * 0.45));

  const sel = subtreeAt(tree, selected) ?? tree;
  const selNode = byPath.get(selected) ?? byPath.get('')!;
  const leftT = sel.kind === 'node' ? sel.left : null;
  const rightT = sel.kind === 'node' ? sel.right : null;
  const inSel = (path: string) => mode === 'inspect' && path.startsWith(selected);

  const click = (path: string) => {
    if (mode === 'inspect') {
      setSelected(path);
      return;
    }
    const sub = subtreeAt(tree, path);
    if (!sub) return;
    update(sub.kind === 'leaf' ? grow(tree, path) : prune(tree, path));
  };

  const atCap = internal(tree) >= MAX_INTERNAL;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label={`A full binary tree with ${leaves(tree)} leaves and ${internal(tree)} internal nodes.`}>
          {nodes.map((n) =>
            n.kind === 'node'
              ? (['L', 'R'] as const).map((s) => {
                  const child = byPath.get(n.path + s)!;
                  return (
                    <line
                      key={n.path + s}
                      x1={px(n.x)}
                      y1={py(n.y)}
                      x2={px(child.x)}
                      y2={py(child.y)}
                      stroke={inSel(child.path) ? (child.path.startsWith(selected + 'L') ? INK.object : INK.second) : INK.muted}
                      strokeWidth={1.5}
                    />
                  );
                })
              : null,
          )}
          {nodes.map((n) => {
            const highlighted = inSel(n.path);
            const colour = !highlighted ? (n.kind === 'leaf' ? INK.holds : INK.step) : n.path === selected ? INK.highlight : n.path.startsWith(selected + 'L') ? INK.object : INK.second;
            return (
              <g key={n.path || 'root'} role="button" aria-label={`${n.kind === 'leaf' ? 'Leaf' : 'Internal node'} at ${n.path || 'the root'}`} tabIndex={0} onClick={() => click(n.path)} onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  click(n.path);
                }
              }} style={{ cursor: 'pointer' }}>
                {n.kind === 'leaf' ? (
                  <rect x={px(n.x) - r * 0.8} y={py(n.y) - r * 0.8} width={r * 1.6} height={r * 1.6} rx={2} fill={colour} fillOpacity={highlighted || mode === 'build' ? 0.9 : 0.4} />
                ) : (
                  <circle cx={px(n.x)} cy={py(n.y)} r={r} fill={colour} fillOpacity={highlighted || mode === 'build' ? 0.9 : 0.4} />
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="What clicking does"
          options={[
            { value: 'build', label: 'Click to grow a leaf or prune a node' },
            { value: 'inspect', label: 'Click to inspect a subtree' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        <label className="block">
          <span className="mb-1 block text-xs text-muted-foreground">The same tree as a bracket string, or type one: leaf = nothing, node = ( left ) right</span>
          <input
            className="w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground"
            value={text}
            spellCheck={false}
            aria-label="Bracket string"
            onChange={(e) => {
              setText(e.target.value);
              const parsed = parseBrackets(e.target.value);
              if (parsed.ok) {
                setTree(parsed.tree);
                setSelected('');
                setError(null);
              } else setError(parsed.error);
            }}
          />
        </label>
        {error && <p className="text-sm text-rose-400">Not a balanced string: {error}.</p>}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={leaves(tree)} label="Leaves (green squares)" />
          <DemoStat value={internal(tree)} label="Internal nodes (blue circles)" />
          <DemoStat value={leaves(tree) - internal(tree)} label="Leaves − internal nodes" tone="emerald" />
        </div>
        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-md p-3 font-mono" style={{ background: INK.panel, color: INK.text }}>
            {`leaves(t) =
  if t is a leaf: 1
  else: leaves(left) + leaves(right)

internal(t) =
  if t is a leaf: 0
  else: internal(left) + internal(right) + 1`}
          </pre>
          <div className="space-y-1 rounded-md p-3" style={{ background: INK.panel, color: INK.text }}>
            <p className="font-semibold" style={{ color: INK.highlight }}>
              {mode === 'inspect' ? 'The selected subtree (yellow)' : 'The whole tree'}
            </p>
            {sel.kind === 'leaf' ? (
              <p>Base case: a single leaf has 1 leaf and 0 internal nodes, and 1 = 0 + 1.</p>
            ) : (
              <>
                <p>
                  Left subtree (teal): {leaves(leftT!)} leaves, {internal(leftT!)} internal; right subtree (amber): {leaves(rightT!)} leaves, {internal(rightT!)}{' '}
                  internal. By the hypothesis each has one more leaf than internal node.
                </p>
                <p className="font-mono">
                  leaves = {leaves(leftT!)} + {leaves(rightT!)} = ({internal(leftT!)} + 1) + ({internal(rightT!)} + 1) = ({internal(leftT!)} + {internal(rightT!)} + 1) + 1 ={' '}
                  {selNode.internal} + 1
                </p>
                <p className="font-mono [overflow-wrap:anywhere]">brackets = ( {brackets(leftT!) || 'ε'} ) {brackets(rightT!) || 'ε'}</p>
              </>
            )}
          </div>
        </div>
        <DemoCallout tone={error ? 'rose' : undefined}>
          {error
            ? 'A string that is not balanced is not the bracket string of any tree: the running count of open brackets must never go below zero and must end at zero, and the recursion that builds a tree from the string needs exactly that.'
            : atCap
              ? `This tree has reached the ${MAX_INTERNAL} internal nodes the drawing allows. The equation leaves = internal + 1 still holds: it holds for every full binary tree, however large.`
              : mode === 'inspect'
                ? sel.kind === 'leaf'
                  ? 'A leaf is the base case of the structural induction, just as it is the base case of the recursion that counts leaves.'
                  : `The inductive step for this subtree uses only the claim for its two smaller subtrees, teal and amber, exactly as the recursive functions call themselves on them. Its bracket string has ${selNode.internal} “(” and ${selNode.internal} “)”, one pair for each internal node.`
                : `However you grow or prune it (up to depth ${MAX_DEPTH}), leaves − internal nodes stays 1. Growing a leaf replaces one leaf by an internal node with two leaves: +1 leaf, +1 internal node.`}
        </DemoCallout>
        <DemoNote>
          Bracket strings with m pairs and full binary trees with m internal nodes match one to one, so both are counted by the Catalan numbers 1, 1, 2, 5, 14, 42, …
          (OEIS A000108).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
