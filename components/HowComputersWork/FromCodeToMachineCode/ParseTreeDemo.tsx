'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, useWidth } from '@/components/CollatzConjecture/shared/chart';
import { CodeField } from '@/components/TheoryOfComputation/shared/CodeField';
import { compile, parse } from '@/lib/computers/compiler';
import { constantValue, layoutTree, programTree, type PlacedNode, type TreeNode } from '@/lib/computers/parse-tree';
import { INK } from '../shared/palette';
import { PRESETS, presetById } from './presets';

/**
 * The first thing a compiler does: read the text into a tree. Edit the program and the parse
 * tree redraws; tap a node to see what it means. Operator precedence and parentheses are not in
 * the tree as symbols at all, only in its shape.
 */

const labelWidth = (label: string) => Math.max(26, label.length * 7.4 + 12);
const ROW = 50;
const MAX_NODES = 120;

const fill = (n: TreeNode) => (n.kind === 'statement' ? INK.machine : n.kind === 'operator' ? INK.selected : /^\d+$/.test(n.label) ? INK.data : INK.good);

export function ParseTreeDemo() {
  const [preset, setPreset] = useState('precedence');
  const [source, setSource] = useState(presetById('precedence').source);
  const [selected, setSelected] = useState<number | null>(null);
  const [box, width] = useWidth<HTMLDivElement>(360);
  const parsed = useMemo(() => parse(source), [source]);
  const tree = useMemo(() => (parsed.ast ? programTree(parsed.ast, MAX_NODES) : null), [parsed]);
  const layout = useMemo(() => (tree ? layoutTree(tree.root) : null), [tree]);
  const registers = useMemo(() => (parsed.ast ? compile(source).registers : new Map<string, string>()), [parsed, source]);
  const sel = layout?.nodes.find((p) => p.node.id === selected) ?? null;
  const stmtOfSel = sel ? sel.node.stmt : null;

  const COL = Math.max(width < 440 ? 32 : 40, ...(layout?.nodes.filter((p) => !p.node.children.length).map((p) => labelWidth(p.node.label) + 6) ?? [32]));
  const w = Math.max(width - 8, (layout?.width ?? 1) * COL + 16);
  const h = (layout?.depth ?? 1) * ROW + 10;
  const px = (p: PlacedNode) => 8 + p.x * COL + COL / 2 + (w - 16 - (layout?.width ?? 1) * COL) / 2;
  const py = (p: PlacedNode) => 20 + p.depth * ROW;

  let callout: React.ReactNode;
  if (parsed.error)
    callout = (
      <>
        Line {parsed.error.line}, column {parsed.error.column}: {parsed.error.message}. The parser stops at the first mistake, so there is no tree to draw.
      </>
    );
  else if (sel) {
    const n = sel.node;
    const v = constantValue(n);
    if (n.kind === 'leaf' && v === null)
      callout = (
        <>
          <strong style={{ color: INK.good }}>{n.label}</strong> is a variable. The code generator gives each variable its own saved register: {n.label} lives in{' '}
          <strong>{registers.get(n.label) ?? 'no register (it is never assigned)'}</strong>.
        </>
      );
    else if (n.kind === 'leaf')
      callout = (
        <>
          The number {n.label}: a leaf. The generated code loads it with <code>li</code>, or folds it into an instruction as an immediate.
        </>
      );
    else if (n.kind === 'operator')
      callout = (
        <>
          <strong style={{ color: INK.selected }}>{n.label}</strong> is computed after its {n.children.length === 1 ? 'operand' : 'two operands'}, the subtrees beneath it, so
          everything below it happens first: that is all precedence means.
          {v !== null && (
            <>
              {' '}
              Every leaf below it is a number, so its value is known before the program runs: <strong style={{ color: INK.data }}>{v}</strong>. An optimising compiler writes that
              number instead of the arithmetic.
            </>
          )}
        </>
      );
    else
      callout = (
        <>
          {n.label === 'program' ? (
            <>The root: the program is a list of {n.children.length} statements, run in order.</>
          ) : (
            <>
              A statement from line {n.line}: <strong style={{ color: INK.machine }}>{n.label}</strong>
              {n.label === '=' ? ', which evaluates the tree on its right and stores the result in the variable on its left.' : null}
              {n.label === 'while' ? ': the left child is the condition, tested before every pass; the right child is the body.' : null}
              {n.label === 'if' ? ': the condition, then the branch taken when it is not zero, then (if present) the other branch.' : null}
              {n.label === 'print' ? ': evaluates its argument and prints it.' : null}
            </>
          )}
        </>
      );
  } else if (tree)
    callout = (
      <>
        {tree.count} nodes, {layout!.depth} levels deep
        {tree.truncated ? ` (only the first ${MAX_NODES} are drawn)` : ''}. In <code>1 + 2 * 3</code> the * sits below the +, so it is computed first; in <code>(1 + 2) * 3</code>{' '}
        the parentheses have vanished and the + is below the *. Tap any node.
      </>
    );

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <div ref={box} className="overflow-x-auto" data-keyboard-scope>
          {layout && (
            <svg width={w} height={h} role="img" aria-label="Parse tree of the program" style={{ display: 'block' }}>
              {layout.nodes.map((p, i) =>
                p.parent ? <line key={`e${i}`} x1={px(p.parent)} y1={py(p.parent) + 11} x2={px(p)} y2={py(p) - 11} stroke={INK.axis} strokeWidth={1.2} /> : null,
              )}
              {layout.nodes.map((p) => {
                const n = p.node;
                const bw = labelWidth(n.label);
                const lit = selected === n.id || (stmtOfSel !== null && n.stmt === stmtOfSel);
                return (
                  <g
                    key={n.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${n.kind} ${n.label}`}
                    onClick={() => setSelected(n.id === selected ? null : n.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected(n.id === selected ? null : n.id);
                      }
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      x={px(p) - bw / 2}
                      y={py(p) - 11}
                      width={bw}
                      height={22}
                      rx={6}
                      fill={INK.panel}
                      stroke={fill(n)}
                      strokeWidth={selected === n.id ? 3 : lit ? 2 : 1}
                      opacity={stmtOfSel !== null && !lit ? 0.45 : 1}
                    />
                    <text x={px(p)} y={py(p) + 4} textAnchor="middle" fontSize={FONT.label} fontFamily="ui-monospace, monospace" fill={fill(n)}>
                      {n.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
          {!layout && (
            <p className="p-6 text-center text-sm" style={{ color: INK.fault }}>
              No tree: fix the error below.
            </p>
          )}
        </div>
      </div>
      <DemoControls>
        <OptionGroup<string>
          aria-label="Example program"
          value={preset}
          onValueChange={(id) => {
            setPreset(id);
            setSource(presetById(id).source);
            setSelected(null);
          }}
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
        />
        <CodeField
          label="Program (assignments, print, if, else, while; + − * & | ^ << >> and comparisons)"
          value={source}
          onChange={(t) => {
            setSource(t);
            setSelected(null);
          }}
          error={parsed.error ? `line ${parsed.error.line}: ${parsed.error.message}` : null}
          rows={7}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={tree?.count ?? '—'} label="nodes" />
          <DemoStat value={layout?.depth ?? '—'} label="levels" />
          <DemoStat value={registers.size} label="variables" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Purple: statements. Blue: operators. Amber: numbers. Green: variables. Tap a node, or tab to it and press Enter, to light up the statement it belongs to.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
