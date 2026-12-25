'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { crossedFrom, pieces, randomNet } from '@/lib/graph-theory/percolation';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { begun } from '../RandomGraphs/SuddenChange';
import { DemoCallout, INK, Key, Legend, PIECES, chart, percent, polyline, useCanvas, useSimLoop } from '../shared/kit';

const SIZES = [8, 32, 100] as const;
const TINT = [PIECES[1], PIECES[2], PIECES[5]];
const FULL = 400;
/** Muted colours for pieces that don't get across. */
const DULL = ['#334155', '#475569', '#3f4d74', '#4b5a55', '#5b4a6b', '#3b5f6b'];

export function ThroughTheNet() {
  const box = useRef<HTMLDivElement>(null);
  const rand = useRef(makeRandom(6));
  const [n, setN] = useState(80);
  const [seed, setSeed] = useState(4);
  const [p, setP] = useState(0.5);
  const net = useMemo(() => randomNet(n, makeRandom(seed)), [n, seed]);
  const { m, across } = useMemo(() => pieces(net, p), [net, p]);
  const from = useMemo(() => crossedFrom(net), [net]);
  const [trials, setTrials] = useState<number[][]>(() => SIZES.map((s) => Array.from({ length: s > 50 ? 3 : 40 }, () => crossedFrom(randomNet(s, rand.current)))));
  const done = trials.reduce((a, t) => a + t.length, 0);
  useSimLoop(() => {
    const until = performance.now() + 9;
    const add: number[][] = SIZES.map(() => []);
    do {
      const least = SIZES.map((_, i) => trials[i].length + add[i].length).reduce((b, c, i, all) => (c < all[b] ? i : b), 0);
      if (trials[least].length + add[least].length >= FULL) break;
      add[least].push(crossedFrom(randomNet(SIZES[least], rand.current)));
    } while (performance.now() < until);
    setTrials(trials.map((t, i) => [...t, ...add[i]]));
  }, done < FULL * SIZES.length, box);
  const canvas = useCanvas((ctx, w, h) => {
    const s = Math.min((w - 20) / n, (h - 20) / (n - 1));
    const [x0, y0] = [(w - s * n) / 2, (h - s * (n - 1)) / 2];
    const paths = new Map<string, number[]>();
    const put = (colour: string, v: number, across: boolean) => {
      let list = paths.get(colour);
      if (!list) paths.set(colour, (list = []));
      list.push(v, across ? 1 : 0);
    };
    for (let v = 0; v < (n + 1) * n; v++) {
      const r = m.find(v);
      const c = across.has(r) ? INK.node : DULL[(r * 7919) % DULL.length];
      if (net.right[v] < p) put(c, v, true);
      if (net.down[v] < p) put(c, v, false);
    }
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, 0.42 * s);
    for (const [c, list] of paths) {
      ctx.strokeStyle = c;
      ctx.beginPath();
      for (let i = 0; i < list.length; i += 2) {
        const [x, y] = [x0 + s * (list[i] % (n + 1)), y0 + s * Math.floor(list[i] / (n + 1))];
        ctx.moveTo(x, y);
        ctx.lineTo(x + (list[i + 1] ? s : 0), y + (list[i + 1] ? 0 : s));
      }
      ctx.stroke();
    }
    ctx.fillStyle = INK.pick;
    ctx.fillRect(x0 - 7, y0, 3, s * (n - 1));
    ctx.fillRect(x0 + s * n + 4, y0, 3, s * (n - 1));
  }, [net, m, across, p, n]);
  const plotted = useCanvas((ctx, w, h) => {
    const plot = chart(ctx, w, h, { x: [0.2, 0.8], y: [0, 1], xName: 'share of links open', yName: 'share of nets that can be crossed', xTicks: [0.2, 0.35, 0.5, 0.65, 0.8], yTicks: [0, 0.5, 1], fmtX: (v) => percent(v, 0), fmtY: (v) => percent(v, 0) });
    SIZES.forEach((_, i) => {
      const s = [...trials[i]].sort((a, b) => a - b);
      polyline(ctx, Array.from({ length: 241 }, (_, j): [number, number] => [plot.x(0.2 + j / 400), plot.y(begun(s, 0.2 + j / 400))]), TINT[i], 2.4);
    });
    if (p >= 0.2 && p <= 0.8) {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(p), plot.top);
      ctx.lineTo(plot.x(p), plot.top + plot.height);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [trials, p]);
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas ref={canvas} role="img" aria-label={`A net with ${percent(p, 1)} of its links open. It can${across.size ? '' : 'not'} be crossed.`} className="block h-[340px] w-full sm:h-[500px]" style={{ background: INK.background }} />
        <canvas ref={plotted} role="img" aria-label="Share of nets that can be crossed, for three sizes, by the share of open links." className="block h-[210px] w-full border-t border-white/10" style={{ background: INK.background }} />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.node}>connected from side to side</Key>
          {SIZES.map((s, i) => <Key key={s} colour={TINT[i]}>chart: {s} rows</Key>)}
        </Legend>
        <LabeledSlider label="Chance that a link is open" value={p} displayValue={percent(p, 1)} min={0} max={1} step={0.005} onValueChange={setP} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setP(Math.min(1, Math.ceil(from * 200) / 200))}>Open links until it can be crossed</ActionButton>
          <ActionButton onClick={() => setSeed(seed + 1)}>Another net</ActionButton>
          <OptionGroup aria-label="Rows" value={String(n)} onValueChange={(v) => setN(Number(v))} options={['20', '80', '160'].map((v) => ({ value: v, label: `${v} rows` }))} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={across.size ? 'yes' : 'no'} label="can it be crossed?" />
          <DemoStat value={percent(m.largest / ((n + 1) * n), 1)} label="of the points in the largest piece" />
          <DemoStat value={trials[1].length ? percent(begun([...trials[1]].sort((a, b) => a - b), 0.5), 0) : '—'} label={`of ${trials[1].length} nets with ${SIZES[1]} rows can be crossed at 50%`} />
        </div>
        <DemoCallout>
          {p < 0.45
            ? 'Below one half the open links form islands. In an infinite net every piece would be finite.'
            : p <= 0.55
              ? 'Near one half everything hangs in the balance. There are pieces of every size, and the same net may open or close with a few links.'
              : 'Above one half a single piece runs through everything. In an infinite net there would be exactly one infinite piece.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
