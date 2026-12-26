'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { positives, snap, sumReport } from '@/lib/number-systems/machine';
import { arrow, BOLD, Callout, clamp, comma, disc, fade, Grip, INK, Key, label, LabeledSlider, Legend, line, sgn, SMALL, Stage } from '../shared/kit';

const say = (v: number) => (Math.abs(v) >= 1e6 || (v && Math.abs(v) < 1e-4) ? sgn(v.toExponential(2).replace('e', ' × 10^').replace('+', '')) : sgn(Number(v.toPrecision(6))));
const PRESETS: { name: string; e: number; f: number }[] = [{ name: '1 + 2 + 2', e: 2, f: 2 }, { name: '1 + 3 + 2', e: 3, f: 2 }, { name: '1 + 4 + 3, a byte', e: 4, f: 3 }, { name: '1 + 5 + 2, a byte', e: 5, f: 2 }];
export function FormatDemo() {
  const [e, setE] = useState(3);
  const [f, setF] = useState(2);
  const [at, setAt] = useState(34);
  const [bt, setBt] = useState(21);
  const list = useMemo(() => positives({ exponent: e, fraction: f }), [e, f]);
  const report = useMemo(() => sumReport(list), [list]);
  const top = list[list.length - 1];
  const tiny = list[1];
  const normal = 2 ** (2 - 2 ** (e - 1));
  // The sliders move over the line as it is drawn, and the values that you wish for are snapped to the format.
  const wish = [at, bt].map((v) => (v / 100) * top);
  const [a, b] = wish.map((v) => snap(list, v)!);
  const sum = a + b;
  const got = snap(list, sum);
  const total = report.exact + report.rounded + report.over;
  const per = (n: number) => { const p = (100 * n) / total; return n && p < 1 ? 'under 1%' : n < total && p > 99 ? 'over 99%' : `${Math.round(p)}%`; };
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * top);
  const lg = (v: number) => Math.log2(v);
  return (
    <DemoFrame>
      <Stage
        height={() => 330}
        label={`A format of ${1 + e + f} bits. ${list.length} values from 0 to ${top}. ${a} plus ${b} is ${sum}, stored as ${got ?? 'infinity'}.`}
        draw={(ctx, w) => {
          const X = (v: number) => 16 + (v / top) * (w - 32);
          label(ctx, 'every value from 0 to the largest, to scale', 8, 14, INK.dim, 'left', SMALL);
          line(ctx, 16, 58, w - 16, 58, INK.axis, 1.2);
          for (const v of list) line(ctx, X(v), 40, X(v), 76, v < normal ? INK.out : INK.one, (w - 32) / list.length > 6 ? 2 : 1);
          ticks.forEach((t, i) => label(ctx, say(t), X(t), 88, INK.dim, i === 0 ? 'left' : i === 4 ? 'right' : 'center', SMALL));
          // The same with each doubling as wide as the last.
          const [l0, l1] = [lg(tiny) - 0.5, lg(top) + 0.3];
          const L = (v: number) => 16 + ((lg(v) - l0) / (l1 - l0)) * (w - 32);
          label(ctx, 'the same, with every doubling equally wide', 8, 122, INK.dim, 'left', SMALL);
          line(ctx, 16, 158, w - 16, 158, INK.axis, 1.2);
          for (const v of list) if (v) line(ctx, L(v), 142, L(v), 174, v < normal ? INK.out : INK.one, 1.4);
          const every = Math.max(1, Math.ceil(((l1 - l0) * 46) / (w - 32)));
          for (let k = Math.ceil(l0); k <= l1; k++) if ((k - Math.ceil(l0)) % every === 0) label(ctx, k < 0 ? `1/${2 ** -k}` : String(2 ** k), clamp(L(2 ** k), 22, w - 22), 186, INK.dim, 'center', SMALL);
          // One sum.
          const y = 262;
          const far = Math.max(top, sum) * 1.02;
          const S = (v: number) => 16 + (v / far) * (w - 32);
          label(ctx, 'a sum: laid end to end, then moved to the nearest value', 8, 218, INK.dim, 'left', SMALL);
          line(ctx, 16, y, w - 16, y, INK.axis, 1.2);
          for (const v of list) line(ctx, S(v), y - 7, S(v), y + 7, fade(INK.one, 0.6), 1);
          arrow(ctx, S(0), y - 14, S(a), y - 14, INK.exact, 4, 9);
          arrow(ctx, S(a), y - 14, S(sum), y - 14, INK.two, 4, 9);
          disc(ctx, S(sum), y, 5, INK.two);
          if (got !== null) { line(ctx, S(got), y - 7, S(got), y + 26, INK.good, 3); label(ctx, `stored: ${say(got)}`, clamp(S(got), 50, w - 50), y + 40, INK.good, 'center', BOLD); }
          else label(ctx, 'too large: stored as infinity', w / 2, y + 40, INK.bad, 'center', BOLD);
        }}
        overlay={(w) => { const X = (v: number) => 16 + (v / top) * (w - 32); const pull = (set: (v: number) => void) => (x: number) => set(clamp(Math.round(((x - 16) / (w - 32)) * 100), 0, 100)); return (
          <>
            <Grip x={X(a)} y={36} size={13} colour={INK.exact} name="First number" value={say(a)} onMove={pull(setAt)} onNudge={(x, y) => setAt(clamp(at + (x || y), 0, 100))} />
            <Grip x={X(b)} y={80} size={13} colour={INK.two} name="Second number" value={say(b)} onMove={pull(setBt)} onNudge={(x, y) => setBt(clamp(bt + (x || y), 0, 100))} />
          </>
        ); }}
      />
      <Legend>
        <Key colour={INK.one}>values</Key>
        <Key colour={INK.out}>values next to 0, evenly spaced</Key>
        <Key colour={INK.exact}>first number</Key>
        <Key colour={INK.two}>second number and the true sum</Key>
        <Key colour={INK.good}>what is stored</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap gap-2">{PRESETS.map((p) => <ActionButton key={p.name} onClick={() => { setE(p.e); setF(p.f); }}>{p.name}</ActionButton>)}</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Bits for the exponent" value={e} min={2} max={5} onValueChange={setE} />
          <LabeledSlider label="Bits for the fraction" value={f} min={1} max={4} onValueChange={setF} />
          <LabeledSlider label="First number" value={at} min={0} max={100} displayValue={say(a)} onValueChange={setAt} />
          <LabeledSlider label="Second number" value={bt} min={0} max={100} displayValue={say(b)} onValueChange={setBt} />
        </div>
        <Callout tone={got === null ? 'rose' : got === sum ? 'emerald' : undefined}>
          {say(a)} + {say(b)} is {say(sum)}. {got === null ? 'That is beyond the largest value, so the machine stores infinity.' : got === sum ? 'This format can hold it exactly.' : got === a && b ? `This format has no such value, and stores ${say(got)}. The second number has left no trace.` : got === b && a ? `This format has no such value, and stores ${say(got)}. The first number has left no trace.` : `This format has no such value, and stores ${say(got)}.`}
        </Callout>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <DemoStat label="Bits in all" value={1 + e + f} />
          <DemoStat label="Largest value" value={say(top)} />
          <DemoStat label="Smallest above 0" value={say(tiny)} />
          <DemoStat label="Sums that are exact" value={per(report.exact)} />
        </div>
        <DemoNote>Of all {comma(total)} sums of two values that are not negative, {per(report.exact)} come out exact, {per(report.rounded)} are rounded and {per(report.over)} are too large. The formats follow the rules of IEEE 754: 1 bit for the sign, and the highest exponent kept for infinity and for “not a number”. Ties go to the value whose last bit is 0.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
