'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { networkWork } from '@/lib/fast-multiplication/graphs';
import { PAD, SHAPES, drawShape, readPad, trainNetwork, type Network } from '@/lib/fast-multiplication/network';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Bar, Board, Caption, Key, compact, count } from '../shared/Kit';
import { INK } from '../shared/palette';

const NETWORKS = [
  { id: 'yours', label: 'This one', widths: [64, 16, 4] },
  { id: 'digits', label: 'A digit reader', widths: [784, 512, 256, 10] },
  { id: 'wide', label: 'One wide block', widths: [4096, 16384, 4096] },
] as const;
const CUTOFF = 256;

/** Strassen levels usable on an m × n by n × p product before a block side would fall below the cutoff. */
const levels = (m: number, n: number, p: number) => Math.max(0, Math.floor(Math.log2(Math.min(m, n, p) / CUTOFF)));

/** Draw on a pad and a small network, trained here, names the shape with two matrix products. Then scale it up. */
export function NetworkWork() {
  const [net, setNet] = useState<Network | null>(null);
  const [pad, setPad] = useState<number[]>(() => drawShape(3, makeRandom(5)));
  const [cursor, setCursor] = useState(27);
  const [seed, setSeed] = useState(5);
  const brush = useRef<number | null>(null);
  const [id, setId] = useState<(typeof NETWORKS)[number]['id']>('wide');
  const [power, setPower] = useState(10);
  useEffect(() => {
    // Training takes a moment, so let the page paint first.
    const t = setTimeout(() => setNet(trainNetwork(makeRandom(11))), 50);
    return () => clearTimeout(t);
  }, []);
  const read = net && readPad(net, pad);
  const best = read ? read.shares.indexOf(Math.max(...read.shares)) : -1;
  const strongest = read ? Math.max(0.01, ...read.hidden) : 1;
  const inked = pad.reduce((s, v) => s + v, 0);

  const set = (i: number, v: number) => setPad((p) => (p[i] === v ? p : p.map((x, k) => (k === i ? v : x))));
  const under = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const [x, y] = [Math.floor(((e.clientX - box.left) / box.width) * PAD), Math.floor(((e.clientY - box.top) / box.height) * PAD)];
    return x >= 0 && y >= 0 && x < PAD && y < PAD ? y * PAD + x : -1;
  };

  const batch = 2 ** power;
  const chosen = NETWORKS.find((x) => x.id === id)!;
  const layers = networkWork(chosen.widths, batch).map((l, i) => {
    const k = levels(batch, chosen.widths[i], chosen.widths[i + 1]);
    return { ...l, k, strassen: l.products * (7 / 8) ** k };
  });
  const total = layers.reduce((s, l) => s + l.products, 0);
  const left = layers.reduce((s, l) => s + l.strassen, 0);
  const top = Math.max(...layers.map((l) => l.products));

  return (
    <DemoFrame>
      <Board>
        <Caption>Draw on the pad: a line, or a ring. A small network, trained in your browser just now, multiplies your 64 squares by one table of weights and the result by another, and names the shape.</Caption>
        <div className="flex flex-wrap items-center gap-5">
          <svg
            viewBox={`0 0 ${PAD} ${PAD}`}
            width={176}
            height={176}
            role="application"
            aria-label={`Drawing pad, ${PAD} by ${PAD}, ${inked} squares filled. Arrow keys move, space fills or clears. Now at row ${Math.floor(cursor / PAD) + 1}, column ${(cursor % PAD) + 1}, ${pad[cursor] ? 'filled' : 'empty'}.`}
            tabIndex={0}
            className="rounded focus-visible:outline-2 focus-visible:outline-yellow-300"
            style={{ touchAction: 'none', cursor: 'crosshair', background: INK.panel }}
            onPointerDown={(e) => {
              const i = under(e);
              if (i < 0) return;
              e.currentTarget.setPointerCapture?.(e.pointerId);
              brush.current = 1 - pad[i];
              setCursor(i);
              set(i, brush.current);
            }}
            onPointerMove={(e) => {
              const i = brush.current === null ? -1 : under(e);
              if (i >= 0) set(i, brush.current!);
            }}
            onPointerUp={() => (brush.current = null)}
            onPointerCancel={() => (brush.current = null)}
            onKeyDown={(e) => {
              const [x, y] = [cursor % PAD, Math.floor(cursor / PAD)];
              const move: Record<string, number> = { ArrowLeft: x > 0 ? -1 : 0, ArrowRight: x < PAD - 1 ? 1 : 0, ArrowUp: y > 0 ? -PAD : 0, ArrowDown: y < PAD - 1 ? PAD : 0 };
              if (e.key in move) setCursor(cursor + move[e.key]);
              else if (e.key === ' ' || e.key === 'Enter') set(cursor, 1 - pad[cursor]);
              else return;
              e.preventDefault();
            }}
          >
            {pad.map((v, i) => (
              <rect key={i} x={(i % PAD) + 0.05} y={Math.floor(i / PAD) + 0.05} width={0.9} height={0.9} rx={0.1} fill={v ? INK.a : INK.background} stroke={i === cursor ? INK.picked : 'none'} strokeWidth={0.07} />
            ))}
          </svg>
          <div className="min-w-[210px] flex-1 space-y-2">
            <p className="text-xs" style={{ color: INK.dim }}>Sixteen sums from the first product, negative ones set to zero</p>
            <div className="flex h-10 items-end gap-0.5" role="img" aria-label="The sixteen middle values">
              {Array.from({ length: 16 }, (_, h) => (
                <span key={h} className="flex-1 rounded-t-sm" style={{ height: `${4 + (96 * (read?.hidden[h] ?? 0)) / strongest}%`, background: INK.b }} />
              ))}
            </div>
            <p className="text-xs" style={{ color: INK.dim }}>Four scores from the second product, as shares</p>
            {SHAPES.map((s, i) => (
              <Bar key={s} share={read?.shares[i] ?? 0} colour={i === best ? INK.c : INK.add} label={s} value={read ? `${(100 * read.shares[i]).toFixed(0)}%` : '…'} />
            ))}
          </div>
        </div>
        <Key items={[[INK.a, 'your drawing'], [INK.b, 'middle layer'], [INK.c, 'the network’s answer']]} />
        <Caption>
          Now {count(batch)} {batch === 1 ? 'input' : 'inputs'} at once, through {id === 'yours' ? 'this network' : 'a bigger network'}: each layer is one matrix product. Grey is the ordinary count, violet what is left with Strassen’s method, recursing until blocks reach {CUTOFF}.
        </Caption>
        <div className="space-y-2">
          {layers.map((l) => (
            <div key={l.layer} className="space-y-1">
              <Bar share={l.products / top} colour={INK.add} label={<span className="font-mono">{l.layer}</span>} value={count(l.products)} />
              <Bar share={l.strassen / top} colour={INK.product} label={l.k ? `${l.k} Strassen ${l.k === 1 ? 'level' : 'levels'}` : 'too small for Strassen'} value={count(Math.round(l.strassen))} />
            </div>
          ))}
        </div>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setPad(drawShape((seed + 1) % 4, makeRandom(seed + 1))); setSeed(seed + 1); }}>Draw one for me</ActionButton>
          <ActionButton onClick={() => setPad(new Array<number>(PAD * PAD).fill(0))} disabled={!inked}>Clear the pad</ActionButton>
        </div>
        <OptionGroup aria-label="Network to scale up" value={id} onValueChange={setId} options={NETWORKS.map((x) => ({ value: x.id, label: x.label }))} />
        <LabeledSlider label="Inputs at once" value={power} min={0} max={14} onValueChange={setPower} displayValue={count(batch)} aria-label="Inputs at once, as a power of two" />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={compact(total)} label="multiplications, ordinary" />
          <DemoStat value={compact(Math.round(left))} label="with Strassen, at best" tone="violet" />
          <DemoStat value={`${((1 - left / total) * 100).toFixed(0)}%`} label="saved" />
        </div>
        <DemoCallout>
          {!read
            ? 'Training the small network…'
            : inked === 0
              ? 'The pad is empty, so the network is guessing from nothing. Draw something.'
              : `It says “${SHAPES[best]}”${read.shares[best] < 0.6 ? ', without much confidence' : ''}, after 64 × 16 + 16 × 4 = 1,088 multiplications.`}{' '}
          {left === total
            ? 'At the size chosen above, every product is too small for Strassen to help: take more inputs at once, or wider layers.'
            : `At the size chosen above, Strassen could save at best ${((1 - left / total) * 100).toFixed(0)}% of the multiplications, before counting its extra additions and memory traffic. Each level saves only one eighth.`}
        </DemoCallout>
        <DemoNote>
          Networks that read text and images do the same with tables of weights thousands wide, so nearly all their work is matrix multiplication. The chips that run them multiply small blocks the ordinary way in hardware. The small network here only ever saw
          lines and rings, so it will call anything else one of the four.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
