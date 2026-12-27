'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { arrowKey, Callout, clamp, fade, INK, indexed, Key, label, Legend, line, MIST, rooted, ROOTS, roundRect, Row, Rows, SMALL, Stage } from '../shared/kit';
import { plain } from '@/lib/galois/exact';
import { brick, CARDS, floorsOf, type Card } from './monomials';

const FIRST = ['√2', '∛2', 'i'];
const PLANS: [string, string[]][] = [['√2, ∛2, i', FIRST], ['⁶√2 alone', ['⁶√2']], ['√2, √3, √6', ['√2', '√3', '√6']], ['∜2, i, √2', ['∜2', 'i', '√2']], ['a tall one', ['√2', '√3', '√5', 'i', '∛2']]];
export function TowerBuilder() {
  const [names, setNames] = useState(FIRST);
  const [touched, setTouched] = useState<number | null>(null);
  const cells = useRef({ x0: 0, cell: 1 });
  const cards = names.map((n) => CARDS.find((c) => c.name === n)!);
  const floors = useMemo(() => floorsOf(cards), [cards]);
  const total = floors.length ? floors[floors.length - 1].basis.length : 1;
  const chosen = clamp(touched ?? total - 1, 0, total - 1);
  const chosenName = brick((floors.length ? floors[floors.length - 1].basis : [[0, 0, 0, 0, 0]])[chosen]);
  const swap = (i: number) => setNames(names.map((n, j) => (j === i ? names[i + 1] : j === i + 1 ? names[i] : n)));
  const idle = floors.filter((f) => f.degree === 1);
  const over = (i: number) => (i ? `ℚ(${names.slice(0, i).join(', ')})` : 'ℚ');
  return (
    <DemoFrame>
      <Stage height={(w) => Math.min(460, Math.max(330, 0.72 * w))} label={`A tower of ${floors.length} floors with ${total} bricks on top. Chosen brick: ${chosenName}`} pointer={{ start: (x) => { const pick = (px: number) => setTouched(clamp(Math.floor((px - cells.current.x0) / cells.current.cell), 0, total - 1)); pick(x); return pick; }, move: (x, _, pick: (px: number) => void) => pick(x) }} onKeyDown={(e) => { const d = arrowKey(e); if (d) setTouched(clamp(chosen + d[0], 0, total - 1)); }} draw={(ctx, w, h) => {
        const rows = [{ basis: [[0, 0, 0, 0, 0]], degree: 1, card: null as Card | null }, ...floors];
        const H = Math.min(78, (h - 16) / rows.length);
        const wide = w - 20;
        rows.forEach((f, r) => {
          const y = h - 8 - (r + 1) * H;
          const n = f.basis.length;
          const cell = Math.min(wide / total, 120);
          const x0 = w / 2 - (cell * n) / 2;
          const below = r ? rows[r - 1].basis.length : 1;
          f.basis.forEach((b, i) => {
            const copy = Math.floor(i / below);
            const colour = r === 0 ? INK.exact : ROOTS[(r - 1) % ROOTS.length];
            ctx.fillStyle = fade(copy === 0 ? MIST : colour, copy === 0 ? 0.35 : 0.42 + 0.4 * (copy % 2));
            roundRect(ctx, x0 + i * cell + 1.2, y + 20, cell - 2.4, H - 26, Math.min(5, cell / 4));
            ctx.fill();
            const picked = r === rows.length - 1 && i === chosen;
            if (picked) { ctx.strokeStyle = INK.exact; ctx.lineWidth = 2; ctx.stroke(); }
            const text = plain(indexed(brick(b)));
            ctx.font = SMALL;
            const long = ctx.measureText(text).width;
            const ink = copy === 0 ? INK.exact : '#0a0a1a';
            const at = [x0 + (i + 0.5) * cell, y + 20 + (H - 26) / 2] as const;
            if (long < cell - 5) label(ctx, text, ...at, ink, 'center', SMALL);
            // Narrow bricks carry their names upright.
            else if (cell >= 13 && long < H - 28) { ctx.save(); ctx.translate(...at); ctx.rotate(-Math.PI / 2); label(ctx, text, 0, 0, ink, 'center', SMALL); ctx.restore(); }
            if (r === rows.length - 1) cells.current = { x0, cell };
          });
          label(ctx, r === 0 ? 'ℚ, one brick' : `${f.card!.name}: ${f.degree === 1 ? 'nothing new' : `${f.degree} copies of the floor below`}`, w / 2, y + 10, r === 0 ? INK.dim : f.degree === 1 ? INK.bad : ROOTS[(r - 1) % ROOTS.length], 'center');
          if (r && f.degree > 1) for (let c = 1; c < f.degree; c++) line(ctx, x0 + c * below * cell, y + 17, x0 + c * below * cell, y + H - 4, INK.exact, 1.5, [3, 3]);
        });
      }} />
      <Legend>
        <Key dot colour={MIST}>bricks that were there before</Key>
        <Key dot colour={ROOTS[0]}>new bricks, in the colour of their floor</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap gap-2">{CARDS.filter((c) => !names.includes(c.name)).map((c) => <ActionButton key={c.name} disabled={names.length >= 5} onClick={() => setNames([...names, c.name])}>Add {rooted(c.name)}</ActionButton>)}</div>
        <div className="flex flex-wrap gap-2">
          {names.map((n, i) => <ActionButton key={n} onClick={() => setNames(names.filter((x) => x !== n))}>Remove {rooted(n)}{i === names.length - 1 ? ', the top' : ''}</ActionButton>)}
          {names.slice(1).map((n, i) => <ActionButton key={`s${n}`} onClick={() => swap(i)}>Swap {rooted(names[i])} and {rooted(n)}</ActionButton>)}
        </div>
        <div className="flex flex-wrap gap-2">{PLANS.map(([l, p]) => <ActionButton key={l} onClick={() => setNames(p)}>{rooted(l)}</ActionButton>)}</div>
        <Callout>
          {floors.length === 0 ? <><strong>Only the fractions.</strong> Add a number.</> : <><strong>{floors.map((f) => f.degree).join(' × ')} = {total}.</strong> Every number of ℚ({names.join(', ')}) is a sum of fractions times these {total} bricks, in one way only.</>}
          {idle.length ? <> {idle.map((f) => f.card.name).join(' and ')} {idle.length > 1 ? 'were' : 'was'} already there, so {idle.length > 1 ? 'those floors add' : 'that floor adds'} nothing.</> : null}
        </Callout>
        <Rows>
          <Row name="The outlined brick">{chosenName === '1' ? '1, the brick of the fractions' : chosenName}</Row>
          {floors.map((f, i) => <Row key={f.card.name} name={`Floor ${i + 1}: degree ${f.degree}`}>{f.degree === 1 ? <>{f.card.name} lies in {over(i)} already{f.power ? <>: it is a fraction times {f.power}</> : null}</> : <>over {over(i)}, the lowest equation of {f.card.name} is x<sup>{f.degree}</sup> = {f.power}</>}</Row>)}
        </Rows>
        <DemoNote>Swap floors and their heights can change, but never the number of bricks on top. Tap a brick to read it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
