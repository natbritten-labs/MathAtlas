'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { binomial, full, ratio } from '@/lib/combinatorics/exact';
import { crossings, legalFence } from '@/lib/combinatorics/routes';
import { DemoCallout, INK, Stage, Stepper, Words, clamp, tint } from '../shared/kit';

interface Group {
  key: string;
  ways: bigint;
  text: string;
  sum: string;
}

/** Every route must cross the fence exactly once, so sorting the routes by where they cross proves an identity. */
export function CutTheGrid() {
  const [w, setW] = useState(5);
  const [h, setH] = useState(4);
  const [fence, setFence] = useState([5, 4, 3, 1, 1, 0]);
  const [lit, setLit] = useState<number | null>(null);
  const cross = useMemo(() => crossings(w, h, fence), [w, h, fence]);
  const total = binomial(w + h, w);

  const slope = fence.findIndex((v) => v <= h);
  const slanted = useMemo(() => {
    for (let m = 0; m < w + h; m++) if (fence.every((v, x) => v === clamp(m - x + 1, 0, h + 1))) return m;
    return null;
  }, [fence, w, h]);
  const upright = slope > 0 && fence.slice(0, slope).every((v) => v === h + 1) && fence.slice(slope).every((v) => v === 0) ? slope : null;

  // On a slanting fence the two streets out of one corner belong together.
  const groups: Group[] = useMemo(() => {
    if (slanted !== null) {
      const m = slanted;
      const out: Group[] = [];
      for (let x = Math.max(0, m - h); x <= Math.min(w, m); x++) {
        const [a, b] = [binomial(m, x), binomial(w + h - m, w - x)];
        out.push({ key: `c${x}`, ways: a * b, text: `${full(a)} × ${full(b)}`, sum: `C(${m}, ${x}) C(${w + h - m}, ${w - x})` });
      }
      return out;
    }
    return cross.map((c) => ({ key: `${c.from}-${c.to}`, ways: c.ways, text: `${full(c.before)} × ${full(c.after)}`, sum: '' }));
  }, [cross, slanted, w, h]);
  const groupOf = (i: number) => (slanted !== null ? cross[i].from[0] - Math.max(0, slanted - h) : i);

  const size = useRef<[number, number]>([640, 420]);
  const layout = (sw: number, sh: number) => {
    const step = Math.min((sw - 50) / w, (sh - 18) / (h + 1));
    return { step, left: (sw - step * w) / 2, base: (sh + step * h) / 2 };
  };
  const pull = (x: number, v: number) => {
    const next = [...fence];
    next[x] = v;
    // Neighbours give way so that the fence keeps falling from the first column to the last.
    for (let i = x - 1; i >= 0; i--) next[i] = Math.max(next[i], next[i + 1]);
    for (let i = x + 1; i < next.length; i++) next[i] = Math.min(next[i], next[i - 1]);
    setFence(legalFence(next, h));
    setLit(null);
  };
  const resize = (nw: number, nh: number) => {
    setW(nw);
    setH(nh);
    const m = Math.floor((nw + nh) / 2);
    setFence(legalFence(Array.from({ length: nw + 1 }, (_, x) => clamp(m - x + 1, 0, nh + 1)), nh));
    setLit(null);
  };
  const setSlant = (m: number) => {
    setFence(Array.from({ length: w + 1 }, (_, x) => clamp(m - x + 1, 0, h + 1)));
    setLit(null);
  };
  const setUpright = (c: number) => {
    setFence(Array.from({ length: w + 1 }, (_, x) => (x < c ? h + 1 : 0)));
    setLit(null);
  };
  const most = groups.reduce((a, g) => (g.ways > a ? g.ways : a), BigInt(1));
  return (
    <DemoFrame>
      <Stage<{ x: number }>
        height={(sw) => Math.min(sw * 0.95, 480)}
        label={`A grid ${w} by ${h} cut by a fence that every route crosses once, at one of ${cross.length} places.`}
        drag={{
          start: (px, py) => {
            const { step, left, base } = layout(...size.current);
            const x = clamp(Math.round((px - left) / step), 0, w);
            if (py > base + 40) return null;
            pull(x, Math.round((base - py) / step + 0.5));
            return { x };
          },
          move: (px, py, s) => {
            const { step, left, base } = layout(...size.current);
            s.x = clamp(Math.round((px - left) / step), 0, w);
            pull(s.x, Math.round((base - py) / step + 0.5));
          },
        }}
      >
        {(sw, sh) => {
          size.current = [sw, sh];
          const { step, left, base } = layout(sw, sh);
          const at = (x: number, y: number): [number, number] => [left + x * step, base - y * step];
          const edge: [number, number][] = [];
          fence.forEach((v, x) => {
            const y = v - 0.5;
            edge.push(at(x - 0.5, y), at(x + 0.5, y));
          });
          const first = at(-0.5, -0.5);
          const last = at(w + 0.5, -0.5);
          return (
            <>
              <polygon points={[[first[0], first[1]], ...edge, last].map((p) => p.join()).join(' ')} fill={INK.otherSoft} opacity={0.5} />
              {Array.from({ length: (w + 1) * (h + 1) }, (_, i) => {
                const [x, y] = [i % (w + 1), Math.floor(i / (w + 1))];
                const [a, b] = at(x, y);
                return (
                  <g key={i} stroke={INK.axis} strokeWidth={1.5}>
                    {x < w && <line x1={a} y1={b} x2={a + step} y2={b} />}
                    {y < h && <line x1={a} y1={b} x2={a} y2={b - step} />}
                  </g>
                );
              })}
              {cross.map((c, i) => {
                const [a, b] = [at(...c.from), at(...c.to)];
                const g = groupOf(i);
                const on = lit === null || lit === g;
                return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={tint(g)} strokeWidth={on ? 3 + 15 * Math.sqrt(ratio(c.ways, most)) : 2} strokeLinecap="round" opacity={on ? 1 : 0.3} />;
              })}
              <polyline points={edge.map((p) => p.join()).join(' ')} fill="none" stroke={INK.point} strokeWidth={3} strokeDasharray="9 5" />
              {Array.from({ length: (w + 1) * (h + 1) }, (_, i) => {
                const [x, y] = [i % (w + 1), Math.floor(i / (w + 1))];
                const [a, b] = at(x, y);
                const inside = y < fence[x];
                return (
                  <g key={i}>
                    <circle cx={a} cy={b} r={Math.min(13, step * 0.24)} fill={INK.panel} stroke={inside ? INK.other : INK.main} strokeWidth={1.5} />
                    <Words x={a} y={b + 1} size={step < 50 ? 10 : 11} halo={false}>{full(inside ? binomial(x + y, x) : binomial(w - x + h - y, w - x))}</Words>
                  </g>
                );
              })}
              <Words x={at(0, 0)[0] - 8} y={at(0, 0)[1] + 25} size={11} colour={INK.other} anchor="start">start: ways from here</Words>
              <Words x={at(w, h)[0]} y={at(w, h)[1] - 25} size={11} colour={INK.main} anchor="end">ways on to the end</Words>
              {fence.map((v, x) => {
                const [a, b] = at(x, v - 0.5);
                return (
                  <g key={x} role="slider" tabIndex={0} aria-label={`Fence at column ${x}`} aria-valuemin={0} aria-valuemax={h + 1} aria-valuenow={v} data-keyboard-scope="" className="cursor-ns-resize focus-visible:outline-2 focus-visible:outline-yellow-300" onKeyDown={(e) => {
                    const by = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
                    if (!by) return;
                    e.preventDefault();
                    pull(x, v + by);
                  }}>
                    <rect x={a - 9} y={b - 6} width={18} height={12} rx={4} fill={INK.point} stroke={INK.background} />
                  </g>
                );
              })}
            </>
          );
        }}
      </Stage>
      <div className="px-4 pb-4 text-sm" style={{ background: INK.background, color: INK.text }}>
        <div className="flex h-9 w-full overflow-hidden rounded" role="img" aria-label={`The total ${full(total)} split into ${groups.length} parts`}>
          {groups.map((g, i) => (
            <div key={g.key} className="flex items-center justify-center overflow-hidden text-xs font-semibold" style={{ width: `${100 * ratio(g.ways, total)}%`, background: tint(i), color: INK.background, opacity: lit === null || lit === i ? 1 : 0.3, borderRight: `1px solid ${INK.background}` }}>
              {ratio(g.ways, total) > 0.09 ? full(g.ways) : ''}
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-2 font-mono text-xs sm:text-sm">
          {groups.map((g, i) => (
            <React.Fragment key={g.key}>
              {i > 0 && <span>+</span>}
              <button type="button" aria-pressed={lit === i} onClick={() => setLit(lit === i ? null : i)} className="rounded border px-1.5 py-1" style={{ borderColor: tint(i), color: lit === i ? INK.background : tint(i), background: lit === i ? tint(i) : 'transparent' }}>{g.text}</button>
            </React.Fragment>
          ))}
          <span>= {full(total)}</span>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setSlant(clamp((slanted ?? Math.floor((w + h) / 2)) - 1, 0, w + h - 1))} aria-label="Slanting fence, one step nearer the start">Slant ↙</ActionButton>
          <ActionButton onClick={() => setSlant(clamp((slanted ?? Math.floor((w + h) / 2) - 1) + 1, 0, w + h - 1))} aria-label="Slanting fence, one step nearer the end">Slant ↗</ActionButton>
          <ActionButton onClick={() => setUpright(w)}>Upright, before the last column</ActionButton>
          <ActionButton onClick={() => setUpright(Math.max(1, Math.floor((w + 1) / 2)))}>Upright, in the middle</ActionButton>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Stepper label="Across" value={w} min={2} max={7} onChange={(v) => resize(v, h)} />
          <Stepper label="Up" value={h} min={2} max={6} onChange={(v) => resize(w, v)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={groups.length} label="places to cross, each with its own term" tone="cyan" />
          <DemoStat value={full(total)} label={`routes in all: C(${w + h}, ${w})`} />
        </div>
        <DemoCallout>
          {slanted !== null ? (
            <MathText>{`A slanting fence. After exactly ${slanted === 1 ? 'one step' : `${slanted} steps`} every route stands on one corner of the slant, having gone right j times: ${groups.map((g) => g.sum).join(' + ')} = C(${w + h}, ${w}). This is Vandermonde’s identity.`}</MathText>
          ) : upright === w ? (
            `An upright fence before the last column. Once across, a route can only climb, so every second factor is 1: ${groups.map((g) => full(g.ways)).join(' + ')} = ${full(total)}. In Pascal’s triangle these numbers form the hockey stick: a slanting run, and its sum round the corner.`
          ) : upright !== null ? (
            `An upright fence. The terms are the routes that cross at each height, and they add up to ${full(total)}.`
          ) : (
            `Your own identity. Whatever the shape of the fence, a route that only goes right and up crosses it once, so the ${groups.length} terms count every route exactly once. The sum has to be ${full(total)}.`
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
