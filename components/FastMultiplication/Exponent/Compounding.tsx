'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { squareLowerBound } from '@/lib/fast-multiplication/floors';
import { exponentOf } from '@/lib/fast-multiplication/scheme';
import { Board, Caption, DragArea, Key, PixelSvg, linear } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Fewest products known for s × s matrices, best first, with the numbers they work for. */
const KNOWN: Record<number, { r: number; who: string; over: string }[]> = {
  2: [{ r: 7, who: 'Strassen', over: 'any numbers' }],
  3: [{ r: 23, who: 'Laderman', over: 'any numbers' }],
  4: [{ r: 47, who: 'AlphaTensor', over: 'arithmetic modulo 2 only' }, { r: 48, who: 'AlphaEvolve; Dumas, Pernet and Sedoglavic', over: 'complex numbers, or fractions' }, { r: 49, who: 'Strassen’s scheme inside itself', over: 'any numbers' }],
  5: [{ r: 93, who: 'Moosbauer and Poole', over: 'any numbers' }],
  6: [{ r: 153, who: 'Moosbauer and Poole', over: 'any numbers' }],
};
const SIZES = [2, 3, 4, 5, 6];
const STRASSEN = Math.log2(7);
/** The most products that still beat Strassen's exponent. */
const toBeat = (s: number) => Math.ceil(s ** STRASSEN - 1e-9) - 1;

/** Propose a scheme: drag to choose how many products an s × s scheme uses, and see what it would mean. */
export function Compounding() {
  const [size, setSize] = useState(3);
  const [count, setCount] = useState(21);
  const drag = useRef(false);
  const full = size ** 3;
  const r = Math.min(count, full);
  const low = squareLowerBound(size);
  const known = KNOWN[size];
  const best = known[0];
  const omega = exponentOf(size, size, size, r);
  const hit = known.find((k) => k.r === r);
  const usable = known.filter((k) => k.r <= r);
  const pick = (s: number) => {
    setSize(s);
    setCount(toBeat(s));
  };
  const what =
    r < low
      ? { tone: 'rose' as const, text: `Impossible: every ${size} × ${size} scheme needs at least ${low} products, whatever numbers it uses.` }
      : hit
        ? { tone: 'emerald' as const, text: `This one exists: ${hit.who}, for ${hit.over}.` }
        : usable.length
          ? { tone: 'emerald' as const, text: `Easy: a scheme with only ${usable[usable.length - 1].r} is known, for ${usable[usable.length - 1].over}.` }
          : { tone: undefined, text: `Nobody knows. It would be a new record, below the ${best.r} known${best.over === 'any numbers' ? '' : `, for ${best.over}`}, and no proof covering every kind of number rules it out.` };

  return (
    <DemoFrame>
      <Board>
        <Caption>Propose a scheme: press or drag in a column to choose how many products it uses, as a share of the ordinary s<sup>3</sup>. Rose is proved impossible, violet is open, green is known to be possible.</Caption>
        <DragArea>
        <PixelSvg height={290} label={`A proposed ${size} by ${size} scheme with ${r} products`}>
          {(w, h) => {
            const b = { left: 14, right: w - 14, top: 14, bottom: h - 30 };
            const step = (b.right - b.left) / SIZES.length;
            const y = linear(0, 1, b.bottom, b.top);
            const wide = Math.min(46, step * 0.55);
            const place = (e: React.PointerEvent<SVGGElement>, start: boolean) => {
              const box = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
              const s = start ? SIZES[Math.max(0, Math.min(SIZES.length - 1, Math.floor((e.clientX - box.left - b.left) / step)))] : size;
              const share = (b.bottom - (e.clientY - box.top)) / (b.bottom - b.top);
              setSize(s);
              setCount(Math.max(1, Math.min(s ** 3, Math.round(share * s ** 3))));
            };
            return (
              <g
                style={{ cursor: 'ns-resize' }}
                onPointerDown={(e) => {
                  drag.current = true;
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  place(e, true);
                }}
                onPointerMove={(e) => drag.current && place(e, false)}
                onPointerUp={() => (drag.current = false)}
                onPointerCancel={() => (drag.current = false)}
              >
                <rect width={w} height={h} fill="transparent" />
                {SIZES.map((s, i) => {
                  const x = b.left + step * (i + 0.5);
                  const f = s ** 3;
                  const [lo, hi] = [squareLowerBound(s), KNOWN[s][0].r];
                  const beat = toBeat(s) + 0.5;
                  return (
                    <g key={s} opacity={s === size ? 1 : 0.55} data-grab>
                      <rect x={x - wide / 2 - 8} width={wide + 16} y={b.top - 10} height={b.bottom - b.top + 20} fill="transparent" />
                      <rect x={x - wide / 2} width={wide} y={y((lo - 0.5) / f)} height={b.bottom - y((lo - 0.5) / f)} fill={INK.wrong} opacity={0.3} />
                      <rect x={x - wide / 2} width={wide} y={y((hi - 0.5) / f)} height={y((lo - 0.5) / f) - y((hi - 0.5) / f)} fill={INK.product} opacity={0.6} />
                      <rect x={x - wide / 2} width={wide} y={y(1)} height={y((hi - 0.5) / f) - y(1)} fill={INK.c} opacity={0.35} />
                      <line x1={x - wide / 2 - 5} x2={x + wide / 2 + 5} y1={y(beat / f)} y2={y(beat / f)} stroke={INK.text} strokeDasharray="4 3" />
                      <text x={x} y={b.bottom + 19} fontSize={12} textAnchor="middle" fill={s === size ? INK.picked : INK.text}>{s} × {s}</text>
                    </g>
                  );
                })}
                {(() => {
                  const x = b.left + step * (SIZES.indexOf(size) + 0.5);
                  return (
                    <>
                      <circle data-grab cx={x} cy={y(r / full)} r={9} fill={INK.picked} stroke="#0a0a1a" strokeWidth={1.5} />
                      <text x={x + (size === 6 ? -14 : 14)} y={y(r / full) + 5} fontSize={14} textAnchor={size === 6 ? 'end' : 'start'} fill={INK.text} stroke={INK.background} strokeWidth={4} paintOrder="stroke">{r}</text>
                    </>
                  );
                })()}
              </g>
            );
          }}
        </PixelSvg>
        </DragArea>
        <Key items={[[INK.picked, 'your scheme'], [INK.wrong, 'proved impossible'], [INK.product, 'open'], [INK.c, 'possible'], [INK.text, 'below the dashed line beats Strassen']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Size of the matrices" value={size} onValueChange={pick} options={SIZES.map((s) => ({ value: s, label: `${s} × ${s}` }))} />
        <LabeledSlider label="Products in your scheme" value={r} min={1} max={full} onValueChange={setCount} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={r === 1 ? '0' : omega.toFixed(3)} label="exponent it would give" tone="violet" />
          <DemoStat value={toBeat(size)} label="most that beats Strassen" />
          <DemoStat value={best.r} label="fewest known" tone="emerald" />
        </div>
        <DemoCallout tone={what.tone}>
          {what.text}{' '}
          {r < low
            ? `Taken at face value it would give an exponent of ${r === 1 ? 0 : omega.toFixed(3)}.`
            : size === 2 && r === 7
              ? 'It is the bar every other scheme is measured against.'
              : omega < STRASSEN - 1e-9
                ? <>Used on blocks inside blocks it would give ω ≤ {omega.toFixed(3)}, better than Strassen’s 2.807{omega > 2.371339 ? ' but still above the 2.371 that laser-method constructions reach' : ', and below the best refereed bound'}.</>
                : <>Used on blocks inside blocks it gives only ω ≤ {omega.toFixed(3)}, no better than Strassen’s 2.807.</>}
        </DemoCallout>
        <DemoNote>
          The impossible zones are the best refereed lower bounds that hold for every kind of number. For 3 × 3, preprints from 2026 claim that 22 is impossible too when the coefficients are whole numbers. Of these sizes only 4 × 4 has known schemes that beat Strassen’s exponent, and none of those works for every kind of number.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
