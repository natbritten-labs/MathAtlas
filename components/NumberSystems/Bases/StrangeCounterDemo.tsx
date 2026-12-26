'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { LIMIT, NEGATIVES, worth, write, type BaseId } from '@/lib/number-systems/bases';
import { arrow, BOLD, Callout, clamp, comma, disc, fade, INK, Key, label, LabeledSlider, Legend, line, makeView, MONO, PlayButtons, roundRect, sgn, SMALL, stamp, Stage, useSimLoop } from '../shared/kit';

const BASES: { id: BaseId; label: string; about: string; digits: string }[] = [
  { id: 'ten', label: 'ten', about: 'Each place is worth ten times the one after it.', digits: '0 to 9' },
  { id: 'minustwo', label: '−2', about: 'Places are worth 1, −2, 4, −8, 16 and so on. Negative numbers need no sign.', digits: '0 and 1' },
  { id: 'minusten', label: '−10', about: 'Places are worth 1, −10, 100, −1000 and so on. Again no minus sign is ever written.', digits: '0 to 9' },
  { id: 'balanced', label: 'balanced three', about: 'Places are worth 1, 3, 9, 27, and a digit may be −1, written T. To change the sign of a number, swap 1 and T.', digits: 'T, 0 and 1' },
  { id: 'factorial', label: 'factorials', about: 'Places are worth 1, 2, 6, 24, 120: each time a larger factor. The digit in place k may be as large as k.', digits: '0 to k in place k' },
  { id: 'golden', label: 'golden ratio', about: 'Places are worth powers of φ = 1.618…, which is not even a fraction. Still every whole number comes out with finitely many digits, some of them after the point.', digits: '0 and 1, never two 1s in a row' },
  { id: 'twindragon', label: 'i − 1', about: 'Places are worth powers of the complex number i − 1. Every whole number, and every a + bi with whole a and b, is a row of 0s and 1s.', digits: '0 and 1' },
];
const show = (d: number) => (d < 0 ? 'T' : String(d));
const place = (id: BaseId, k: number): string => {
  if (id === 'golden') return ['1', 'φ'][k] ?? `φ^${sgn(k)}`;
  if (id === 'twindragon') { const [a, b] = worth(id, k); return `${a || !b ? sgn(a) : ''}${b ? `${b < 0 ? '−' : a ? '+' : ''}${Math.abs(b) === 1 ? '' : Math.abs(b)}i` : ''}`; }
  const v = worth(id, k)[0];
  return Math.abs(v) >= 1e6 ? `${sgn(Math.sign(v) < 0 ? '-' : '')}${Math.abs(v) / 1e6}m` : Math.abs(v) >= 10000 ? `${sgn(v / 1000)}k` : sgn(v);
};
const RANGE = 200;
export function StrangeCounterDemo() {
  const [id, setId] = useState<BaseId>('minustwo');
  const [n, setN] = useState(23);
  const [running, setRunning] = useState(false);
  const [pace, setPace] = useState(3);
  const box = useRef<HTMLCanvasElement>(null);
  const due = useRef(0);
  const low = NEGATIVES[id] ? -RANGE : 0;
  const base = BASES.find((b) => b.id === id)!;
  useSimLoop((dt) => {
    due.current += dt * pace;
    if (due.current < 1) return;
    const k = Math.floor(due.current);
    due.current -= k;
    setN((v) => (v + k > LIMIT ? low : v + k));
  }, running, box);
  const d = write(id, n);
  const before = write(id, n - 1 < low ? low : n - 1);
  const old = new Map(before.places.map((p, i) => [p, before.digits[i]]));
  const changed = d.places.filter((p, i) => (old.get(p) ?? 0) !== d.digits[i]).length;
  const used = d.digits.map((v, i) => ({ v, k: d.places[i], w: worth(id, d.places[i]) })).filter((t) => t.v !== 0);
  const flat = id !== 'twindragon';
  const numeral = d.digits.map((v, i) => `${d.places[i] === -1 && id === 'golden' ? '.' : ''}${show(v)}`).join('');
  const pick = (v: BaseId) => { setId(v); if (!NEGATIVES[v] && n < 0) setN(-n); };
  return (
    <DemoFrame>
      <Stage
        canvasRef={box}
        height={(w) => (flat ? 268 : Math.min(470, 150 + w * 0.75))}
        label={`${n} in base ${base.label}: ${numeral}`}
        draw={(ctx, w, h) => {
          const count = d.digits.length;
          const cw = Math.min(46, (w - 20) / count);
          const x0 = (w - cw * count) / 2;
          d.digits.forEach((v, i) => {
            const k = d.places[i];
            const fresh = (old.get(k) ?? 0) !== v;
            const x = x0 + i * cw;
            roundRect(ctx, x + 1.5, 30, cw - 3, 48, 6);
            ctx.fillStyle = v ? (fresh ? INK.one : fade(INK.one, 0.55)) : fresh ? '#475569' : '#1e293b';
            ctx.fill();
            stamp(ctx, show(v), x + cw / 2, 55, v ? '#0a0a1a' : INK.text, `600 ${Math.round(clamp(cw * 0.6, 11, 26))}px ui-monospace, Menlo, monospace`);
            if (k === 0 && id === 'golden' && i < count - 1) disc(ctx, x + cw, 74, 3.5, INK.exact);
            if (cw >= 25 || i % Math.ceil(25 / cw) === 0 || i === count - 1) {
              const [name, up] = place(id, k).split('^');
              ctx.font = SMALL;
              const wide = ctx.measureText(name).width;
              if (cw >= 25 || !up) { stamp(ctx, name, x + cw / 2 - (up ? 4 : 0), 91, INK.dim, SMALL); if (up) stamp(ctx, up, x + cw / 2 - 2 + wide / 2, 86, INK.dim, '10px ui-sans-serif, system-ui, sans-serif', 'left'); }
            }
          });
          label(ctx, 'what each place is worth is written below it', 8, 13, INK.dim, 'left', SMALL);
          // The walk: one step for each digit that is not 0, from 0 to the number.
          if (flat) {
            const stops = [0];
            for (const t of used) stops.push(stops[stops.length - 1] + t.v * t.w[0]);
            const [lo, hi] = [Math.min(...stops), Math.max(...stops)];
            const pad = (hi - lo || 1) * 0.08;
            const X = (v: number) => 14 + ((v - lo + pad) / (hi - lo + 2 * pad)) * (w - 28);
            const y0 = 122;
            const step = Math.min(17, 100 / Math.max(1, used.length));
            line(ctx, X(0), y0 - 6, X(0), y0 + step * used.length + 8, INK.axis, 1, [3, 4]);
            line(ctx, X(n), y0 - 6, X(n), y0 + step * used.length + 8, INK.out, 1.5, [3, 4]);
            used.forEach((t, i) => arrow(ctx, X(stops[i]), y0 + i * step, X(stops[i + 1]), y0 + i * step, t.v * t.w[0] < 0 ? INK.bad : INK.good, 3, 8));
            label(ctx, '0', X(0), h - 14, INK.dim, 'center', SMALL);
            if (Math.abs(X(n) - X(0)) > 18) label(ctx, comma(n), X(n), h - 14, INK.out, 'center', BOLD);
          } else {
            const stops: [number, number][] = [[0, 0]];
            for (const t of used) { const p = stops[stops.length - 1]; stops.push([p[0] + t.w[0], p[1] + t.w[1]]); }
            const [xs, ys] = [stops.map((p) => p[0]), stops.map((p) => p[1])];
            const [cx, cy] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
            const reach = 0.62 * Math.max(4, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
            const v = makeView(w, h - 110, reach, cx, cy);
            const Y = (t: number) => v.Y(t) + 104;
            line(ctx, 0, Y(0), w, Y(0), INK.axis);
            line(ctx, v.X(0), 104, v.X(0), h, INK.axis);
            stops.slice(1).forEach((p, i) => arrow(ctx, v.X(stops[i][0]), Y(stops[i][1]), v.X(p[0]), Y(p[1]), fade(INK.good, 0.95), 2.6, 8));
            disc(ctx, v.X(0), Y(0), 4, INK.dim);
            disc(ctx, v.X(n), Y(0), 6, INK.out);
            label(ctx, comma(n), v.X(n), Y(0) + 17, INK.out, 'center', BOLD);
            label(ctx, 'imaginary', v.X(0) + 6, 112, INK.dim, 'left', SMALL);
          }
        }}
      />
      <Legend>
        <Key colour={INK.one}>digits; the bright ones have just changed</Key>
        <Key colour={INK.good}>{flat ? 'a step up' : 'the steps, one for each 1'}</Key>
        {flat && NEGATIVES[id] ? <Key colour={INK.bad}>a step down</Key> : null}
        <Key colour={INK.out}>the number</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Base" value={id} onValueChange={pick} options={BASES.map((b) => ({ value: b.id, label: b.label }))} />
        <PlayButtons running={running} onToggle={() => { due.current = 0; setRunning(!running); }} onReset={() => { setRunning(false); setN(0); }} resetLabel="Back to 0">
          <ActionButton onClick={() => { setRunning(false); setN(Math.max(low, n - 1)); }} disabled={n <= low}>One less</ActionButton>
          <ActionButton onClick={() => { setRunning(false); setN(Math.min(LIMIT, n + 1)); }}>One more</ActionButton>
        </PlayButtons>
        <LabeledSlider label="The number" value={clamp(n, low, RANGE)} min={low} max={RANGE} displayValue={comma(n)} onValueChange={(v) => { setRunning(false); setN(v); }} />
        <LabeledSlider label="Counting speed" value={pace} min={1} max={60} displayValue={`${pace} a second`} onValueChange={setPace} />
        <Callout>
          <strong className="break-all">{sgn(n)} is <span style={{ fontFamily: MONO.split('px ')[1] }}>{numeral}</span>.</strong>{' '}
          {base.about}{n > low ? ` In the step from ${sgn(n - 1)} to ${sgn(n)}, ${changed} ${changed === 1 ? 'place' : 'places'} changed.` : ''}
        </Callout>
        <DemoNote>Digits: {base.digits}. Each arrow is one digit times the worth of its place, from the highest place down. The arrows of every numeral end exactly at the number. {id === 'golden' ? 'The digits are found with exact arithmetic on a + bφ, not with rounded decimals.' : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
