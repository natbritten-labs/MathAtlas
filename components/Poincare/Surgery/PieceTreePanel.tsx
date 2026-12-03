'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { ROUND_RATIO, chainState, runSummary, startSurgeryRun, stepSurgeryRun, type Piece, type SurgeryRun } from '@/lib/poincare/neck';
import { INK, label, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt } from '../RicciFlow/flowKit';
import { CHAIN_PRESETS, GRID, chainPreset, type ChainPreset } from './surgeryKit';

/**
 * The piece tree of a flow with surgery: the original at the top, a fork at every surgery, a leaf for
 * every piece that became round and vanished. Gluing the surgeries back one at a time (a connected sum
 * each time) rebuilds the original, and since S³ # S³ = S³ the original is a 3-sphere.
 */

const H = 0.05;
const ROW = 92;
const BOX_W = 78;
const BOX_H = 34;
const TOP = 50;

/** A meridian laid out in the plane: x along the axis, y the radius. */
function outline(birth: Piece['birth']): { x: number[]; y: number[]; length: number } {
  const x = [0];
  for (let i = 1; i < birth.s.length; i++) {
    const ds = birth.s[i] - birth.s[i - 1];
    const dr = birth.r[i] - birth.r[i - 1];
    x.push(x[i - 1] + Math.sqrt(Math.max(0, ds * ds - dr * dr)));
  }
  return { x, y: birth.r.slice(), length: x[x.length - 1] };
}

interface Node {
  id: number;
  x: number;
  y: number;
  depth: number;
  leaf: boolean;
}

/** Tree layout with the surgeries numbered from `glued` onwards hidden (glued back). */
function layout(run: SurgeryRun, hidden: Set<number>, width: number): { nodes: Node[]; depth: number } {
  const nodes: Node[] = [];
  let slot = 0;
  let maxDepth = 0;
  const leaves: number[] = [];
  const count = (id: number): number => {
    const c = run.pieces[id].children;
    if (!c || hidden.has(id)) {
      leaves.push(id);
      return 1;
    }
    return count(c[0]) + count(c[1]);
  };
  const total = count(0);
  const slotW = width / total;
  const place = (id: number, depth: number): number => {
    maxDepth = Math.max(maxDepth, depth);
    const c = run.pieces[id].children;
    let x: number;
    if (!c || hidden.has(id)) {
      x = slotW * (slot + 0.5);
      slot++;
      nodes.push({ id, x, y: 0, depth, leaf: true });
      return x;
    }
    const xa = place(c[0], depth + 1);
    const xb = place(c[1], depth + 1);
    x = (xa + xb) / 2;
    nodes.push({ id, x, y: 0, depth, leaf: false });
    return x;
  };
  place(0, 0);
  for (const n of nodes) n.y = TOP + n.depth * ROW;
  return { nodes, depth: maxDepth };
}

export function PieceTreePanel() {
  const [presetId, setPresetId] = useState<ChainPreset['id']>('three');
  const preset = chainPreset(presetId);
  const runRef = useRef<SurgeryRun | null>(null);
  const [run, setRun] = useState<SurgeryRun | null>(null);
  const [computing, setComputing] = useState(true);
  const [glued, setGlued] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    const initial = chainState(2, preset.spec, GRID);
    runRef.current = initial ? startSurgeryRun(initial, H) : null;
    setRun(null);
    setGlued(0);
    setSelected(null);
    setComputing(runRef.current !== null);
  }, [preset]);

  useChunkedLoop(
    (budgetMs) => {
      const r = runRef.current;
      if (!r) return false;
      const start = performance.now();
      while (!r.done && performance.now() - start < budgetMs && r.steps < 400_000) stepSurgeryRun(r, 1500);
      if (r.done || r.steps >= 400_000) {
        setRun(r);
        setComputing(false);
        return false;
      }
      return true;
    },
    computing,
    { budgetMs: 12 }
  );

  const summary = useMemo(() => (run ? runSummary(run) : null), [run]);
  // Surgeries in time order; the last `glued` are undone.
  const surgeryPieces = useMemo(() => (run ? run.events.filter((e) => e.kind === 'surgery').map((e) => e.piece) : []), [run]);
  const hidden = useMemo(() => new Set(surgeryPieces.slice(surgeryPieces.length - glued)), [surgeryPieces, glued]);

  const shapes = useMemo(() => (run ? run.pieces.map((p) => outline(p.birth)) : []), [run]);
  const scale = useMemo(() => {
    let L = 0;
    let R = 0;
    for (const s of shapes) {
      L = Math.max(L, s.length);
      R = Math.max(R, ...s.y);
    }
    return L > 0 ? Math.min(BOX_W / L, BOX_H / 2 / Math.max(R, 1e-9)) : 1;
  }, [shapes]);

  const treeRef = useRef<{ nodes: Node[] }>({ nodes: [] });
  const depth = run ? layout(run, hidden, 300).depth : 2;
  const height = TOP + Math.max(2, depth) * ROW + BOX_H / 2 + 40;

  const canvas = useCanvas(
    (ctx, w) => {
      if (!run) {
        label(ctx, computing ? 'Running the flow with surgery…' : 'This chain could not be built.', w / 2, height / 2, INK.muted, 'center');
        return;
      }
      const { nodes } = layout(run, hidden, w);
      treeRef.current = { nodes };
      const byId = new Map(nodes.map((n) => [n.id, n]));
      // Edges and forks.
      for (const n of nodes) {
        const p = run.pieces[n.id];
        if (n.leaf || !p.children) continue;
        const forkY = n.y + BOX_H / 2 + 18;
        ctx.strokeStyle = INK.cut;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(n.x, n.y + BOX_H / 2 + 4);
        ctx.lineTo(n.x, forkY);
        for (const c of p.children) {
          const m = byId.get(c)!;
          ctx.moveTo(n.x, forkY);
          ctx.lineTo(m.x, m.y - BOX_H / 2 - 6);
        }
        ctx.stroke();
        ctx.fillStyle = INK.cut;
        ctx.beginPath();
        ctx.arc(n.x, forkY, 3.5, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, `cut, t = ${fmt(p.ended, 3)}`, Math.min(n.x + 8, w - 84), forkY, INK.cut);
      }
      // Nodes: each piece's shape when it was born, all at the same scale.
      for (const n of nodes) {
        const p = run.pieces[n.id];
        const s = shapes[n.id];
        const x0 = n.x - (s.length * scale) / 2;
        ctx.beginPath();
        for (let i = 0; i < s.x.length; i++) ctx.lineTo(x0 + s.x[i] * scale, n.y - s.y[i] * scale);
        for (let i = s.x.length - 1; i >= 0; i--) ctx.lineTo(x0 + s.x[i] * scale, n.y + s.y[i] * scale);
        ctx.closePath();
        const isSelected = selected === n.id;
        const merged = n.leaf && p.children !== null;
        ctx.fillStyle = n.leaf && !merged ? INK.goodSoft : INK.surfaceSoft;
        ctx.fill();
        ctx.strokeStyle = isSelected ? INK.accent : n.leaf && !merged ? INK.good : INK.surface;
        ctx.lineWidth = isSelected ? 2.5 : 1.5;
        ctx.stroke();
        // The caps the surgeries added, in yellow.
        if (p.newCap) {
          const at = p.newCap.at;
          ctx.strokeStyle = INK.cut;
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let i = 0; i < s.x.length; i++) {
            const inCap = p.newCap.end === 'bottom' ? p.birth.s[i] >= at : p.birth.s[i] <= at;
            if (inCap) ctx.lineTo(x0 + s.x[i] * scale, n.y - s.y[i] * scale);
          }
          ctx.stroke();
          ctx.beginPath();
          for (let i = 0; i < s.x.length; i++) {
            const inCap = p.newCap.end === 'bottom' ? p.birth.s[i] >= at : p.birth.s[i] <= at;
            if (inCap) ctx.lineTo(x0 + s.x[i] * scale, n.y + s.y[i] * scale);
          }
          ctx.stroke();
        }
        if (n.id === 0) label(ctx, 'the original M', n.x, n.y - BOX_H / 2 - 12, INK.text, 'center');
        if (n.leaf) {
          const text = merged ? 'S³ # S³ = S³' : p.roundness !== null && p.roundness < ROUND_RATIO ? 'S³: round, vanished' : 'S³: vanished';
          label(ctx, text, n.x, n.y + BOX_H / 2 + 12, merged ? INK.surface : INK.good, 'center');
          if (!merged) label(ctx, `t = ${fmt(p.ended, 3)}`, n.x, n.y + BOX_H / 2 + 27, INK.muted, 'center');
        }
      }
    },
    [run, hidden, selected, shapes, scale, computing, height]
  );

  const onClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    let best: number | null = null;
    let bestD = Infinity;
    for (const n of treeRef.current.nodes) {
      const d = Math.hypot((x - n.x) / (BOX_W / 2 + 6), (y - n.y) / (BOX_H / 2 + 10));
      if (d < 1 && d < bestD) {
        best = n.id;
        bestD = d;
      }
    }
    setSelected(best);
  };

  const surgeries = surgeryPieces.length;
  const leavesNow = run ? layout(run, hidden, 300).nodes.filter((n) => n.leaf).length : 0;
  const formula = leavesNow > 1 ? `M = ${Array.from({ length: leavesNow }, () => 'S³').join(' # ')} = S³` : 'M = S³';

  let info: string;
  if (!run) info = computing ? 'Working…' : 'This chain could not be built.';
  else if (selected === null)
    info =
      glued === 0
        ? 'Each leaf is a piece that became round and shrank away. Click a piece to see where it came from, or glue the surgeries back one at a time.'
        : glued === surgeries
          ? 'Every surgery is glued back: the pieces reassemble into the original, and it is a 3-sphere.'
          : `Glued back ${glued} of ${surgeries}: gluing two 3-spheres along the sphere where they were cut is a connected sum, and S³ # S³ = S³.`;
  else {
    const p = run.pieces[selected];
    const from = p.parent === null ? 'This is the original 3-sphere, before any surgery.' : `Cut from ${p.parent === 0 ? 'the original' : `piece ${p.parent}`} at t = ${fmt(p.born, 4)}.`;
    const caps = [p.caps.top && 'its top end', p.caps.bottom && 'its bottom end'].filter(Boolean).join(' and ');
    const end =
      p.status === 'cut'
        ? hidden.has(p.id)
          ? 'Its surgery is glued back here, so it stands for the connected sum of its two pieces.'
          : `Its neck reached h = ${H} at t = ${fmt(p.ended, 4)} and it was cut in two.`
        : p.status === 'vanished'
          ? `It shrank to a point at t = ${fmt(p.ended, 4)}, with largest ÷ smallest curvature ${fmt(p.roundness, 4)}${p.roundness !== null && p.roundness < ROUND_RATIO ? ': round' : ''}.`
          : 'The solver stopped on this piece.';
    info = `${selected === 0 ? 'The original.' : `Piece ${selected}.`} ${from} ${caps ? `Surgery caps on ${caps}.` : ''} ${end}`;
  }

  return (
    <>
      <canvas ref={canvas} className="block w-full cursor-pointer" style={{ height }} onPointerDown={onClick} aria-label="The piece tree: the original at the top, a fork at each surgery, the vanished round pieces at the leaves; click a piece for details" />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<ChainPreset['id']> aria-label="Chain of bulbs" value={presetId} onValueChange={setPresetId} options={CHAIN_PRESETS.map((p) => ({ value: p.id, label: p.label }))} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => { setGlued((g) => Math.min(surgeries, g + 1)); setSelected(null); }} disabled={!run || glued >= surgeries} primary>
            Glue one surgery back
          </ActionButton>
          <ActionButton onClick={() => { setGlued((g) => Math.max(0, g - 1)); setSelected(null); }} disabled={!run || glued === 0}>
            Cut it again
          </ActionButton>
          <ActionButton onClick={() => { setGlued(0); setSelected(null); }} disabled={!run || glued === 0}>
            Reset
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={run ? String(surgeries) : '—'} label="surgeries" tone="amber" />
          <DemoStat value={run ? String(summary?.leaves.length ?? 0) : '—'} label="pieces that vanished" tone="emerald" />
          <DemoStat value={run ? (summary?.allRound ? 'yes' : 'no') : '—'} label="all round when they vanished" tone="emerald" />
          <DemoStat value={run ? formula : '—'} label="the original, reassembled" />
        </div>
        <DemoCallout tone={glued === surgeries && run ? 'emerald' : undefined}>{info}</DemoCallout>
        <Legend>
          <Key colour={INK.surface}>a piece, drawn as it was when made</Key>
          <Key colour={INK.cut}>surgery fork and the caps it added</Key>
          <Key colour={INK.good}>vanished round: a 3-sphere</Key>
        </Legend>
        <DemoNote>
          The same chains as the demo above, run with surgery threshold h = {H}. Every shape is drawn at the same scale. # is the connected sum: cut a small ball out of
          each space and glue along the two boundary spheres; with a 3-sphere it changes nothing.
        </DemoNote>
      </DemoControls>
    </>
  );
}
