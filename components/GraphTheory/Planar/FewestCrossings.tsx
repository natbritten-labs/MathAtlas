'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { canDrawing, crossDrawing, hillNumber, zarankiewicz } from '@/lib/graph-theory/crossing';
import { crossings } from '@/lib/graph-theory/planarity';
import * as P from '@/lib/graph-theory/presets';
import type { Pt } from '@/lib/graph-theory/graph';
import { GraphBoard, type Pen } from '../shared/GraphBoard';
import { DemoCallout, INK, cssPoint, disc, usePositions, useCanvas, useSimLoop, useStill } from '../shared/kit';

const HIGH = 1.05;

function TinCan({ n, dots }: { n: number; dots: boolean }) {
  const can = useMemo(() => canDrawing(n), [n]);
  const [spin, setSpin] = useState(0.35);
  const [tilt, setTilt] = useState(0.42);
  const [idle, setIdle] = useState(true);
  const still = useStill();
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setSpin((s) => s + 0.25 * dt), idle && !still, box);
  const canvas = useCanvas((ctx, w, h) => {
    const R = Math.min(w * 0.4, h * 0.34);
    const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
    /** From a point of the can, with height −1 to 1, to the screen; the last value tells whether it faces the reader. */
    const see = (x: number, y: number, z: number): [number, number, number] => {
      const [u, v] = [x * Math.cos(spin) - y * Math.sin(spin), x * Math.sin(spin) + y * Math.cos(spin)];
      return [w / 2 + R * u, h / 2 + R * (v * st - z * HIGH * ct), v * ct + z * st];
    };
    const side = (a: number, d: number) => see(Math.cos(a), Math.sin(a), 1 - 2 * d);
    const front = (a: number) => Math.sin(a + spin) > 0;
    const lidSeen = { top: st > 0, bottom: st < 0 };
    const body = ctx.createLinearGradient(w / 2 - R, 0, w / 2 + R, 0);
    body.addColorStop(0, '#0b1a2b');
    body.addColorStop(0.35, '#1c3a4d');
    body.addColorStop(1, '#0a1524');
    const oval = (z: number) => (ctx.beginPath(), ctx.ellipse(w / 2, h / 2 - R * z * HIGH * ct, R, R * Math.abs(st), 0, 0, 2 * Math.PI));
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = body;
    ctx.fillRect(w / 2 - R, h / 2 - R * HIGH * ct, 2 * R, 2 * R * HIGH * ct);
    oval(-1);
    ctx.fill();
    oval(1);
    ctx.fillStyle = '#17303f';
    ctx.fill();
    ctx.globalAlpha = 1;
    const paint = (near: boolean) => {
      for (const e of can.edges) {
        const [a, b] = [can.angle[e.a], can.angle[e.b]];
        ctx.lineWidth = near ? 1.8 : 1;
        if (e.where !== 'side') {
          if (lidSeen[e.where] !== near) continue;
          const z = e.where === 'top' ? 1 : -1;
          const [p, q] = [see(Math.cos(a), Math.sin(a), z), see(Math.cos(b), Math.sin(b), z)];
          ctx.strokeStyle = near ? 'rgba(251, 191, 36, 0.9)' : 'rgba(251, 191, 36, 0.22)';
          ctx.beginPath();
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(q[0], q[1]);
          ctx.stroke();
          continue;
        }
        ctx.strokeStyle = near ? 'rgba(45, 212, 191, 0.9)' : 'rgba(45, 212, 191, 0.2)';
        ctx.beginPath();
        let pen = false;
        const steps = 2 + Math.ceil(Math.abs(e.turn) * 10);
        for (let i = 0; i <= steps; i++) {
          const angle = a + (e.turn * i) / steps;
          const [x, y] = side(angle, i / steps);
          if (front(angle) !== near) {
            // Finish the piece at the rim, so that front and back meet.
            if (pen) ctx.lineTo(x, y);
            pen = false;
          } else if (pen) ctx.lineTo(x, y);
          else {
            ctx.moveTo(x, y);
            pen = true;
          }
        }
        ctx.stroke();
      }
      if (dots) for (const { where, p } of can.meet) {
        const seen = where === 'side' ? front(p[0]) : lidSeen[where];
        if (seen !== near) continue;
        const [x, y] = where === 'side' ? side(p[0], p[1]) : see(p[0], p[1], where === 'top' ? 1 : -1);
        disc(ctx, x, y, near ? 2.6 : 1.4, near ? INK.warn : 'rgba(251, 113, 133, 0.3)');
      }
    };
    paint(false);
    paint(true);
    can.angle.forEach((a, v) => {
      const top = v < can.top;
      const [x, y] = side(a, top ? 0 : 1);
      const seen = front(a) || (top ? lidSeen.top : lidSeen.bottom);
      disc(ctx, x, y, seen ? 6 : 4, seen ? '#e2e8f0' : '#475569');
    });
  }, [can, spin, tilt, dots]);
  const turn = (dx: number, dy: number) => (setIdle(false), setSpin((s) => s - dx), setTilt((t) => Math.min(1.5, Math.max(-1.5, t + dy))));
  const drag = useSinglePointerDrag<{ x: number; y: number }>({
    onStart: (e) => {
      const [x, y] = cssPoint(e);
      return { x, y };
    },
    onMove: (e, s) => {
      const [x, y] = cssPoint(e);
      turn(0.01 * (x - s.x), 0.01 * (y - s.y));
      [s.x, s.y] = [x, y];
    },
  });
  return (
    <div ref={box}>
      <canvas
        ref={canvas}
        {...drag}
        tabIndex={0}
        data-keyboard-scope
        role="application"
        aria-label={`${n} vertices on the rims of a can, each joined to every other. Arrow keys turn the can.`}
        onKeyDown={(e) => {
          const d = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key];
          if (!d) return;
          e.preventDefault();
          turn(d[0], d[1]);
        }}
        className="block h-[360px] w-full cursor-grab outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 active:cursor-grabbing sm:h-[520px]"
        style={{ background: INK.background, touchAction: 'pinch-zoom' }}
      />
    </div>
  );
}

export function FewestCrossings() {
  const [kind, setKind] = useState<'all' | 'hand' | 'wells'>('all');
  const [n, setN] = useState(8);
  const [houses, setHouses] = useState(4);
  const [wells, setWells] = useState(5);
  const [dots, setDots] = useState(true);
  const board = useMemo(() => (kind === 'wells' ? P.bipartite(houses, wells) : P.complete(n)), [kind, houses, wells, n]);
  const { at, set, move, glide } = usePositions(board.at);
  const load = (k: typeof kind, a: number, b: number, m: number) => set(k === 'wells' ? P.bipartite(a, b).at : P.ring(m));
  const drawn = at.length === board.graph.n ? at : board.at;
  const meet = useMemo(() => (kind === 'all' ? [] : crossings(board.graph, drawn)), [kind, board, drawn]);
  const record = kind === 'wells' ? zarankiewicz(houses, wells) : hillNumber(n);
  const now = kind === 'all' ? canDrawing(n).meet.length : meet.length;
  const over = ({ ctx, x, y }: Pen) => {
    if (dots) for (const [i, j] of meet) {
      const [a, b, c, d] = [...board.graph.edges[i], ...board.graph.edges[j]].map((v) => drawn[v]) as [Pt, Pt, Pt, Pt];
      const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
      if (Math.abs(den) < 1e-9) continue;
      const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den;
      disc(ctx, x(a[0] + t * (b[0] - a[0])), y(a[1] + t * (b[1] - a[1])), 2.8, INK.warn);
    }
  };
  return (
    <DemoFrame>
      {kind === 'all' ? (
        <TinCan n={n} dots={dots} />
      ) : (
        <GraphBoard
          graph={board.graph}
          at={drawn}
          onMove={move}
          over={over}
          node={(v) => ({ r: 10, fill: kind === 'wells' && v >= houses ? INK.other : INK.node })}
          edge={() => ({ width: 1.6 })}
          className="h-[360px] sm:h-[520px]"
          label="A graph whose crossings are counted."
        />
      )}
      <DemoControls>
        <OptionGroup
          aria-label="Graph"
          value={kind}
          onValueChange={(k) => (setKind(k), load(k, houses, wells, n))}
          options={[{ value: 'all', label: 'All with all, on a can' }, { value: 'hand', label: 'All with all, by hand' }, { value: 'wells', label: 'Houses and wells' }]}
        />
        {kind === 'wells' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <LabeledSlider label="Houses" value={houses} displayValue={String(houses)} min={2} max={9} step={1} onValueChange={(v) => (setHouses(v), load(kind, v, wells, n))} />
            <LabeledSlider label="Wells" value={wells} displayValue={String(wells)} min={2} max={9} step={1} onValueChange={(v) => (setWells(v), load(kind, houses, v, n))} />
          </div>
        ) : (
          <LabeledSlider label="Vertices" value={n} displayValue={String(n)} min={4} max={kind === 'hand' ? 10 : 16} step={1} onValueChange={(v) => (setN(v), load(kind, houses, wells, v))} />
        )}
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={dots} onPressedChange={setDots}>Mark the crossings</ToggleButton>
          {kind === 'wells' && <ActionButton primary onClick={() => glide(crossDrawing(houses, wells).at)}>Zarankiewicz’s arrangement</ActionButton>}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={now} label={now === 1 ? 'crossing in this drawing' : 'crossings in this drawing'} alarming={now > record} />
          <DemoStat value={record} label={kind === 'wells' ? 'Zarankiewicz’s number' : 'Hill’s number'} />
          <DemoStat value={board.graph.edges.length} label="edges" />
        </div>
        <DemoCallout>
          {kind === 'all'
            ? `Half of the vertices stand round the top of the can and half round the bottom${n % 2 ? ', with one more at the top' : ''}. Edges run straight across the lids and the short way round the side. That makes ${now === 1 ? 'one crossing' : `${now} crossings`}. Drag to turn the can.`
            : now <= record
              ? record === 0 ? 'No crossings at all.' : `You are down to ${record}. ${Math.min(houses, wells) > 8 && kind === 'wells' ? 'No drawing with fewer is known.' : 'For so few vertices it is certain that no drawing has fewer.'}`
              : kind === 'hand'
                ? `Drag the vertices to get rid of crossings. ${n < 8 ? 'Hill’s number can be reached here with straight edges.' : n === 9 ? 'With nine vertices, straight edges can also reach Hill’s number.' : `With straight edges nobody can get below ${n === 8 ? 19 : 62} here. Hill’s number needs curved ones.`}`
                : 'Every house has a path to every well. Drag them to lose crossings, or see the best arrangement known.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
