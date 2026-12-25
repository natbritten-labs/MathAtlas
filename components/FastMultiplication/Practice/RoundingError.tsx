'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough, superscript, useInView } from '../shared/Kit';
import { INK } from '../shared/palette';
import type { MatrixMethod, Timing } from '../shared/timing';
import { useTimer } from '../shared/useTimer';

const RUNS: readonly { id: string; method: MatrixMethod; stop: number; label: string; colour: string }[] = [
  { id: 's2', method: 'strassen', stop: 2, label: 'Strassen, all the way down', colour: INK.product },
  { id: 'w2', method: 'winograd', stop: 2, label: 'Winograd’s variant, all the way down', colour: INK.b },
  { id: 's64', method: 'strassen', stop: 64, label: 'Strassen, ordinary below 64', colour: INK.a },
];
const KS = [5, 6, 7, 8];

/** How far fast methods drift from the ordinary answer in floating point, as the matrices grow. */
export function RoundingError() {
  const { time } = useTimer();
  const [results, setResults] = useState<Record<string, Record<number, Timing>>>({});
  const [busy, setBusy] = useState(false);
  const halt = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box);
  const started = useRef(false);
  const [seed, setSeed] = useState(1);

  const run = async (s = seed) => {
    setBusy(true);
    halt.current = false;
    setResults({});
    for (const k of KS)
      for (const r of RUNS) {
        if (halt.current) break;
        const t = await time({ kind: 'matrices', method: r.method, n: 2 ** k, stop: Math.min(r.stop, 2 ** k), seed: s + k, budget: 1, check: true });
        setResults((all) => ({ ...all, [r.id]: { ...all[r.id], [k]: t } }));
      }
    setBusy(false);
  };
  useEffect(() => {
    if (seen && !started.current) {
      started.current = true;
      void run();
    }
    // the first sighting starts the measurement
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen]);
  useEffect(() => () => void (halt.current = true), []);

  const err = (id: string, k: number) => results[id]?.[k]?.error;
  const last = KS.filter((k) => err('s2', k) !== undefined).pop();
  const ratio = last && err('s2', last) && err('s64', last) ? err('s2', last)! / err('s64', last)! : null;

  return (
    <DemoFrame>
      <div ref={box} />
      <Board>
        <Caption>
          Entries between −1 and 1, multiplied in ordinary double-precision arithmetic. The chart shows the largest difference between each fast method’s answer and the ordinary method’s. In exact arithmetic it would be zero.
        </Caption>
        <PixelSvg height={240} label="Largest difference from the ordinary method against matrix size">
          {(w, h) => {
            const b = { left: 52, right: w - 12, top: 26, bottom: h - 34 };
            const x = linear(5, 8, b.left, b.right);
            const y = linear(-16, -11, b.bottom, b.top);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={KS} yTicks={[-16, -15, -14, -13, -12, -11]} formatX={(k) => String(2 ** k)} formatY={(v) => `10${superscript(v)}`} xLabel="n" yLabel="largest difference" />
                {RUNS.map((r) => {
                  const pts = KS.filter((k) => err(r.id, k)).map((k) => [x(k), y(Math.log10(err(r.id, k)!))] as const);
                  return (
                    <g key={r.id}>
                      <path d={pathThrough(pts)} fill="none" stroke={r.colour} strokeWidth={2} />
                      {pts.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={3.5} fill={r.colour} />)}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={RUNS.map((r) => [r.colour, r.label] as const)} />
      </Board>
      <DemoControls>
        <ActionButton onClick={() => { const s = seed + 10; setSeed(s); void run(s); }} disabled={busy}>{busy ? 'Measuring…' : 'New random matrices'}</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={last ? err('s2', last)!.toExponential(1) : '–'} label={last ? `Strassen all the way, n = ${2 ** last}` : 'Strassen all the way'} tone="violet" />
          <DemoStat value={ratio ? `${ratio.toFixed(1)}×` : '–'} label="compared with stopping at 64" />
        </div>
        <DemoCallout>
          {last
            ? 'The differences are tiny, around a millionth of a millionth, but they grow with n, and they grow faster the deeper the recursion goes. Stopping the recursion early helps accuracy as well as speed.'
            : 'Measuring…'}
        </DemoCallout>
        <DemoNote>
          The ordinary method has rounding errors too; this compares the two answers, not either with the exact product. Strassen’s method satisfies weaker error bounds: an error in one large entry can spread to small entries of the answer. For
          most uses this is harmless, which is why some libraries offer it as an option.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
