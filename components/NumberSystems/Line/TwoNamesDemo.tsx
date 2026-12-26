'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { textQ, toNumber } from '@/lib/real-analysis/rational';
import { cutOff, otherName, readTail } from '@/lib/number-systems/line';
import { Callout, fade, INK, Key, label, LabeledSlider, Legend, Pair, Panel, SMALL, Stage, TextField } from '../shared/kit';

const EXAMPLES: { text: string; base: number }[] = [{ text: '0.(9)', base: 10 }, { text: '0.25', base: 10 }, { text: '0.1(6)', base: 10 }, { text: '0.(1)', base: 2 }, { text: '0.(2)', base: 3 }, { text: '0.(142857)', base: 10 }];
/** Fills a square with a number between 0 and 1: each digit takes that many strips of what the digit before left open. */
function fillSquare(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, digits: readonly number[], base: number, shown: number, hue: string) {
  let [x0, y0, w, h] = [x, y, s, s];
  for (let k = 0; k < shown && k < digits.length; k++) {
    const flat = k % 2 === 1;
    const d = digits[k];
    ctx.fillStyle = fade(hue, 0.85 - 0.12 * (k % 4));
    if (flat) ctx.fillRect(x0, y0, w, (h * d) / base); else ctx.fillRect(x0, y0, (w * d) / base, h);
    if ((flat ? h : w) / base > 3) {
      ctx.strokeStyle = 'rgba(10, 10, 26, 0.65)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= base; i++) { ctx.beginPath(); if (flat) { ctx.moveTo(x0, y0 + (i * h) / base); ctx.lineTo(x0 + w, y0 + (i * h) / base); } else { ctx.moveTo(x0 + (i * w) / base, y0); ctx.lineTo(x0 + (i * w) / base, y0 + h); } ctx.stroke(); }
    }
    if (flat) { y0 += (h * d) / base; h /= base; } else { x0 += (w * d) / base; w /= base; }
  }
  ctx.strokeStyle = INK.exact;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, s, s);
}
/** Digits after the point, as many as asked for. */
const after = (start: string, cycle: string, places: number) => [...cutOff(start, cycle, places).split('.')[1]].map(Number);
const wrote = (start: string, cycle: string) => { const dec = start.split('.')[1] ?? ''; const lead = `${start.split('.')[0]}.${dec}`; return cycle ? `${lead}${cycle.repeat(Math.max(1, Math.ceil(4 / cycle.length)))}…` : lead.replace(/\.$/, ''); };
export function TwoNamesDemo() {
  const [source, setSource] = useState('0.(9)');
  const [base, setBase] = useState(10);
  const [shown, setShown] = useState(3);
  const [gap, setGap] = useState(4);
  const read = readTail(source, base);
  const ok = typeof read !== 'string';
  const other = ok ? otherName(read.start, read.cycle, base) : null;
  const second = other ? readTail(other, base) : null;
  const inside = ok && toNumber(read.value) <= 1;
  const need = gap + 1;
  const square = (start: string, cycle: string, hue: string, whole: boolean) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const s = Math.min(w - 24, h - 44);
    const x = (w - s) / 2;
    if (whole) { ctx.fillStyle = fade(hue, 0.85); ctx.fillRect(x, 10, s, s); ctx.strokeStyle = INK.exact; ctx.strokeRect(x, 10, s, s); } else fillSquare(ctx, x, 10, s, after(start, cycle, Math.max(1, shown)), base, shown, hue);
    label(ctx, whole ? 'all of it' : `cut off after ${shown} ${shown === 1 ? 'digit' : 'digits'}: ${cutOff(start, cycle, shown).slice(0, 26)}`, w / 2, h - 16, INK.text, 'center', SMALL);
  };
  const full = (r: Exclude<typeof read, string>) => r.start.split('.')[0] !== '0';
  return (
    <DemoFrame>
      <Pair>
        <Panel title={ok ? `${wrote(read.start, read.cycle)} as an area` : 'Your number as an area'} tone={INK.one}>
          <Stage height={(w) => Math.min(330, w)} label={ok ? `A square filled up to ${wrote(read.start, read.cycle)} of its area, digit by digit` : 'Nothing to draw'} draw={(ctx, w, h) => { if (!ok) return label(ctx, 'waiting for a number', w / 2, h / 2, INK.dim, 'center'); if (!inside) return label(ctx, 'too large for one square', w / 2, h / 2, INK.dim, 'center'); square(read.start, read.cycle, INK.one, full(read))(ctx, w, h); }} />
        </Panel>
        <Panel title={other && second && typeof second !== 'string' ? `Its other name, ${wrote(second.start, second.cycle)}` : 'Its other name'} tone={INK.two}>
          <Stage height={(w) => Math.min(330, w)} label={other ? `The same area, written as ${other}` : 'This number has only one name'} draw={(ctx, w, h) => { if (!ok || !second || typeof second === 'string') return label(ctx, ok ? 'there is none' : '', w / 2, h / 2, INK.dim, 'center'); if (!inside) return label(ctx, 'too large for one square', w / 2, h / 2, INK.dim, 'center'); square(second.start, second.cycle, INK.two, full(second))(ctx, w, h); }} />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.one}>the numeral that you typed</Key>
        <Key colour={INK.two}>the other numeral for the same number</Key>
      </Legend>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="A numeral; the part in brackets repeats for ever" value={source} onChange={setSource} problem={ok ? null : read} max={24} mono />
          <LabeledSlider label="Base" value={base} min={2} max={10} onValueChange={setBase} />
        </div>
        <div className="flex flex-wrap gap-2">{EXAMPLES.map((e) => <ActionButton key={e.text + e.base} onClick={() => { setSource(e.text); setBase(e.base); }}>{e.text}{e.base === 10 ? '' : ` in base ${e.base}`}</ActionButton>)}</div>
        <LabeledSlider label="Digits filled in" value={shown} min={0} max={8} onValueChange={setShown} />
        {ok ? (
          <Callout>
            {other && second && typeof second !== 'string'
              ? <><strong>{wrote(read.start, read.cycle)} and {wrote(second.start, second.cycle)} are the same number, {textQ(read.value)}.</strong> The areas are filled in differently, and once all the digits are there they are equal. Exactly, not nearly.</>
              : <><strong>{wrote(read.start, read.cycle)} is {textQ(read.value)}</strong>, and in base {base} this number has only one name. {read.cycle ? `Only a fraction whose digits come to an end has a second name, one that ends in ${base - 1}${base - 1}${base - 1}…` : ''}</>}
          </Callout>
        ) : null}
        <LabeledSlider label={`You think that a row of ${base - 1}s leaves a gap. How small is it? One over ${base} to the power`} value={gap} min={1} max={60} onValueChange={setGap} />
        <Callout>
          If there were a gap of 1/{base}<sup>{gap}</sup> between 0.{base - 1}{base - 1}{base - 1}… and 1, it would have to survive all the digits. But after {need} of them, only 1/{base}<sup>{need}</sup> is left, which is less than your gap. Name a smaller gap, and I will name a longer row. The only gap that no row can beat is 0.
        </Callout>
        <DemoNote>In base {base}, each digit fills that many of the {base} strips that the digit before it left open. The value is worked out exactly: if the block that repeats has k digits, multiplying by {base}<sup>k</sup> moves the tail onto itself, and subtracting leaves whole numbers.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
