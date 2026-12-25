'use client';

import React, { useMemo, useRef, useState } from 'react';
import { burnside, patternOrbit, representatives, ringMoves } from '@/lib/group-theory/counting';
import { cycles } from '@/lib/group-theory/perm';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, ToggleButton, alpha, count, ease, mark, several, shade, useStill } from '../shared/kit';
import { Space } from '../shared/Space';
import { drawBall, drawGround, ring } from '../shared/perspective';

export const BEADS = ['#fb7185', '#38bdf8', '#fbbf24', '#e2e8f0'] as const;
const PLACES = ['A', 'B', 'C', 'D'];
const SHOWN = 240;

const spot = (i: number, n: number) => -Math.PI / 2 + (2 * Math.PI * i) / n;
/** A ring of beads, part of the way through a move of it. */
function drawRing(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, r: number, colours: readonly string[], move = 0, t = 0, letters?: readonly string[]) {
  const n = colours.length;
  ctx.strokeStyle = INK.muted;
  ctx.lineWidth = Math.max(0.8, r * 0.16);
  ctx.beginPath();
  ctx.arc(x, y, R, 0, 2 * Math.PI);
  ctx.stroke();
  const axis = spot(move / 2, n);
  colours.forEach((c, i) => {
    let [px, py] = [Math.cos(spot(i, n)), Math.sin(spot(i, n))];
    if (move < n) [px, py] = [Math.cos(spot(i + move * t, n)), Math.sin(spot(i + move * t, n))];
    else {
      // Turned over about a line through the middle, seen from the front.
      const [ax, ay] = [Math.cos(axis), Math.sin(axis)];
      const along = px * ax + py * ay;
      const across = (-px * ay + py * ax) * Math.cos(Math.PI * t);
      [px, py] = [along * ax - across * ay, along * ay + across * ax];
    }
    if (r > 5) drawBall(ctx, x + R * px, y + R * py, r, c);
    else {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x + R * px, y + R * py, r, 0, 2 * Math.PI);
      ctx.fill();
    }
    if (letters) mark(ctx, letters[i], x + R * px, y + R * py, r * 0.95);
  });
}
/** Rows and columns for n square tiles in a box, as large as they go. */
export function tiles(n: number, w: number, h: number): { columns: number; size: number } {
  let best = { columns: 1, size: 0 };
  for (let columns = 1; columns <= n; columns++) {
    const size = Math.min(w / columns, h / Math.ceil(n / columns));
    if (size > best.size) best = { columns, size };
  }
  return best;
}

/** Paint a ring of beads, and count the rings that no turn can tell apart. */
export function NecklaceCounter() {
  const [n, setN] = useState(6);
  const [colours, setColours] = useState(2);
  const [flips, setFlips] = useState(true);
  const [beads, setBeads] = useState<number[]>([0, 1, 1, 0, 1, 1]);
  const [move, setMove] = useState(3);
  const clock = useRef(1);
  const still = useStill();
  const moves = useMemo(() => ringMoves(n, flips), [n, flips]);
  const tally = useMemo(() => burnside(moves, colours), [moves, colours]);
  const all = useMemo(() => representatives(n, colours, moves), [n, colours, moves]);
  const { orbit, stabiliser } = useMemo(() => patternOrbit(beads, moves), [beads, moves]);
  const mine = useMemo(() => {
    const keys = new Set(orbit.map((o) => o.join()));
    return all?.findIndex((r) => keys.has(r.pattern.join())) ?? -1;
  }, [orbit, all]);
  const cyclesOf = useMemo(() => moves.map((p) => {
    const cs = cycles(p, true);
    const colour = new Array<string>(n);
    cs.forEach((c, i) => c.forEach((j) => (colour[j] = shade(i, Math.max(6, cs.length)))));
    return { colour, count: cs.length };
  }), [moves, n]);
  const chosen = Math.min(move, moves.length - 1);
  const stays = stabiliser.includes(chosen);

  const resize = (m: number) => {
    setN(m);
    setBeads((b) => Array.from({ length: m }, (_, i) => b[i % b.length]));
    setMove(1);
    clock.current = 1;
  };
  const recolour = (k: number) => {
    setColours(k);
    setBeads((b) => b.map((c) => c % k));
  };
  const paint = (i: number) => {
    clock.current = 1;
    setBeads((b) => b.map((c, j) => (j === i ? (c + 1) % colours : c)));
  };
  const what = (k: number) => (k === 0 ? 'Leaving it alone' : k < n ? `Turning by ${several(k, 'place')}` : 'Turning it over');
  const first = all?.slice(0, SHOWN) ?? [];

  return (
    <DemoFrame>
      <div className="grid gap-px bg-white/10 md:grid-cols-2">
        <Space
          still
          height={360}
          label={`A ring of ${n} beads: ${beads.map((c) => PLACES[c]).join(' ')}. Press a number key, or tap a bead, to change its colour.`}
          frame={(dt) => {
            if (clock.current >= 1) return false;
            clock.current = still ? 1 : Math.min(1, clock.current + dt / 1.1);
            return true;
          }}
          draw={(ctx, view) => {
            drawGround(ctx, view);
            const R = Math.min(view.width, view.height) * 0.36;
            const r = Math.min(30, R * Math.sin(Math.PI / n) * 0.86);
            const t = ease(clock.current);
            if (chosen >= n) {
              const a = spot(chosen / 2, n);
              ctx.save();
              ctx.strokeStyle = alpha(INK.result, 0.8);
              ctx.setLineDash([5, 5]);
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(view.cx - Math.cos(a) * (R + 40), view.cy - Math.sin(a) * (R + 40));
              ctx.lineTo(view.cx + Math.cos(a) * (R + 40), view.cy + Math.sin(a) * (R + 40));
              ctx.stroke();
              ctx.restore();
            }
            const during = clock.current < 1;
            drawRing(ctx, view.cx, view.cy, R, r, beads.map((c) => BEADS[c]), during ? chosen : 0, during ? t : 0, beads.map((c) => PLACES[c]));
          }}
          onTap={(x, y, { width, height, cx, cy }) => {
            const R = Math.min(width, height) * 0.36;
            const d = beads.map((_, i) => Math.hypot(cx + R * Math.cos(spot(i, n)) - x, cy + R * Math.sin(spot(i, n)) - y));
            const i = d.indexOf(Math.min(...d));
            if (d[i] < Math.max(26, R * Math.sin(Math.PI / n))) paint(i);
          }}
          onKey={(key) => {
            const i = key === '0' ? 9 : Number(key) - 1;
            if (!(i >= 0 && i < n)) return false;
            paint(i);
            return true;
          }}
        />
        <Space
          still
          height={360}
          label={`Every move of the ring, with the number of patterns each leaves unchanged: ${tally.fixed.join(', ')}.`}
          draw={(ctx, { width: w, height: h }) => {
            const { columns, size } = tiles(moves.length, w - 16, h - 16);
            const rows = Math.ceil(moves.length / columns);
            const [x0, y0] = [(w - columns * size) / 2, (h - rows * size) / 2];
            moves.forEach((_, k) => {
              const [x, y] = [x0 + ((k % columns) + 0.5) * size, y0 + (Math.floor(k / columns) + 0.5) * size];
              const same = stabiliser.includes(k);
              ctx.fillStyle = same ? 'rgba(45, 212, 191, 0.16)' : 'rgba(148, 163, 184, 0.06)';
              ctx.strokeStyle = k === chosen ? INK.home : same ? INK.chosen : 'transparent';
              ctx.lineWidth = k === chosen ? 2 : 1.2;
              ctx.beginPath();
              ctx.roundRect(x - size / 2 + 2, y - size / 2 + 2, size - 4, size - 4, 7);
              ctx.fill();
              ctx.stroke();
              const R = size * 0.33;
              drawRing(ctx, x, y, R, Math.max(1.8, Math.min(size * 0.09, R * Math.sin(Math.PI / n) * 0.8)), cyclesOf[k].colour);
              mark(ctx, count(tally.fixed[k]), x, y, Math.max(10, Math.min(17, size * (tally.fixed[k] > 9999 ? 0.13 : 0.18))), INK.home);
            });
          }}
          onTap={(x, y, { width: w, height: h }) => {
            const { columns, size } = tiles(moves.length, w - 16, h - 16);
            const rows = Math.ceil(moves.length / columns);
            const [i, j] = [Math.floor((x - (w - columns * size) / 2) / size), Math.floor((y - (h - rows * size) / 2) / size)];
            const k = j * columns + i;
            if (i < 0 || i >= columns || k < 0 || k >= moves.length) return;
            setMove(k);
            clock.current = 0;
          }}
          onKey={(key) => {
            if (key !== 'ArrowLeft' && key !== 'ArrowRight') return false;
            setMove((chosen + (key === 'ArrowRight' ? 1 : moves.length - 1)) % moves.length);
            clock.current = 0;
            return true;
          }}
        />
      </div>
      {first.length > 0 && (
        <div className="border-t border-white/10">
          <Space
            still
            height={first.length > 90 ? 420 : first.length > 30 ? 300 : 200}
            label={`${first.length < tally.count ? `The first ${first.length}` : `All ${first.length}`} different rings.`}
            draw={(ctx, { width: w, height: h }) => {
              const { columns, size } = tiles(first.length, w - 16, h - 16);
              const rows = Math.ceil(first.length / columns);
              const [x0, y0] = [(w - columns * size) / 2, (h - rows * size) / 2];
              first.forEach(({ pattern }, k) => {
                const [x, y] = [x0 + ((k % columns) + 0.5) * size, y0 + (Math.floor(k / columns) + 0.5) * size];
                if (k === mine) {
                  ctx.fillStyle = 'rgba(45, 212, 191, 0.2)';
                  ctx.beginPath();
                  ctx.arc(x, y, size * 0.49, 0, 2 * Math.PI);
                  ctx.fill();
                  ring(ctx, x, y, size * 0.48, INK.chosen, 2);
                }
                const R = size * 0.34;
                drawRing(ctx, x, y, R, Math.max(1.4, Math.min(size * 0.11, R * Math.sin(Math.PI / n) * 0.86)), pattern.map((c) => BEADS[c]));
              });
            }}
            onTap={(x, y, { width: w, height: h }) => {
              const { columns, size } = tiles(first.length, w - 16, h - 16);
              const rows = Math.ceil(first.length / columns);
              const [i, j] = [Math.floor((x - (w - columns * size) / 2) / size), Math.floor((y - (h - rows * size) / 2) / size)];
              if (i >= 0 && i < columns && first[j * columns + i]) {
                clock.current = 1;
                setBeads(first[j * columns + i].pattern);
              }
            }}
          />
        </div>
      )}
      <DemoControls>
        <LabeledSlider label="Beads" value={n} min={3} max={12} onValueChange={resize} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Colours" options={[2, 3, 4].map((v) => ({ value: v, label: `${v} colours` }))} value={colours} onValueChange={recolour} />
          <ToggleButton pressed={flips} onPressedChange={(v) => {
            setFlips(v);
            setMove(1);
          }}>May be turned over</ToggleButton>
          <ActionButton primary onClick={() => {
            setMove((chosen + 1) % moves.length);
            clock.current = still ? 1 : 0;
          }}>Next move</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(colours ** n)} label="ways to paint the ring" />
          <DemoStat value={`${orbit.length} × ${stabiliser.length}`} label={`looks × moves that change nothing, always ${moves.length}`} />
          <DemoStat value={count(tally.count)} label="different rings" />
        </div>
        <DemoCallout>
          <span className="block">
            {what(chosen)} {stays ? 'leaves your pattern exactly as it was' : 'changes your pattern'}. It leaves unchanged only the patterns with one colour in each of its {several(cyclesOf[chosen].count, 'cycle')}, and there are {colours}<sup>{cyclesOf[chosen].count}</sup> = {count(tally.fixed[chosen])} of those.
          </span>
          The average over all {moves.length} moves is {count(tally.total)} ÷ {moves.length} = <strong>{count(tally.count)}</strong>, the number of different rings.
          {all === null ? ' There are too many patterns here to sort one by one, and the average did not need us to.' : first.length < tally.count ? ` The first ${first.length} are drawn above.` : ' All of them are drawn above, with yours ringed.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
