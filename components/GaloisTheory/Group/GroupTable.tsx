'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs, sub } from '@/lib/complex/arithmetic';
import { galoisField, type FieldId } from '@/lib/galois/fields';
import { describe } from '@/lib/group-theory/catalogue';
import { times } from '@/lib/group-theory/finite';
import type { Perm } from '@/lib/group-theory/perm';
import { arrowKey, bead, bend, BOLD, Callout, clamp, fade, INK, Key, label, Legend, permText, ring, ROOTS, Row, Rows, Stage, type P2 } from '../shared/kit';

const FIELDS: { value: FieldId; label: string }[] = [{ value: 'd4', label: 'x^{4} − 2' }, { value: 's3', label: 'x^{3} − 2' }, { value: 'z5', label: '5-gon' }, { value: 'z8', label: 'x^{4} + 1' }, { value: 'z7', label: '7-gon' }, { value: 'f20', label: 'x^{5} − 2' }];
export function GroupTable() {
  const [id, setId] = useState<FieldId>('d4');
  const [[f, g], setPair] = useState<[number, number]>([1, 2]);
  const F = useMemo(() => galoisField(id), [id]);
  const G = F.group;
  const n = G.n;
  const both = times(G, f, g);
  const other = times(G, g, f);
  const values = useMemo(() => F.roots.map((r) => F.tower.value(r)), [F]);
  const far = 1.35 * Math.max(...values.map(abs));
  // Does it look like a turn or a mirror image of the picture?
  const rigid = useMemo(() => G.perms!.map((p) => p.every((_, i) => p.every((_, j) => Math.abs(abs(sub(values[i], values[j])) - abs(sub(values[p[i]], values[p[j]]))) < 1e-9))), [G, values]);
  const seen = rigid.filter(Boolean).length;
  const abelian = G.mul.every((_, i) => G.mul[i] === G.mul[(i % n) * n + Math.floor(i / n)]);
  const names = F.rootNames;
  const hue = (k: number, light = 58) => `hsl(${(k * 360) / n} 70% ${light}%)`;
  const small = (ctx: CanvasRenderingContext2D, p: Perm, x: number, y: number, s: number, name: string, k: number) => {
    const at = values.map((z): P2 => [x + (z.re / far) * s, y - (z.im / far) * s]);
    p.forEach((j, i) => { if (i !== j) bend(ctx, at[i], at[j], fade(ROOTS[i % ROOTS.length], 0.95), { gap: 9, width: 1.8 }); });
    at.forEach(([a, b], i) => { if (p[i] === i) ring(ctx, a, b, 9, INK.good, 1.6); bead(ctx, a, b, i, { r: 6, text: '' }); });
    ctx.fillStyle = hue(k);
    ctx.fillRect(x - 28, y + s + 8, 56, 18);
    ctx.save();
    ctx.font = BOLD;
    ctx.fillStyle = '#0a0a1a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${k}`, x, y + s + 17.5);
    ctx.restore();
    label(ctx, name, x, y - s - 6, INK.text, 'center', BOLD);
  };
  const layout = (w: number) => { const wide = w >= 700; const s = wide ? Math.min(360, w * 0.42) : w - 20; return { wide, s, left: 10, top: wide ? 22 : 190, cell: (s - 24) / n }; };
  const hit = (x: number, y: number, w: number) => { const l = layout(w); const [i, j] = [Math.floor((y - l.top - 24) / l.cell), Math.floor((x - l.left - 24) / l.cell)]; if (i >= 0 && i < n && j >= 0 && j < n) setPair([i, j]); };
  return (
    <DemoFrame>
      <Stage
        height={(w) => { const l = layout(w); return l.wide ? l.s + 36 : l.s + 200; }}
        label={`The table of a group with ${n} members. ${f} then ${g} is ${both}.`}
        pointer={{ start: (x, y, w) => { hit(x, y, w); return true; }, move: (x, y, _s, w) => hit(x, y, w) }}
        onKeyDown={(e) => { const d = arrowKey(e); if (d) setPair([clamp(f - d[1], 0, n - 1), clamp(g + d[0], 0, n - 1)]); }}
        draw={(ctx, w, h) => {
          const l = layout(w);
          const [x0, y0] = [l.left + 24, l.top + 24];
          for (let i = 0; i < n; i++) {
            for (const [x, y, on] of [[l.left, y0 + i * l.cell, i === f], [x0 + i * l.cell, l.top, i === g]] as const) {
              ctx.fillStyle = on ? hue(i) : hue(i, 30);
              const side = x === l.left;
              ctx.fillRect(x, y + (side ? 1 : 0), side ? 20 : l.cell - 2, side ? l.cell - 2 : 20);
              if (l.cell > 12) label(ctx, String(i), x + (side ? 10 : l.cell / 2 - 1), y + (side ? l.cell / 2 : 10), INK.text, 'center');
            }
            for (let j = 0; j < n; j++) {
              const k = times(G, i, j);
              ctx.fillStyle = hue(k, i === f || j === g ? 58 : 44);
              ctx.fillRect(x0 + j * l.cell, y0 + i * l.cell, l.cell - 1, l.cell - 1);
              if (l.cell > 22) label(ctx, String(k), x0 + (j + 0.5) * l.cell, y0 + (i + 0.5) * l.cell, '#ffffff', 'center');
            }
          }
          ctx.strokeStyle = INK.exact;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x0 + g * l.cell - 1, y0 + f * l.cell - 1, l.cell + 1, l.cell + 1);
          label(ctx, 'rows: first. Columns: second', l.left, l.top - 9, INK.dim, 'left');
          const s = l.wide ? Math.min(82, (w - l.s - 60) / 6.6) : Math.min(56, (w - 30) / 6.8);
          const [from, span] = l.wide ? [l.s + 30, w - l.s - 40] : [8, w - 16];
          const y = l.wide ? h / 2 - 8 : 84;
          [[f, 'first'], [g, 'then'], [both, 'together']].forEach(([k, name], i) => small(ctx, G.perms![k as number], from + (span * (i + 0.5)) / 3, y, s, name as string, k as number));
        }}
      />
      <Legend>
        <Key colour={ROOTS[0]}>arrows: where each root goes</Key>
        <Key colour={INK.good}>green ring: a root that stays</Key>
        <Key colour="#94a3b8">one colour and one number for each member</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Equation" value={id} onValueChange={(v) => { setId(v); setPair([1, 2]); }} options={FIELDS} />
        <Rows>
          <Row name={`First, member ${f}`}>{permText(G.perms![f], names)}</Row>
          <Row name={`Then, member ${g}`}>{permText(G.perms![g], names)}</Row>
          <Row name={`Together, member ${both}`}>{permText(G.perms![both], names)}</Row>
        </Rows>
        <Callout>
          {both === other ? 'The other way round gives the same. ' : <><strong>The other way round gives member {other} instead.</strong> </>}
          This is {describe(G)}{abelian ? ', where the order never matters' : ''}. {seen === n ? `All ${n} members look like turns or mirror images of the picture.` : <>Only <strong>{seen} of the {n} members</strong> look like a turn or a mirror image of the picture. The others keep every rule of arithmetic and tear the picture apart.</>}
        </Callout>
        <DemoNote>Tap or drag across the table, or use the arrow keys. Member 0 moves nothing. One member always is the mirror image that swaps every number with its complex conjugate.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
