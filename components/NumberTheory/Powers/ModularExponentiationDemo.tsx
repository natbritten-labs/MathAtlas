'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { parseBig, showBig } from '@/lib/number-theory/big';
import { squaringLadder } from '@/lib/number-theory/orbits';
import { Board, Caption, Key, Reading, Readings, Stage, TextField, clamp, count, dot, plural, segment, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const PRESETS = [
  { value: 'record', label: 'The record prime’s last digits', b: '2', e: '136279841', m: '10^12' },
  { value: 'tower', label: '7 to a quintillion', b: '7', e: '10^18', m: '10^10' },
  { value: 'fermat', label: 'Fermat’s test', b: '3', e: '2^127-2', m: '2^127-1' },
  { value: 'small', label: 'A small one', b: '5', e: '117', m: '19' },
] as const;

/** Enormous powers by repeated squaring, one rung per binary digit. */
export function ModularExponentiationDemo() {
  const [raw, setRaw] = useState<{ b: string; e: string; m: string }>({ b: '2', e: '136279841', m: '10^12' });
  const [good, setGood] = useState({ b: BigInt(2), e: BigInt(136279841), m: BigInt(10) ** BigInt(12) });
  const [pick, setPick] = useState(99);
  const fields = { b: parseBig(raw.b, 40), e: parseBig(raw.e, 40), m: parseBig(raw.m, 40) };
  const set = (next: typeof raw) => {
    setRaw(next);
    const [b, e, m] = [parseBig(next.b, 40), parseBig(next.e, 40), parseBig(next.m, 40)];
    if ('value' in b && 'value' in e && 'value' in m && m.value > BigInt(1)) { setGood({ b: b.value, e: e.value, m: m.value }); setPick(999); }
  };
  const steps = useMemo(() => squaringLadder(good.b, good.e, good.m), [good]);
  const at = clamp(pick, 0, steps.length - 1);
  const ones = steps.filter((s) => s.bit).length;
  const answer = steps[steps.length - 1].value;
  const step = steps[at];
  const height = (v: bigint) => Number((v * BigInt(10000)) / good.m) / 10000;
  const chosen = PRESETS.find((p) => p.b === raw.b && p.e === raw.e && p.m === raw.m)?.value ?? '';
  // Digits of b^e itself, which nobody writes out.
  const digits = good.b > BigInt(1) ? Number(good.e) * Math.log10(Number(good.b)) + 1 : 1;
  const longAs = digits < 1e6 ? `${count(Math.floor(digits))}` : digits < 1e15 ? `about ${count(Math.round(digits / 10 ** (Math.floor(Math.log10(digits)) - 2)) * 10 ** (Math.floor(Math.log10(digits)) - 2))}` : `about 10^${Math.floor(Math.log10(digits))}`;
  return (
    <DemoFrame>
      <Board>
        <Caption>One rung for each binary digit of the exponent. Height is the running answer as a share of the clock.</Caption>
        <Stage
          height="clamp(250px, 44vw, 350px)"
          label={`${steps.length} rungs of repeated squaring; rung ${at + 1} chosen.`}
          deps={[steps, at]}
          onDrag={(p) => setPick(clamp(Math.floor(((p.x - 10) / (p.w - 20)) * steps.length), 0, steps.length - 1))}
          onNudge={(r) => setPick(clamp(at + r, 0, steps.length - 1))}
          draw={(ctx, w, h) => {
            const s = (w - 20) / steps.length;
            const [top, bottom] = [14, h - 58];
            const x = (i: number) => 10 + (i + 0.5) * s;
            const y = (v: bigint) => bottom - height(v) * (bottom - top);
            ctx.fillStyle = alpha(INK.white, 0.1);
            ctx.fillRect(10 + at * s, 4, s, h - 8);
            steps.forEach((r, i) => {
              ctx.fillStyle = r.bit ? alpha(INK.prime, 0.55) : alpha(INK.other, 0.4);
              ctx.fillRect(10 + i * s + Math.min(2, s * 0.1), y(r.value), s - Math.min(4, s * 0.2), bottom - y(r.value) + 1);
              if (i) segment(ctx, x(i - 1), y(steps[i - 1].value), x(i), y(r.value), INK.dim, 1);
            });
            steps.forEach((r, i) => {
              dot(ctx, x(i), y(r.value), i === at ? 6 : clamp(s * 0.25, 1.5, 4), i === at ? INK.white : r.bit ? INK.prime : INK.other);
              const tile = Math.min(24, s - 1);
              ctx.fillStyle = r.bit ? INK.prime : alpha(INK.other, 0.35);
              ctx.fillRect(x(i) - tile / 2, h - 48, tile, 22);
              if (s >= 9) text(ctx, String(r.bit), x(i), h - 37, { size: clamp(s * 0.7, 10, 15), colour: r.bit ? INK.background : INK.text, mono: true });
            });
            text(ctx, 'binary digits of the exponent, from the front', w / 2, h - 11, { size: 11, colour: INK.dim });
          }}
        />
        <Key items={[[INK.other, 'digit 0: square'], [INK.prime, 'digit 1: square, then multiply by the base']]} />
        <div className="space-y-1 font-mono text-sm [overflow-wrap:anywhere]">
          <p>After rung {at + 1}, the power reached is <span style={{ color: INK.other }}>{showBig(step.exponent)}</span> and the remainder is <span style={{ color: INK.prime }}>{showBig(step.value)}</span>.</p>
        </div>
        <Readings>
          <Reading name="Multiplications used" colour={INK.good}>{steps.length + ones}</Reading>
          <Reading name="One at a time">{showBig(good.e, 16)}</Reading>
          <Reading name="Digits in the full power">{longAs}</Reading>
          <Reading name="Final remainder" colour={INK.prime}>{showBig(answer)}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Examples" value={chosen} options={PRESETS.map((p) => ({ value: p.value as string, label: p.label }))} onValueChange={(v) => { const p = PRESETS.find((q) => q.value === v)!; set({ b: p.b, e: p.e, m: p.m }); }} />
        <div className="grid gap-3 sm:grid-cols-3">
          <TextField label="Base" value={raw.b} onChange={(b) => set({ ...raw, b })} error={'error' in fields.b ? fields.b.error : null} />
          <TextField label="Exponent" value={raw.e} onChange={(e) => set({ ...raw, e })} error={'error' in fields.e ? fields.e.error : null} />
          <TextField label="Clock size" value={raw.m} onChange={(m) => set({ ...raw, m })} error={'error' in fields.m ? fields.m.error : fields.m.value < BigInt(2) ? 'use 2 or more' : null} />
        </div>
        <LabeledSlider label="Look at rung" value={at + 1} min={1} max={steps.length} disabled={steps.length < 2} onValueChange={(v) => setPick(v - 1)} />
        <ActionButton primary disabled={at === steps.length - 1} onClick={() => setPick(at + 1)}>Next rung</ActionButton>
        <DemoCallout>
          {chosen === 'record'
            ? `The largest known prime is 2 to the power 136,279,841, minus 1. Its 41,024,320 digits end in ${(answer - BigInt(1)).toString().padStart(12, '0')}, found here with ${steps.length + ones} small multiplications.`
            : `Squaring doubles the exponent, so ${plural(steps.length, 'rung')} reach ${showBig(good.e, 24)}. Only remainders are kept, so no number on the way is longer than twice the clock size.`}
        </DemoCallout>
        <DemoNote>Forms such as 2<sup>127</sup> − 1 are accepted, up to 40 digits. Record checked 25 December 2026.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
