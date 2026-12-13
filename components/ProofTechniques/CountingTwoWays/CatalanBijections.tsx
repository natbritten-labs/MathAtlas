'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bracketsAt, bracketsIndex, catalan, dyckHeights, triangulationOf } from '@/lib/proofs/catalan';
import { layout, parseBrackets, type Tree } from '@/lib/proofs/binaryTrees';
import { seededRandom } from '@/lib/topology/plane-curves';
import { INK, colourOf } from '../shared/palette';

/**
 * One Catalan object shown four ways: a balanced bracket string, a Dyck path, a full binary tree
 * and a triangulation of a polygon. The k-th “(” of the string, its matching “)”, the k-th node of
 * the tree in preorder and the k-th triangle share a colour; click any of them to pick it out.
 */

const MAX_PAIRS = 8;

/** Matching close bracket for every open bracket of a balanced string, and preorder number. */
function pairing(s: string) {
  const open: number[] = [];
  const order: number[] = new Array(s.length).fill(-1);
  let next = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') {
      order[i] = next++;
      open.push(i);
    } else {
      const j = open.pop();
      if (j !== undefined) order[i] = order[j];
    }
  }
  return order;
}

/** Preorder number of every internal node, keyed by its path. */
function preorder(t: Tree) {
  const out = new Map<string, number>();
  let next = 0;
  const walk = (sub: Tree, path: string) => {
    if (sub.kind === 'leaf') return;
    out.set(path, next++);
    walk(sub.left, path + 'L');
    walk(sub.right, path + 'R');
  };
  walk(t, '');
  return out;
}

export function CatalanBijections() {
  const [text, setText] = useState('(()())()');
  const [size, setSize] = useState(4);
  const [picked, setPicked] = useState<number | null>(null);
  const [seed, setSeed] = useState(1);

  const parsed = useMemo(() => parseBrackets(text), [text]);
  const s = parsed.ok ? text.replace(/\s/g, '').replace(/\[/g, '(').replace(/]/g, ')') : '';
  const n = s.length / 2;
  const tooBig = parsed.ok && n > MAX_PAIRS;
  const ok = parsed.ok && !tooBig;
  const tree = ok && parsed.ok ? parsed.tree : null;
  const order = useMemo(() => pairing(s), [s]);
  const tri = useMemo(() => (tree ? triangulationOf(tree) : null), [tree]);
  const nodes = useMemo(() => (tree ? layout(tree) : []), [tree]);
  const pre = useMemo(() => (tree ? preorder(tree) : new Map<string, number>()), [tree]);
  const sel = picked !== null && picked < n ? picked : null;
  const count = catalan(ok ? n : size);
  const index = ok ? bracketsIndex(s) : BigInt(0);

  const show = (str: string) => {
    setText(str);
    setPicked(null);
  };
  const go = (delta: number) => {
    const m = ok && n > 0 ? n : size;
    const total = catalan(m);
    if (!(ok && n === m)) show(bracketsAt(m, delta > 0 ? BigInt(0) : total - BigInt(1)));
    else show(bracketsAt(m, (((index + BigInt(delta)) % total) + total) % total));
  };
  const random = () => {
    const rand = seededRandom(seed);
    setSeed(seed + 1);
    show(bracketsAt(size, BigInt(Math.floor(rand() * Number(catalan(size))))));
  };
  const colourFor = (k: number) => (sel === null || sel === k ? colourOf(k) : INK.muted);

  // Dyck path geometry.
  const heights = dyckHeights(s);
  const DW = 300;
  const DH = 110;
  const stepW = n ? (DW - 20) / (2 * n) : 0;
  const stepH = n ? Math.min(stepW, (DH - 20) / Math.max(1, ...heights)) : 0;

  // Polygon geometry.
  const P = 150;
  const PR = 58;
  const vx = (i: number) => P / 2 + PR * Math.cos(Math.PI / 2 + Math.PI / (n + 2) + (2 * Math.PI * i) / (n + 2));
  const vy = (i: number) => P / 2 + 4 + PR * Math.sin(Math.PI / 2 + Math.PI / (n + 2) + (2 * Math.PI * i) / (n + 2));

  // Tree geometry.
  const slots = Math.max(1, nodes.length);
  const depth = Math.max(1, ...nodes.map((d) => d.y));
  const tx = (x: number) => 8 + (x + 0.5) * (134 / slots);
  const ty = (y: number) => 12 + y * (126 / depth);

  return (
    <DemoFrame>
      <div className="space-y-2 p-2" style={{ background: INK.background }}>
        <p className="break-all text-center font-mono text-lg tracking-widest">
          {ok
            ? [...s].map((ch, i) => (
                <span key={i} style={{ color: colourFor(order[i]), cursor: 'pointer' }} onClick={() => setPicked(order[i] === sel ? null : order[i])}>
                  {ch}
                </span>
              ))
            : <span style={{ color: INK.muted }}>{text || '(empty)'}</span>}
        </p>
        {ok && (
          <>
            <svg viewBox={`0 0 ${DW} ${DH}`} width="100%" role="img" aria-label={`Dyck path of ${s || 'the empty string'}.`}>
              <line x1={10} x2={DW - 10} y1={DH - 10} y2={DH - 10} stroke={INK.grid} />
              {[...s].map((ch, i) => (
                <line
                  key={i}
                  x1={10 + i * stepW}
                  y1={DH - 10 - heights[i] * stepH}
                  x2={10 + (i + 1) * stepW}
                  y2={DH - 10 - heights[i + 1] * stepH}
                  stroke={colourFor(order[i])}
                  strokeWidth={sel === order[i] ? 4 : 2.5}
                  strokeLinecap="round"
                  onClick={() => setPicked(order[i] === sel ? null : order[i])}
                  style={{ cursor: 'pointer' }}
                />
              ))}
            </svg>
            <div className="grid grid-cols-2 gap-2">
              <svg viewBox={`0 0 ${P} ${P}`} width="100%" role="img" aria-label={`Triangulation of a polygon with ${n + 2} sides.`}>
                {tri?.triangles.map(([a, b, c], k) => (
                  <polygon
                    key={k}
                    points={`${vx(a)},${vy(a)} ${vx(b)},${vy(b)} ${vx(c)},${vy(c)}`}
                    fill={colourFor(k)}
                    fillOpacity={sel === k ? 0.75 : 0.35}
                    stroke={INK.text}
                    strokeWidth={0.8}
                    onClick={() => setPicked(k === sel ? null : k)}
                    style={{ cursor: 'pointer' }}
                    role="button"
                    aria-label={`Triangle ${k + 1}`}
                  />
                ))}
                {Array.from({ length: n + 2 }, (_, i) => (
                  <line key={i} x1={vx(i)} y1={vy(i)} x2={vx((i + 1) % (n + 2))} y2={vy((i + 1) % (n + 2))} stroke={i === n + 1 ? INK.step : INK.text} strokeWidth={i === n + 1 ? 3 : 1.2} pointerEvents="none" />
                ))}
              </svg>
              <svg viewBox="0 0 150 150" width="100%" role="img" aria-label={`Binary tree with ${n} internal nodes.`}>
                {nodes.map((node) =>
                  node.kind === 'node'
                    ? (['L', 'R'] as const).map((side) => {
                        const child = nodes.find((c) => c.path === node.path + side);
                        return child ? <line key={node.path + side} x1={tx(node.x)} y1={ty(node.y)} x2={tx(child.x)} y2={ty(child.y)} stroke={INK.muted} /> : null;
                      })
                    : null,
                )}
                {nodes.map((node) => {
                  if (node.kind === 'leaf') return <circle key={node.path || 'root'} cx={tx(node.x)} cy={ty(node.y)} r={2} fill={INK.muted} />;
                  const k = pre.get(node.path) ?? 0;
                  return (
                    <circle
                      key={node.path || 'root'}
                      cx={tx(node.x)}
                      cy={ty(node.y)}
                      r={sel === k ? 7 : 5.5}
                      fill={colourFor(k)}
                      onClick={() => setPicked(k === sel ? null : k)}
                      style={{ cursor: 'pointer' }}
                      role="button"
                      aria-label={`Tree node ${k + 1}`}
                    />
                  );
                })}
              </svg>
            </div>
          </>
        )}
      </div>
      <DemoControls>
        <label className="block">
          <span className="mb-1 block text-xs text-muted-foreground">A balanced bracket string, up to {MAX_PAIRS} pairs</span>
          <input className="w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground" value={text} spellCheck={false} aria-label="Bracket string" onChange={(e) => show(e.target.value)} />
        </label>
        {!parsed.ok && <p className="text-sm" style={{ color: INK.fails }}>{parsed.error[0].toUpperCase() + parsed.error.slice(1)}.</p>}
        {tooBig && <p className="text-sm" style={{ color: INK.fails }}>That string has {n} pairs; the pictures here go up to {MAX_PAIRS}.</p>}
        <LabeledSlider label="Pairs n, for stepping through" value={size} min={1} max={MAX_PAIRS} onValueChange={setSize} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => go(-1)}>Previous</ActionButton>
          <ActionButton primary onClick={() => go(1)}>
            Next object
          </ActionButton>
          <ActionButton onClick={random}>Random, n = {size}</ActionButton>
          <ActionButton onClick={() => show(s + '()')} disabled={!ok || n >= MAX_PAIRS}>
            Append ()
          </ActionButton>
          <ActionButton onClick={() => show(`(${s})`)} disabled={!ok || n >= MAX_PAIRS}>
            Wrap in ( )
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={ok ? n : '—'} label="Pairs = triangles = tree nodes" />
          <DemoStat value={ok ? `${(index + BigInt(1)).toString()} of ${count.toString()}` : '—'} label="Position among all objects of this size" />
          <DemoStat value={count.toString()} label={<>Catalan number C<sub>{ok ? n : size}</sub></>} />
        </div>
        <DemoCallout tone={ok ? 'emerald' : 'rose'}>
          {!ok ? (
            <>This string is not a balanced bracketing, so it has no Dyck path, tree or triangulation. Fix it, or step through the objects with the buttons.</>
          ) : n === 0 ? (
            <>The empty string: the Dyck path with no steps, the tree that is a single leaf, the “polygon” with two vertices and no triangles. All counted by C₀ = 1.</>
          ) : sel !== null ? (
            <>
              Pair {sel + 1}: its “(” is an up-step, its matching “)” the down-step that returns to the same height, and it is node {sel + 1} of the tree in preorder and
              triangle {sel + 1} of the polygon. Inside the pair sits the left subtree, which triangulates the part of the polygon cut off by the triangle’s left side; after it
              comes the right subtree, cut off by its right side.
            </>
          ) : (
            <>
              The string is “(” + A + “)” + B with A and B balanced. The tree has left subtree A and right subtree B; the triangle on the blue base has A’s triangulation on
              one side and B’s on the other. Every step reverses, so the maps are bijections and all four families have C<sub>{n}</sub> = {count.toString()} members. Click a
              bracket, step, node or triangle to follow it across.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Objects are listed in dictionary order of their bracket strings, with “(” before “)”. Positions and Catalan numbers are computed exactly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
