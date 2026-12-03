'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { DEG, vec } from '@/lib/geometry/core';
import { type Prosthaphaeresis, prosthaphaeresis } from '@/lib/geometry/identities';
import { makeBoard } from '../shared/board';
import { INK, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { FN } from './shared';

/**
 * Prosthaphaeresis: multiplying with a cosine table. Scale both numbers into
 * (0.1, 1], read off the angles whose cosines they are, add and subtract the
 * angles, read off two cosines and average them:
 * cos A cos B = ½[cos(A − B) + cos(A + B)]. On the circle, the average of two
 * x-coordinates is the midpoint between them.
 */

type Places = 3 | 4 | 5 | 6 | 0;
const PLACES: { value: Places; label: string }[] = [
  { value: 3, label: '3 places' },
  { value: 4, label: '4 places' },
  { value: 5, label: '5 places' },
  { value: 6, label: '6 places' },
  { value: 0, label: 'exact' },
];
const MIN = 1;
const MAX = 99999;

/** A number with commas between groups of three digits and up to `d` decimals, trailing zeros kept. */
function grouped(value: number, d: number): string {
  if (!Number.isFinite(value)) return '—';
  const text = Math.abs(value).toFixed(d);
  const [whole, frac] = text.split('.');
  const withCommas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (value < 0 && Number(text) !== 0 ? '−' : '') + withCommas + (frac ? `.${frac}` : '');
}

/** Decimals to show for a product so that about ten significant figures appear. */
function productDecimals(v: number): number {
  const digits = v >= 1 ? Math.floor(Math.log10(v)) + 1 : 1;
  return Math.max(0, Math.min(6, 10 - digits));
}

/** A number with commas and up to `d` decimals, dropping trailing zeros after the point. */
function trimmed(value: number, d: number): string {
  const [whole, frac] = grouped(value, d).split('.');
  const f = (frac ?? '').replace(/0+$/, '');
  return f ? `${whole}.${f}` : whole;
}

function parse(text: string): number | null {
  const v = Number(text.replace(/,/g, '').trim());
  return Number.isFinite(v) && v >= MIN && v <= MAX ? v : null;
}

function Pow({ e }: { e: number }) {
  return (
    <>
      10<sup>{e < 0 ? `−${-e}` : e}</sup>
    </>
  );
}

export function TablePanel() {
  const [xText, setXText] = useState('3721');
  const [yText, setYText] = useState('4892');
  const [places, setPlaces] = useState<Places>(5);
  const x = parse(xText);
  const y = parse(yText);
  const k = places === 0 ? null : places;
  const r = x !== null && y !== null ? prosthaphaeresis(x, y, k) : null;
  const dp = k ?? 9;

  return (
    <>
      {r ? <CirclePicture r={r} /> : <div className="h-[260px]" style={{ background: INK.background }} />}
      <DemoControls>
        <div className="flex flex-wrap items-end gap-3">
          <NumberField label="First number" value={xText} onChange={setXText} invalid={x === null} />
          <span className="pb-2 text-lg">×</span>
          <NumberField label="Second number" value={yText} onChange={setYText} invalid={y === null} />
        </div>
        <div>
          <div className="mb-1 text-xs text-muted-foreground">The cosine table gives</div>
          <OptionGroup options={PLACES} value={places} onValueChange={setPlaces} aria-label="Decimal places in the table" />
        </div>
        {!r ? (
          <DemoCallout tone="rose">Enter two numbers between 1 and 99,999.</DemoCallout>
        ) : (
          <>
            <div className="overflow-x-auto relative rounded-lg border border-white/10">
              <ol className="min-w-max space-y-1.5 p-3 font-mono text-xs tabular-nums sm:text-sm">
                <li>
                  1. Scale: {trimmed(r.x, 4)} = {fixed(r.a, 6)} × <Pow e={r.p} />, and{' '}
                  {trimmed(r.y, 4)} = {fixed(r.b, 6)} × <Pow e={r.q} />
                </li>
                <li>
                  2. Find in the table the angles with these cosines:{' '}
                  <span style={{ color: INK.angle }}>
                    A = {fixed(r.A, 4)}°
                  </span>{' '}
                  (cos A = {fixed(r.aTable, dp)}),{' '}
                  <span style={{ color: INK.angle }}>
                    B = {fixed(r.B, 4)}°
                  </span>{' '}
                  (cos B = {fixed(r.bTable, dp)})
                </li>
                <li>
                  3. Subtract and add: A − B = {fixed(r.A - r.B, 4)}°, A + B = {fixed(r.A + r.B, 4)}°
                </li>
                <li>
                  4. Look up two cosines: <span style={{ color: FN.cos }}>cos(A − B) = {fixed(r.cosDiff, dp)}</span>,{' '}
                  <span style={{ color: FN.cos }}>cos(A + B) = {fixed(r.cosSum, dp)}</span>
                </li>
                <li>
                  5. Average them: <span style={{ color: INK.result }}>½({fixed(r.cosDiff, dp)} {r.cosSum < 0 ? '−' : '+'} {fixed(Math.abs(r.cosSum), dp)}) = {fixed(r.mantissaProduct, dp + 1)}</span>
                </li>
                <li>
                  6. Scale back: × <Pow e={r.p + r.q} /> = {trimmed(r.product, productDecimals(r.product))}
                </li>
              </ol>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat label="by the cosine table" value={trimmed(r.product, productDecimals(r.product))} tone="emerald" />
              <DemoStat label="true product" value={trimmed(r.trueProduct, productDecimals(r.trueProduct))} />
              <DemoStat label="error" value={trimmed(r.error, productDecimals(r.trueProduct))} alarming={Math.abs(r.error) > r.trueProduct * 1e-3} />
              <DemoStat label="error, per cent of the product" value={`${fixed((Math.abs(r.error) / r.trueProduct) * 100, 5)} %`} />
            </div>
            <DemoCallout>
              {k === null
                ? 'With an exact table the method is exact: it is an identity, not an approximation. All the error in practice came from the table.'
                : `A table to ${k} places reads each cosine to within ½ × 10^−${k}. Three such readings go into the answer, so the error is at most 3 × ½ × 10^−${k} × 10^${r.p + r.q} = ${trimmed(r.bound, productDecimals(r.bound))} here; this one is ${trimmed(Math.abs(r.error), productDecimals(r.trueProduct))}.`}
            </DemoCallout>
          </>
        )}
        <Legend>
          <Key colour={INK.angle}>the angles A and B, from the table</Key>
          <Key colour={INK.construct}>the angles A − B and A + B</Key>
          <Key colour={FN.cos}>their cosines, on the x-axis</Key>
          <Key colour={INK.result}>the midpoint: the product</Key>
        </Legend>
        <DemoNote>
          Type two numbers. Each is scaled by a power of ten into the range 0.1 to 1, where every number is the cosine of
          some angle between 0° and 84.3°. The table is read both ways (number to angle, then angle to number) to the chosen
          number of decimal places; angles are shown to four places. In the picture, the average of the two cosines is the
          point halfway between them.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function NumberField({ label, value, onChange, invalid }: { label: string; value: string; onChange: (v: string) => void; invalid: boolean }) {
  return (
    <label className="block text-xs text-muted-foreground">
      {label}
      <input
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid}
        className={`mt-1 block w-32 rounded-md border bg-background px-2 py-1.5 font-mono text-base text-foreground ${invalid ? 'border-rose-500' : 'border-input'}`}
      />
    </label>
  );
}

/** The unit circle with the angles A, B, A − B, A + B and the two cosines averaged. */
function CirclePicture({ r }: { r: Prosthaphaeresis }) {
  const ref = useCanvas(
    (ctx, w, h) => {
      const b = makeBoard(ctx, w, h, { xMin: -1.25, xMax: 1.25, yMin: -1.12, yMax: 1.18 });
      const O = vec(0, 0);
      const at = (d: number) => vec(Math.cos(d * DEG), Math.sin(d * DEG));
      b.grid(0.5);
      b.axes(0.5);
      b.circle(O, 1, { colour: INK.measured, width: 1.25 });
      const diff = r.A - r.B;
      const sum = r.A + r.B;
      b.segment(O, at(r.A), { colour: INK.angle, width: 2 });
      b.segment(O, at(r.B), { colour: INK.angle, width: 2 });
      b.text(at(r.A), 'A', { colour: INK.angle, dx: 6, dy: -4 });
      b.text(at(r.B), 'B', { colour: INK.angle, dx: 6, dy: -4 });
      b.segment(O, at(sum), { colour: INK.construct, width: 1.75 });
      b.segment(O, at(diff), { colour: INK.construct, width: 1.75 });
      b.text(at(sum), 'A + B', { colour: INK.text, align: Math.cos(sum * DEG) < 0 ? 'right' : 'left', dx: Math.cos(sum * DEG) < 0 ? -6 : 6, dy: -4 });
      b.text(at(diff), 'A − B', { colour: INK.text, dx: 6, dy: diff < 0 ? 14 : -4 });
      // Drop to the x-axis: the cosines.
      const cd = vec(r.cosDiff, 0);
      const cs = vec(r.cosSum, 0);
      b.segment(at(sum), vec(Math.cos(sum * DEG), 0), { colour: FN.cos, width: 1, dash: [4, 3] });
      b.segment(at(diff), vec(Math.cos(diff * DEG), 0), { colour: FN.cos, width: 1, dash: [4, 3] });
      b.segment(cs, cd, { colour: FN.cos, width: 3 });
      b.point(cd, FN.cos, 4.5);
      b.point(cs, FN.cos, 4.5);
      const m = vec(r.mantissaProduct, 0);
      b.point(m, INK.result, 6);
      b.text(m, 'average', { colour: INK.result, align: 'center', dy: 22 });
    },
    [r.A, r.B, r.cosDiff, r.cosSum, r.mantissaProduct],
  );
  return (
    <div style={{ background: INK.background }}>
      <canvas
        ref={ref}
        className="h-[260px] w-full sm:h-[300px]"
        aria-label={`The unit circle with A = ${fixed(r.A, 2)}° and B = ${fixed(r.B, 2)}°, the angles A − B and A + B, and the midpoint of their cosines at ${fixed(r.mantissaProduct, 4)}.`}
      />
    </div>
  );
}
