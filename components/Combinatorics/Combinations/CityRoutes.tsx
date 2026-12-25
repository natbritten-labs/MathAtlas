'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { binomial, full, ratio } from '@/lib/combinatorics/exact';
import { makeRng } from '@/lib/combinatorics/random';
import { randomRoute, routesFrom, routesTo } from '@/lib/combinatorics/routes';
import { DemoCallout, INK, Stage, Stepper, Words, clamp, pressable, useSimLoop, useStill } from '../shared/kit';

const START = [7 * 2 + 3, 7 * 3 + 1];

/** Shortest routes across a grid of streets, counted corner by corner, with corners that can be closed. */
export function CityRoutes() {
  const [w, setW] = useState(6);
  const [h, setH] = useState(5);
  const [closed, setClosed] = useState<ReadonlySet<number>>(new Set(START));
  const [mode, setMode] = useState<'ways' | 'share'>('ways');
  const [walkers, setWalkers] = useState<{ route: [number, number][]; lane: number }[]>([]);
  const [t, setT] = useState(0);
  const [walking, setWalking] = useState(false);
  const [drawn, setDrawn] = useState<[number, number][]>([[0, 0]]);
  const still = useStill();
  const box = useRef<HTMLDivElement>(null);
  const rng = useRef(makeRng(20));
  const k = (x: number, y: number) => y * (w + 1) + x;
  const from = useMemo(() => routesFrom(w, h, closed), [w, h, closed]);
  const to = useMemo(() => routesTo(w, h, closed), [w, h, closed]);
  const total = from[from.length - 1];
  const nothing = total === BigInt(0);
  const free = binomial(w + h, w);

  useSimLoop((dt) => {
    const next = t + dt * 2.2;
    setT(next);
    if (next > w + h + 2) setWalking(false);
  }, walking, box);

  const reset = () => {
    setWalkers([]);
    setWalking(false);
    setDrawn([[0, 0]]);
  };
  const resize = (nw: number, nh: number) => {
    const keep = new Set<number>();
    for (const c of closed) {
      const [x, y] = [c % (w + 1), Math.floor(c / (w + 1))];
      if (x <= nw && y <= nh && !(x === nw && y === nh)) keep.add(y * (nw + 1) + x);
    }
    setW(nw);
    setH(nh);
    setClosed(keep);
    reset();
  };
  const toggle = (x: number, y: number) => {
    if ((x === 0 && y === 0) || (x === w && y === h)) return;
    const next = new Set(closed);
    if (!next.delete(k(x, y))) next.add(k(x, y));
    setClosed(next);
    reset();
  };
  const send = () => {
    const crowd = Array.from({ length: 60 }, () => ({ route: randomRoute(w, h, closed, rng.current)!, lane: rng.current() - 0.5 })).filter((r) => r.route);
    setWalkers(crowd);
    setDrawn([[0, 0]]);
    setT(still ? w + h + 2 : 0);
    setWalking(!still);
  };
  const [ex, ey] = drawn[drawn.length - 1];
  const stepTo = (x: number, y: number) => {
    if (closed.has(k(x, y)) || x > w || y > h) return;
    setWalkers([]);
    setDrawn((d) => {
      const [dx, dy] = d[d.length - 1];
      const back = d.findIndex(([a, b]) => a === x && b === y);
      if (back >= 0) return d.slice(0, back + 1);
      return (x === dx + 1 && y === dy) || (x === dx && y === dy + 1) ? [...d, [x, y]] : d;
    });
  };
  const layout = (sw: number, sh: number) => {
    const step = Math.min((sw - 56) / w, (sh - 100) / h);
    return { step, left: (sw - step * w) / 2, base: (sh + step * h) / 2 };
  };
  const size = useRef<[number, number]>([640, 480]);
  const corner = (px: number, py: number): [number, number] => {
    const { step, left, base } = layout(...size.current);
    return [clamp(Math.round((px - left) / step), 0, w), clamp(Math.round((base - py) / step), 0, h)];
  };
  const finished = ex === w && ey === h;
  const walked = drawn.length > 1;
  // The entry number of the drawn route among all open routes, right turns first.
  const place = useMemo(() => {
    let r = BigInt(0);
    for (let i = 1; i < drawn.length; i++) {
      const [x, y] = drawn[i - 1];
      if (drawn[i][1] > y && x < w) r += to[y * (w + 1) + x + 1];
    }
    return r + BigInt(1);
  }, [drawn, to, w]);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage<{ x: number; y: number; moved: boolean }>
          height={(sw) => Math.min(sw * 0.95, 540)}
          label={`Streets ${w} blocks across and ${h} up, from the bottom corner to the top one. ${full(total)} shortest routes.`}
          drag={{
            start: (px, py) => {
              const [x, y] = corner(px, py);
              return { x, y, moved: false };
            },
            move: (px, py, s) => {
              const [x, y] = corner(px, py);
              if (x !== s.x || y !== s.y) {
                if (!s.moved && s.x === 0 && s.y === 0) setDrawn([[0, 0]]);
                s.moved = true;
                stepTo(x, y);
                [s.x, s.y] = [x, y];
              }
            },
            end: (s) => {
              if (!s.moved) toggle(s.x, s.y);
            },
          }}
        >
          {(sw, sh) => {
            size.current = [sw, sh];
            const { step, left, base } = layout(sw, sh);
            const at = (x: number, y: number): [number, number] => [left + x * step, base - y * step];
            const share = (a: number, b: number) => (nothing ? 0 : ratio(from[a] * to[b], total));
            const streets: React.ReactNode[] = [];
            for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) for (const [nx, ny] of [[x + 1, y], [x, y + 1]]) {
              if (nx > w || ny > h) continue;
              const [a, b] = [at(x, y), at(nx, ny)];
              const s = share(k(x, y), k(nx, ny));
              streets.push(<line key={`${x},${y},${nx}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={s ? INK.main : INK.axis} strokeWidth={s ? 1.5 + 13 * s : 1} strokeDasharray={s ? undefined : '3 5'} opacity={s ? 0.75 : 0.6} />);
            }
            return (
              <>
                {streets}
                {walked && <polyline points={drawn.map(([x, y]) => at(x, y).join()).join(' ')} fill="none" stroke={INK.point} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />}
                {Array.from({ length: (w + 1) * (h + 1) }, (_, i) => {
                  const [x, y] = [i % (w + 1), Math.floor(i / (w + 1))];
                  const [px, py] = at(x, y);
                  const shut = closed.has(i);
                  const end = i === 0 || i === (w + 1) * (h + 1) - 1;
                  const text = mode === 'ways' ? full(from[i]) : nothing ? '0' : `${Math.round(100 * share(i, i))}%`;
                  const live = !nothing && from[i] * to[i] > BigInt(0);
                  const r = Math.min(step * 0.3, 21);
                  return (
                    <g key={i} {...pressable(`Corner ${x} across, ${y} up${shut ? ', closed' : `: ${full(from[i])} ways to get here`}`, () => {}, { pressed: shut, onKey: (key) => (key === 'Enter' || key === ' ' ? (toggle(x, y), true) : false) })}>
                      {shut ? (
                        <>
                          <rect x={px - r} y={py - r} width={2 * r} height={2 * r} rx={4} fill={INK.warnSoft} stroke={INK.warn} strokeWidth={1.5} />
                          <path d={`M${px - r * 0.45},${py - r * 0.45}l${r * 0.9},${r * 0.9}m0,${-r * 0.9}l${-r * 0.9},${r * 0.9}`} stroke={INK.warn} strokeWidth={2.5} />
                        </>
                      ) : (
                        <>
                          <circle cx={px} cy={py} r={r} fill={INK.panel} stroke={end ? INK.good : live ? INK.main : INK.axis} strokeWidth={end ? 3 : 1.5} />
                          <text x={px} y={py + 0.5} fontSize={Math.max(10, Math.min(14, (r * 3.1) / Math.max(2.4, text.length)))} textAnchor="middle" dominantBaseline="central" fill={live ? INK.text : INK.muted} stroke={INK.panel} strokeWidth={2} paintOrder="stroke">{text}</text>
                        </>
                      )}
                    </g>
                  );
                })}
                {walkers.map(({ route, lane }, i) => {
                  const s = clamp(t - (i % 12) * 0.12, 0, route.length - 1);
                  const j = Math.min(route.length - 2, Math.floor(s));
                  const [a, b] = [at(...route[j]), at(...route[j + 1])];
                  const off = lane * 12;
                  return <circle key={i} cx={a[0] + (b[0] - a[0]) * (s - j) + off} cy={a[1] + (b[1] - a[1]) * (s - j) + off} r={3.5} fill={INK.point} stroke={INK.background} />;
                })}
                <Words x={at(0, 0)[0]} y={at(0, 0)[1] + Math.min(step * 0.3, 21) + 13} size={11} colour={INK.good}>start</Words>
                <Words x={at(w, h)[0]} y={at(w, h)[1] - Math.min(step * 0.3, 21) - 12} size={11} colour={INK.good}>end</Words>
              </>
            );
          }}
        </Stage>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Stepper label="Across" value={w} min={1} max={9} onChange={(v) => resize(v, h)} />
          <Stepper label="Up" value={h} min={1} max={9} onChange={(v) => resize(w, v)} />
          <ToggleButton pressed={mode === 'share'} onPressedChange={(on) => setMode(on ? 'share' : 'ways')}>Show how busy each corner is</ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={send} disabled={nothing}>Send 60 walkers</ActionButton>
          <ActionButton onClick={() => { setClosed(new Set()); reset(); }} disabled={!closed.size}>Open every corner</ActionButton>
          <ActionButton onClick={() => {
            // Close all corners above the diagonal.
            const next = new Set<number>();
            for (let y = 0; y <= h; y++) for (let x = 0; x < y && x <= w; x++) if (!(x === w && y === h)) next.add(k(x, y));
            setClosed(next);
            reset();
          }}>Stay below the diagonal</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => stepTo(ex + 1, ey)} disabled={ex >= w || closed.has(k(ex + 1, ey))}>Walk right</ActionButton>
          <ActionButton onClick={() => stepTo(ex, ey + 1)} disabled={ey >= h || closed.has(k(ex, ey + 1))}>Walk up</ActionButton>
          <ActionButton onClick={() => setDrawn((d) => d.slice(0, Math.max(1, d.length - 1)))} disabled={!walked}>Step back</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={full(total)} label="open routes from start to end" />
          <DemoStat value={full(free)} label={`with every corner open: C(${w + h}, ${w})`} tone="cyan" />
        </div>
        <DemoCallout>
          {nothing
            ? 'The closed corners cut the city in two. No shortest route gets through.'
            : finished
              ? `Your route is number ${full(place)} of the ${full(total)}, if they are listed with right turns first. It is ${w} steps right and ${h} up in some order: ${drawn.slice(1).map(([x], i) => (x > drawn[i][0] ? 'R' : 'U')).join('')}.`
              : walked
                ? `From here ${full(to[k(ex, ey)])} ${to[k(ex, ey)] === BigInt(1) ? 'way leads' : 'ways lead'} on to the end${to[k(ex, ey)] === BigInt(0) ? '. Step back and try another street' : ''}.`
                : closed.size === 0
                  ? `Each corner is reached from the one before it or the one below, so its number is the sum of those two. That is Pascal’s triangle, turned on its side. Choosing a route means choosing which ${w} of the ${w + h} steps go right.`
                  : `Every number is still the sum of the two before it, with nothing coming from a closed corner. Drag from the start to walk a route of your own.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
