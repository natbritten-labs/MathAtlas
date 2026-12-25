'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { STRASSEN, type Scheme } from '@/lib/fast-multiplication/scheme';
import { ORDINARY, STRASSEN_METHOD, WINOGRAD_METHOD, countWork } from '@/lib/fast-multiplication/run';
import { Axes, Board, Caption, Key, PixelSvg, count, linear, pathThrough, superscript, useInView, useWidth, whole } from '../shared/Kit';
import { INK } from '../shared/palette';
import type { MatrixMethod, Timing } from '../shared/timing';
import { useTimer } from '../shared/useTimer';

const METHODS: { id: MatrixMethod; name: string; colour: string }[] = [
  { id: 'ordinary', name: 'Ordinary', colour: INK.wrong },
  { id: 'strassen', name: 'Strassen', colour: INK.product },
  { id: 'winograd', name: 'Winograd’s variant', colour: INK.a },
];

/** Rows of the k-th Kronecker power of a scheme's coefficient table: which entries each of the 7^k products uses. */
function kronecker(rows: number[][], k: number): Int8Array[] {
  let out: Int8Array[] = [Int8Array.of(1)];
  for (let t = 0; t < k; t++) {
    const next: Int8Array[] = [];
    for (const r of rows)
      for (const o of out) {
        const row = new Int8Array(r.length * o.length);
        r.forEach((x, i) => o.forEach((y, j) => (row[i * o.length + j] = x * y)));
        next.push(row);
      }
    out = next;
  }
  return out;
}

/** The recursion drawn: each column is one of the 7^k products, each row one entry of A in block order. */
function Carpet({ scheme, depth, side }: { scheme: Scheme; depth: number; side: 'u' | 'v' | 'w' }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [wrap, width] = useWidth<HTMLDivElement>();
  const rows = useMemo(() => kronecker(scheme[side], depth), [scheme, side, depth]);
  const height = 150;
  useEffect(() => {
    const el = canvas.current;
    if (!el || !width) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    el.width = Math.round(width * ratio);
    el.height = Math.round(height * ratio);
    const g = el.getContext('2d');
    if (!g) return;
    g.fillStyle = INK.background;
    g.fillRect(0, 0, el.width, el.height);
    const [cols, entries] = [rows.length, rows[0].length];
    const [cw, ch] = [el.width / cols, el.height / entries];
    rows.forEach((r, x) =>
      r.forEach((v, y) => {
        if (!v) return;
        g.fillStyle = v > 0 ? INK.a : INK.wrong;
        g.fillRect(Math.floor(x * cw), Math.floor(y * ch), Math.max(1, Math.ceil(cw)), Math.max(1, Math.ceil(ch)));
      }),
    );
  }, [rows, width]);
  return (
    <div ref={wrap}>
      <canvas ref={canvas} role="img" aria-label={`Which entries each of the ${rows.length} products uses, after ${depth} levels`} style={{ width: '100%', height, display: 'block' }} />
    </div>
  );
}

type Results = Partial<Record<MatrixMethod, Record<number, Timing>>>;

/** The ordinary method against Strassen's, by count and by real time on this device. */
export function AlgorithmRace() {
  const { time, where } = useTimer();
  const [depth, setDepth] = useState(3);
  const [side, setSide] = useState<'u' | 'v' | 'w'>('u');
  const [stop, setStop] = useState(32);
  const [top, setTop] = useState(9);
  const [results, setResults] = useState<Results>({});
  const [busy, setBusy] = useState(false);
  const halt = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box);
  const started = useRef(false);

  const run = async (upTo = top) => {
    setBusy(true);
    halt.current = false;
    setResults({});
    for (let k = 6; k <= upTo && !halt.current; k++)
      for (const m of METHODS) {
        if (halt.current) break;
        const t = await time({ kind: 'matrices', method: m.id, n: 2 ** k, stop, seed: k, budget: upTo <= 8 ? 40 : 150 });
        setResults((r) => ({ ...r, [m.id]: { ...r[m.id], [k]: t } }));
      }
    setBusy(false);
  };
  useEffect(() => {
    if (seen && !started.current) {
      started.current = true;
      void run(8);
    }
    // the first sighting starts a short race
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen]);
  useEffect(() => () => void (halt.current = true), []);

  const n = 2 ** top;
  const work = (m: typeof ORDINARY, upTo: number) => countWork(m.side, m.products, m.additions, n, m.scheme ? upTo : n);
  const plain = work(ORDINARY, n);
  const strassen = work(STRASSEN_METHOD, stop);
  const winograd = work(WINOGRAD_METHOD, stop);
  const ks = Object.keys(results.ordinary ?? {}).map(Number);
  const last = ks.length ? Math.max(...ks) : 0;
  const ms = (m: MatrixMethod) => results[m]?.[last]?.ms;
  const speedup = last && ms('ordinary') && ms('strassen') ? ms('ordinary')! / ms('strassen')! : null;

  return (
    <DemoFrame>
      <div ref={box} />
      <Board>
        <Caption>
          The recursion drawn. Each column is one of the {whole(7 ** depth)} products after {depth} level{depth === 1 ? '' : 's'}; each row is one entry of {side === 'u' ? 'A' : side === 'v' ? 'B' : 'C'}, in block order. Blue means the entry is added in, rose that it is taken away.
        </Caption>
        <Carpet scheme={STRASSEN} depth={depth} side={side} />
        <Caption>Time for one product of two n × n matrices, measured on this device. Strassen’s methods switch to the ordinary one for blocks of {stop} × {stop} or smaller.</Caption>
        <PixelSvg height={(w) => Math.min(300, Math.max(210, w * 0.5))} label="Measured time against matrix size for three methods">
          {(w, h) => {
            const b = { left: 52, right: w - 12, top: 26, bottom: h - 34 };
            const x = linear(6, 10, b.left, b.right);
            const y = linear(-1, 4, b.bottom, b.top);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[6, 7, 8, 9, 10]} yTicks={[-1, 0, 1, 2, 3, 4]} formatX={(k) => String(2 ** k)} formatY={(v) => (v === 0 ? '1 ms' : `10${superscript(v)}`)} xLabel="n" yLabel="milliseconds" />
                {METHODS.map((m) => {
                  const pts = Object.entries(results[m.id] ?? {}).map(([k, t]) => [x(+k), y(Math.log10(Math.max(0.1, t.ms)))] as const);
                  return (
                    <g key={m.id}>
                      <path d={pathThrough(pts)} fill="none" stroke={m.colour} strokeWidth={2} />
                      {pts.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={3} fill={m.colour} />)}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={METHODS.map((m) => [m.colour, m.name] as const)} />
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Levels drawn" value={depth} min={1} max={3} onValueChange={setDepth} />
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Rows show the entries of</p>
            <OptionGroup aria-label="Rows show the entries of" value={side} onValueChange={setSide} options={[{ value: 'u', label: 'A' }, { value: 'v', label: 'B' }, { value: 'w', label: 'C' }]} />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Switch to the ordinary method at" value={Math.log2(stop)} min={1} max={7} displayValue={`${stop} × ${stop}`} aria-label="Block size where Strassen switches to the ordinary method, as a power of two" onValueChange={(v) => setStop(2 ** v)} disabled={busy} />
          <LabeledSlider label="Largest n" value={top} min={7} max={10} displayValue={whole(n)} aria-label="Largest matrix size, as a power of two" onValueChange={setTop} disabled={busy} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => void run()} disabled={busy}>{busy ? 'Racing…' : 'Race'}</ActionButton>
          {busy && <ActionButton onClick={() => (halt.current = true)}>Stop</ActionButton>}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(plain.mul + plain.add)} label={`operations, ordinary, n = ${whole(n)}`} />
          <DemoStat value={count(strassen.mul + strassen.add)} label="operations, Strassen" tone="violet" />
          <DemoStat value={count(winograd.mul + winograd.add)} label="operations, Winograd" tone="cyan" />
        </div>
        <DemoCallout>
          {speedup === null
            ? busy ? 'Timing… each point is the best of several runs.' : 'Press Race to time the three methods.'
            : speedup > 1
              ? `At n = ${whole(2 ** last)}, Strassen took ${ms('strassen')!.toFixed(1)} ms against ${ms('ordinary')!.toFixed(1)} ms: ${speedup.toFixed(2)} times faster here. By count it does ${(100 * (1 - (strassen.mul + strassen.add) / (plain.mul + plain.add))).toFixed(0)}% fewer operations at n = ${whole(n)}.`
              : `At n = ${whole(2 ** last)} the ordinary method was still faster here (${ms('ordinary')!.toFixed(1)} ms against ${ms('strassen')!.toFixed(1)} ms). Strassen’s extra additions and memory traffic cost more than the products it saves at this size; try larger n or a larger switching size.`}
        </DemoCallout>
        <DemoNote>
          {where === 'worker' ? 'Timing runs in a background worker.' : 'Background workers are unavailable here, so timing runs on the page and it may pause.'} Both methods are plain JavaScript on 64-bit numbers, written the same way; real libraries are
          faster for both and use the ordinary method with careful blocking, as the lesson on practice explains. Operation counts are exact, from the recursion.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
