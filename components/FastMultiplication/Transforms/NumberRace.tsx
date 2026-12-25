'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough, superscript, useFirstSight, whole } from '../shared/Kit';
import { INK } from '../shared/palette';
import { duration, patience, tooClose, type NumberMethod, type Timing } from '../shared/timing';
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
  const { time, cancel, where } = useTimer();
  const [top, setTop] = useState(14);
  const [results, setResults] = useState<Results>({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const turn = useRef(0);

  const run = async (upTo = top) => {
    const mine = ++turn.current;
    cancel();
    setBusy(true);
    setNote('');
    setResults({});
    const before: Partial<Record<NumberMethod, number>> = {};
    const dropped: string[] = [];
    for (let k = 6; k <= upTo; k++) {
      for (const m of METHODS) {
        if (2 ** k > m.limit || before[m.id] === Infinity) continue;
        if (4 * (before[m.id] ?? 0) > patience(where) / 3) {
          before[m.id] = Infinity;
          dropped.push(`${m.name} stopped before ${whole(2 ** k)} digits, where one product would take too long on this device.`);
          setNote(dropped.join(' '));
          continue;
        }
        const t = await time({ kind: 'numbers', method: m.id, digits: 2 ** k, seed: k, budget: upTo <= 11 ? 40 : 120 });
        if (turn.current !== mine) return;
        if (!t) continue;
        before[m.id] = t.ms;
        setResults((r) => ({ ...r, [m.id]: { ...r[m.id], [k]: t } }));
      }
    }
    setBusy(false);
  };
  const stopRace = () => {
    turn.current++;
    cancel();
    setBusy(false);
    setNote('Stopped. The points are the lengths that finished.');
  };

  // A short race up to 2,048 digits the first time the demo comes into view, so the chart is never empty for long.
  const box = useRef<HTMLDivElement>(null);
  useFirstSight(box, () => void run(11));
  useEffect(() => () => void turn.current++, []);

  const at = (m: NumberMethod, k: number) => results[m]?.[k]?.ms;
  // The greatest length that both the school method and the transform have finished.
  const last = Math.max(6, ...Object.keys(results.school ?? {}).map(Number).filter((k) => results.fft?.[k]));
  const agreed = Object.values(results).every((r) => Object.values(r ?? {}).every((t) => t.agrees));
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
          {busy && <ActionButton onClick={stopRace}>Stop</ActionButton>}
        </div>
        <DemoCallout tone={agreed ? undefined : 'rose'}>
          {school !== undefined && fft !== undefined
            ? tooClose(school, fft)
              ? `At ${whole(2 ** last)} digits the school method (${duration(school)}) and the Fourier transform (${duration(fft)}) are too close to call. Longer numbers separate them.`
            : school > fft
              ? `At ${whole(2 ** last)} digits the school method took ${duration(school)} and the Fourier transform ${duration(fft)}. The school method’s line is steeper: double the length and its time goes up about four times, the transform’s only a little over two.`
              : `At ${whole(2 ** last)} digits the school method is still ahead here (${duration(school)} against ${duration(fft)}). Its work grows faster, so race longer numbers to see the lines cross.`
            : busy
              ? 'Timing… each point is the best of several runs of one multiplication.'
              : 'Press Race. Each method is timed on numbers from 64 digits up; the school method stops at 16,384 digits, where it already takes a noticeable time.'}
          {note && ` ${note}`}
          {done && (agreed ? ' Every answer was checked and is right.' : ' One of the answers was wrong, so do not trust these times.')}
        </DemoCallout>
        <DemoNote>
          {where === 'worker' ? 'The timing runs in a background worker, so the page stays responsive.' : 'Background workers are unavailable here, so the timing runs on the page itself and the page may pause briefly.'} The three written
          methods work on arrays of decimal digits in JavaScript; the browser’s BigInt is written in C++ and works on 64-bit pieces, which is why it is so much faster at every size. Timings vary from run to run and device to device.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
