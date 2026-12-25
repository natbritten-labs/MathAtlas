'use client';

import React, { useMemo, useRef } from 'react';
import type { FiniteGroup } from '@/lib/group-theory/finite';
import { times } from '@/lib/group-theory/finite';
import { Springs, spectral, type Link } from '@/lib/group-theory/layout';
import { apply, undo, type Mat3 } from '@/lib/group-theory/solids';
import { INK, LETTERS, alpha, label } from './kit';
import { Space, TILTED, type Grip } from './Space';
import { drawBall, drawGround, project, ring, type Spot, type View } from './perspective';

/** The arrows g → gs of a Cayley diagram. A generator that is its own inverse gives one line, not two arrows. */
export function arrowsOf(G: FiniteGroup, gens: readonly number[]): Link[] {
  return gens.flatMap((s, i) => {
    const twoWay = times(G, s, s) === 0;
    return Array.from({ length: G.n }, (_, a): Link => [a, times(G, a, s), i]).filter(([a, b]) => !twoWay || a < b);
  });
}

export interface LinkLook {
  colour?: string;
  width?: number;
  opacity?: number;
}

/**
 * A diagram of dots and arrows in space. It settles by springs, turns when dragged, and a dot can be
 * pulled about. `id` names the diagram: a new one is laid out when it changes.
 */
export function GraphView({
  id, n, links, start, fixed = false, twoWay = [], colour, size, text, look, onTap, chosen, height = 400, label: aria, spin = 0.18, lively = false, over, letters = LETTERS, frame, ground, turnRef, gather,
}: {
  id: string;
  n: number;
  links: readonly Link[];
  start?: Float64Array;
  /** The places are given: no springs. */
  fixed?: boolean;
  /** Which letters are their own inverse, and so need no arrowhead. */
  twoWay?: readonly boolean[];
  colour: (i: number) => string;
  size?: (i: number) => number;
  text?: (i: number) => string | null;
  look?: (link: Link, index: number) => LinkLook | null;
  onTap?: (i: number) => void;
  chosen?: (i: number) => string | null;
  height?: number;
  label: string;
  spin?: number;
  lively?: boolean;
  over?: (ctx: CanvasRenderingContext2D, at: (i: number) => Spot, view: View) => void;
  letters?: readonly string[];
  frame?: (dt: number) => boolean | void;
  ground?: string;
  turnRef?: React.RefObject<Mat3>;
  /** Draw the dots of each block pulled towards one place, by 0 (not at all) to 1 (all the way). The places lie within one unit of the middle. */
  gather?: { block: ArrayLike<number>; places: Float64Array; amount: () => number };
}) {
  const springs = useMemo(() => {
    const s = new Springs(n, links, start ?? spectral(n, links));
    // Most of the settling is done at once, and the rest is there to be seen.
    if (!fixed) s.settle(n > 260 ? 20 : n > 100 ? 45 : 90);
    return s;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const held = useRef(-1);
  const own = useRef<Mat3>(TILTED);
  const orientation = turnRef ?? own;
  const zoom = useRef(0);
  const spots = useRef<Spot[]>([]);
  /** The dots whose words are on show, so that words do not flicker as the diagram turns. */
  const worded = useRef(new Set<number>());
  const radius = useRef(1);

  const dot = (i: number) => (size?.(i) ?? 1) * Math.max(3.4, Math.min(11, 62 / Math.sqrt(n)));
  const hit = (x: number, y: number) => {
    let best = -1;
    let reach = 20;
    spots.current.forEach((p, i) => {
      if (i >= n) return;
      const d = Math.hypot(p.x - x, p.y - y) - 3 * p.z;
      if (d < reach) [best, reach] = [i, d];
    });
    return best;
  };

  return (
    <Space
      label={aria}
      height={height}
      spin={spin}
      turnRef={orientation}
      lively={lively}
      frame={(dt) => {
        const changed = frame?.(dt) ?? false;
        if (fixed || springs.heat <= 0.004) return changed;
        springs.step(held.current);
        return true;
      }}
      draw={(ctx, view) => {
        // Follow the size of the diagram smoothly.
        const r = springs.radius;
        radius.current = zoom.current === 0 || zoom.current !== springs.n ? r : radius.current + (r - radius.current) * 0.15;
        zoom.current = springs.n;
        const k = 1 / radius.current;
        drawGround(ctx, view, ground);
        const at: Spot[] = [];
        const t = gather ? gather.amount() : 0;
        for (let i = 0; i < n; i++) {
          const to = gather ? 3 * gather.block[i] : 0;
          const [x, y, z] = [0, 1, 2].map((d) => springs.pos[3 * i + d] * k * (1 - t) + (gather ? t * 0.85 * gather.places[to + d] : 0));
          at.push(project(view, [x, y, z]));
        }
        spots.current = at;
        const fog = (z: number) => Math.max(0.16, Math.min(1, 0.62 + 0.4 * z));
        const items: { z: number; link: number; dot: number }[] = [];
        links.forEach(([a, b], i) => {
          if (at[a] && at[b]) items.push({ z: (at[a].z + at[b].z) / 2 - 0.02, link: i, dot: -1 });
        });
        for (let i = 0; i < n; i++) items.push({ z: at[i].z, link: -1, dot: i });
        items.sort((p, q) => p.z - q.z);
        for (const it of items) {
          if (it.dot >= 0) {
            const p = at[it.dot];
            const rr = dot(it.dot) * p.s;
            drawBall(ctx, p.x, p.y, rr, colour(it.dot), fog(p.z));
            const c = chosen?.(it.dot);
            if (c) ring(ctx, p.x, p.y, rr + 3.5, c, 2.2);
            continue;
          }
          const l = links[it.link];
          const style = look ? look(l, it.link) : {};
          if (!style) continue;
          const [a, b] = [at[l[0]], at[l[1]]];
          const c = style.colour ?? letters[(l[2] ?? 0) % letters.length];
          const o = (style.opacity ?? 0.85) * fog(it.z);
          const w = (style.width ?? (n > 200 ? 1.1 : 1.9)) * (a.s + b.s) / 2;
          ctx.strokeStyle = alpha(c, o);
          ctx.lineWidth = w;
          ctx.beginPath();
          if (l[0] === l[1]) {
            ctx.arc(a.x, a.y - 12, 9, 0, 2 * Math.PI);
            ctx.stroke();
            continue;
          }
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          const d = Math.hypot(b.x - a.x, b.y - a.y);
          if (twoWay[l[2] ?? 0] || d < 14 || n > 400) continue;
          // The head sits a little past the middle, where neither dot covers it.
          const [ux, uy] = [(b.x - a.x) / d, (b.y - a.y) / d];
          const h = Math.min(8, d * 0.3, 3.4 + 2 * w);
          const [mx, my] = [a.x + ux * (0.56 * d + h / 2), a.y + uy * (0.56 * d + h / 2)];
          ctx.fillStyle = alpha(c, Math.min(1, o * 1.15));
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(mx - ux * h - uy * h * 0.55, my - uy * h + ux * h * 0.55);
          ctx.lineTo(mx - ux * h + uy * h * 0.55, my - uy * h - ux * h * 0.55);
          ctx.closePath();
          ctx.fill();
        }
        if (text) {
          // The nearest words first, and none on top of another.
          const px = n > 14 ? 11 : 13;
          const taken: [number, number, number][] = [];
          const shown = new Set<number>();
          const near = (i: number) => at[i].z + (worded.current.has(i) ? 0.3 : 0);
          for (const { dot: i } of items.filter((it) => it.dot >= 0).sort((a, b) => near(b.dot) - near(a.dot))) {
            const p = at[i];
            const t = text(i);
            if (!t) continue;
            const [up, half] = [p.y - dot(i) * p.s - 9, (t.replace(/[_^{}]/g, '').length * px * 0.55) / 2 + 2];
            // Words stay inside the picture.
            const [x, y] = [Math.max(half + 2, Math.min(view.width - half - 2, p.x)), up < 9 ? p.y + dot(i) * p.s + 10 : up];
            if (taken.some(([a, b, c]) => Math.abs(a - x) < c + half && Math.abs(b - y) < px + 2)) continue;
            taken.push([x, y, half]);
            shown.add(i);
            label(ctx, t, x, y, p.z > -0.35 ? INK.text : INK.muted, 'center', `${px}px ui-sans-serif, system-ui, sans-serif`);
          }
          worded.current = shown;
        }
        over?.(ctx, (i) => at[i], view);
      }}
      onGrab={fixed ? undefined : (x, y, view): Grip | null => {
        const i = hit(x, y);
        if (i < 0) return null;
        return {
          move: (px, py) => {
            held.current = i;
            const p = spots.current[i];
            if (!p) return;
            const w = view.scale * p.s;
            // Back from the screen to the scene, at the depth the dot already has.
            const q = apply(undo(orientation.current), [(px - view.cx) / w, (view.cy - py) / w, p.z]);
            for (let d = 0; d < 3; d++) springs.pos[3 * i + d] = q[d] * radius.current;
            springs.warm(0.5);
          },
          end: () => (held.current = -1),
        };
      }}
      onTap={(x, y) => {
        const i = hit(x, y);
        if (i >= 0) onTap?.(i);
      }}
    />
  );
}
