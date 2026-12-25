'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { giantShare, Merger, sunflower } from '@/lib/graph-theory/random';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { NetworkView, bytes, makeNet } from '../shared/NetworkView';
import { DemoCallout, INK, Key, Legend, chart, count, percent, polyline, useCanvas, useSimLoop } from '../shared/kit';

const MOST = 4;
/** One colour for the giant, one for the runner-up, and the rest by size. */
const TINTS = [INK.node, INK.pick, '#a78bfa', INK.other, '#64748b', '#334155'];
const tint = (rank: number, size: number) => (rank === 0 && size > 1 ? 0 : rank === 1 && size > 1 ? 1 : size > 12 ? 2 : size > 3 ? 3 : size > 1 ? 4 : 5);

/** Pairs of vertices in the order in which they are joined. */
export function pairs(n: number, seed: number): Uint32Array {
  const rand = makeRandom(seed);
  const out = new Uint32Array(MOST * n);
  for (let k = 0; k < out.length; k += 2) {
    const a = Math.floor(rand() * n);
    let b = Math.floor(rand() * (n - 1));
    if (b >= a) b++;
    [out[k], out[k + 1]] = [a, b];
  }
  return out;
}
export function joinUp(n: number, list: Uint32Array, upTo: number): Merger {
  const m = new Merger(n);
  for (let k = 0; k < upTo; k++) m.join(list[2 * k], list[2 * k + 1]);
  return m;
}

export function TheGiant() {
  const box = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(100000);
  const [seed, setSeed] = useState(1);
  const [c, setC] = useState(1.15);
  const [run, setRun] = useState(false);
  const list = useMemo(() => pairs(n, seed), [n, seed]);
  const edges = Math.round((c * n) / 2);
  const sizes = useMemo(() => joinUp(n, list, edges).sizes(), [n, list, edges]);
  const net = useMemo(() => {
    const out = makeNet(n, [], { size: n > 50000 ? 0.9 : n > 5000 ? 1.6 : 4 });
    for (let i = 0; i < n; i++) [out.x[i], out.y[i]] = sunflower(i, n);
    return out;
  }, [n]);
  // Vertices sit side by side with the others of their piece, the largest piece in the middle.
  useMemo(() => {
    const table = TINTS.map(bytes);
    let v = 0;
    sizes.forEach((s, rank) => {
      const [r, g, b] = table[tint(rank, s)];
      // Pieces of one kind are told apart by a change of shade.
      const f = rank < 2 ? 1 : 0.72 + 0.28 * ((rank * 0.618) % 1);
      for (let i = 0; i < s; i++, v++) {
        net.colour[4 * v] = r * f;
        net.colour[4 * v + 1] = g * f;
        net.colour[4 * v + 2] = b * f;
      }
    });
  }, [sizes, net]);
  const history = useMemo(() => {
    const m = new Merger(n);
    const out: [number, number][] = [[0, 1 / n]];
    const each = Math.round((MOST * n) / 2 / 160);
    for (let k = 0; k < list.length / 2; k++) {
      m.join(list[2 * k], list[2 * k + 1]);
      if ((k + 1) % each === 0) out.push([(2 * (k + 1)) / n, m.largest / n]);
    }
    return out;
  }, [n, list]);
  useSimLoop((dt) => {
    const next = Math.min(MOST, c + 0.22 * dt);
    setC(next);
    if (next >= MOST) setRun(false);
  }, run, box);
  const canvas = useCanvas((ctx, w, h) => {
    const plot = chart(ctx, w, h, { x: [0, MOST], y: [0, 1], xName: 'mean number of links per vertex', yName: 'share in the largest piece', yTicks: [0, 0.5, 1], fmtY: (v) => percent(v, 0) });
    polyline(ctx, Array.from({ length: 201 }, (_, i): [number, number] => [plot.x((MOST * i) / 200), plot.y(giantShare((MOST * i) / 200))]), INK.exact, 1.2);
    polyline(ctx, history.filter(([x]) => x <= c).map(([x, y]): [number, number] => [plot.x(x), plot.y(y)]), INK.node, 3);
    ctx.fillStyle = INK.pick;
    ctx.beginPath();
    ctx.arc(plot.x(c), plot.y(sizes[0] / n), 4.5, 0, 2 * Math.PI);
    ctx.fill();
  }, [history, c, sizes, n]);
  const again = () => {
    setSeed(seed + 1);
    setC(0);
    setRun(true);
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <NetworkView net={net} version={sizes} fitKey={String(n)} label={`${count(n)} vertices sorted by piece. The largest piece has ${count(sizes[0])}.`} className="h-[360px] sm:h-[480px]" />
        <canvas ref={canvas} role="img" aria-label={`The largest piece holds ${percent(sizes[0] / n, 1)} of the vertices.`} className="block h-[200px] w-full border-t border-white/10" style={{ background: INK.background }} />
      </div>
      <DemoControls>
        <Legend>
          <Key dot colour={INK.node}>the largest piece</Key>
          <Key dot colour={INK.pick}>the second</Key>
          <Key dot colour="#a78bfa">others of over 12</Key>
          <Key dot colour={INK.other}>4 to 12</Key>
          <Key dot colour="#64748b">2 or 3</Key>
          <Key dot colour="#334155">alone</Key>
          <Key colour={INK.exact}>predicted</Key>
        </Legend>
        <LabeledSlider label="Mean number of links per vertex" value={c} displayValue={c.toFixed(2)} min={0} max={MOST} step={0.01} onValueChange={(v) => (setC(v), setRun(false))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (!run && c >= MOST ? setC(0) : undefined, setRun(!run))}>{run ? 'Pause' : 'Keep joining pairs'}</ActionButton>
          <ActionButton onClick={again}>Other pairs, from nothing</ActionButton>
          <OptionGroup aria-label="Vertices" value={String(n)} onValueChange={(v) => setN(Number(v))} options={['1000', '10000', '100000'].map((v) => ({ value: v, label: count(Number(v)) }))} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(edges)} label="pairs joined at random" />
          <DemoStat value={count(sizes[0])} label={`in the largest piece, predicted ${percent(giantShare(c), 1)} or ${count(Math.round(giantShare(c) * n))}`} />
          <DemoStat value={count(sizes[1] ?? 0)} label="in the second largest" />
        </div>
        <DemoCallout>
          {c < 0.9
            ? 'There are links everywhere, and yet every piece is tiny. The picture shows the vertices sorted by the piece they belong to. The links are not drawn.'
            : c > 1.05 && sizes[0] < 3 * (sizes[1] ?? 0)
              ? `Just past the critical region. The largest piece has ${count(sizes[0])} vertices and the next ${count(sizes[1])}, so none is clearly ahead yet.`
              : c < 1.05
              ? 'This is the critical region. Each vertex has one link on average, and large pieces come and go as they swallow one another. No size is typical here.'
              : `One piece has run away from all the others: ${count(sizes[0])} vertices against ${count(sizes[1] ?? 0)} in the next. When two pieces meet, a large one is much likelier to be hit, so the largest wins.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
