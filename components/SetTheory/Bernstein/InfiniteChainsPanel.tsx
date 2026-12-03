'use client';

import React, { useId, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import {
  bernsteinH,
  bernsteinHInverse,
  INTEGER_EXAMPLES,
  MAX_TRACE,
  nextNode,
  type ChainKind,
  type ChainNode,
  type IntegerExample,
  type Trace,
} from '@/lib/set-theory/bernstein';
import { INK } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { KIND_COLOUR, KIND_LABEL, KIND_RULE } from './chainStyle';
import { useSteps } from './useSteps';

/**
 * Demo 1, infinite tab. Two columns, the first twelve elements of A and of B, with every f arrow
 * (A → B, curving up, sky) and every g arrow (B → A, curving down, amber) drawn faintly. Play / Step
 * takes the elements of A in order: each one's chain is traced back to its start, labelled, and its
 * h arrow added in the colour of the chain's kind. Tap any element (or Tab to it and press Enter) to
 * light up its chain and read where it starts; for an element b of B, the readout names the
 * element of A that h sends to b, which may lie far below the drawn window.
 */

type Id = IntegerExample['id'];

const INFO: Record<Id, { label: string; a: string; b: string; f: string; g: string; note: string; fOf: (x: string) => string }> = {
  'nat-nat': { label: 'ℕ ⇄ ℕ', a: 'ℕ', b: 'ℕ', f: 'f(n) = 2n', g: 'g(n) = 2n + 1', note: 'Both are one-to-one and neither is onto: f misses the odd numbers, g the even ones.', fOf: (x) => `2·${x}` },
  'nat-evens': { label: 'ℕ ⇄ evens', a: 'ℕ', b: 'evens', f: 'f(n) = 4n', g: 'g(e) = e', note: 'Both are one-to-one and neither is onto: f misses 2, 6, 10, …, and g misses the odd numbers.', fOf: (x) => `4·${x}` },
  'nat-int': { label: 'ℕ ⇄ ℤ', a: 'ℕ', b: 'ℤ', f: 'f(n) = n', g: 'g(z) = 2z − 1 if z > 0, −2z if z ≤ 0', note: 'f misses the negative numbers; g, the zigzag, happens to be onto already, but the construction never uses that.', fOf: (x) => x },
  'int-int': { label: 'ℤ ⇄ ℤ', a: 'ℤ', b: 'ℤ', f: 'f(z) = z + 1', g: 'g(z) = z', note: 'Every element has an arrow coming in, so no chain ever starts: there is one chain, infinite in both directions.', fOf: (x) => `${x} + 1` },
};

const W = 12;
const ROW = 30;
const TOP = 46;
const R = 11;
const XA = 64;
const XB = 296;
const VB_W = 360;
const VB_H = TOP + W * ROW + 30;
const BEND = 13;

const fmt = (v: number) => (v < 0 ? `−${-v}` : String(v));
const nodeText = (x: ChainNode<number>) => `${fmt(x.value)} in ${x.side}`;
const nodeKey = (x: ChainNode<number>) => `${x.side}:${x.value}`;

interface Selection {
  node: ChainNode<number>;
  trace: Trace<number>;
  /** For an element of A, h(a); for an element of B, the a with h(a) = b. */
  partner: number | null;
}

export function InfiniteChainsPanel() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [id, setId] = useState<Id>('nat-evens');
  const [picked, setPicked] = useState<ChainNode<number> | null>(null);
  const walk = useSteps(W, 5, 1.4);
  const ex = INTEGER_EXAMPLES.find((e) => e.id === id)!;
  const info = INFO[id];

  const listA = useMemo(() => ex.listA(W), [ex]);
  const listB = useMemo(() => ex.listB(W), [ex]);
  const hs = useMemo(() => listA.map((a) => bernsteinH(ex.maps, a)), [ex, listA]);

  const current: ChainNode<number> | null = useMemo(
    () => picked ?? (walk.step > 0 ? { side: 'A', value: listA[walk.step - 1] } : null),
    [picked, walk.step, listA],
  );
  const selection: Selection | null = useMemo(() => {
    if (!current) return null;
    if (current.side === 'A') {
      const r = bernsteinH(ex.maps, current.value);
      return { node: current, trace: r.trace, partner: r.value };
    }
    const r = bernsteinHInverse(ex.maps, current.value);
    return { node: current, trace: r.trace, partner: r.value };
  }, [current, ex]);

  // The chain around the selection: back to its start, then a few steps forward.
  const chainEdges = useMemo(() => {
    const keys = new Set<string>();
    const nodes = new Set<string>();
    if (!selection) return { keys, nodes };
    const back = [...selection.trace.path].reverse();
    let node = selection.node;
    const forward: ChainNode<number>[] = [];
    for (let i = 0; i < 6; i++) {
      node = nextNode(ex.maps, node);
      forward.push(node);
    }
    const ordered = [...back, ...forward];
    for (const x of ordered) nodes.add(nodeKey(x));
    // An edge is named by its source: the f arrow out of an element of A, the g arrow out of B.
    for (let i = 0; i + 1 < ordered.length; i++) keys.add(nodeKey(ordered[i]));
    if (selection.trace.kind === 'cycle') keys.add(nodeKey(selection.trace.path[selection.trace.path.length - 1]));
    return { keys, nodes };
  }, [selection, ex]);
  const kind: ChainKind | null = selection?.trace.kind ?? null;

  const yRow = (i: number) => TOP + (i + 0.5) * ROW;
  const place = (list: number[], v: number): { y: number; off: boolean } => {
    const i = list.indexOf(v);
    if (i >= 0) return { y: yRow(i), off: false };
    return v < list[0] ? { y: TOP - 8, off: true } : { y: TOP + W * ROW + 8, off: true };
  };

  const processed = hs.slice(0, walk.step);
  const reached = new Set(processed.map((r) => r.value));
  const counts = processed.reduce<Record<ChainKind, number>>(
    (acc, r) => {
      acc[r.trace.kind]++;
      return acc;
    },
    { startsInA: 0, startsInB: 0, cycle: 0, twoWay: 0 },
  );
  const reachedShown = listB.filter((b) => reached.has(b)).length;

  const choose = (node: ChainNode<number>) => setPicked((p) => (p && nodeKey(p) === nodeKey(node) ? null : node));
  const changeExample = (next: Id) => {
    setId(next);
    setPicked(null);
    walk.reset();
  };

  const curve = (x1: number, y1: number, x2: number, y2: number, bend: number) =>
    `M ${x1} ${y1} Q ${(x1 + x2) / 2} ${(y1 + y2) / 2 + bend} ${x2} ${y2}`;

  const markers: [string, string][] = [
    ['fa', INK.a],
    ['gb', INK.b],
    ...(Object.keys(KIND_COLOUR) as ChainKind[]).map((k) => [k, KIND_COLOUR[k]] as [string, string]),
  ];

  const describe = (node: ChainNode<number>) => {
    const isA = node.side === 'A';
    const i = (isA ? listA : listB).indexOf(node.value);
    if (isA) {
      const r = hs[i];
      return `${fmt(node.value)} in A. Its chain ${KIND_LABEL[r.trace.kind]}; h(${fmt(node.value)}) = ${fmt(r.value)}.`;
    }
    return `${fmt(node.value)} in B${reached.has(node.value) ? ', already reached by h' : ''}. Select to find which element of A h sends here.`;
  };

  const disc = (node: ChainNode<number>, x: number, y: number, i: number) => {
    const isA = node.side === 'A';
    const k = nodeKey(node);
    const done = isA && i < walk.step;
    const onChain = chainEdges.nodes.has(k);
    const isCurrent = current !== null && nodeKey(current) === k;
    const fill = isA ? (done ? INK.aSoft : 'rgba(56, 189, 248, 0.08)') : reached.has(node.value) ? INK.resultSoft : 'rgba(251, 191, 36, 0.08)';
    const stroke = isCurrent ? INK.handle : onChain && kind ? KIND_COLOUR[kind] : isA ? INK.a : INK.b;
    return (
      <g
        key={k}
        role="button"
        tabIndex={0}
        aria-label={describe(node)}
        aria-pressed={isCurrent}
        className="cursor-pointer outline-none [&:focus-visible>circle:first-child]:stroke-white"
        onClick={() => choose(node)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            choose(node);
          }
        }}
      >
        <circle cx={x} cy={y} r={R + 6} fill="transparent" stroke="none" />
        <circle cx={x} cy={y} r={R} fill={fill} stroke={stroke} strokeWidth={isCurrent ? 3 : onChain ? 2.5 : 1.3} />
        <text x={x} y={y + 4} textAnchor="middle" fontSize={fmt(node.value).length > 2 ? 9 : 11} fill={INK.text} fontFamily="ui-monospace, monospace">
          {fmt(node.value)}
        </text>
      </g>
    );
  };

  // Faint f and g arrows; the ones on the selected chain drawn bright on top.
  const baseArrows: React.ReactNode[] = [];
  const brightArrows: React.ReactNode[] = [];
  listA.forEach((a, i) => {
    const t = place(listB, ex.maps.f(a));
    const bright = chainEdges.keys.has(`A:${a}`);
    const el = (
      <path
        key={`f${a}`}
        d={curve(XA + R, yRow(i), XB - R - 2, t.y, -BEND)}
        fill="none"
        stroke={INK.a}
        strokeWidth={bright ? 2.2 : 1.2}
        strokeOpacity={bright ? 1 : t.off ? 0.18 : 0.32}
        strokeDasharray={t.off ? '3 3' : undefined}
        markerEnd={t.off ? undefined : `url(#${uid}-fa)`}
      />
    );
    (bright ? brightArrows : baseArrows).push(el);
  });
  listB.forEach((b, i) => {
    const t = place(listA, ex.maps.g(b));
    const bright = chainEdges.keys.has(`B:${b}`);
    const el = (
      <path
        key={`g${b}`}
        d={curve(XB - R, yRow(i), XA + R + 2, t.y, BEND)}
        fill="none"
        stroke={INK.b}
        strokeWidth={bright ? 2.2 : 1.2}
        strokeOpacity={bright ? 1 : t.off ? 0.18 : 0.32}
        strokeDasharray={t.off ? '3 3' : undefined}
        markerEnd={t.off ? undefined : `url(#${uid}-gb)`}
      />
    );
    (bright ? brightArrows : baseArrows).push(el);
  });

  const hArrows = processed.map((r, i) => {
    const t = place(listB, r.value);
    const latest = i === walk.step - 1;
    return (
      <line
        key={`h${listA[i]}`}
        x1={XA + R}
        y1={yRow(i)}
        x2={t.off ? XB - 40 : XB - R - 3}
        y2={t.off ? (t.y < TOP ? TOP + 4 : TOP + W * ROW - 4) : t.y}
        stroke={KIND_COLOUR[r.trace.kind]}
        strokeWidth={latest ? 4.5 : 3.2}
        strokeOpacity={0.9}
        strokeLinecap="round"
        markerEnd={`url(#${uid}-${r.trace.kind})`}
      />
    );
  });

  const hasNeg = (list: number[]) => list[0] < 0;

  let readout: React.ReactNode = <DemoCallout>Press Play or Step to start matching, or tap any element to see its chain.</DemoCallout>;
  if (selection && kind) {
    const path = selection.trace.path;
    const shown = path.slice(0, 7).map(nodeText).join(' ← ');
    const last = path[path.length - 1];
    const ending =
      kind === 'startsInA'
        ? `Nothing in B is sent to ${fmt(last.value)} by g, so the chain starts at ${nodeText(last)}.`
        : kind === 'startsInB'
          ? `f misses ${fmt(last.value)}, so the chain starts at ${nodeText(last)}.`
          : kind === 'cycle'
            ? `One more step back returns to ${nodeText(selection.node)}: the chain is a loop.`
            : `No start after ${MAX_TRACE} steps back; in fact this chain never starts.`;
    const v = fmt(selection.node.value);
    const p = selection.partner === null ? '—' : fmt(selection.partner);
    const rule =
      selection.node.side === 'A'
        ? kind === 'startsInB'
          ? `So h(${v}) = g⁻¹(${v}) = ${p}.`
          : `So h(${v}) = f(${v}) = ${info.fOf(v)} = ${p}.`
        : kind === 'startsInB'
          ? `So h sends g(${v}) = ${p} to ${v}.`
          : `So h sends f⁻¹(${v}) = ${p} to ${v}.`;
    readout = (
      <DemoCallout tone={kind === 'startsInA' ? 'cyan' : kind === 'startsInB' ? 'amber' : kind === 'cycle' ? 'emerald' : 'violet'}>
        <span className="break-words">
          Going back: {shown}
          {path.length > 7 ? ' ← …' : ''}. {ending} {rule}
        </span>
      </DemoCallout>
    );
  }

  return (
    <>
      <div className="flex justify-center" style={{ background: INK.background }}>
        <svg
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          className="block w-full max-w-[460px]"
          role="group"
          aria-label={`The first ${W} elements of A = ${info.a} and of B = ${info.b}, with ${info.f} and ${info.g}. ${walk.step} elements of A matched so far.`}
        >
          <defs>
            {markers.map(([name, colour]) => (
              <marker key={name} id={`${uid}-${name}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill={colour} />
              </marker>
            ))}
          </defs>
          <rect x={XA - 26} y={TOP - 4} width={52} height={W * ROW + 8} rx={22} fill={INK.aSoft} />
          <rect x={XB - 26} y={TOP - 4} width={52} height={W * ROW + 8} rx={22} fill={INK.bSoft} />
          <text x={XA} y={20} textAnchor="middle" fontSize={14} fontWeight={600} fill={INK.a}>
            A = {info.a}
          </text>
          <text x={XB} y={20} textAnchor="middle" fontSize={14} fontWeight={600} fill={INK.b}>
            B = {info.b}
          </text>
          <text x={(XA + XB) / 2} y={16} textAnchor="middle" fontSize={11} fill={INK.a}>
            f →
          </text>
          <text x={(XA + XB) / 2} y={30} textAnchor="middle" fontSize={11} fill={INK.b}>
            ← g
          </text>
          {hasNeg(listA) && (
            <text x={XA} y={TOP - 8} textAnchor="middle" fontSize={11} fill={INK.muted}>
              ⋮
            </text>
          )}
          {hasNeg(listB) && (
            <text x={XB} y={TOP - 8} textAnchor="middle" fontSize={11} fill={INK.muted}>
              ⋮
            </text>
          )}
          <text x={XA} y={TOP + W * ROW + 20} textAnchor="middle" fontSize={11} fill={INK.muted}>
            ⋮
          </text>
          <text x={XB} y={TOP + W * ROW + 20} textAnchor="middle" fontSize={11} fill={INK.muted}>
            ⋮
          </text>
          {baseArrows}
          {hArrows}
          {brightArrows}
          {listA.map((a, i) => disc({ side: 'A', value: a }, XA, yRow(i), i))}
          {listB.map((b, i) => disc({ side: 'B', value: b }, XB, yRow(i), i))}
        </svg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Choose the two sets and the injections"
          options={INTEGER_EXAMPLES.map((e) => ({ value: e.id, label: INFO[e.id].label }))}
          value={id}
          onValueChange={changeExample}
        />
        <p className="text-sm">
          <span style={{ color: INK.a }}>{info.f}</span> and <span style={{ color: INK.b }}>{info.g}</span>. {info.note}
        </p>
        <SimButtons
          running={walk.running}
          onToggle={() => {
            setPicked(null);
            walk.toggle();
          }}
          onStep={() => {
            setPicked(null);
            walk.stepOnce();
          }}
          onReset={() => {
            setPicked(null);
            walk.reset();
          }}
        />
        {readout}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${walk.step} of ${W}`} label="elements of A matched" />
          <DemoStat value={`${counts.startsInA} · ${counts.startsInB}`} label="chains from A · from B" />
          <DemoStat value={`${counts.cycle} · ${counts.twoWay}`} label="loops · back forever" />
          <DemoStat value={`${reachedShown} of ${W}`} label="shown elements of B reached" />
        </div>
        <Legend>
          {(Object.keys(KIND_COLOUR) as ChainKind[]).map((k) => (
            <Key key={k} colour={KIND_COLOUR[k]}>
              h on a chain that {KIND_LABEL[k]} ({KIND_RULE[k]})
            </Key>
          ))}
        </Legend>
        <DemoNote>
          Faint arrows are f (sky, curving up) and g (amber, curving down); dashed stubs point to elements below or above the window. Thick arrows are h. An element of B
          that h has not reached yet is reached from further down A: tap it to find from where.
        </DemoNote>
      </DemoControls>
    </>
  );
}
