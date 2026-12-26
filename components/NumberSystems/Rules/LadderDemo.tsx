'use client';

import { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { climb, type Ladder } from '@/lib/number-systems/peano';
import { BIG, Callout, clamp, comma, disc, fade, INK, Key, label, LabeledSlider, Legend, line, roundRect, Row, Rows, SMALL, stamp, Stage } from '../shared/kit';

const LEVELS: { level: number; name: string; hue: string; again: string }[] = [
  { level: 1, name: 'Add', hue: INK.one, again: 'taking the next one, b times' },
  { level: 2, name: 'Multiply', hue: INK.two, again: 'adding a, b times' },
  { level: 3, name: 'Power', hue: INK.out, again: 'multiplying by a, b times' },
  { level: 4, name: 'Tower', hue: INK.bad, again: 'raising a to the last result, b times' },
];
/** Decimal digits of the result, or null when even their number is beyond reach. */
const digitsOf = (r: Ladder): number | null => (r.value !== null ? String(r.value).length : r.digits);
const write = (r: Ladder): string => {
  if (r.value === null) return r.digits === null ? 'a number whose digits are themselves too many to count here' : `a number with ${r.digits > 1e15 ? r.digits.toExponential(1).replace(/e\+(\d+)/, ' × 10^$1') : comma(r.digits)} digits`;
  const s = String(r.value);
  return s.length <= 15 ? comma(Number(s)) : s.length <= 30 ? s : `${s.slice(0, 16)}… with ${comma(s.length)} digits`;
};
const DOTS = 620;
export function LadderDemo() {
  const [a, setA] = useState(3);
  const [b, setB] = useState(4);
  const [level, setLevel] = useState(3);
  const info = LEVELS[level - 1];
  const all = LEVELS.map((l) => climb(l.level, a, b));
  const now = all[level - 1];
  const small = now.value !== null && now.value <= BigInt(DOTS) ? Number(now.value) : null;
  return (
    <DemoFrame>
      <Stage
        height={() => 330}
        label={`${info.name}: with a = ${a} and b = ${b} the result is ${write(now)}`}
        draw={(ctx, w, h) => {
          const mid = 205;
          // The result as dots, in groups that show what was repeated.
          if (small !== null) {
            const groups = level === 1 ? [a, ...Array.from({ length: b }, () => 1)] : level === 2 ? Array.from({ length: b }, () => a) : [small];
            if (level <= 2) {
              const cols = groups.length;
              const cw = Math.min(56, (w - 20) / Math.max(1, cols));
              const x0 = (w - cw * cols) / 2;
              const most = Math.max(1, a);
              const s = Math.min(18, 165 / most, cw * 0.8);
              groups.forEach((g, i) => { for (let k = 0; k < g; k++) disc(ctx, x0 + cw * (i + 0.5), mid - 15 - s * (k + 0.5), s * 0.38, level === 1 && i ? INK.two : info.hue); });
              line(ctx, x0, mid - 12, x0 + cw * Math.max(1, cols), mid - 12, INK.axis);
              if (b) label(ctx, level === 1 ? 'a, and then the next one b times' : 'b columns of a dots', w / 2, mid + 2, INK.dim, 'center', SMALL);
            } else if (level === 3 && a >= 2 && b >= 1) {
              // A branching tree: b forks, each into a.
              const gap = 160 / b;
              for (let k = 0; k <= b; k++) {
                const n = a ** k;
                const y = 26 + gap * k;
                for (let i = 0; i < n; i++) {
                  const x = 10 + ((w - 20) * (i + 0.5)) / n;
                  if (k) line(ctx, 10 + ((w - 20) * (Math.floor(i / a) + 0.5)) / (n / a), y - gap, x, y, fade(info.hue, 0.45), clamp(80 / n, 0.5, 1.8));
                  disc(ctx, x, y, clamp((w / n) * 0.34, 1, 6), k === b ? INK.exact : info.hue);
                }
              }
              label(ctx, `${b} ${b === 1 ? 'fork' : 'forks'}, each into ${a}`, w / 2, mid + 2, INK.dim, 'center', SMALL);
            } else {
              const cols = Math.max(1, Math.ceil(Math.sqrt(small * ((w - 30) / 160))));
              const s = Math.min(18, (w - 30) / cols, 160 / Math.max(1, Math.ceil(small / cols)));
              for (let i = 0; i < small; i++) disc(ctx, w / 2 + ((i % cols) - (Math.min(cols, small) - 1) / 2) * s, 24 + s * (Math.floor(i / cols) + 0.5), s * 0.38, info.hue);
              label(ctx, 'one dot for each', w / 2, mid + 2, INK.dim, 'center', SMALL);
            }
          } else if (level === 4) {
            const step = Math.min(36, 170 / Math.max(1, b));
            for (let k = 0; k < b; k++) { const s = Math.max(13, 34 - 4 * k); stamp(ctx, String(a), w / 2 - 40 + 19 * k, 176 - k * step, INK.exact, `600 ${s}px ui-sans-serif, system-ui, sans-serif`); }
          } else { stamp(ctx, 'too many to draw', w / 2, 90, info.hue, BIG); label(ctx, `more than ${DOTS} dots`, w / 2, 120, INK.dim, 'center', SMALL); }
          // How many digits each rung gives.
          const X = (d: number) => 74 + (Math.log10(d) / 14) * (w - 90);
          label(ctx, 'digits of the result', w - 10, 224, INK.dim, 'right', SMALL);
          all.forEach((r, i) => {
            const y = 240 + 18 * i;
            const d = digitsOf(r);
            const end = d === null ? w - 8 : clamp(X(d), 78, w - 8);
            stamp(ctx, LEVELS[i].name, 8, y, i + 1 === level ? LEVELS[i].hue : INK.dim, SMALL, 'left');
            roundRect(ctx, 72, y - 6, end - 72, 12, 4);
            ctx.fillStyle = fade(LEVELS[i].hue, i + 1 === level ? 1 : 0.4);
            ctx.fill();
            const t = d === null ? 'beyond this picture' : d > 1e14 ? 'beyond this picture' : comma(d);
            if (end > w * 0.6) stamp(ctx, t, end - 6, y + 0.5, '#0a0a1a', SMALL, 'right'); else stamp(ctx, t, end + 5, y + 0.5, INK.dim, SMALL, 'left');
          });
          line(ctx, 72, 230, 72, h - 26, INK.axis);
          label(ctx, 'on a logarithmic scale', w - 10, h - 10, INK.dim, 'right', SMALL);
        }}
      />
      <Legend>{LEVELS.map((l) => <Key key={l.level} colour={l.hue}>{l.name.toLowerCase()}</Key>)}</Legend>
      <DemoControls>
        <OptionGroup aria-label="Rung of the ladder" value={level} onValueChange={setLevel} options={LEVELS.map((l) => ({ value: l.level, label: l.name }))} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="a" value={a} min={0} max={10} onValueChange={setA} />
          <LabeledSlider label="b" value={b} min={0} max={10} onValueChange={setB} />
        </div>
        <Callout tone="emerald">
          <strong>{info.name} means {info.again}.</strong> With a = {a} and b = {b} the result is {write(now)}. {level < 3 && a !== b ? `Swap a and b, and it is still ${write(climb(level, b, a))}.` : level > 2 && a !== b && all[level - 1].value !== climb(level, b, a).value ? `Swap a and b, and you get ${write(climb(level, b, a))} instead.` : ''}
        </Callout>
        <Rows>
          {LEVELS.map((l, i) => <Row key={l.level} name={l.name}>{all[i].expand.includes('^') ? <TowerText parts={all[i].expand.split('^')} /> : all[i].expand} = {write(all[i])}</Row>)}
        </Rows>
        <DemoNote>By the rule for repeating nothing, a power with b = 0 is 1, also for a = 0, and so is a tower of no storeys. Towers are worked out from the top down.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
function TowerText({ parts }: { parts: string[] }) {
  return parts.length > 1 ? <>{parts[0]}<sup><TowerText parts={parts.slice(1)} /></sup></> : <>{parts[0]}</>;
}
