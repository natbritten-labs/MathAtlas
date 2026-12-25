'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { choiceTree, type TreeNode, type TreeRule } from '@/lib/combinatorics/words';
import { DemoCallout, INK, SANS, Stepper, cssPoint, count, disc, several, tint, useCanvas } from '../shared/kit';

const LETTERS = 'ABCDEF';
const key = (path: readonly number[]) => path.join('.');
const name = (path: readonly number[]) => path.map((i) => LETTERS[i]).join('') || 'the start';

interface Placed {
  node: TreeNode;
  a0: number;
  a1: number;
  cut: boolean;
}

/** All outcomes of a run of choices, drawn as a tree that opens outwards from its root. */
export function ChoiceTree() {
  const [options, setOptions] = useState([4, 3, 3]);
  const [rule, setRule] = useState<TreeRule>('none');
  const [cuts, setCuts] = useState<ReadonlySet<string>>(new Set());
  const [at, setAt] = useState<number[]>([1, 2]);
  const levels = options.length;

  const { placed, leaves, perBranch } = useMemo(() => {
    const placed: Placed[] = [];
    const alive = (n: TreeNode): number => (cuts.has(key(n.path)) || n.dead ? 0 : n.children.length ? n.children.reduce((s, c) => s + alive(c), 0) : n.depth === options.length ? 1 : 0);
    const walk = (node: TreeNode, a0: number, a1: number) => {
      const cut = cuts.has(key(node.path));
      placed.push({ node, a0, a1, cut });
      if (cut) return;
      const step = (a1 - a0) / (node.children.length || 1);
      node.children.forEach((c, i) => walk(c, a0 + i * step, a0 + (i + 1) * step));
    };
    const root = choiceTree(options, rule);
    walk(root, -Math.PI / 2, 1.5 * Math.PI);
    return { placed, leaves: alive(root), perBranch: root.children.map(alive) };
  }, [options, rule, cuts]);

  const radius = (depth: number, size: number) => (size / 2 - 18) * (depth / levels) ** 0.8;
  const spot = (p: Placed, w: number, h: number): [number, number] => {
    const r = radius(p.node.depth, Math.min(w, h));
    const a = (p.a0 + p.a1) / 2;
    return [w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)];
  };
  const trail = new Set(at.map((_, i) => key(at.slice(0, i + 1))));
  const ref = useCanvas((ctx, w, h) => {
    const where = new Map(placed.map((p) => [key(p.node.path), spot(p, w, h)]));
    for (const p of placed) {
      const { depth, path, dead } = p.node;
      if (!depth) continue;
      const from = where.get(key(path.slice(0, -1)))!;
      const to = where.get(key(path))!;
      const on = trail.has(key(path));
      ctx.strokeStyle = on ? INK.point : dead || p.cut ? INK.warn : tint(path[0]);
      ctx.globalAlpha = on ? 1 : dead || p.cut ? 0.55 : 0.6;
      ctx.lineWidth = on ? 3 : Math.max(0.7, 2.6 - 0.55 * depth);
      ctx.beginPath();
      ctx.moveTo(...from);
      const a = Math.atan2(from[1] - h / 2, from[0] - w / 2);
      const mid = (radius(depth - 1, Math.min(w, h)) + radius(depth, Math.min(w, h))) / 2;
      if (depth > 1) ctx.quadraticCurveTo(w / 2 + mid * Math.cos(a), h / 2 + mid * Math.sin(a), ...to);
      else ctx.lineTo(...to);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const p of placed) {
      const [x, y] = spot(p, w, h);
      const { depth, path, dead } = p.node;
      if (!depth) {
        disc(ctx, x, y, 7, INK.exact);
        continue;
      }
      const room = radius(depth, Math.min(w, h)) * (p.a1 - p.a0);
      const r = Math.max(1.4, Math.min(12, room * 0.42));
      if (dead || p.cut) {
        const s = Math.max(2.5, Math.min(6, r));
        ctx.strokeStyle = INK.warn;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x - s, y - s);
        ctx.lineTo(x + s, y + s);
        ctx.moveTo(x + s, y - s);
        ctx.lineTo(x - s, y + s);
        ctx.stroke();
        continue;
      }
      disc(ctx, x, y, r, tint(path[depth - 1]));
      if (r >= 6.5) {
        ctx.fillStyle = INK.background;
        ctx.font = `700 ${Math.round(Math.min(14, r * 1.25))}px ${SANS}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(LETTERS[path[depth - 1]], x, y + 0.5);
      }
      if (key(path) === key(at)) {
        ctx.strokeStyle = INK.point;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, r + 4, 0, 2 * Math.PI);
        ctx.stroke();
      }
    }
  }, [placed, at, levels]);

  const toggle = (path: number[]) => {
    if (!path.length) return;
    setCuts((c) => {
      const next = new Set(c);
      if (!next.delete(key(path))) next.add(key(path));
      return next;
    });
  };
  const press = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const [px, py] = cssPoint(e);
    let best: Placed | null = null;
    let near = 26;
    for (const p of placed) {
      const [x, y] = spot(p, box.width, box.height);
      const d = Math.hypot(x - px, y - py);
      if (p.node.depth && d < near) [best, near] = [p, d];
    }
    if (!best) return;
    const { path, dead } = best.node;
    // The first tap picks a branch, a second tap on the same one cuts it or puts it back.
    if (key(path) === key(at) && !dead) toggle(path);
    else setAt(path);
  };
  const shown = placed.find((p) => key(p.node.path) === key(at));
  const onKey = (e: React.KeyboardEvent) => {
    const i = at[at.length - 1] ?? 0;
    const n = options[at.length - 1] ?? 1;
    const moves: Record<string, () => void> = {
      ArrowRight: () => at.length && setAt([...at.slice(0, -1), (i + 1) % n]),
      ArrowLeft: () => at.length && setAt([...at.slice(0, -1), (i + n - 1) % n]),
      ArrowUp: () => at.length < levels && shown && !shown.cut && !shown.node.dead && setAt([...at, 0]),
      ArrowDown: () => at.length > 1 && setAt(at.slice(0, -1)),
      Enter: () => shown && !shown.node.dead && toggle(at),
      ' ': () => shown && !shown.node.dead && toggle(at),
    };
    if (!moves[e.key]) return;
    e.preventDefault();
    moves[e.key]();
  };
  const change = (next: number[]) => {
    setOptions(next);
    setCuts(new Set());
    setAt((a) => a.slice(0, next.length).map((v, i) => Math.min(v, next[i] - 1)));
  };

  const full = options.reduce((a, b) => a * b, 1);
  const even = perBranch.every((v) => v === perBranch[0]);
  const steps = options.map((n, i) => (rule === 'different' ? Math.max(0, n - i) : rule === 'neighbours' && i ? n - 1 : n));
  const same = options.every((n) => n === options[0]);
  const product = steps.reduce((a, b) => a * b, 1);
  const cutCount = [...cuts].filter((c) => placed.some((p) => p.cut && key(p.node.path) === c)).length;
  return (
    <DemoFrame>
      <canvas ref={ref} className="block h-[24rem] w-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-yellow-300 sm:h-[34rem]" role="application" tabIndex={0} data-keyboard-scope="" aria-label={`A tree of choices with ${several(leaves, 'finished branch', 'finished branches')}. Arrow keys move along it; Enter cuts a branch or puts it back.`} onPointerDown={press} onKeyDown={onKey} />
      <DemoControls>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {options.map((n, i) => (
            <Stepper key={i} label={`Choice ${i + 1}`} value={n} min={1} max={6} onChange={(v) => change(options.map((o, j) => (j === i ? v : o)))} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => change([...options, 2])} disabled={levels === 4}>Add a choice</ActionButton>
          <ActionButton onClick={() => change(options.slice(0, -1))} disabled={levels === 1}>Remove the last</ActionButton>
          <ActionButton onClick={() => toggle(at)} disabled={!shown || shown.node.dead || !at.length}>{shown?.cut ? 'Put back' : 'Cut'} {name(at)}</ActionButton>
          {cutCount > 0 && <ActionButton onClick={() => setCuts(new Set())}>Mend every cut</ActionButton>}
        </div>
        <OptionGroup aria-label="Rule" value={rule} onValueChange={(r) => { setRule(r); setCuts(new Set()); }} options={[{ value: 'none', label: 'No rule' }, { value: 'neighbours', label: 'Never the same twice running' }, { value: 'different', label: 'All different' }]} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={count(leaves)} label="branches that reach the outer ring" />
          <DemoStat value={perBranch.join(' + ')} label="of them in each first branch: A, B and so on" tone="cyan" />
        </div>
        <DemoCallout>
          {cutCount > 0
            ? `You have cut ${several(cutCount, 'branch', 'branches')}. ${even ? 'What is left still falls into equal shares, so a multiplication would do.' : `The first branches no longer hold equal shares, so one multiplication cannot count them. Adding the shares can: ${perBranch.join(' + ')} = ${count(leaves)}.`}`
            : rule === 'none'
              ? `${options.length === 1 ? `One choice, so there is nothing to multiply yet: ${several(full, 'branch', 'branches')}. Add a second choice.` : `Every choice leaves the same number of choices after it, so the counts multiply: ${options.join(' × ')} = ${count(full)}.`} Tap a branch to pick it, and tap it again to cut it.`
              : leaves === 0
                ? 'No branch gets to the edge. There are too few letters to keep the rule.'
                : product === leaves && same
                  ? `The rule closes some branches (crosses), but always the same number at each step, so the counts still multiply: ${steps.join(' × ')} = ${count(leaves)}. Without the rule it would be ${count(full)}.`
                  : `The choices have different sizes, so how many are closed depends on what came before. ${even ? `The first branches happen to hold equal shares: ${count(perBranch.length)} × ${count(perBranch[0])} = ${count(leaves)}.` : `The first branches hold unequal shares, and they have to be added: ${perBranch.join(' + ')} = ${count(leaves)}.`}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
