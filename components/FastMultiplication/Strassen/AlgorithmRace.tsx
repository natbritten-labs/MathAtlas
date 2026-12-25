'use client';

import Link from 'next/link';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { STRASSEN, type Scheme } from '@/lib/fast-multiplication/scheme';
import { ORDINARY, STRASSEN_METHOD, WINOGRAD_METHOD, countWork } from '@/lib/fast-multiplication/run';
import { Axes, Board, Caption, Key, PixelSvg, compact, linear, pathThrough, superscript, useFirstSight, useWidth, whole } from '../shared/Kit';
import { INK } from '../shared/palette';
import { duration, patience, tooClose, type MatrixMethod, type Timing } from '../shared/timing';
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
  const { time, cancel, where } = useTimer();
  const [depth, setDepth] = useState(3);
  const [side, setSide] = useState<'u' | 'v' | 'w'>('u');
  const [stop, setStop] = useState(32);
  const [top, setTop] = useState(9);
  const [results, setResults] = useState<Results>({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const turn = useRef(0);
  const box = useRef<HTMLDivElement>(null);

  const run = async (upTo = top) => {
    const mine = ++turn.current;
    cancel();
    setBusy(true);
    setNote('');
    setResults({});
    let slowest = 0;
    for (let k = 6; k <= upTo; k++) {
      // Doubling n makes each product up to eight times the work, and more once it outgrows the cache.
      if (8 * slowest > patience(where)) {
        setNote(`Stopped before n = ${whole(2 ** k)}: on this device one product that size would take about ${duration(8 * slowest)}.`);
        break;
      }
      slowest = 0;
      for (const m of METHODS) {
        const t = await time({ kind: 'matrices', method: m.id, n: 2 ** k, stop, seed: k, budget: upTo <= 8 ? 40 : 150 });
        if (turn.current !== mine) return;
        if (!t) continue;
        slowest = Math.max(slowest, t.ms);
        setResults((r) => ({ ...r, [m.id]: { ...r[m.id], [k]: t } }));
      }
    }
    setBusy(false);
  };
  const stopRace = () => {
    turn.current++;
    cancel();
    setBusy(false);
    setNote('Stopped. The points are the sizes that finished.');
  };
  useFirstSight(box, () => void run(8));
  useEffect(() => () => void turn.current++, []);

  const n = 2 ** top;
  const work = (m: typeof ORDINARY, upTo: number) => countWork(m.side, m.products, m.additions, n, m.scheme ? upTo : n);
  const plain = work(ORDINARY, n);
  const strassen = work(STRASSEN_METHOD, stop);
  const winograd = work(WINOGRAD_METHOD, stop);
  // The largest size that every method has finished.
  const last = Math.max(0, ...Object.keys(results.ordinary ?? {}).map(Number).filter((k) => METHODS.every((m) => results[m.id]?.[k])));
  const ms = (m: MatrixMethod) => results[m]?.[last]?.ms ?? 0;
  const [tOrdinary, tStrassen] = [ms('ordinary'), ms('strassen')];
  const saved = (k: number) => {
    const [p, s] = [countWork(ORDINARY.side, ORDINARY.products, ORDINARY.additions, 2 ** k, 2 ** k), countWork(STRASSEN_METHOD.side, STRASSEN_METHOD.products, STRASSEN_METHOD.additions, 2 ** k, stop)];
    return Math.round(100 * (1 - (s.mul + s.add) / (p.mul + p.add)));
  };
  const timings = METHODS.flatMap((m) => Object.values(results[m.id] ?? {}));
  const agreed = timings.every((t) => t.agrees);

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
            const y = linear(-2, 4, b.bottom, b.top);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[6, 7, 8, 9, 10]} yTicks={[-2, -1, 0, 1, 2, 3, 4]} formatX={(k) => String(2 ** k)} formatY={(v) => (v === 0 ? '1 ms' : `10${superscript(v)}`)} xLabel="n" yLabel="milliseconds" />
                {METHODS.map((m) => {
                  const pts = Object.entries(results[m.id] ?? {}).map(([k, t]) => [x(+k), y(Math.log10(Math.max(0.01, t.ms)))] as const);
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
          {busy && <ActionButton onClick={stopRace}>Stop</ActionButton>}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={compact(plain.mul + plain.add)} label={`operations, ordinary, n = ${whole(n)}`} />
          <DemoStat value={compact(strassen.mul + strassen.add)} label="operations, Strassen" tone="violet" />
          <DemoStat value={compact(winograd.mul + winograd.add)} label="operations, Winograd" tone="cyan" />
        </div>
        <DemoCallout tone={agreed ? undefined : 'rose'}>
          {!last
            ? busy ? 'Timing… each point is the best of several runs.' : 'Press Race to time the three methods.'
            : tooClose(tOrdinary, tStrassen)
              ? `At n = ${whole(2 ** last)} it is too close to call: ${duration(tStrassen)} for Strassen, ${duration(tOrdinary)} for the ordinary method, a gap no bigger than the noise from run to run.`
              : tStrassen < tOrdinary
                ? `At n = ${whole(2 ** last)} Strassen took ${duration(tStrassen)} against ${duration(tOrdinary)}: ${(tOrdinary / tStrassen).toFixed(2)} times as fast here. By count it does ${saved(last)}% fewer operations at that size. Any gain beyond that comes from memory: small blocks stay in the fast cache.`
                : `At n = ${whole(2 ** last)} the ordinary method was faster here, ${duration(tOrdinary)} against ${duration(tStrassen)}. Strassen’s extra additions and copying cost more than the products it saves at this size; try a larger n or a larger switching size.`}
          {note && ` ${note}`}
          {timings.length > 0 && (agreed ? ' Every answer passed its check.' : ' One of the answers failed its check, so do not trust these times.')}
        </DemoCallout>
        <DemoNote>
          {where === 'worker' ? 'Timing runs in a background worker.' : 'Background workers are unavailable here, so timing runs on the page and it may pause.'} Each point is the fastest of several samples after a warm-up run, and each answer is checked with random vectors. All three methods are plain JavaScript on 64-bit numbers and share the same inner loop; real libraries are
          faster for both and use the ordinary method with careful blocking, as <Link href="/fast-multiplication/fast-in-practice" className="underline">Fast in Practice</Link> explains. Operation counts are exact, from the recursion.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
