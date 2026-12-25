'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { eulerWalk, hangTogether, linkDegrees, type Link } from '@/lib/graph-theory/routes';
import { DemoCallout, INK, cssPoint, label, list, several, useCanvas, useSimLoop, useStill } from '../shared/kit';

/** Land: the north bank, the south bank, the island Kneiphof and the larger island Lomse. */
const LAND = ['the north bank', 'the south bank', 'Kneiphof', 'Lomse'];
interface Slot {
  ends: Link;
  a: [number, number];
  b: [number, number];
  name?: string;
}
const down = (x: number, from: number, to: number, ends: Link, name?: string): Slot => ({ ends, name, a: [x, from], b: [x, to] });
const SLOTS: Slot[] = [
  down(-0.52, -0.62, -0.28, [0, 2], 'Shopkeeper'),
  down(-0.2, -0.62, -0.28, [0, 2], 'Blacksmith'),
  down(-0.52, 0.62, 0.28, [1, 2], 'Green'),
  down(-0.2, 0.62, 0.28, [1, 2], 'Giblets'),
  down(0.55, -0.62, -0.28, [0, 3], 'Wooden'),
  down(0.55, 0.62, 0.28, [1, 3], 'High'),
  { ends: [2, 3], a: [-0.04, -0.09], b: [0.24, -0.09], name: 'Honey' },
  { ends: [2, 3], a: [-0.04, 0.13], b: [0.24, 0.13] },
  down(0.85, -0.62, -0.28, [0, 3]),
  down(0.85, 0.62, 0.28, [1, 3]),
  down(-0.86, -0.62, 0.62, [0, 1]),
];
const THEN = [0, 1, 2, 3, 4, 5, 6];
const NOW = [0, 2, 4, 5, 6];
const HOME: [number, number][] = [[0.18, -0.78], [0.18, 0.78], [-0.36, 0.02], [0.68, 0.02]];

export function EulerianPathFinder() {
  const [open, setOpen] = useState<readonly number[]>(THEN);
  const [start, setStart] = useState(2);
  const [walk, setWalk] = useState<readonly number[]>([]);
  const [tool, setTool] = useState<'walk' | 'build'>('walk');
  const [guide, setGuide] = useState<readonly number[]>([]);
  const [cursor, setCursor] = useState(-1);
  const still = useStill();
  const step = useRef(1);
  const box = useRef<HTMLDivElement>(null);
  const [, draw] = useState(0);
  const other = (land: number, s: number) => SLOTS[s].ends[0] === land ? SLOTS[s].ends[1] : SLOTS[s].ends[0];
  const land = walk.reduce((l, s) => other(l, s), start);
  const links = useMemo(() => open.map((s) => SLOTS[s].ends), [open]);
  const degree = linkDegrees(4, links);
  const odd = degree.flatMap((d, v) => (d % 2 ? [v] : []));
  const left = open.filter((s) => !walk.includes(s));
  const canFinish = !!eulerWalk(4, left.map((s) => SLOTS[s].ends), land) && startsAt(left, land);
  const solvable = open.length > 0 && !!eulerWalk(4, links);
  const next = left.filter((s) => SLOTS[s].ends.includes(land));

  const cross = (s: number) => {
    if (walk.includes(s) || !SLOTS[s].ends.includes(land)) return;
    step.current = still ? 1 : 0;
    setWalk([...walk, s]);
  };
  const change = (bridges: readonly number[]) => (setOpen(bridges), setWalk([]), setGuide([]));
  const tap = (s: number) => {
    if (s < 0) return;
    if (tool === 'build') change(open.includes(s) ? open.filter((o) => o !== s) : [...open, s]);
    else if (open.includes(s)) {
      setGuide([]);
      if (walk.length || SLOTS[s].ends.includes(land)) cross(s);
      else {
        // The first bridge may be anywhere: start on its first bank.
        setStart(SLOTS[s].ends[0]);
        step.current = still ? 1 : 0;
        setWalk([s]);
      }
    }
  };
  useSimLoop((dt) => {
    if (step.current < 1) step.current = Math.min(1, step.current + dt * 1.9);
    else if (guide.length) {
      cross(guide[0]);
      setGuide(guide.slice(1));
    } else return;
    draw((t) => t + 1);
  }, !still || guide.length > 0, box);

  const canvas = useCanvas((ctx, w, h) => {
    const X = (x: number) => w / 2 + x * (w / 2);
    const Y = (y: number) => h / 2 + y * (h / 2);
    const water = ctx.createLinearGradient(0, 0, w, h);
    water.addColorStop(0, '#0c4a6e');
    water.addColorStop(1, '#083344');
    ctx.fillStyle = water;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.12)';
    ctx.lineWidth = 1.5;
    for (let k = 0; k < 9; k++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, Y(-0.55 + 0.138 * k) + 4 * Math.sin(x / 38 + k * 1.7));
      ctx.stroke();
    }
    const ground = (fill: () => void, on: boolean) => {
      ctx.beginPath();
      fill();
      ctx.fillStyle = on ? '#3f6212' : '#1f3a1d';
      ctx.strokeStyle = on ? '#bef264' : '#4d7c0f';
      ctx.lineWidth = on ? 3 : 1.5;
      ctx.fill();
      ctx.stroke();
    };
    ground(() => ctx.rect(-5, -5, w + 10, Y(-0.58) + 5), land === 0);
    ground(() => ctx.rect(-5, Y(0.58), w + 10, h), land === 1);
    ground(() => ctx.roundRect(X(-0.66), Y(-0.33), X(-0.02) - X(-0.66), Y(0.33) - Y(-0.33), 26), land === 2);
    ground(() => ctx.roundRect(X(0.2), Y(-0.33), w + 40 - X(0.2), Y(0.33) - Y(-0.33), 26), land === 3);
    SLOTS.forEach((s, k) => {
      const here = open.includes(k);
      if (!here && tool !== 'build') return;
      const used = walk.includes(k);
      const [ax, ay, bx, by] = [X(s.a[0]), Y(s.a[1]), X(s.b[0]), Y(s.b[1])];
      ctx.lineCap = 'butt';
      ctx.setLineDash(here ? [] : [5, 6]);
      ctx.strokeStyle = here ? '#0a0a1a' : 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = here ? 20 : 2;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      if (here) {
        ctx.strokeStyle = used ? '#475569' : next.includes(k) && tool === 'walk' ? INK.pick : '#d6c7a1';
        ctx.lineWidth = 15;
        ctx.stroke();
      }
      ctx.setLineDash([]);
      if (cursor === k) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.min(ax, bx) - 15, Math.min(ay, by) - 15, Math.abs(ax - bx) + 30, Math.abs(ay - by) + 30);
      }
    });
    // The way walked so far, as one line.
    const pts: [number, number][] = [HOME[start]];
    let l = start;
    for (const s of walk) {
      const forward = SLOTS[s].ends[0] === l;
      pts.push(forward ? SLOTS[s].a : SLOTS[s].b, forward ? SLOTS[s].b : SLOTS[s].a);
      l = other(l, s);
    }
    const steps = pts.slice(1).map((p, i) => Math.hypot(X(p[0]) - X(pts[i][0]), Y(p[1]) - Y(pts[i][1])));
    const last = steps.length ? steps[steps.length - 1] + steps[steps.length - 2] : 0;
    let budget = steps.reduce((a, b) => a + b, 0) - (1 - step.current) * last;
    let me: [number, number] = [X(pts[0][0]), Y(pts[0][1])];
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(...me);
    for (let i = 0; i < steps.length && budget > 0; i++) {
      const f = Math.min(1, budget / (steps[i] || 1));
      const [p, q] = [pts[i], pts[i + 1]];
      me = [X(p[0]) + f * (X(q[0]) - X(p[0])), Y(p[1]) + f * (Y(q[1]) - Y(p[1]))];
      ctx.lineTo(...me);
      budget -= steps[i];
    }
    ctx.stroke();
    SLOTS.forEach((s, k) => {
      if (!open.includes(k) || !s.name || w < 560) return;
      const flat = s.a[1] === s.b[1];
      label(ctx, s.name, X(s.a[0]) + (flat ? (X(s.b[0]) - X(s.a[0])) / 2 : 16), Y((s.a[1] + s.b[1]) / 2) + (flat ? 22 : 0), INK.text, flat ? 'center' : 'left');
    });
    LAND.forEach((name, v) => {
      const [x, y] = [[0.55, -0.84], [0.55, 0.86], [-0.34, -0.2], [0.72, -0.18]][v];
      label(ctx, `${name.replace('the n', 'N').replace('the s', 'S')} · ${degree[v]}`, X(x), Y(y), degree[v] % 2 ? INK.pick : '#ffffff', 'center', '600 13px ui-sans-serif, system-ui, sans-serif');
    });
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0a0a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(me[0], me[1], 9, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }, [open, walk, start, tool, cursor, step.current, land]);

  const find = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const [px, py] = cssPoint(e);
    const [w, h] = [e.currentTarget.clientWidth, e.currentTarget.clientHeight];
    let [best, near] = [-1, 26];
    SLOTS.forEach((s, k) => {
      if (tool === 'walk' && !open.includes(k)) return;
      const [ax, ay, bx, by] = [(s.a[0] + 1) * w / 2, (s.a[1] + 1) * h / 2, (s.b[0] + 1) * w / 2, (s.b[1] + 1) * h / 2];
      const t = Math.min(1, Math.max(0, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
      const d = Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay));
      if (d < near) [best, near] = [k, d];
    });
    return best;
  };
  const choice = tool === 'build' ? SLOTS.map((_, k) => k) : walk.length ? next : left;
  const same = (a: readonly number[]) => a.length === open.length && a.every((s) => open.includes(s));
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas
          ref={canvas}
          tabIndex={0}
          data-keyboard-scope
          role="application"
          aria-label={`A river with two islands and ${open.length} bridges. Left and right choose a bridge, Enter ${tool === 'walk' ? 'crosses it' : 'builds or removes it'}.`}
          onClick={(e) => (setCursor(-1), tap(find(e)))}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              if (choice.length) setCursor(choice[(choice.indexOf(cursor) + (e.key === 'ArrowRight' ? 1 : choice.length - (choice.includes(cursor) ? 1 : 0))) % choice.length]);
            } else if ((e.key === 'Enter' || e.key === ' ') && choice.includes(cursor)) tap(cursor);
            else return;
            e.preventDefault();
          }}
          className="block h-[380px] w-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[480px]"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Bridges" value={same(THEN) ? 'then' : same(NOW) ? 'now' : ('own' as string)} onValueChange={(v) => change(v === 'then' ? THEN : NOW)} options={[{ value: 'then', label: 'Königsberg, 1736' }, { value: 'now', label: 'Kaliningrad today' }]} />
          <OptionGroup aria-label="Tool" value={tool} onValueChange={(t) => (setTool(t), setCursor(-1))} options={[{ value: 'walk', label: 'Walk' }, { value: 'build', label: 'Build and demolish' }]} />
          <ActionButton onClick={() => (setWalk([]), setGuide([]))} disabled={!walk.length}>Start again</ActionButton>
          <ActionButton
            onClick={() => {
              const from = odd.length ? odd[0] : degree.findIndex((d) => d > 0);
              const found = eulerWalk(4, links, from);
              if (!found) return;
              setTool('walk');
              setStart(found.places[0]);
              step.current = 1;
              setWalk([]);
              setGuide(found.links.map((k) => open[k]));
            }}
            disabled={!solvable}
          >
            Walk it for me
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${walk.length} of ${open.length}`} label="bridges crossed" />
          <DemoStat value={odd.length} label="pieces of land with an odd number of bridges (amber)" />
          <DemoStat value={solvable ? (odd.length ? 'yes' : 'yes, and home') : 'no'} label="can all be crossed once each" alarming={!solvable} />
        </div>
        <DemoCallout>
          {!open.length
            ? 'There are no bridges left. Build some.'
            : walk.length === open.length
              ? `Every bridge crossed exactly once${land === start ? ', and you are back where you began' : ''}.`
              : walk.length && !next.length
                ? `You are stuck on ${LAND[land]} with ${several(left.length, 'bridge', 'bridges')} not crossed. ${solvable ? 'There is a way, though. Start again.' : 'Every other walk will get stuck as well.'}`
                : walk.length
                  ? `${solvable ? (canFinish ? 'So far so good: the rest can still be done.' : 'You can walk on, but from here you can no longer cross them all.') : 'Keep going if you like. It cannot work out.'}`
                  : solvable
                    ? odd.length ? `It can be done, if you start on ${LAND[odd[0]]} and end on ${LAND[odd[1]]}, or the other way round.` : 'Every piece of land has an even number of bridges, so you can start anywhere and come home.'
                    : hangTogether(4, links)
                      ? `Try it, starting anywhere. Each time you pass through a piece of land you use two of its bridges, one in and one out. An odd number leaves one over, so the walk must begin or end there. ${list(odd.map((v) => LAND[v])).replace(/^t/, 'T')} all have an odd number.`
                      : 'The bridges fall into groups with no way from one to the other.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

/** Whether a walk over these bridges can begin on this land. */
function startsAt(left: readonly number[], land: number) {
  if (!left.length) return true;
  const d = linkDegrees(4, left.map((s) => SLOTS[s].ends));
  return d[land] > 0 && (d.every((v) => v % 2 === 0) || d[land] % 2 === 1);
}
