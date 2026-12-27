'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { cartPlace, timesRound, type Cart } from '@/lib/algebraic-topology/linkage';
import { Callout, disc, INK, Key, Legend, line, Pair, Panel, Scene3, signed, Stage, useGlide, type Shape3 } from '../shared/kit';
import { tube, type Face3 } from '../shared/draw';

/** The carts keep at least this far apart along the track. */
const ROOM = 0.24;
const ARM = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6];
const far = (a: Cart, b: Cart) => (a.arm === b.arm ? Math.abs(a.at - b.at) : a.at + b.at);
const SKIN: Face3[] = [];
{
  const n = 10;
  const add = (corners: [Cart, Cart][], colour: string) => {
    const good = corners.filter(([a, b]) => far(a, b) >= ROOM - 1e-9);
    if (good.length > 2) SKIN.push({ loop: good.map(([a, b]) => cartPlace(a, b)), colour, alpha: 0.6 });
  };
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([p, q]): [Cart, Cart] => [{ arm: x, at: p / n }, { arm: y, at: q / n }]);
    if (x !== y) add(c, INK.space);
    else for (const t of [[c[0], c[1], c[2]], [c[0], c[2], c[3]]]) if (t.every(([a, b]) => a.at >= b.at) || t.every(([a, b]) => a.at <= b.at)) add(t, INK.hollow);
  }
}
/** Moves one cart along the track towards a place, as far as the other lets it. */
function drive(me: Cart, other: Cart, to: Cart): Cart[] {
  const out: Cart[] = [];
  let c = me;
  for (let i = 0; i < 160; i++) {
    let next: Cart;
    if (c.arm === to.arm) {
      const d = to.at - c.at;
      if (Math.abs(d) < 1e-6) break;
      next = { arm: c.arm, at: c.at + Math.sign(d) * Math.min(0.02, Math.abs(d)) };
    } else next = c.at <= 0.02 ? { arm: to.arm, at: 0 } : { arm: c.arm, at: c.at - 0.02 };
    if (far(next, other) < ROOM && far(next, other) < far(c, other)) break;
    c = next;
    out.push(c);
  }
  return out;
}
interface State { carts: [Cart, Cart]; trail: number[][] }
const START: [Cart, Cart] = [{ arm: 0, at: 0.62 }, { arm: 1, at: 0.7 }];
/** Steps that let the two carts change places: each in turn steps aside on the free arm. */
const PLAN: [number, Cart][] = [[0, { arm: 2, at: 0.7 }], [1, { arm: 0, at: 0.62 }], [0, { arm: 1, at: 0.7 }]];
/** Two carts on a track shaped like a Y. All their positions form a surface with a hole, and swapping goes half round it. */
export function TwoCartsDemo() {
  const [s, setS] = useState<State>({ carts: START, trail: [cartPlace(...START)] });
  const [pick, setPick] = useState<0 | 1>(0);
  const held = useRef(0);
  const glide = useGlide(1, 3.4);
  const [show, setShow] = useState<[Cart, Cart][] | null>(null);
  const move = (l: State, k: number, to: Cart): State => {
    const path = drive(l.carts[k], l.carts[1 - k], to).map((c): [Cart, Cart] => (k === 0 ? [c, l.carts[1]] : [l.carts[0], c]));
    if (!path.length) return l;
    return { carts: path[path.length - 1], trail: [...l.trail, ...path.map((c) => cartPlace(...c))].slice(-3000) };
  };
  const upTo = show ? Math.round(glide.now * (show.length - 1)) : 0;
  const carts = show ? show[upTo] : s.carts;
  const trail = show ? show.slice(0, upTo + 1).map((c) => cartPlace(...c)) : s.trail;
  const run = () => {
    const list: [Cart, Cart][] = [START];
    for (const [k, to] of PLAN) {
      const [a, b] = list[list.length - 1];
      drive(k ? b : a, k ? a : b, to).forEach((c) => list.push(k ? [a, c] : [c, b]));
    }
    setShow(list);
    glide.set(0);
    glide.go(1);
  };
  const take = () => {
    if (!show) return;
    setS({ carts, trail });
    setShow(null);
  };
  const turns = timesRound(trail);
  const last = trail[trail.length - 1];
  const shape = useMemo((): Shape3 => ({ faces: SKIN, rods: tube(trail.filter((_, i) => i % 3 === 0 || i === trail.length - 1).slice(-420), INK.loop, 0.016), balls: [{ at: last, colour: INK.loop, r: 0.06 }, { at: trail[0], colour: INK.law, r: 0.04 }] }), [trail, last]);
  const swapped = carts[0].arm === START[1].arm && carts[1].arm === START[0].arm;
  const spot = (c: Cart, w: number, h: number): [number, number] => {
    const L = Math.min(w, h) * 0.46;
    return [w / 2 + L * c.at * Math.cos(ARM[c.arm]), h * 0.55 + L * c.at * Math.sin(ARM[c.arm])];
  };
  const nearest = (x: number, y: number, w: number, h: number): Cart => {
    const L = Math.min(w, h) * 0.46;
    const [dx, dy] = [(x - w / 2) / L, (y - h * 0.55) / L];
    const along = ARM.map((a) => dx * Math.cos(a) + dy * Math.sin(a));
    const arm = along.indexOf(Math.max(...along));
    return { arm, at: Math.max(0, Math.min(1, along[arm])) };
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The track. Drag the carts, they cannot pass through each other">
          <Stage
            label={`Two carts on a Y-shaped track. ${swapped ? 'They have changed arms.' : ''} Arrow keys drive the chosen cart: up, and down left or right to choose an arm.`}
            height={(w) => Math.min(390, Math.max(290, w * 0.92))}
            draw={(ctx, w, h) => {
              for (const a of [0, 1, 2]) line(ctx, ...spot({ arm: a, at: 0 }, w, h), ...spot({ arm: a, at: 1 }, w, h), '#334155', 14);
              for (const a of [0, 1, 2]) line(ctx, ...spot({ arm: a, at: 0 }, w, h), ...spot({ arm: a, at: 1 }, w, h), '#64748b', 2);
              carts.forEach((c, k) => {
                const p = spot(c, w, h);
                if (k === pick) disc(ctx, ...p, 23, 'rgba(248, 250, 252, 0.25)');
                disc(ctx, ...p, 18, k ? INK.hollow : INK.wrong);
                ctx.fillStyle = '#0a0a1a';
                ctx.font = '700 15px ui-sans-serif, system-ui';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(k ? 'B' : 'A', p[0], p[1] + 1);
              });
            }}
            pointer={{
              start: (x, y, w, h) => {
                const d = carts.map((c) => { const p = spot(c, w, h); return Math.hypot(p[0] - x, p[1] - y); });
                const k = d[0] <= d[1] ? 0 : 1;
                if (d[k] > 40) return null;
                take();
                held.current = k;
                setPick(k);
                return k;
              },
              move: (_, x, y, w, h) => setS((l) => move(l, held.current, nearest(x, y, w, h))),
            }}
            onKeyDown={(e) => {
              const arm = { ArrowUp: 0, ArrowRight: 1, ArrowLeft: 2 }[e.key];
              if (e.key === 'Tab') return;
              if (e.key === ' ') setPick(pick ? 0 : 1);
              else if (arm !== undefined || e.key === 'ArrowDown') {
                const c = carts[pick];
                const base: State = { carts, trail };
                setShow(null);
                const to = arm === undefined ? { arm: c.arm, at: Math.max(0, c.at - 0.12) } : c.arm === arm ? { arm, at: Math.min(1, c.at + 0.12) } : c.at > 0.01 ? { arm: c.arm, at: Math.max(0, c.at - 0.12) } : { arm, at: 0.12 };
                setS(move(base, pick, to));
              } else return;
              e.preventDefault();
            }}
          />
        </Panel>
        <Panel title="All positions of the pair, one point for each">
          <Scene3 shape={shape} reach={1.75} label="A surface with a hole and six fins, with the path of the pair" height={(w) => Math.min(390, Math.max(280, w * 0.92))} start={[[0.94, 0.34, 0], [-0.2, 0.55, 0.81], [0.28, -0.76, 0.59]]} />
        </Panel>
      </Pair>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={glide.moving} onClick={run}>Let them change places</ActionButton>
          <ActionButton disabled={glide.moving} onClick={() => { setShow(null); setS({ carts: START, trail: [cartPlace(...START)] }); }}>Back to the start</ActionButton>
          <ActionButton disabled={glide.moving} onClick={() => { take(); setS((l) => ({ ...l, trail: [l.trail[l.trail.length - 1]] })); }}>Forget the path</ActionButton>
          <OptionGroup aria-label="Cart driven by the keys" value={pick} onValueChange={setPick} options={[{ value: 0, label: 'Cart A' }, { value: 1, label: 'Cart B' }]} />
        </div>
        <Legend><Key colour={INK.space}>carts on different arms</Key><Key colour={INK.hollow}>both on one arm: a fin</Key><Key colour={INK.loop}>your path</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={signed(Math.round(100 * turns) / 100 + 0)} label="turns round the hole so far" tone="amber" />
          <DemoStat value={swapped ? 'yes' : 'no'} label="are they on each other’s starting arms?" />
        </div>
        <Callout>{swapped ? 'They have changed places, and the path has gone half way round the hole, one way or the other. ' : 'Try to bring each cart to where the other began. One of them has to step aside on the third arm. '}The hole is the crash at the junction. Up to bending, a closed plan of motion is known by one whole number: how often it goes round.</Callout>
        <DemoNote>On a single straight track the space of positions falls into two pieces, and no plan can swap the carts. The third arm joins the pieces. Robert Ghrist studied such spaces of vehicles on networks around 2000. The space here is, up to squeezing, a circle.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
