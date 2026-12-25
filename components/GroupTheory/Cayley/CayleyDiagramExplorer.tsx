'use client';

import React, { useMemo, useRef, useState } from 'react';
import { INFINITE, ball, type Ball } from '@/lib/group-theory/growing';
import type { Mat3 } from '@/lib/group-theory/solids';
import { UPRIGHT, combine, turn } from '@/lib/group-theory/solids';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, alpha, blend, count, label, line, several, useCanvas } from '../shared/kit';
import { Space, TILTED } from '../shared/Space';
import { drawBall, drawGround, project, ring, type Spot } from '../shared/perspective';

const REACH: Record<string, number> = { free: 7, grid: 14, heisenberg: 9, modular: 15, doubling: 9, t73: 14, surface: 3 };
const made = new Map<string, Ball>();
const ballOf = (id: string) => {
  const G = INFINITE.find((g) => g.id === id)!;
  if (!made.has(id)) made.set(id, ball(G, REACH[id], 6000));
  return made.get(id)!;
};
const COLOURS: Record<string, string> = { free: '#fb7185', grid: '#38bdf8', heisenberg: '#2dd4bf', modular: '#a3e635', doubling: '#fbbf24', t73: '#e879f9', surface: '#f8fafc' };
const PAIRS = [INK.a, INK.b, '#f472b6', '#a3e635'];
const FACE: Mat3 = combine(UPRIGHT, turn([1, 0, 0], -0.35));
/** How many elements lie within each distance. */
export const within = (b: Ball) => b.spheres.reduce<number[]>((s, v) => [...s, (s.at(-1) ?? 0) + v], []);

/** Infinite groups, growing outwards one step at a time. */
export function CayleyDiagramExplorer() {
  const [id, setId] = useState('free');
  const [radius, setRadius] = useState(5);
  const [picked, setPicked] = useState<number | null>(null);
  const G = INFINITE.find((g) => g.id === id)!;
  const B = ballOf(id);
  const n = useMemo(() => B.distance.filter((d) => d <= radius).length, [B, radius]);
  const grown = useRef(radius);
  const size = useRef(0);
  const turnRef = useRef<Mat3>(TILTED);
  const spots = useRef<Spot[]>([]);
  const [playing, setPlaying] = useState(false);
  const wait = useRef(0);
  const places = B.places!;
  const reach = useMemo(() => {
    const out: number[] = [];
    places.forEach((p, i) => (out[B.distance[i]] = Math.max(out[B.distance[i]] ?? 0.4, out[B.distance[i] - 1] ?? 0, Math.hypot(...p))));
    return out;
  }, [B, places]);
  const letterColour = (s: number) => PAIRS[Math.floor(s / 2) % PAIRS.length];
  const word = useMemo(() => {
    const out: number[] = [];
    if (picked !== null) for (let i = picked; i > 0; i = B.parent[i]) out.push(B.letter[i]);
    return out.reverse();
  }, [B, picked]);
  const show = picked !== null && picked < n ? picked : null;
  const path = useMemo(() => {
    const on = new Set<number>();
    if (show !== null) for (let i = show; i >= 0; i = B.parent[i]) on.add(i);
    return on;
  }, [B, show]);

  const curves = useMemo(() => INFINITE.map((g) => ({ id: g.id, name: g.name, total: within(ballOf(g.id)) })), []);
  const chart = useCanvas((ctx, w, h) => {
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, w, h);
    const [x0, x1, y0, y1] = [44, w - 14, 30, h - 26];
    const X = (r: number) => x0 + ((x1 - x0) * r) / 15;
    const Y = (v: number) => y1 - ((y1 - y0) * Math.log10(v)) / 4;
    label(ctx, 'elements within that many steps', 10, 14, INK.dim, 'left', '12px ui-sans-serif, system-ui, sans-serif');
    for (let e = 0; e <= 4; e++) {
      line(ctx, x0, Y(10 ** e), x1, Y(10 ** e), INK.grid);
      label(ctx, count(10 ** e), x0 - 6, Y(10 ** e), INK.dim, 'right', '11px ui-sans-serif, system-ui, sans-serif');
    }
    for (let r = 0; r <= 15; r += 5) label(ctx, String(r), X(r), h - 12, INK.dim, 'center', '11px ui-sans-serif, system-ui, sans-serif');
    for (const c of [...curves].sort((a, b) => Number(a.id === id) - Number(b.id === id))) {
      const mine = c.id === id;
      ctx.beginPath();
      c.total.forEach((v, r) => (r ? ctx.lineTo(X(r), Y(v)) : ctx.moveTo(X(r), Y(v))));
      ctx.strokeStyle = alpha(COLOURS[c.id], mine ? 1 : 0.38);
      ctx.lineWidth = mine ? 3 : 1.5;
      ctx.stroke();
      if (mine) {
        ctx.fillStyle = INK.home;
        ctx.beginPath();
        ctx.arc(X(radius), Y(c.total[radius]), 5, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }, [curves, id, radius]);

  const choose = (next: string) => {
    setId(next);
    setPicked(null);
    setPlaying(false);
    size.current = 0;
    const disc = INFINITE.find((g) => g.id === next)!.disc;
    turnRef.current = disc ? FACE : TILTED;
    const r = Math.min(REACH[next], { free: 5, grid: 6, heisenberg: 5, modular: 9, doubling: 5, t73: 9, surface: 2 }[next] ?? 5);
    setRadius(r);
    grown.current = Math.max(0, r - 1);
  };
  const total = within(B);
  const ratio = radius >= 2 ? B.spheres[radius] / B.spheres[radius - 1] : null;

  return (
    <DemoFrame>
      <Space
        height={470}
        scale={G.disc ? 0.415 : 0.42}
        spin={G.disc ? 0 : 0.15}
        turnRef={turnRef}
        label={`${G.name}: the ${count(n)} elements within ${radius} steps of the identity, joined by arrows.`}
        frame={(dt) => {
          if (playing) {
            wait.current += dt;
            if (wait.current > 0.7) {
              wait.current = 0;
              if (radius < REACH[id]) setRadius(radius + 1);
              else setPlaying(false);
            }
          }
          const goal = reach[radius] * 1.04;
          const near = G.disc ? 1 : goal;
          const moving = Math.abs(size.current - near) > 0.004 || Math.abs(grown.current - radius) > 0.004;
          if (!moving) return playing;
          size.current = size.current === 0 ? near : size.current + (near - size.current) * Math.min(1, 6 * dt);
          grown.current += (radius - grown.current) * Math.min(1, 6 * dt);
          return true;
        }}
        draw={(ctx, view) => {
          drawGround(ctx, view, COLOURS[id], 0.1);
          const k = 1 / (size.current || (G.disc ? 1 : reach[radius] * 1.04));
          if (G.disc) {
            const rim: Spot[] = Array.from({ length: 72 }, (_, i) => project(view, [Math.cos((i / 36) * Math.PI), Math.sin((i / 36) * Math.PI), 0]));
            ctx.beginPath();
            rim.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
            ctx.closePath();
            ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
            ctx.fill();
            ctx.strokeStyle = INK.axis;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          const at: Spot[] = [];
          for (let i = 0; i < n; i++) at.push(project(view, [places[i][0] * k, places[i][1] * k, places[i][2] * k]));
          spots.current = at;
          // The outermost layer slides out from the vertex it was found from.
          const out = Math.max(0, Math.min(1, 1 - (radius - grown.current)));
          for (let i = 1; i < n; i++) if (B.distance[i] === radius && out < 1) {
            const p = at[B.parent[i]];
            at[i] = { ...at[i], x: p.x + (at[i].x - p.x) * out, y: p.y + (at[i].y - p.y) * out };
          }
          const fog = (z: number) => (G.disc ? 0.9 : Math.max(0.15, Math.min(1, 0.6 + 0.45 * z)));
          for (const [a, b, s] of B.edges) {
            if (a >= n || b >= n) continue;
            const on = path.has(a) && path.has(b) && (B.parent[a] === b || B.parent[b] === a);
            const fresh = B.distance[a] === radius && B.distance[b] === radius ? out : 1;
            ctx.strokeStyle = on ? INK.home : alpha(letterColour(s), 0.8 * fresh * fog((at[a].z + at[b].z) / 2));
            const depth = G.disc ? Math.max(0.5, 2.4 - 0.16 * Math.min(B.distance[a], B.distance[b])) : 1.6;
            ctx.lineWidth = on ? 4 : Math.max(0.6, n > 1500 ? 0.9 : depth);
            ctx.beginPath();
            ctx.moveTo(at[a].x, at[a].y);
            ctx.lineTo(at[b].x, at[b].y);
            ctx.stroke();
          }
          const base = Math.max(1.5, Math.min(7, 70 / Math.sqrt(n)));
          const order = n < 900 && !G.disc ? at.map((_, i) => i).sort((i, j) => at[i].z - at[j].z) : null;
          for (let q = 0; q < n; q++) {
            const i = order ? order[q] : q;
            const p = at[i];
            const colour = i === 0 ? INK.home : path.has(i) ? '#fde68a' : blend(COLOURS[id], '#334155', 0.75 * (B.distance[i] / REACH[id]));
            const r = (i === 0 ? base * 1.5 + 1.5 : base * (G.disc ? Math.max(0.35, 1 - Math.hypot(...places[i]) ** 6) : 1)) * p.s;
            if (r > 2.2) drawBall(ctx, p.x, p.y, r, colour, fog(p.z));
            else {
              ctx.fillStyle = alpha(colour, fog(p.z));
              ctx.fillRect(p.x - r, p.y - r, 2 * r, 2 * r);
            }
          }
          if (show !== null) ring(ctx, at[show].x, at[show].y, base + 5, INK.home, 2.2);
        }}
        onTap={(x, y) => {
          let best = -1;
          let d = 18;
          spots.current.forEach((p, i) => {
            const q = Math.hypot(p.x - x, p.y - y);
            if (q < d) [best, d] = [i, q];
          });
          setPicked(best > 0 ? best : null);
        }}
      />
      <canvas ref={chart} role="img" aria-label={`Growth: ${total.slice(0, radius + 1).join(', ')} elements within 0 to ${radius} steps.`} className="block w-full border-t border-white/10" style={{ height: 170 }} />
      <DemoControls>
        <OptionGroup aria-label="Infinite group" options={INFINITE.map((g) => ({ value: g.id, label: g.name }))} value={id} onValueChange={choose} />
        <LabeledSlider label="Steps from the identity" value={radius} min={0} max={REACH[id]} onValueChange={(v) => {
          setPlaying(false);
          setRadius(v);
        }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => {
            if (!playing && radius >= REACH[id]) setRadius(0);
            wait.current = 0;
            setPlaying(!playing);
          }}>{playing ? 'Pause' : 'Grow'}</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(total[radius])} label={`within ${several(radius, 'step')}`} />
          <DemoStat value={count(B.spheres[radius])} label="in the outermost layer" />
          <DemoStat value={ratio === null ? '–' : `× ${ratio.toFixed(2)}`} label="compared with the layer before" />
        </div>
        <DemoCallout>
          {show !== null ? (
            <>
              A shortest way to that element is{' '}
              <strong className="font-mono text-base">{word.map((s, i) => <span key={i}>{G.letters[G.inverse[s] < s ? G.inverse[s] : s]}{G.inverse[s] < s && <sup>−1</sup>} </span>)}</strong>, {several(word.length, 'step')} long.
            </>
          ) : (
            <MathText>{G.about}</MathText>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
