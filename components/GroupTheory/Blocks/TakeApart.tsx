'use client';

import React, { useMemo, useRef, useState } from 'react';
import { cyclic, dihedral, group, specialLinear } from '@/lib/group-theory/catalogue';
import { direct, type FiniteGroup } from '@/lib/group-theory/finite';
import { routes, type Routes } from '@/lib/group-theory/routes';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, SERIES, alpha, count, label, listed, mark, several, useStill } from '../shared/kit';
import { Space } from '../shared/Space';
import { drawGround } from '../shared/perspective';

const CHOICES: { name: string; make: () => FiniteGroup }[] = [
  { name: 'Z_12', make: () => cyclic(12) },
  { name: 'D_12', make: () => dihedral(12) },
  { name: 'S_4', make: () => group('S_4') },
  { name: 'SL(2, 3)', make: () => specialLinear(3) },
  { name: 'S_3 × S_3', make: () => direct(group('S_3'), group('S_3')) },
  { name: 'S_5', make: () => group('S_5') },
  { name: 'A_5 × Z_2', make: () => direct(group('A_5'), cyclic(2)) },
];
const made = new Map<string, { n: number; R: Routes }>();
const read = (name: string) => {
  let r = made.get(name);
  if (!r) {
    const G = CHOICES.find((c) => c.name === name)!.make();
    made.set(name, (r = { n: G.n, R: routes(G) }));
  }
  return r;
};
const PIECES = ['Z_2', 'Z_3', 'Z_5', 'A_5'];
const pieceColour = (f: string) => SERIES[[1, 0, 2, 3][Math.max(0, PIECES.indexOf(f))]];
const sizeOf = (R: Routes, i: number) => R.nodes[i].members.length;

/** The first route down that keeps left, as a list of edges. */
const firstRoute = (R: Routes, turn = 0): number[] => {
  const out: number[] = [];
  let at = 0;
  while (sizeOf(R, at) > 1) {
    const ways = R.edges.flatMap((e, i) => (e.from === at ? [i] : []));
    out.push(ways[(turn + out.length * turn) % ways.length]);
    at = R.edges[out.at(-1)!].to;
  }
  return out;
};

/** Take a group apart by any route, and compare the pieces. */
export function TakeApart() {
  const [name, setName] = useState('D_12');
  const { n, R } = read(name);
  const [route, setRoute] = useState<number[]>(() => firstRoute(read('D_12').R));
  const [found, setFound] = useState<string[][]>([]);
  const places = useRef<{ x: number; y: number }[]>([]);
  const shown = useRef<{ y: number; h: number }[]>([]);
  const still = useStill();
  const path = [0, ...route.map((e) => R.edges[e].to)];
  const factors = route.map((e) => R.edges[e].factor);
  const orders = useMemo(() => [...new Set(R.nodes.map((v) => v.members.length))].sort((a, b) => b - a), [R]);

  const choose = (next: string) => {
    setName(next);
    setRoute(firstRoute(read(next).R));
    setFound([]);
    shown.current = [];
  };
  /** Keep the route above a node and send it through that node, then down any way. */
  const through = (node: number) => {
    // Search upwards for a way from the top to this node, keeping to the present route while possible.
    const before = (goal: number): number[] | null => {
      if (goal === 0) return [];
      const on = path.indexOf(goal);
      if (on > 0) return route.slice(0, on);
      const ins = R.edges.flatMap((e, i) => (e.to === goal ? [i] : []));
      const best = ins.find((i) => path.includes(R.edges[i].from)) ?? ins[0];
      const up = before(R.edges[best].from);
      return up && [...up, best];
    };
    const top = before(node) ?? [];
    let at = node;
    const down: number[] = [];
    while (sizeOf(R, at) > 1) {
      const old = route.find((e) => R.edges[e].from === at);
      const e = old ?? R.edges.findIndex((x) => x.from === at);
      down.push(e);
      at = R.edges[e].to;
    }
    setFound((f) => [...f.slice(-5), factors]);
    setRoute([...top, ...down]);
  };
  const next = () => {
    // A random route, a different one if there is any.
    for (let k = 0; k < 20; k++) {
      const out: number[] = [];
      let at = 0;
      while (sizeOf(R, at) > 1) {
        const ways = R.edges.flatMap((e, i) => (e.from === at ? [i] : []));
        out.push(ways[Math.floor(Math.random() * ways.length) % ways.length]);
        at = R.edges[out.at(-1)!].to;
      }
      if (out.join() !== route.join() || R.ways[0] === 1) {
        setFound((f) => [...f.slice(-5), factors]);
        setRoute(out);
        return;
      }
    }
  };
  const tally = [...new Set(factors)].sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map((f) => `${factors.filter((x) => x === f).length > 1 ? `${factors.filter((x) => x === f).length} copies of ` : ''}${f}`);

  return (
    <DemoFrame>
      <div className="grid gap-px bg-white/10 md:grid-cols-[3fr_2fr]">
        <Space
          still
          height={440}
          label={`${R.nodes.length} subgroups on the ways down from ${name} to the identity. The route goes through ${path.map((i) => R.nodes[i].name).join(', ')}. Tap a subgroup to go through it.`}
          draw={(ctx, view) => {
            drawGround(ctx, view);
            const { width: w, height: h } = view;
            const row = (v: number) => orders.indexOf(v);
            places.current = [];
            orders.forEach((v, r) => {
              const here = R.nodes.flatMap((x, i) => (x.members.length === v ? [i] : []));
              const y = 26 + ((h - 52) * r) / Math.max(1, orders.length - 1);
              here.forEach((i, k) => {
                // A subgroup alone in its row steps aside, so that lines past it can be told from lines through it.
                const aside = here.length === 1 && r > 0 && r < orders.length - 1 ? (r % 2 ? 0.13 : -0.13) : 0;
                places.current[i] = { x: 48 + (w - 66) * ((k + 0.5) / here.length + aside), y };
              });
              label(ctx, String(v), 12, y, INK.dim, 'left', '12px ui-sans-serif, system-ui, sans-serif');
            });
            const at = places.current;
            R.edges.forEach((e, i) => {
              const on = route.includes(i);
              ctx.strokeStyle = alpha(pieceColour(e.factor), on ? 1 : 0.24);
              ctx.lineWidth = on ? 5 : 1.6;
              ctx.beginPath();
              ctx.moveTo(at[e.from].x, at[e.from].y);
              ctx.lineTo(at[e.to].x, at[e.to].y);
              ctx.stroke();
            });
            R.nodes.forEach((v, i) => {
              const on = path.includes(i);
              const crowd = R.nodes.filter((x) => row(x.members.length) === row(v.members.length)).length;
              const text = v.members.length === 1 ? 'e' : v.name;
              const px = Math.min(13, ((w - 66) / crowd - 8) / (text.replace(/[_{}^]/g, '').length * 0.6));
              const wide = Math.max(20, text.replace(/[_{}^]/g, '').length * px * 0.62 + 14);
              ctx.fillStyle = on ? INK.home : '#1e293b';
              ctx.strokeStyle = on ? INK.home : INK.muted;
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              if (px < 9) ctx.arc(at[i].x, at[i].y, on ? 8 : 5, 0, 2 * Math.PI);
              else ctx.roundRect(at[i].x - wide / 2, at[i].y - 12, wide, 24, 12);
              ctx.fill();
              ctx.stroke();
              if (px >= 9) mark(ctx, text, at[i].x, at[i].y, px, on ? '#020617' : INK.text);
            });
          }}
          onTap={(x, y) => {
            let best = -1;
            let d = 30;
            places.current.forEach((p, i) => {
              const q = Math.hypot(p.x - x, p.y - y);
              if (q < d) [best, d] = [i, q];
            });
            if (best >= 0 && !path.includes(best)) through(best);
          }}
          onKey={(k) => {
            if (k.toLowerCase() !== 'n') return false;
            next();
            return true;
          }}
        />
        <Space
          still
          height={440}
          label={`The pieces, from the top: ${factors.join(', ')}.`}
          frame={() => {
            const goal = heights(factors, 440);
            let moving = false;
            if (shown.current.length !== goal.length) shown.current = goal.map((g) => ({ y: g.y - 60, h: g.h }));
            goal.forEach((g, i) => {
              const s = shown.current[i];
              for (const key of ['y', 'h'] as const) {
                const d = g[key] - s[key];
                if (Math.abs(d) < 0.3) s[key] = g[key];
                else {
                  s[key] += still ? d : d * 0.16;
                  moving = true;
                }
              }
            });
            return moving;
          }}
          draw={(ctx, { width: w }) => {
            label(ctx, `order ${n}`, w / 2, 18, INK.dim, 'center', '13px ui-sans-serif, system-ui, sans-serif');
            const goal = shown.current.length === factors.length ? shown.current : heights(factors, 440);
            const wide = Math.min(190, w * 0.62);
            factors.forEach((f, i) => {
              ctx.fillStyle = pieceColour(f);
              ctx.beginPath();
              ctx.roundRect(w / 2 - wide / 2, goal[i].y + 2, wide, goal[i].h - 4, 9);
              ctx.fill();
              mark(ctx, f, w / 2, goal[i].y + goal[i].h / 2, Math.min(24, goal[i].h * 0.5));
            });
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Group" options={CHOICES.map((c) => ({ value: c.name, label: <MathText>{c.name}</MathText> }))} value={name} onValueChange={choose} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={R.ways[0] < 2} onClick={next}>Take it apart another way</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(R.ways[0])} label={R.ways[0] === 1 ? 'route to the identity' : 'routes to the identity'} />
          <DemoStat value={factors.length} label="pieces on every route" />
          <DemoStat value={n} label={`order: ${factors.map((f) => (f === 'A_5' ? 60 : Number(f.slice(2)))).join(' × ')}`} />
        </div>
        <DemoCallout>
          <span className="block">This route gives <MathText>{listed(tally)}</MathText>.</span>
          {R.ways[0] === 1 ? 'There is only one way down for this group.' : found.length ? `So did ${found.length === 1 ? 'the route before it' : `the last ${several(found.length, 'route')}`}, perhaps in another order. All ${count(R.ways[0])} routes agree.` : 'Tap another subgroup to go down through it, and compare the pieces.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
/** Blocks whose heights add up to the whole, in proportion to the logarithm of their orders. */
function heights(factors: readonly string[], h: number): { y: number; h: number }[] {
  const logs = factors.map((f) => Math.log(f === 'A_5' ? 60 : Number(f.slice(2))));
  const total = logs.reduce((a, b) => a + b, 0) || 1;
  let y = 34;
  return logs.map((l) => {
    const out = { y, h: ((h - 50) * l) / total };
    y += out.h;
    return out;
  });
}
