'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { addPlaces, doubling, lattice, mergeRoman, roman, type ScriptId } from '@/lib/number-systems/numerals';
import { BIG, BOLD, Callout, comma, fade, INK, Key, label, LabeledSlider, Legend, line, PlayButtons, roundRect, SMALL, stamp, Stage, useSimLoop } from '../shared/kit';
import { digitBlock, layout, put } from './glyphs';

type Way = ScriptId;
const WAYS: { id: Way; name: string; op: '+' | '×'; most: number }[] = [
  { id: 'egypt', name: 'Egypt: doubling', op: '×', most: 99 },
  { id: 'rome', name: 'Rome: pouring together', op: '+', most: 1500 },
  { id: 'babylon', name: 'Babylon: base 60', op: '+', most: 9999 },
  { id: 'maya', name: 'Maya: base 20', op: '+', most: 7999 },
  { id: 'china', name: 'Rods: base 10', op: '+', most: 9999 },
  { id: 'india', name: 'Our digits: lattice', op: '×', most: 999 },
];
const START: Record<Way, [number, number]> = { egypt: [13, 24], rome: [149, 78], babylon: [1935, 1287], maya: [1957, 463], china: [6478, 3785], india: [347, 58] };
const BASE: Partial<Record<Way, number>> = { babylon: 60, maya: 20, china: 10 };
export function OldSumsDemo() {
  const [way, setWay] = useState<Way>('egypt');
  const [a, setA] = useState(START.egypt[0]);
  const [b, setB] = useState(START.egypt[1]);
  const [step, setStep] = useState(9);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLCanvasElement>(null);
  const due = useRef(0);
  const info = WAYS.find((w) => w.id === way)!;
  const base = BASE[way];
  const dbl = doubling(a, b);
  const merged = mergeRoman(a, b);
  const add = addPlaces(a, b, base ?? 10);
  const lat = lattice(a, b);
  const steps = way === 'egypt' ? dbl.rows.length + 1 : way === 'rome' ? merged.length - 1 : way === 'india' ? lat.a.length * lat.b.length + lat.carried.length : add.sum.length;
  const at = Math.min(step, steps);
  useSimLoop((dt) => { due.current += dt; if (due.current > 0.9) { due.current = 0; if (at >= steps) setRunning(false); else setStep(at + 1); } }, running, box);
  const pick = (w: Way) => { setWay(w); [setA, setB].forEach((f, i) => f(START[w][i])); setStep(w === 'india' ? 6 : 2); setRunning(false); };
  const result = info.op === '+' ? a + b : a * b;
  const done = at >= steps;
  const n = add.sum.length;
  const place = n - 1 - Math.min(at - 1, n - 1);
  const said = (): string => {
    if (way === 'egypt') return at === 0 ? `Start with 1 and ${b}.` : at <= dbl.rows.length ? `Double both columns until the first would pass ${a}.` : `${dbl.rows.filter((r) => r.used).map((r) => r.power).join(' + ')} = ${a}, so the marked lines of the second column add up to ${dbl.product}.`;
    if (way === 'rome') return `${merged[at].note}.`;
    if (way === 'india') return at <= lat.a.length * lat.b.length ? 'Each cell holds one product of two digits, the tens above its slanting line and the ones below.' : done ? `All diagonals are added. Read the answer down the side and along the bottom: ${comma(result)}.` : 'Now add along the slanting strips, from the last one on, and carry the tens into the next.';
    if (at === 0) return 'The two numbers stand place under place.';
    const v = add.raw[place] + add.carries[place];
    return `In this place: ${add.a[place]} + ${add.b[place]}${add.carries[place] ? ' + 1 carried' : ''} = ${v}. ${v >= base! ? `That is ${base} and ${v - base!}, so write ${v - base!} and carry 1.` : 'Nothing to carry.'}`;
  };
  return (
    <DemoFrame>
      <Stage
        canvasRef={box}
        height={() => (way === 'egypt' ? 62 + 42 * (dbl.rows.length + 1) : way === 'rome' ? 60 + 34 * merged.length : 330)}
        label={`${a} ${info.op} ${b} in the way of ${info.name}: ${said()}`}
        draw={(ctx, w, h) => {
          if (way === 'egypt') {
            const mid = w * 0.38;
            label(ctx, 'doublings of 1', mid / 2 + 8, 16, INK.dim, 'center', SMALL);
            label(ctx, `doublings of ${b}`, (mid + w) / 2, 16, INK.dim, 'center', SMALL);
            dbl.rows.forEach((r, i) => {
              if (i > at) return;
              const y = 30 + 42 * i;
              const on = done && r.used;
              if (on) { ctx.fillStyle = fade(INK.good, 0.16); ctx.fillRect(4, y, w - 8, 40); label(ctx, '✓', 14, y + 20, INK.good, 'center', BOLD); }
              put(ctx, layout('egypt', r.power), 24, y + 3, mid - 60, 34, done && !r.used ? fade(INK.two, 0.35) : INK.two, 12);
              label(ctx, String(r.power), mid - 6, y + 20, INK.dim, 'right', SMALL);
              put(ctx, layout('egypt', r.value), mid + 8, y + 3, w - mid - 62, 34, done && !r.used ? fade(INK.one, 0.35) : INK.one, 12);
              label(ctx, String(r.value), w - 8, y + 20, INK.dim, 'right', SMALL);
            });
            if (done) { const y = 34 + 42 * dbl.rows.length; line(ctx, 8, y, w - 8, y, INK.axis, 1.5); put(ctx, layout('egypt', dbl.product), mid + 8, y + 5, w - mid - 62, 36, INK.good, 12); label(ctx, String(dbl.product), w - 8, y + 23, INK.good, 'right', BOLD); }
            return;
          }
          if (way === 'rome') {
            merged.forEach((m, i) => {
              if (i > at) return;
              const y = 32 + 34 * i;
              let size = 20;
              do { ctx.font = `600 ${size}px Georgia, serif`; size--; } while (size > 10 && ctx.measureText(m.text).width > w - 24);
              label(ctx, m.text, w / 2, y, i === at ? INK.two : fade(INK.exact, 0.6), 'center', ctx.font);
            });
            label(ctx, `${a} + ${b}${done ? ` = ${result}` : ''}`, w / 2, h - 14, INK.dim, 'center', SMALL);
            return;
          }
          if (way === 'india') {
            const [ca, cb] = [lat.a.length, lat.b.length];
            const s = Math.min(78, (w - 90) / ca, (h - 90) / cb);
            const [x0, y0] = [(w - s * ca) / 2, 44];
            const cells = ca * cb;
            const found = Math.max(0, at - cells);
            // Strips worth 10^k, the shown one marked.
            lat.a.forEach((d, i) => label(ctx, String(d), x0 + s * (i + 0.5), y0 - 16, INK.one, 'center', BIG));
            lat.b.forEach((d, j) => label(ctx, String(d), x0 + s * ca + 18, y0 + s * (j + 0.5), INK.two, 'center', BIG));
            lat.cells.forEach((row, j) => row.forEach(([t, o], i) => {
              const [x, y] = [x0 + s * i, y0 + s * j];
              const k = ca - 1 - i + cb - 1 - j;
              ctx.strokeStyle = INK.axis;
              ctx.lineWidth = 1.5;
              ctx.strokeRect(x, y, s, s);
              if (found) for (const [p, up] of [[k, false], [k + 1, true]] as const) if (p === found - 1) { ctx.fillStyle = fade(INK.good, 0.25); ctx.beginPath(); ctx.moveTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(up ? x : x + s, up ? y : y + s); ctx.fill(); }
              line(ctx, x + s, y, x, y + s, INK.axis, 1);
              if (j * ca + i < at) { label(ctx, String(t), x + s * 0.28, y + s * 0.3, INK.exact, 'center', BOLD); label(ctx, String(o), x + s * 0.72, y + s * 0.72, INK.exact, 'center', BOLD); }
            }));
            // The digits: along the bottom from the last, then up the side.
            lat.carried.forEach((d, k) => { if (k >= found) return; const [x, y] = k < ca ? [x0 + s * (ca - 1 - k) + s * 0.28, y0 + s * cb + 18] : [x0 - 18, y0 + s * (cb - 1 - (k - ca)) + s * 0.72]; label(ctx, String(d), x, y, INK.good, 'center', BIG); });
            return;
          }
          const cw = Math.min(110, (w - 60) / n);
          const x0 = (w - 44 - cw * n) / 2 + 44;
          const rows = [54, 128, 226];
          const worth = (i: number) => base! ** (n - 1 - i);
          ['', '+', '='].forEach((s, r) => label(ctx, s, 22, rows[r] + 32, INK.dim, 'center', BIG));
          line(ctx, 10, 214, w - 10, 214, INK.axis, 1.5);
          for (let i = 0; i < n; i++) {
            const x = x0 + cw * i;
            const seen = n - 1 - i < at;
            if (i === place && at > 0) { ctx.fillStyle = fade(INK.good, 0.12); ctx.fillRect(x, 28, cw, 280); }
            label(ctx, comma(worth(i)), x + cw / 2, 14, INK.dim, 'center', SMALL);
            if (add.carries[i] && n - 1 - i <= at) { roundRect(ctx, x + cw / 2 - 11, 30, 22, 20, 6); ctx.fillStyle = INK.out; ctx.fill(); stamp(ctx, '+1', x + cw / 2, 41, '#0a0a1a', SMALL); }
            const p = n - 1 - i;
            const lead = (v: number[]) => v.slice(0, i + 1).every((d) => d === 0) && i < n - 1;
            const cell = (d: number, y: number, c: string) => { put(ctx, digitBlock(way, d, p), x + 6, y, cw - 12, 60, c, 18); label(ctx, String(d), x + cw - 6, y + 60, INK.dim, 'right', '10px ui-sans-serif, system-ui, sans-serif'); };
            if (!lead(add.a)) cell(add.a[i], rows[0], INK.one);
            if (!lead(add.b)) cell(add.b[i], rows[1], INK.two);
            if (seen) cell(add.sum[i], rows[2], INK.good);
          }
        }}
      />
      <Legend>
        <Key colour={INK.one}>{way === 'egypt' ? 'second factor' : way === 'rome' ? 'done before' : 'first number'}</Key>
        <Key colour={INK.two}>{way === 'egypt' ? 'powers of two' : way === 'rome' ? 'this step' : 'second number'}</Key>
        <Key colour={INK.good}>the answer</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Way of calculating" value={way} onValueChange={pick} options={WAYS.map((w) => ({ value: w.id, label: w.name }))} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="First number" value={a} min={1} max={info.most} displayValue={way === 'rome' ? `${a}, ${roman(a)}` : comma(a)} onValueChange={(v) => { setA(v); setRunning(false); }} />
          <LabeledSlider label="Second number" value={b} min={1} max={info.most} displayValue={way === 'rome' ? `${b}, ${roman(b)}` : comma(b)} onValueChange={(v) => { setB(v); setRunning(false); }} />
        </div>
        <LabeledSlider label="Step" value={at} min={0} max={steps} displayValue={`${at} of ${steps}`} onValueChange={(v) => { setRunning(false); setStep(v); }} />
        <PlayButtons running={running} onToggle={() => { if (done) setStep(0); setRunning(!running); }} onReset={() => { setRunning(false); setStep(0); }} resetLabel="From the start" />
        <Callout tone={done ? 'emerald' : undefined}>{said()} {done ? <strong>{comma(a)} {info.op} {comma(b)} = {comma(result)}</strong> : null}</Callout>
        <DemoNote>{way === 'egypt' ? 'Doubling is described in the Rhind papyrus. It is the way a computer multiplies, in base two.' : way === 'rome' ? 'In practice Romans did their sums with pebbles on a board and used the letters to write the result.' : way === 'india' ? 'This layout is found in Arabic and later in European books from the thirteenth century on.' : `A place overflows when it reaches ${base}. The method is the one you know, and only the base is different.`}{way === 'maya' ? ' Here the places stand side by side, so that the sum can be followed. On the monuments they are stacked, and in dates the third place is worth 18 × 20 days.' : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
