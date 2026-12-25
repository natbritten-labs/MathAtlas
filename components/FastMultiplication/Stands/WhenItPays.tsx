'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { constantFor, crossing } from '@/lib/fast-multiplication/floors';
import { Axes, Board, Caption, DragArea, Key, PixelSvg, linear, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Sizes to compare with, as powers of ten. A matrix of n² numbers of 8 bytes, three of them for A, B and C. */
const MARKS = [
  { at: Math.log10(26_000), label: 'laptop', text: 'a laptop with 16 GB of memory can hold' },
  { at: Math.log10(25_000_000), label: 'supercomputer', text: 'the largest supercomputer tests have used' },
  { at: 25, label: 'atoms of the Earth', text: 'would fit if every atom of the Earth stored one number' },
] as const;
const X: [number, number] = [1, 32];
const MOST = 22;
const POWERS = [
  { value: 2.25, label: '9/4', from: 'the 2026 bound' },
  { value: 2.371339, label: '2.371', from: 'the best refereed bound' },
] as const;
const YEAR = Math.log10(3.156e7);

/** A power of ten in words where it is small, as 10ⁿ where it is not. */
function Size({ log }: { log: number }) {
  if (log < 6) return <>{Math.max(1, Math.round(10 ** log)).toLocaleString('en-US')}</>;
  if (log < 9) return <>{(10 ** (log - 6)).toFixed(log < 7 ? 1 : 0)} million</>;
  return <>10<sup>{log.toFixed(0)}</sup></>;
}

/** How big matrices must be before a method with a tiny exponent and a huge hidden constant wins. Drag the crossing. */
export function WhenItPays() {
  const [tenths, setTenths] = useState(120);
  const [power, setPower] = useState<number>(2.25);
  const drag = useRef(false);
  const C = tenths / 10;
  const cross = Math.max(0, crossing(C, power));
  // Steps of the ordinary method at the crossing, on a machine doing 10¹⁸ a second.
  const seconds = Math.log10(2) + 3 * cross - 18;
  const beyond = [...MARKS].reverse().find((m) => cross > m.at);
  return (
    <DemoFrame>
      <Board>
        <Caption>
          Work compared with the ordinary method’s 2n<sup>3</sup> steps, for a method that takes C·n<sup>{power === 2.25 ? '9/4' : '2.371'}</sup>. It wins where its line drops below the level one. Drag the yellow crossing: the further out it is, the bigger the hidden constant C.
        </Caption>
        <DragArea sideways>
        <PixelSvg height={270} label={`The method starts to win near n = 10 to the power ${cross.toFixed(1)}`}>
          {(w, h) => {
            const b = { left: 48, right: w - 14, top: 40, bottom: h - 34 };
            const x = linear(X[0], X[1], b.left, b.right);
            const y = linear(-8, 8, b.bottom, b.top);
            const clamp = (v: number) => Math.max(b.top, Math.min(b.bottom, y(v)));
            const share = (n: number) => C - Math.log10(2) - (3 - power) * n;
            // Where the line meets the top and bottom of the box.
            const ends = [Math.max(X[0], crossing(C, power) - 8 / (3 - power)), Math.min(X[1], crossing(C, power) + 8 / (3 - power))];
            const move = (e: React.PointerEvent<SVGGElement>) => {
              const box = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
              const n = X[0] + ((e.clientX - box.left - b.left) / (b.right - b.left)) * (X[1] - X[0]);
              setTenths(Math.max(0, Math.min(MOST * 10, Math.round(10 * constantFor(n, power)))));
            };
            return (
              <g
                style={{ cursor: 'ew-resize' }}
                onPointerDown={(e) => {
                  drag.current = true;
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  move(e);
                }}
                onPointerMove={(e) => drag.current && move(e)}
                onPointerUp={() => (drag.current = false)}
                onPointerCancel={() => (drag.current = false)}
              >
                <rect width={w} height={h} fill="transparent" />
                <rect x={x(Math.max(X[0], cross))} width={Math.max(0, b.right - x(Math.max(X[0], cross)))} y={y(0)} height={b.bottom - y(0)} fill={INK.c} opacity={0.1} />
                <Axes box={b} x={x} y={y} xTicks={[5, 10, 15, 20, 25, 30]} yTicks={[-8, -4, 0, 4, 8]} formatX={(v) => `10${superscript(v)}`} formatY={(v) => (v === 0 ? '1' : `10${superscript(v)}`)} xLabel="n" yLabel="" />
                {MARKS.map((m, i) => (
                  <g key={m.label}>
                    <line x1={x(m.at)} x2={x(m.at)} y1={b.top - 4} y2={b.bottom} stroke={INK.a} strokeDasharray="2 4" />
                    <text x={x(m.at)} y={i === 1 ? b.top - 10 : b.top - 24} fontSize={11} textAnchor={i === 0 ? 'start' : 'middle'} fill={INK.a}>{m.label}</text>
                  </g>
                ))}
                <line x1={b.left} x2={b.right} y1={y(0)} y2={y(0)} stroke={INK.wrong} strokeWidth={2} />
                {ends[0] < ends[1] && <line x1={x(ends[0])} y1={clamp(share(ends[0]))} x2={x(ends[1])} y2={clamp(share(ends[1]))} stroke={INK.product} strokeWidth={2.5} />}
                <circle cx={x(Math.max(X[0], Math.min(X[1], cross)))} cy={y(0)} r={8} fill={INK.picked} stroke="#0a0a1a" strokeWidth={1.5} />
              </g>
            );
          }}
        </PixelSvg>
        </DragArea>
        <Key items={[[INK.wrong, 'the ordinary method'], [INK.product, <span key="f">the fast method, C·n<sup>{power === 2.25 ? '9/4' : '2.371'}</sup></span>], [INK.picked, 'where they cross'], [INK.a, 'sizes to compare with']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Exponent of the fast method" value={power} onValueChange={setPower} options={POWERS.map((p) => ({ value: p.value, label: `${p.label}, ${p.from}` }))} />
        <LabeledSlider label="Hidden constant C" value={tenths} min={0} max={MOST * 10} displayValue={<>10<sup>{C.toFixed(1)}</sup></>} aria-label="Hidden constant, as a power of ten, in tenths" onValueChange={setTenths} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={cross === 0 ? 'from the start' : <Size log={cross} />} label="n where it starts to win" tone="violet" />
          <DemoStat value={seconds < 0 ? 'under a second' : seconds < YEAR ? 'under a year' : <><Size log={seconds - YEAR} /> years</>} label={<>the ordinary method’s time there, at 10<sup>18</sup> steps a second</>} />
        </div>
        <DemoCallout>
          {beyond
            ? <>With this constant the method wins only for matrices bigger than {beyond.text}. That is what is meant by a galactic algorithm.</>
            : <>With a constant this small the method would win at sizes people really use. Nobody has one: for that, C would have to stay below about 10<sup>{constantFor(MARKS[0].at, power).toFixed(1)}</sup> for a laptop, or 10<sup>{constantFor(MARKS[1].at, power).toFixed(1)}</sup> for the largest machines.</>}
        </DemoCallout>
        <DemoNote>
          The constant is yours to choose because we know of no published value for the 2026 method. For methods of this kind it is expected to be enormous. The steps counted here are arithmetic only; moving the numbers would cost more still. The bound allows any exponent above 9/4, and 9/4 itself is used here as the ideal case.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
