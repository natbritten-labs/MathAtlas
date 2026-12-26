'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { useWheelZoom } from '@/hooks/useWheelZoom';
import { gapAt, neighbours } from '@/lib/number-systems/machine';
import { absBig, bitLength, cmpQ, decimalQ, exact, q, subQ, textQ, toNumber, type Q } from '@/lib/real-analysis/rational';
import { BOLD, Callout, clamp, disc, fade, glow, INK, Key, LabeledSlider, label, Legend, line, Row, Rows, sgn, SMALL, Stage, TextField, useGlide } from '../shared/kit';

const SAMPLES = ['0.1', '0.5', '1/3', '0.3', '1000000.1', '16777217', '9007199254740993'];
type Kind = 'double' | 'single';
/** Up to 24 digits on either side of the point, or a fraction of whole numbers. */
export function readExact(source: string): Q | null {
  const s = source.replace(/\s/g, '').replace('−', '-');
  const f = /^(-?\d{1,24})\/(\d{1,24})$/.exec(s);
  if (f) return BigInt(f[2]) === BigInt(0) ? null : q(BigInt(f[1]), BigInt(f[2]));
  return /^-?(\d{1,24}\.?\d{0,24}|\.\d{1,24})$/.test(s) ? exact(s) : null;
}
/** The double nearest to an exact fraction: a first guess, then a choice among its neighbours. */
export function nearest(v: Q, single: boolean): number {
  const guess = single ? Math.fround(toNumber(v)) : toNumber(v);
  let best = guess;
  let off: Q | null = null;
  for (const n of neighbours(guess, 2, single)) {
    const d = subQ(n.exact, v);
    const size = { n: absBig(d.n), d: d.d };
    const c = off ? cmpQ(size, off) : -1;
    if (c < 0 || (c === 0 && lastBit(n.value, single) === '0')) { best = n.value; off = size; }
  }
  return best;
}
export function bitsOf(x: number, single: boolean): string {
  const v = new DataView(new ArrayBuffer(8));
  if (single) { v.setFloat32(0, x); return v.getUint32(0).toString(2).padStart(32, '0'); }
  v.setFloat64(0, x);
  return v.getUint32(0).toString(2).padStart(32, '0') + v.getUint32(4).toString(2).padStart(32, '0');
}
const lastBit = (x: number, single: boolean) => bitsOf(x, single).slice(-1);
export function fromBits(b: string): number {
  const v = new DataView(new ArrayBuffer(8));
  v.setUint32(0, parseInt(b.slice(0, 32), 2));
  if (b.length === 32) return v.getFloat32(0);
  v.setUint32(4, parseInt(b.slice(32), 2));
  return v.getFloat64(0);
}
/** The whole decimal expansion, which ends since the bottom is a power of two. */
export function fullDecimal(v: Q): string {
  const places = bitLength(v.d) - 1;
  return decimalQ(v, places);
}
const cut = (s: string, n = 70) => (s.length > n ? `${s.slice(0, n)}… (${s.replace(/\D/g, '').length} digits in all)` : s);
const small = (v: number) => { const [m, e] = v.toExponential(2).split('e'); return Math.abs(v) >= 1e-3 && Math.abs(v) < 1e5 || !v ? sgn(String(Number(v.toPrecision(4)))) : <>{sgn(m)} × 10<sup>{sgn(Number(e))}</sup></>; };
const FULL = 1;
export function MagnifierDemo() {
  const [source, setSource] = useState('0.1');
  const [kind, setKind] = useState<Kind>('double');
  const [zoom, setZoom] = useState(100);
  const box = useRef<HTMLDivElement>(null);
  const [good, setGood] = useState<Q>(() => exact('0.1'));
  const [refused, setRefused] = useState(false);
  const single = kind === 'single';
  const stored = useMemo(() => nearest(good, single), [good, single]);
  const near = useMemo(() => neighbours(stored, 4, single), [stored, single]);
  const middle = near[4].exact;
  const z = useGlide(zoom / 100, 5);
  const gap = gapAt(stored, single);
  const read = readExact(source);
  const type = (s: string) => { setSource(s); setRefused(false); const v = readExact(s); if (v) setGood(v); };
  const off = subQ(middle, good);
  const same = cmpQ(middle, good) === 0;
  const bits = bitsOf(stored, single);
  const [e0, e1] = single ? [1, 9] : [1, 12];
  useWheelZoom(box, ({ factor }) => { const next = clamp(zoom + Math.log2(factor) * 6, 0, 100); if (next === zoom) return false; setZoom(next); return true; });
  // From a view as wide as the number itself down to eight steps between neighbours.
  const wide = Math.max(Math.abs(stored) * 2, gap * 8, 1e-300);
  const span = wide * (gap * 7 / wide) ** (z / FULL);
  const flip = (i: number) => {
    const b = bits.slice(0, i) + (bits[i] === '1' ? '0' : '1') + bits.slice(i + 1);
    const v = fromBits(b);
    // The last few values before infinity have no neighbours to show.
    const over = !(Math.abs(v) < (single ? 1e38 : 1e307));
    setRefused(over);
    if (over) return;
    const e = exact(v);
    setGood(e);
    setSource(e.d === BigInt(1) ? (e.n.toString().length <= 25 ? String(e.n) : String(v)) : String(v));
  };
  const steps = same ? 0 : Math.abs(toNumber(off)) / gap;
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          height={() => 230}
          label={`The number line around ${source}. The nearest stored value is off by ${toNumber(off).toExponential(2)}, and stored values are ${gap.toExponential(2)} apart.`}
          draw={(ctx, w, h) => {
            const y = 118;
            const u = (w - 30) / span;
            const X = (d: number) => w / 2 + d * u;
            line(ctx, 0, y, w, y, INK.axis, 1.5);
            const px = gap * u;
            if (px < 5) {
              // Too close to tell apart: a band, darker as they crowd together.
              ctx.fillStyle = fade(INK.one, 0.28);
              ctx.fillRect(0, y - 15, w, 30);
              label(ctx, 'stored values, too close to tell apart', w / 2, y + 34, INK.one, 'center', SMALL);
            } else {
              near.forEach((n, i) => {
                const x = X(toNumber(subQ(n.exact, middle)));
                if (x < -20 || x > w + 20) return;
                line(ctx, x, y - 26, x, y + 26, i === 4 ? INK.two : INK.one, i === 4 ? 4 : 2.5);
                if (i !== 4 && px > 40) { const k = i - 4; label(ctx, `${k > 0 ? '+' : '−'}${Math.abs(k)}`, x, y + 40, INK.one, 'center', SMALL); }
              });
              if (px > 24) {
                const [a, b] = [X(0), X(toNumber(subQ(near[5].exact, middle)))];
                line(ctx, a, y + 58, b, y + 58, INK.dim, 1.5);
                line(ctx, a, y + 54, a, y + 62, INK.dim, 1.5);
                line(ctx, b, y + 54, b, y + 62, INK.dim, 1.5);
                label(ctx, 'one step', (a + b) / 2, y + 73, INK.dim, 'center', SMALL);
              }
              const half = X(toNumber(subQ(near[5].exact, middle)) / 2);
              const back = X(toNumber(subQ(near[3].exact, middle)) / 2);
              ctx.fillStyle = fade(INK.two, 0.13);
              ctx.fillRect(back, y - 26, half - back, 52);
            }
            const x = X(-toNumber(off));
            line(ctx, x, 40, x, y, INK.out, 1.5);
            glow(ctx, x, y, 5, INK.out);
            label(ctx, 'what you typed', clamp(x, 46, w - 46), 30, INK.out, 'center', BOLD);
            if (px >= 5) { disc(ctx, X(0), y, 4, INK.two); label(ctx, 'what is stored', clamp(X(0), 46, w - 46), 76, INK.two, 'center', BOLD); }
            label(ctx, `this view is ${span.toExponential(1).replace('e', ' × 10^').replace('+', '')} wide`.replace(/\^(-?\d+)/, (_, e: string) => [...e].map((c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]).join('')), w - 8, h - 10, INK.dim, 'right', SMALL);
          }}
        />
      </div>
      <Legend>
        <Key colour={INK.out}>the number you typed</Key>
        <Key colour={INK.two}>the stored value, and all that rounds to it</Key>
        <Key colour={INK.one}>its neighbours</Key>
      </Legend>
      <DemoControls>
        <TextField label="A decimal or a fraction" value={source} onChange={type} problem={read ? null : 'Type something like 0.1, 1/3 or 1000000.1'} max={50} />
        <div className="flex flex-wrap gap-2">{SAMPLES.map((s) => <ActionButton key={s} onClick={() => type(s)}>{s}</ActionButton>)}</div>
        <OptionGroup aria-label="Format" value={kind} onValueChange={setKind} options={[{ value: 'double', label: 'double, 64 bits' }, { value: 'single', label: 'single, 32 bits' }]} />
        <LabeledSlider label="Magnifier" value={zoom} min={0} max={100} displayValue={`${Math.round(zoom)}%`} onValueChange={setZoom} />
        <div>
          <p className="mb-1.5 text-sm font-medium">The {bits.length} bits. Tap one to flip it</p>
          <div className="flex flex-wrap gap-[2px]" role="group" aria-label="Bits">
            {[...bits].map((b, i) => (
              <button key={i} type="button" onClick={() => flip(i)} aria-label={`${i < e0 ? 'Sign' : i < e1 ? 'Exponent' : 'Fraction'} bit ${i + 1}, now ${b}`} className={`h-8 min-w-[22px] rounded font-mono text-xs font-semibold text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white ${b === '0' ? 'opacity-45' : ''}`} style={{ background: i < e0 ? INK.bad : i < e1 ? INK.two : INK.one }}>{b}</button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">Rose: the sign. Amber: the exponent. Cyan: the fraction.</p>
        </div>
        {refused ? <Callout tone="rose">Flipping that bit would lead to infinity, to “not a number” or to the last few values before them. The bits were left as they are.</Callout> : null}
        <Callout tone={same ? 'emerald' : undefined}>
          {same ? <><strong>This number is stored exactly.</strong> Its bottom, in lowest terms, is a power of 2, and it fits into the {single ? 24 : 53} binary digits that there are.</>
            : <><strong>The stored value is not the number you typed.</strong> It is too {off.n > BigInt(0) ? 'large' : 'small'} by {small(Math.abs(toNumber(off)))}, which is {steps < 0.01 ? 'less than a hundredth' : `${steps.toFixed(2)}`} of a step. The nearest neighbours are {small(gap)} apart here.</>}
        </Callout>
        <Rows>
          <Row name="stored, in decimals">{cut(fullDecimal(middle))}</Row>
          <Row name="stored, as a fraction">{(() => { const t = textQ(middle); return t.length > 60 ? `a fraction with ${String(absBig(middle.n)).length} digits above and ${String(middle.d).length} below` : t; })()}</Row>
          <Row name="what a program shows">{sgn(String(stored))}</Row>
        </Rows>
        <DemoNote>All differences are worked out with exact fractions, not with the numbers that are being looked at. A program shows the shortest decimal that leads back to the same stored value, which is why 0.1 looks innocent.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
