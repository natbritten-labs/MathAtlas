'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { growDiamond, type Domino } from '@/lib/graph-theory/aztec';
import { boardGraph, countTilings, kasteleyn, maxMatching, randomTiling } from '@/lib/graph-theory/matching';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { DemoCallout, INK, big, count, cssPoint, piece, several, useCanvas, useSimLoop, useStill } from '../shared/kit';

const ORDER = 64;
const start = (n: number) => {
  const rand = makeRandom(9);
  let d: Domino[] = [];
  for (let k = 0; k < n; k++) d = growDiamond(k, d, rand);
  return { n, d, rand };
};

export function DominoBoard() {
  const [mode, setMode] = useState<'board' | 'diamond'>('board');
  const [w, setW] = useState(8);
  const [h, setH] = useState(8);
  const [open, setOpen] = useState<readonly boolean[]>(() => Array.from({ length: 64 }, () => true));
  const [tiles, setTiles] = useState<readonly (readonly [number, number])[]>(() => randomTiling(8, Array(64).fill(true), makeRandom(3)) ?? []);
  const [seed, setSeed] = useState(4);
  const [cursor, setCursor] = useState(-1);
  const still = useStill();
  const grown = useRef<ReturnType<typeof start> | null>(null);
  const [order, setOrder] = useState(0);
  const [running, setRunning] = useState(false);
  const wait = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const ways = useMemo(() => countTilings(w, open), [w, open]);
  const plain = open.every(Boolean);
  const cells = open.filter(Boolean).length;
  const dark = open.filter((o, i) => o && ((i % w) + Math.floor(i / w)) % 2 === 0).length;
  const most = useMemo(() => {
    const { cells: which, graph } = boardGraph(w, open);
    return maxMatching(graph).mate.flatMap((m, v) => (m > v ? [[which[v], which[m]] as const] : []));
  }, [w, open]);

  const lay = (o: readonly boolean[], width: number) => {
    setSeed((s) => s + 1);
    setTiles(randomTiling(width, o, makeRandom(seed)) ?? []);
  };
  const resize = (a: number, b: number) => {
    const o = Array.from({ length: a * b }, () => true);
    setW(a);
    setH(b);
    setOpen(o);
    setCursor(-1);
    lay(o, a);
  };
  const saw = (v: number) => {
    const o = open.map((x, i) => (i === v ? !x : x));
    setOpen(o);
    lay(o, w);
  };
  const corners = () => {
    const o = open.map((_, i) => i !== 0 && i !== w * h - 1);
    setOpen(o);
    lay(o, w);
  };
  useSimLoop((dt) => {
    wait.current += dt;
    if (wait.current < 0.07 || !grown.current) return;
    wait.current = 0;
    const g = grown.current;
    if (g.n >= ORDER) return setRunning(false);
    g.d = growDiamond(g.n, g.d, g.rand);
    g.n++;
    setOrder(g.n);
  }, running && mode === 'diamond', box);
  const grow = (n: number, go: boolean) => {
    grown.current = start(n);
    setOrder(n);
    setRunning(go);
  };

  const grid = (cw: number, ch: number) => {
    const s = Math.min((cw - 20) / w, (ch - 20) / h);
    return { s, x: (cw - s * w) / 2, y: (ch - s * h) / 2 };
  };
  const canvas = useCanvas((ctx, cw, ch) => {
    if (mode === 'diamond') {
      const g = grown.current;
      if (!g) return;
      const s = Math.min(cw - 20, ch - 20) / (2 * g.n || 1);
      for (const { x, y, way } of g.d) {
        ctx.fillStyle = [piece(0), piece(3), piece(1), piece(4)][way];
        const flat = way % 2 === 0;
        const inset = s > 6 ? 1 : s > 3 ? 0.4 : 0;
        ctx.fillRect(cw / 2 + x * s + inset, ch / 2 + y * s + inset, (flat ? 2 : 1) * s - 2 * inset, (flat ? 1 : 2) * s - 2 * inset);
      }
      return;
    }
    const { s, x, y } = grid(cw, ch);
    open.forEach((o, i) => {
      if (!o) return;
      ctx.fillStyle = ((i % w) + Math.floor(i / w)) % 2 ? '#334155' : '#1e293b';
      ctx.fillRect(x + (i % w) * s, y + Math.floor(i / w) * s, s, s);
    });
    const full = ways > BigInt(0);
    for (const [a, b] of full ? tiles : most) {
      const flat = b === a + 1;
      ctx.fillStyle = flat ? piece(0) : piece(2);
      ctx.globalAlpha = full ? 0.92 : 0.6;
      ctx.beginPath();
      ctx.roundRect(x + (a % w) * s + s * 0.07, y + Math.floor(a / w) * s + s * 0.07, (flat ? 2 : 1) * s - s * 0.14, (flat ? 1 : 2) * s - s * 0.14, s * 0.18);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(10, 10, 26, 0.55)';
      for (const v of [a, b]) {
        ctx.beginPath();
        ctx.arc(x + ((v % w) + 0.5) * s, y + (Math.floor(v / w) + 0.5) * s, s * 0.1, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    if (!full) {
      const covered = new Set(most.flat());
      open.forEach((o, i) => {
        if (!o || covered.has(i)) return;
        ctx.strokeStyle = INK.warn;
        ctx.lineWidth = 3;
        ctx.strokeRect(x + (i % w) * s + 4, y + Math.floor(i / w) * s + 4, s - 8, s - 8);
      });
    }
    if (cursor >= 0) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + (cursor % w) * s + 2, y + Math.floor(cursor / w) * s + 2, s - 4, s - 4);
    }
  }, [mode, open, tiles, most, ways, w, h, order, cursor]);
  const bare = cells - 2 * most.length;
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas
          ref={canvas}
          tabIndex={mode === 'board' ? 0 : -1}
          data-keyboard-scope
          role={mode === 'board' ? 'application' : 'img'}
          aria-label={mode === 'board' ? `A board of ${w} by ${h} with ${cells} squares. Arrow keys choose a square, Enter saws it out or puts it back.` : `A random covering of the Aztec diamond of order ${order}.`}
          onClick={(e) => {
            if (mode !== 'board') return;
            const [px, py] = cssPoint(e);
            const { s, x, y } = grid(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
            const [i, j] = [Math.floor((px - x) / s), Math.floor((py - y) / s)];
            setCursor(-1);
            if (i >= 0 && j >= 0 && i < w && j < h) saw(j * w + i);
          }}
          onKeyDown={(e) => {
            if (mode !== 'board') return;
            const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
            const c = Math.max(0, cursor);
            if (d) setCursor(cursor < 0 ? 0 : Math.min(h - 1, Math.max(0, Math.floor(c / w) + d[1])) * w + Math.min(w - 1, Math.max(0, (c % w) + d[0])));
            else if ((e.key === 'Enter' || e.key === ' ') && cursor >= 0) saw(c);
            else return;
            e.preventDefault();
          }}
          className={`block h-[360px] w-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[560px] ${mode === 'board' ? 'cursor-pointer' : ''}`}
          style={{ background: INK.background }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Board" value={mode} onValueChange={(m) => { setMode(m); if (m === 'diamond') grow(still ? ORDER : 4, !still); }} options={[{ value: 'board', label: 'Your own board' }, { value: 'diamond', label: 'The Aztec diamond' }]} />
        {mode === 'board' ? (
          <>
            <div className="flex flex-wrap gap-2">
              <ActionButton primary onClick={() => lay(open, w)} disabled={ways < BigInt(2)}>Another covering</ActionButton>
              <ActionButton onClick={corners}>Take two opposite corners</ActionButton>
              <ActionButton onClick={() => resize(w, h)} disabled={plain}>Whole board</ActionButton>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <LabeledSlider label="Squares across" value={w} min={2} max={8} onValueChange={(v) => resize(v, h)} />
              <LabeledSlider label="Squares down" value={h} min={2} max={8} onValueChange={(v) => resize(w, v)} />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <DemoStat value={big(ways)} label="ways to cover it, counted row by row" />
              <DemoStat value={plain ? big(kasteleyn(w, h)) : '—'} label="Kasteleyn’s determinant, for a whole board" />
              <DemoStat value={`${dark} and ${cells - dark}`} label="dark and light squares" />
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <ActionButton primary onClick={() => (order >= ORDER ? grow(1, true) : setRunning(!running))}>{running ? 'Pause' : order >= ORDER ? 'Grow it again' : 'Keep growing'}</ActionButton>
            </div>
            <LabeledSlider label="Size" value={order} min={1} max={ORDER} onValueChange={(n) => grow(n, false)} />
            <div className="grid grid-cols-3 gap-3">
              <DemoStat value={count(order * (order + 1))} label="dominoes" />
              <DemoStat value={`2^{${(order * (order + 1)) / 2}}`} label="ways to cover it" />
              <DemoStat value="4" label="directions a domino can have drifted" />
            </div>
          </>
        )}
        <DemoCallout>
          {mode === 'diamond'
            ? 'Every covering of this diamond is equally likely to come up, and yet they nearly all look the same: four frozen corners where the dominoes lie in ranks, and a disorderly middle. The border between them approaches a perfect circle as the diamond grows. Colours show which way each domino has drifted.'
            : ways > BigInt(0)
              ? ways === BigInt(1) ? 'There is exactly one way to cover this board.' : `One covering out of ${big(ways)}, picked fairly. Tap squares to saw them out, and see how the number falls.`
              : cells === 0
                ? 'No squares are left.'
                : dark !== cells - dark
                  ? `Every domino covers one dark square and one light. There are ${dark} dark and ${cells - dark} light, so it cannot be done. At best ${several(bare, 'square stays', 'squares stay')} bare, in rose.`
                  : `The colours balance, with ${dark} each, and still it cannot be done. Somewhere a group of squares has too few neighbours. At best ${several(bare, 'square stays', 'squares stay')} bare, in rose.`}
        </DemoCallout>
        {mode === 'diamond' && <DemoNote>The count and the way of growing the diamond are due to Noam Elkies, Greg Kuperberg, Michael Larsen and James Propp (1992). The circle was proved by William Jockusch, James Propp and Peter Shor (1998).</DemoNote>}
      </DemoControls>
    </DemoFrame>
  );
}
