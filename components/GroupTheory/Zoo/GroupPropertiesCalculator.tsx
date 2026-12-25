'use client';

import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { orders, times } from '@/lib/group-theory/finite';
import { readGroup } from '@/lib/group-theory/parse-group';
import { profileOf, type Profile } from '@/lib/group-theory/tasks';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, TextBox, count, label, shade, several } from '../shared/kit';
import { GraphView, arrowsOf } from '../shared/GraphView';
import { Space } from '../shared/Space';
import { useHelper } from '../shared/useHelper';

const EXAMPLES = ['S_4', 'Z_4 × Z_6', 'D_5 × Z_3', '(1 2 3 4 5), (1 2 3)', '(1 2 3 4 5 6 7), (2 3)(4 7)', 'SL(2, 3)', 'Q_8 × S_3', 'S_6'];
const DRAWN = 240;
/** Groups this small are reported on at once; larger ones are handed to a worker. */
const SMALL = 48;

const fraction = (a: number, b: number) => {
  const g = (x: number, y: number): number => (y ? g(y, x % y) : x);
  const k = g(a, b);
  return b / k === 1 ? '1' : `${a / k}/${b / k}`;
};

/** Type any group, as a name, a product or permutations, and read off its whole character. */
export function GroupPropertiesCalculator() {
  const [text, setText] = useState(EXAMPLES[4]);
  const [order, setOrder] = useState<number | null>(null);
  const given = useDeferredValue(text);
  const read = useMemo(() => readGroup(given), [given]);
  const G = 'group' in read ? read.group : null;
  const [report, setReport] = useState<{ of: string; profile: Profile | null } | null>(null);
  const ask = useHelper();
  const large = !!G && G.n > SMALL;
  useEffect(() => {
    if (!large) return;
    let wanted = true;
    void ask('profile', given, { replace: true }).then((profile) => {
      if (wanted) setReport({ of: given, profile });
    });
    return () => {
      wanted = false;
    };
  }, [ask, given, large]);
  const p = useMemo(() => (!G ? null : !large ? profileOf(G) : report?.of === given ? report.profile : null), [G, large, report, given]);
  const name = p?.name ?? ('name' in read ? read.name : '');
  const o = useMemo(() => (G ? orders(G) : []), [G]);
  const tally = useMemo(() => {
    const m = new Map<number, number>();
    o.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1));
    return [...m].sort((a, b) => a[0] - b[0]);
  }, [o]);
  const colours = new Map(tally.map(([x], i) => [x, i === 0 ? INK.home : shade(i - 1, Math.max(tally.length - 1, 2))]));
  const links = useMemo(() => (G && G.n <= DRAWN ? arrowsOf(G, G.gens) : []), [G]);
  const lit = order !== null && colours.has(order) ? order : null;
  const most = Math.max(1, ...tally.map(([, c]) => c));

  return (
    <DemoFrame>
      <div className="grid gap-px bg-white/10 md:grid-cols-2">
        {G && G.n <= DRAWN ? (
          <GraphView
            id={given}
            n={G.n}
            links={links}
            twoWay={G.gens.map((g) => times(G, g, g) === 0)}
            height={360}
            label={`The Cayley diagram, with ${G.n} elements coloured by order.`}
            colour={(i) => colours.get(o[i])!}
            size={(i) => (lit === null || o[i] === lit ? 1.1 : 0.45)}
          />
        ) : (
          <Space still height={360} label={G ? 'Too many elements to draw.' : 'No group to draw.'} draw={(ctx, { width: w, height: h }) => label(ctx, G ? `${count(G.n)} elements, too many to draw` : 'nothing to draw', w / 2, h / 2, INK.dim, 'center', '14px ui-sans-serif, system-ui, sans-serif')} />
        )}
        <Space
          still
          height={360}
          label={`Elements by order: ${tally.map(([x, c]) => `${c} of order ${x}`).join(', ') || 'none'}.`}
          draw={(ctx, { width: w, height: h }) => {
            label(ctx, 'elements of each order', w / 2, 20, INK.dim, 'center', '13px ui-sans-serif, system-ui, sans-serif');
            const u = Math.min(74, (w - 32) / Math.max(1, tally.length));
            const x0 = (w - u * tally.length) / 2;
            tally.forEach(([x, c], i) => {
              const tall = ((h - 104) * c) / most;
              ctx.globalAlpha = lit === null || lit === x ? 1 : 0.35;
              ctx.fillStyle = colours.get(x)!;
              ctx.beginPath();
              ctx.roundRect(x0 + i * u + 3, h - 38 - tall, u - 6, Math.max(2, tall), 4);
              ctx.fill();
              ctx.globalAlpha = 1;
              label(ctx, String(c), x0 + (i + 0.5) * u, h - 50 - tall, INK.text, 'center', '600 13px ui-sans-serif, system-ui, sans-serif');
              label(ctx, String(x), x0 + (i + 0.5) * u, h - 22, INK.text, 'center', '13px ui-sans-serif, system-ui, sans-serif');
            });
          }}
          onTap={(x, _y, { width: w }) => {
            const u = Math.min(74, (w - 32) / Math.max(1, tally.length));
            const hit = tally[Math.floor((x - (w - u * tally.length) / 2) / u)]?.[0] ?? null;
            setOrder(hit === lit ? null : hit);
          }}
        />
      </div>
      <DemoControls>
        <TextBox label="A name, a product of names, or permutations with commas between them" value={text} onChange={(v) => {
          setText(v);
          setOrder(null);
        }} error={'error' in read ? read.error : null} placeholder="S_4, or (1 2 3 4), (1 3)" />
        <OptionGroup aria-label="Example" options={EXAMPLES.map((e) => ({ value: e, label: e.startsWith('(') ? <span className="font-mono text-xs">{e}</span> : <MathText>{e}</MathText> }))} value={EXAMPLES.includes(text) ? text : ''} onValueChange={(v) => {
          setText(v);
          setOrder(null);
        }} />
        {p && G && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={count(G.n)} label="order" />
            <DemoStat value={p.centre} label="in the centre" />
            <DemoStat value={p.classes} label="conjugacy classes" />
            <DemoStat value={p.exponent} label="exponent" />
            <DemoStat value={p.normal} label="normal subgroups" />
            <DemoStat value={p.subgroups ?? 'not counted'} label={p.subgroups === null ? 'subgroups, above order 120' : 'subgroups'} />
            <DemoStat value={p.simple ? 'yes' : 'no'} label="simple" />
            <DemoStat value={p.solvable ? 'yes' : 'no'} label="solvable" />
          </div>
        )}
        <DemoCallout>
          {p && G ? (
            <>
              <span className="block">
                {name && <>This is <strong><MathText>{name}</MathText></strong>. </>}
                {p.abelian ? 'It is abelian, so every two of its elements commute.' : <>Pick two elements at random, and they commute with probability {p.classes}/{G.n}{fraction(p.classes, G.n) !== `${p.classes}/${G.n}` ? ` = ${fraction(p.classes, G.n)}` : ''}: the number of classes over the order.{fraction(p.classes, G.n) === '5/8' ? ' No group that is not abelian does better than 5/8.' : ''}</>}
              </span>
              {!p.abelian && (p.solvable ? `Taking commutators again and again gives subgroups of orders ${p.steps.join(', ')}, so it is solvable.` : p.steps.length === 1 ? 'Every element is a product of commutators, so the group is not solvable.' : `Taking commutators gives subgroups of orders ${p.steps.join(', ')}, and there it sticks, so it is not solvable.`)}
              {p.abelian && G.n > 1 && (p.exponent === G.n ? ' It has an element of its full order, so it is cyclic.' : ` No element has an order above ${p.exponent}, so it is not cyclic.`)}
              {lit !== null && ` The ${several(tally.find(([x]) => x === lit)![1], 'element')} of order ${lit} ${tally.find(([x]) => x === lit)![1] === 1 ? 'is' : 'are'} lit.`}
            </>
          ) : G ? (
            <>Working through a group of {count(G.n)} elements…</>
          ) : 'order' in read ? (
            <>That group has <strong>{count(read.order)}</strong> elements, worked out without listing them. Up to 720 elements, we can list them and say much more.</>
          ) : 'Write Z_n for the cyclic group, D_n for the symmetries of a polygon with n sides, S_n and A_n for all or half of the permutations, and × for a product.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
