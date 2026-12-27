'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { groupName, standard } from '@/lib/algebraic-topology/algebra';
import { complexOf, SMALL as MESH } from '@/lib/algebraic-topology/simplicial';
import { Callout, INK, Key, Legend, plural, signed, Stage } from '../shared/kit';

type M = number[][];
const dense = (facets: readonly (readonly number[])[]): M => {
  const c = complexOf(facets);
  return Array.from({ length: c.sizes[1] }, (_, r) => c.d[2].map((col) => col.get(r) ?? 0));
};
interface Preset { id: string; name: string; make: () => M; corners?: number; said: string }
const PRESETS: Preset[] = [
  { id: 'projective', name: 'Projective plane, 10 triangles', make: () => dense(MESH.projective), corners: 6, said: 'triangles across, edges down' },
  { id: 'torus', name: 'Torus, 14 triangles', make: () => dense(MESH.torus), corners: 7, said: 'triangles across, edges down' },
  { id: 'mobius', name: 'Möbius band', make: () => dense(MESH.mobius), corners: 5, said: 'triangles across, edges down' },
  { id: 'words', name: 'Discs along a⁴b² and a²b⁶', make: () => [[4, 2], [2, 6]], corners: 1, said: 'discs across, loops down' },
  { id: 'chance', name: 'Random numbers', make: () => Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => Math.floor(Math.random() * 13) - 6)), said: 'four relations between four things' },
];
const others = (m: M, r: number, c: number): [number, number][] => [...m.flatMap((_, i) => (i !== r && m[i][c] ? [[i, c] as [number, number]] : [])), ...m[r].flatMap((v, j) => (j !== c && v ? [[r, j] as [number, number]] : []))];
const settled = (m: M, r: number, c: number) => m[r][c] !== 0 && !others(m, r, c).length;
/** Uses one entry on its whole row and column. Afterwards what is left there is smaller than the entry, or zero. */
function clearWith(m: M, r: number, c: number): M {
  const a = m.map((x) => x.slice());
  const p = a[r][c];
  a.forEach((row, i) => {
    const k = i === r ? 0 : Math.trunc(row[c] / p);
    if (k) for (let j = 0; j < row.length; j++) row[j] -= k * a[r][j];
  });
  for (let j = 0; j < a[r].length; j++) {
    const k = j === c ? 0 : Math.trunc(a[r][j] / p);
    if (k) a.forEach((row) => (row[j] -= k * row[c]));
  }
  return a.map((x) => x.map((v) => v + 0));
}
/** The smallest entry not yet alone in its row and column. */
function best(m: M): [number, number] | null {
  let [size, at] = [Infinity, null as [number, number] | null];
  m.forEach((row, r) => row.forEach((v, c) => {
    if (v && Math.abs(v) < size && !settled(m, r, c)) [size, at] = [Math.abs(v), [r, c]];
  }));
  return at;
}
/** The boundary matrix, reduced by hand. What stays on its own is the homology. */
export function SmithReduceDemo() {
  const [id, setId] = useState('projective');
  const preset = PRESETS.find((p) => p.id === id)!;
  const [past, setPast] = useState<M[]>(() => {
    let m = PRESETS[0].make();
    for (let i = 0; i < 3; i++) m = clearWith(m, ...best(m)!);
    return [PRESETS[0].make(), m];
  });
  const [at, setAt] = useState<[number, number]>([0, 0]);
  const m = past[past.length - 1];
  const [rows, cols] = [m.length, m[0].length];
  const go = (r: number, c: number) => {
    if (!m[r][c] || settled(m, r, c)) return;
    const next = clearWith(m, r, c);
    if (next.some((x) => x.some((v) => Math.abs(v) > 1e9))) return;
    setPast([...past, next]);
  };
  const load = (p: string) => {
    setId(p);
    setPast([PRESETS.find((x) => x.id === p)!.make()]);
    setAt([0, 0]);
  };
  const next = best(m);
  const all = () => {
    const list = past.slice();
    for (let k = best(m), a = m, guard = 0; k && guard < 500; k = best(a), guard++) list.push((a = clearWith(a, ...k)));
    setPast(list);
  };
  const alone = useMemo(() => m.flatMap((row, r) => row.flatMap((v, c) => (v && settled(m, r, c) ? [Math.abs(v)] : []))), [m]);
  const ones = alone.filter((v) => v === 1).length;
  const big = alone.filter((v) => v > 1);
  const free = rows - (preset.corners ? preset.corners - 1 : 0) - alone.length;
  const cell = (w: number) => Math.min(46, (w - 24) / cols, 420 / rows);
  return (
    <DemoFrame>
      <Stage
        label={`A matrix with ${rows} rows and ${cols} columns. Arrow keys choose an entry, space uses it.`}
        height={(w) => rows * cell(w) + 34}
        draw={(ctx, w) => {
          const k = cell(w);
          const x0 = (w - k * cols) / 2;
          m.forEach((row, r) => row.forEach((v, c) => {
            const lone = v !== 0 && settled(m, r, c);
            const [x, y] = [x0 + c * k, 17 + r * k];
            ctx.fillStyle = lone ? (Math.abs(v) === 1 ? INK.fill : INK.twist) : v ? (v > 0 ? INK.loop : INK.wrong) : '#161629';
            ctx.globalAlpha = !v || lone ? 1 : Math.min(0.85, 0.32 + 0.12 * Math.abs(v));
            ctx.fillRect(x + 1, y + 1, k - 2, k - 2);
            ctx.globalAlpha = 1;
            if (v) {
              ctx.fillStyle = lone ? '#0a0a1a' : INK.law;
              ctx.font = `600 ${Math.max(10, Math.min(17, k * 0.46))}px ui-monospace, monospace`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(signed(v), x + k / 2, y + k / 2 + 0.5);
            }
            if (next && next[0] === r && next[1] === c) {
              ctx.strokeStyle = INK.law;
              ctx.lineWidth = 2;
              ctx.strokeRect(x + 1, y + 1, k - 2, k - 2);
            }
            if (at[0] === r && at[1] === c) {
              ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
              ctx.lineWidth = 1;
              ctx.strokeRect(x + 4, y + 4, k - 8, k - 8);
            }
          }));
        }}
        pointer={{
          start: (x, y, w) => {
            const k = cell(w);
            const [r, c] = [Math.floor((y - 17) / k), Math.floor((x - (w - k * cols) / 2) / k)];
            if (r < 0 || c < 0 || r >= rows || c >= cols) return null;
            setAt([r, c]);
            go(r, c);
            return null;
          },
          move: () => {},
        }}
        onKeyDown={(e) => {
          const d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
          if (d) setAt([(at[0] + d[0] + rows) % rows, (at[1] + d[1] + cols) % cols]);
          else if (e.key === ' ' || e.key === 'Enter') go(...at);
          else return;
          e.preventDefault();
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Matrix" value={id} onValueChange={load} options={PRESETS.map((p) => ({ value: p.id, label: p.name }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!next} onClick={() => next && go(...next)}>Use the framed entry</ActionButton>
          <ActionButton disabled={!next} onClick={all}>Finish</ActionButton>
          <ActionButton disabled={past.length < 2} onClick={() => setPast(past.slice(0, -1))}>One step back</ActionButton>
          <ActionButton onClick={() => load(id)}>{id === 'chance' ? 'Other numbers' : 'Start again'}</ActionButton>
        </div>
        <Legend><Key colour={INK.fill}>a lone 1: a pair that cancels</Key><Key colour={INK.twist}>a lone larger number: a twist</Key><Key colour={INK.loop}>still tangled</Key></Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={ones} label="pairs cancelled" tone="cyan" />
          <DemoStat value={big.length ? big.join(', ') : 'none'} label="lone numbers above 1" />
          <DemoStat value={next ? 'not yet' : preset.corners ? groupName(standard(free, big)) : groupName(standard(rows - alone.length, big))} label={preset.corners ? 'H₁ of the space' : 'the group described by the matrix'} tone="amber" />
        </div>
        <Callout>
          {next ? 'Tap any coloured entry. Multiples of its row and column are taken from the others, which changes the names of the edges and triangles and nothing else. A lone 1 says that one triangle fills one edge’s worth of loop: both can be struck out.'
            : preset.corners ? `Done. There are ${plural(rows, preset.corners === 1 ? 'loop' : 'edge')}${preset.corners > 1 ? `; ${preset.corners - 1} of them form a tree and carry no loops` : ''}. ${plural(alone.length, 'direction')} ${alone.length === 1 ? 'is' : 'are'} tied down by the matrix, which leaves ${free} free${big.length ? ` and a twist of order ${big.join(' and ')}` : ''}.`
              : `Done. ${rows - alone.length} free, and cyclic parts of order ${big.join(', ') || 'none'}. Written so that each order divides the next, this is the group shown.`}
        </Callout>
        <DemoNote>The matrix has {preset.said}. Henry Smith showed in 1861 that every whole-number matrix can be brought to such a form, and that the numbers left over do not depend on the way there, once they are put in the order where each divides the next.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
