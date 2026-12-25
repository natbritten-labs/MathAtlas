'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough, superscript, useInView, whole } from '../shared/Kit';
import { INK } from '../shared/palette';
import type { NumberMethod, Timing } from '../shared/timing';
import { useTimer } from '../shared/useTimer';

const METHODS: { id: NumberMethod; name: string; colour: string; limit: number }[] = [
  { id: 'school', name: 'School method', colour: INK.wrong, limit: 2 ** 14 },
  { id: 'karatsuba', name: 'Karatsuba', colour: INK.b, limit: 2 ** 17 },
  { id: 'fft', name: 'Fourier transform', colour: INK.a, limit: 2 ** 17 },
  { id: 'bigint', name: 'Your browser’s own BigInt', colour: INK.c, limit: 2 ** 17 },
];
type Results = Partial<Record<NumberMethod, Record<number, Timing>>>;

/** Real timings, measured now on this device, of four ways to multiply numbers of growing length. */
export function NumberRace() {
  const { time, where } = useTimer();
  const [top, setTop] = useState(14);
  const [results, setResults] = useState<Results>({});
  const [busy, setBusy] = useState(false);
  const stop = useRef(false);

  const run = async (upTo = top) => {
    setBusy(true);
    stop.current = false;
    setResults({});
    for (let k = 6; k <= upTo && !stop.current; k++) {
      for (const m of METHODS) {
        if (2 ** k > m.limit || stop.current) continue;
        const t = await time({ kind: 'numbers', method: m.id, digits: 2 ** k, seed: k, budget: upTo <= 11 ? 40 : 120 });
        setResults((r) => ({ ...r, [m.id]: { ...r[m.id], [k]: t } }));
      }
    }
    setBusy(false);
  };

  // A short race up to 2,048 digits the first time the demo comes into view, so the chart is never empty for long.
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box);
  const started = useRef(false);
  useEffect(() => {
    if (seen && !started.current) {
      started.current = true;
      void run(11);
    }
    // run is recreated each render; the first sighting is what matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen]);
  useEffect(() => () => void (stop.current = true), []);

  const at = (m: NumberMethod, k: number) => results[m]?.[k]?.ms;
  const last = Math.max(6, ...Object.values(results).flatMap((r) => Object.keys(r ?? {}).map(Number)));
  const school = at('school', last);
  const fft = at('fft', last);
  const done = Object.keys(results).length > 0;

  return (
    <DemoFrame>
      <div ref={box} />
      <Board>
        <Caption>Time for one multiplication of two random numbers, measured on this device, best of several runs. Both scales grow by powers: a straight line of slope 2 means time grows like n<sup>2</sup>.</Caption>
        <PixelSvg height={(w) => Math.min(320, Math.max(220, w * 0.55))} label="Measured time against number of digits for each method">
          {(w, h) => {
            const box = { left: 52, right: w - 12, top: 26, bottom: h - 34 };
            const x = linear(6, 17, box.left, box.right);
            const y = linear(-3, 4, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[6, 8, 10, 12, 14, 16]} yTicks={[-3, -2, -1, 0, 1, 2, 3, 4]} formatX={(k) => `2${superscript(k)}`} formatY={(v) => (v === 0 ? '1 ms' : `10${superscript(v)}`)} xLabel="digits" yLabel="milliseconds" />
                {METHODS.map((m) => {
                  const pts = Object.entries(results[m.id] ?? {}).map(([k, t]) => [x(+k), y(Math.log10(Math.max(1e-3, t.ms)))] as const);
                  return (
                    <g key={m.id}>
                      <path d={pathThrough(pts)} fill="none" stroke={m.colour} strokeWidth={2} />
                      {pts.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={3} fill={m.colour} />)}
                    </g>
                  );
                })}
                {!done && (
                  <text x={(box.left + box.right) / 2} y={(box.top + box.bottom) / 2} textAnchor="middle" fontSize={13} fill={INK.dim}>
                    Press Race to time the methods
                  </text>
                )}
              </>
            );
          }}
        </PixelSvg>
        <Key items={METHODS.map((m) => [m.colour, m.name] as const)} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Longest numbers" value={top} min={10} max={17} displayValue={`${whole(2 ** top)} digits`} onValueChange={setTop} disabled={busy} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => void run()} disabled={busy}>{busy ? 'Racing…' : 'Race'}</ActionButton>
          {busy && <ActionButton onClick={() => (stop.current = true)}>Stop</ActionButton>}
        </div>
        <DemoCallout>
          {school !== undefined && fft !== undefined
            ? school > fft
              ? `At ${whole(2 ** last)} digits the school method took ${school.toFixed(1)} ms and the Fourier transform ${fft.toFixed(1)} ms. The school method’s line is steeper: double the length and its time goes up about four times, the transform’s only a little over two.`
              : `At ${whole(2 ** last)} digits the school method is still ahead here (${school.toFixed(2)} ms against ${fft.toFixed(2)} ms). Its work grows faster, so race longer numbers to see the lines cross.`
            : busy
              ? 'Timing… each point is the best of several runs of one multiplication.'
              : 'Press Race. Each method is timed on numbers from 64 digits up; the school method stops at 16,384 digits, where it already takes a noticeable time.'}
        </DemoCallout>
        <DemoNote>
          {where === 'worker' ? 'The timing runs in a background worker, so the page stays responsive.' : 'Background workers are unavailable here, so the timing runs on the page itself and the page may pause briefly.'} The three written
          methods work on arrays of decimal digits in JavaScript; the browser’s BigInt is written in C++ and works on 64-bit pieces, which is why it is so much faster at every size. Timings vary from run to run and device to device.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
