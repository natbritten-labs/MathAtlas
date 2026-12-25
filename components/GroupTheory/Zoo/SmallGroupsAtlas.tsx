'use client';

import React, { useMemo, useRef, useState } from 'react';
import { LAST_LISTED, describe, groupsOfOrder } from '@/lib/group-theory/catalogue';
import { allSubgroups, centre, classes, isAbelian, normalSubgroups, orders, times, type FiniteGroup } from '@/lib/group-theory/finite';
import { Springs, spectral, type Link } from '@/lib/group-theory/layout';
import type { Mat3 } from '@/lib/group-theory/solids';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LETTERS, LabeledSlider, OptionGroup, alpha, label, several, shade } from '../shared/kit';
import { GraphView, arrowsOf } from '../shared/GraphView';
import { Space, TILTED } from '../shared/Space';
import { drawGround, project, type View } from '../shared/perspective';
import { useGroupList } from '../shared/useHelper';
import { tiles } from '../Actions/NecklaceCounter';

interface Shape {
  links: Link[];
  pos: Float64Array;
}
const shapes = new WeakMap<FiniteGroup, Shape>();
/** A settled layout of the Cayley diagram, about one unit in radius. */
function shapeOf(G: FiniteGroup): Shape {
  const old = shapes.get(G);
  if (old) return old;
  const links = arrowsOf(G, G.gens);
  const s = new Springs(G.n, links, spectral(G.n, links)).settle(60);
  const made = { links, pos: s.pos.map((v) => v / s.radius) };
  shapes.set(G, made);
  return made;
}
const OF_ORDER: Record<number, string> = { 1: INK.home, 2: '#fbbf24', 3: '#a3e635', 4: '#2dd4bf', 5: '#38bdf8', 6: '#f97316', 7: '#fb7185', 8: '#818cf8', 9: '#e879f9', 10: '#0d9488', 12: '#c084fc' };
const orderColour = (o: number) => OF_ORDER[o] ?? shade((o * 11) % 37, 37);

/** Every group of an order, each with its own diagram. */
export function SmallGroupsAtlas() {
  const [n, setN] = useState(16);
  const [show, setShow] = useState<'all' | 'abelian' | 'not'>('all');
  const [pick, setPick] = useState(8);
  // The order on show, which follows the slider when its groups are ready.
  const [order, setOrder] = useState(n);
  const wanted = useRef(n);
  const list = useGroupList();
  const choose = (v: number) => {
    setN(v);
    wanted.current = v;
    list(v, () => {
      if (wanted.current !== v) return;
      setOrder(v);
      setPick(0);
    });
  };
  const groups = groupsOfOrder(order);
  const names = useMemo(() => groups.map(describe), [groups]);
  const seen = useMemo(() => groups.map((_, i) => i).filter((i) => show === 'all' || isAbelian(groups[i]) === (show === 'abelian')), [groups, show]);
  const k = seen.includes(pick) ? pick : seen[0] ?? 0;
  const G = groups[k];
  const turnRef = useRef<Mat3>(TILTED);
  const o = orders(G);
  const abelian = groups.filter(isAbelian).length;
  const twins = names.filter((x) => x === names[k]).length;
  const tally = useMemo(() => {
    const m = new Map<number, number>();
    o.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1));
    return [...m].sort((a, b) => a[0] - b[0]);
  }, [o]);

  return (
    <DemoFrame>
      <Space
        height={460}
        spin={0.35}
        turnRef={turnRef}
        label={`The ${several(seen.length, 'group')} of order ${order}${show === 'all' ? '' : show === 'abelian' ? ' that are abelian' : ' that are not abelian'}: ${seen.map((i) => names[i]).join(', ')}. Tap one to look at it.`}
        draw={(ctx, view) => {
          drawGround(ctx, view, INK.chosen, 0.08);
          const { columns, size } = tiles(Math.max(1, seen.length), view.width - 12, view.height - 12);
          const rows = Math.ceil(seen.length / columns);
          const cell = Math.min(size, 330);
          const [x0, y0] = [(view.width - columns * cell) / 2, (view.height - rows * cell) / 2];
          const named = cell > 84;
          seen.forEach((i, q) => {
            const H = groups[i];
            const { links, pos } = shapeOf(H);
            const mini: View = { ...view, cx: x0 + ((q % columns) + 0.5) * cell, cy: y0 + (Math.floor(q / columns) + 0.5) * cell - (named ? 9 : 0), scale: cell * (named ? 0.32 : 0.38) };
            if (i === k) {
              ctx.fillStyle = alpha(INK.chosen, 0.12);
              ctx.strokeStyle = INK.chosen;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.roundRect(mini.cx - cell / 2 + 3, y0 + Math.floor(q / columns) * cell + 3, cell - 6, cell - 6, 8);
              ctx.fill();
              ctx.stroke();
            }
            const at = Array.from({ length: H.n }, (_, v) => project(mini, [pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]]));
            ctx.lineWidth = Math.max(0.6, Math.min(2, cell / 90));
            H.gens.forEach((_, l) => {
              ctx.strokeStyle = alpha(LETTERS[l % LETTERS.length], 0.7);
              ctx.beginPath();
              for (const [a, b, m] of links) if (m === l) {
                ctx.moveTo(at[a].x, at[a].y);
                ctx.lineTo(at[b].x, at[b].y);
              }
              ctx.stroke();
            });
            const oo = orders(H);
            const r = Math.max(1.2, Math.min(7, (cell * 0.16) / Math.sqrt(H.n)));
            at.forEach((p, v) => {
              ctx.globalAlpha = Math.max(0.35, Math.min(1, 0.7 + 0.4 * p.z));
              ctx.fillStyle = orderColour(oo[v]);
              ctx.beginPath();
              ctx.arc(p.x, p.y, r * p.s, 0, 2 * Math.PI);
              ctx.fill();
            });
            ctx.globalAlpha = 1;
            if (named) {
              const text = names[i];
              const px = Math.min(13, (cell - 10) / (text.replace(/[_{}^]/g, '').length * 0.56));
              if (px >= 9) label(ctx, text, mini.cx, y0 + (Math.floor(q / columns) + 1) * cell - 13, INK.text, 'center', `${px.toFixed(1)}px ui-sans-serif, system-ui, sans-serif`);
            }
          });
          if (!seen.length) label(ctx, 'Every group of this order is abelian.', view.width / 2, view.height / 2, INK.dim, 'center', '15px ui-sans-serif, system-ui, sans-serif');
        }}
        onTap={(x, y, view) => {
          const { columns, size } = tiles(Math.max(1, seen.length), view.width - 12, view.height - 12);
          const cell = Math.min(size, 330);
          const rows = Math.ceil(seen.length / columns);
          const [c, r] = [Math.floor((x - (view.width - columns * cell) / 2) / cell), Math.floor((y - (view.height - rows * cell) / 2) / cell)];
          const i = seen[r * columns + c];
          if (c >= 0 && c < columns && r >= 0 && i !== undefined) setPick(i);
        }}
        onKey={(key) => {
          if (key !== 'n' && key !== 'N') return false;
          setPick(seen[(seen.indexOf(k) + 1) % seen.length] ?? 0);
          return true;
        }}
      />
      <DemoControls>
        <LabeledSlider label="Order" value={n} min={1} max={LAST_LISTED} displayValue={order === n ? String(n) : `${n}, building…`} onValueChange={choose} />
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Which groups" options={[{ value: 'all' as const, label: `All ${groups.length}` }, { value: 'abelian' as const, label: `Abelian: ${abelian}` }, { value: 'not' as const, label: `Not abelian: ${groups.length - abelian}` }]} value={show} onValueChange={setShow} />
          {seen.length > 1 && <ActionButton onClick={() => setPick(seen[(seen.indexOf(k) + 1) % seen.length])}>Next group</ActionButton>}
        </div>
      </DemoControls>
      {seen.length > 0 && (
        <div className="border-t border-white/10">
          <GraphView
            id={`${order}/${k}`}
            n={G.n}
            links={shapeOf(G).links}
            start={shapeOf(G).pos.map((v) => v * Math.cbrt(G.n) * 1.2)}
            twoWay={G.gens.map((g) => times(G, g, g) === 0)}
            height={340}
            label={`The Cayley diagram of ${names[k]}, with elements coloured by their order.`}
            colour={(i) => orderColour(o[i])}
          />
          <DemoControls>
            <p className="text-base font-semibold"><MathText>{names[k]}</MathText></p>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              <DemoStat value={isAbelian(G) ? 'yes' : 'no'} label="abelian" />
              <DemoStat value={centre(G).length} label="in the centre" />
              <DemoStat value={classes(G).length} label="classes" />
              <DemoStat value={allSubgroups(G).length} label="subgroups" />
              <DemoStat value={normalSubgroups(G).length} label="of them normal" />
            </div>
            <DemoCallout>
              Elements by order:{' '}
              {tally.map(([x, c], i) => (
                <span key={x} className="mr-3 inline-block whitespace-nowrap">
                  <span aria-hidden className="mr-1 inline-block size-2.5 rounded-full align-middle" style={{ background: orderColour(x) }} />
                  {c} of order {x}{i < tally.length - 1 ? ',' : '.'}
                </span>
              ))}
              {twins > 1 && ` This name is shared by ${twins} different groups of order ${order}, because ⋊ and · leave out how the two parts act on each other.`}
            </DemoCallout>
          </DemoControls>
        </div>
      )}
    </DemoFrame>
  );
}
