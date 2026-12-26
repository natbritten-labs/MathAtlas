'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { simplest } from '@/lib/game-theory/numbers';
import { q } from '@/lib/real-analysis/rational';
import { addByDefinition, addS, compareS, EPSILON, minusS, mulByDefinition, mulOptions, NONE, OMEGA, parents, power, readSurreal, real, subS, whole, type Surreal } from '@/lib/number-systems/surreal';
import { plainS } from '@/lib/number-systems/surreal-tree';
import { BIG, BOLD, Callout, fade, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, roundRect, Row, Rows, sgn, SMALL, stamp, Stage, TextField } from '../shared/kit';

const SAMPLES = ['w-1', 'w/2', 'sqrt(w)', '(w+1)^2', '1/w', 'w*e', '(w+1)(w-1)', '1/(1-e)', 'w^2 - w'];
const nice = (s: string) => s.replace(/sqrt\(w\)/g, '√ω').replace(/w/g, 'ω').replace(/e/g, 'ε').replace(/\*/g, '·').replace(/-/g, '−').replace(/\^2/g, '²');
const upper: [string, Surreal][] = [
  ['ε²', power(whole(-2))], ['ε', EPSILON], ['√ε', power(real(q(-1, 2)))], ['1', whole(1)], ['1000', whole(1000)], ['√ω', power(real(q(1, 2)))], ['ω/2', power(whole(1), q(1, 2))], ['ω − 1', subS(OMEGA, whole(1))], ['ω', OMEGA], ['ω + 1', addS(OMEGA, whole(1))], ['2ω', power(whole(1), q(2))], ['ω²', power(whole(2))], ['ω^ω', power(OMEGA)],
];
const minus = (s: string) => `−${s.includes(' ') ? `(${s})` : s}`;
/** Well-known numbers, from the largest down. */
const LADDER: [string, Surreal][] = [...upper.slice().reverse(), ['0', NONE], ...upper.map(([n, v]): [string, Surreal] => [minus(n), minusS(v)])];
const size = (v: Surreal, whole: boolean): string => {
  if (!v.length) return 'zero';
  const s = compareS(v[0].e, NONE);
  if (s > 0) return v[0].c.n > BigInt(0) ? 'infinite: larger than every whole number' : 'infinite and negative: below every whole number';
  if (s < 0) return 'infinitely small: closer to 0 than any fraction';
  if (v.length === 1 && !whole) return `infinitely close to ${plainS(v)}`;
  return v.length === 1 ? 'an ordinary fraction' : `infinitely close to ${plainS([v[0]])}, and ${v[1].c.n > BigInt(0) ? 'above' : 'below'} it`;
};
const quarter = (k: number) => k / 4;
const say = (v: number) => sgn(plainS(real(q(v * 256, 256))));
export function SurrealCalculatorDemo() {
  const [source, setSource] = useState('(w+1)(w-1)');
  const [op, setOp] = useState<'+' | '×'>('×');
  const [a, setA] = useState(3);
  const [b, setB] = useState(6);
  const read = useMemo(() => readSurreal(source), [source]);
  const value = read.value;
  const above = value ? LADDER.filter(([, v]) => compareS(v, value) > 0).slice(-4) : [];
  const same = value ? LADDER.find(([, v]) => !compareS(v, value)) : undefined;
  const below = value ? LADDER.filter(([, v]) => compareS(v, value) < 0).slice(0, 4) : [];
  const [x, y] = [quarter(a), quarter(b)];
  const [px, py] = [parents(x), parents(y)];
  const sums = (dir: 'left' | 'right') => [px[dir] === null ? null : addByDefinition(px[dir], y), py[dir] === null ? null : addByDefinition(x, py[dir])].filter((v) => v !== null);
  const opts = op === '+' ? { left: sums('left'), right: sums('right') } : mulOptions(x, y);
  const made = op === '+' ? addByDefinition(x, y) : mulByDefinition(x, y);
  const plain = op === '+' ? x + y : x * y;
  const set = (list: number[]) => [...new Set(list)].sort((m, n) => m - n).map(say).join(', ');
  const text = value ? `${plainS(read.why === 'stopped' ? value.slice(0, 6) : value)}${read.ends ? '' : ' + …'}` : '';
  return (
    <DemoFrame>
      <Pair>
        <Panel title="What it comes to, power by power of ω">
          <Stage
            height={() => 270}
            label={value ? `The result is ${text}` : 'No result'}
            draw={(ctx, w, h) => {
              if (!value) { label(ctx, 'nothing to show yet', w / 2, h / 2, INK.dim, 'center', SMALL); return; }
              const fit = [28, 24, 20, 17, 14, 12].find((s) => { ctx.font = `600 ${s}px ui-sans-serif, system-ui, sans-serif`; return ctx.measureText(text).width < w - 24; });
              const long = !fit;
              stamp(ctx, long ? `${text.slice(0, Math.floor((w - 40) / 7))}…` : text, w / 2, 32, INK.exact, long ? `600 12px ui-sans-serif, system-ui, sans-serif` : `600 ${fit}px ui-sans-serif, system-ui, sans-serif`);
              const terms = value.slice(0, 6);
              const n = Math.max(1, terms.length);
              const cw = Math.min(110, (w - 16) / n);
              const x0 = (w - cw * n) / 2;
              const top = Math.max(1e-9, ...terms.map((t) => Math.abs(Number(t.c.n) / Number(t.c.d))));
              const [y0, full] = [156, 72];
              line(ctx, 8, y0, w - 8, y0, INK.axis, 1.5);
              terms.forEach((t, i) => {
                const c = Number(t.c.n) / Number(t.c.d);
                const s = compareS(t.e, NONE);
                const hue = s > 0 ? INK.two : s < 0 ? INK.out : INK.one;
                const tall = Math.max(6, (Math.abs(c) / top) * full);
                roundRect(ctx, x0 + i * cw + cw * 0.18, c > 0 ? y0 - tall : y0, cw * 0.64, tall, 5);
                ctx.fillStyle = fade(hue, 0.85);
                ctx.fill();
                const cx = x0 + (i + 0.5) * cw;
                const num = plainS(real(t.c));
                if (num.length < 7) label(ctx, num, cx, c > 0 ? y0 - tall - 10 : y0 + tall + 11, hue, 'center', BOLD);
                const unit = t.e.length ? plainS(power(t.e)) : '1';
                label(ctx, unit.length < 10 ? unit : 'ω^(…)', cx, h - 14, hue, 'center', BOLD);
              });
              if (!terms.length) label(ctx, 'zero: no terms at all', w / 2, 120, INK.dim, 'center', SMALL);
            }}
          />
        </Panel>
        <Panel title="Where it stands among its neighbours" tone={INK.out}>
          <Stage
            height={() => 270}
            label={value ? `Above ${below[0]?.[0] ?? 'nothing shown'} and below ${above[above.length - 1]?.[0] ?? 'nothing shown'}` : 'No result'}
            draw={(ctx, w, h) => {
              if (!value) return;
              const rows = [...above.map(([n]) => ({ n, me: false })), { n: same ? same[0] : text, me: true }, ...below.map(([n]) => ({ n, me: false }))];
              const step = Math.min(30, (h - 16) / rows.length);
              const y0 = (h - step * rows.length) / 2 + step / 2;
              line(ctx, 34, y0, 34, y0 + step * (rows.length - 1), INK.axis, 2);
              rows.forEach((r, i) => {
                const y = y0 + i * step;
                if (r.me) { roundRect(ctx, 20, y - 13, w - 32, 26, 8); ctx.fillStyle = INK.out; ctx.fill(); ctx.font = BIG; const fits = ctx.measureText(r.n).width < w - 60; stamp(ctx, fits ? r.n : `${r.n.slice(0, Math.floor((w - 70) / 7))}…`, 42, y + 1, '#0a0a1a', fits ? BIG : SMALL, 'left'); } else { line(ctx, 28, y, 40, y, INK.dim, 2); label(ctx, r.n, 50, y, INK.text, 'left', BOLD); }
              });
              label(ctx, 'larger', w - 10, 12, INK.dim, 'right', SMALL);
              label(ctx, 'smaller', w - 10, h - 12, INK.dim, 'right', SMALL);
            }}
          />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.two}>infinite parts</Key>
        <Key colour={INK.one}>the finite part, or a number to work out</Key>
        <Key colour={INK.out}>infinitely small parts, and the result in its place</Key>
      </Legend>
      <DemoControls>
        <TextField label="Type w for ω and e for ε, with + − * / ^, brackets and sqrt" value={source} onChange={setSource} />
        <div className="flex flex-wrap gap-2">{SAMPLES.map((s) => <ActionButton key={s} onClick={() => setSource(s)}>{nice(s)}</ActionButton>)}</div>
        {value ? (
          <Callout tone="emerald"><strong>{nice(source)} = {text}{read.ends ? '.' : ''}</strong> It is {size(value, read.ends)}.{read.why === 'endless' ? ' The sum never ends, and only its first terms are shown.' : read.why === 'stopped' ? ' The calculator stopped after a few dozen terms, of which you see the first. It cannot tell whether the sum would end further on.' : ''}</Callout>
        ) : <Callout tone="rose">{read.error}.</Callout>}
        <div className="space-y-3 rounded-lg border p-3">
          <p className="text-sm font-medium">The same by Conway’s own definition</p>
          <OptionGroup aria-label="Operation" value={op} onValueChange={setOp} options={[{ value: '+', label: 'x + y' }, { value: '×', label: 'x · y' }]} />
          <LabeledSlider label="x" value={a} min={-10} max={10} displayValue={say(x)} onValueChange={setA} />
          <LabeledSlider label="y" value={b} min={-10} max={10} displayValue={say(y)} onValueChange={setB} />
          <Rows>
            <Row name={`x ${op === '+' ? '+' : '·'} y must be above`}>{set(opts.left) || 'nothing'}</Row>
            <Row name="and below">{set(opts.right) || 'nothing'}</Row>
            <Row name="the simplest such number" tone={made === plain && simplest(Math.max(-Infinity, ...opts.left), Math.min(Infinity, ...opts.right)) === made ? 'good' : 'bad'}>{say(made)}, and ordinary arithmetic says {say(plain)}</Row>
          </Rows>
        </div>
        <DemoNote>Results are sums of powers of ω with fractions in front, found exactly. The definition says nothing about fractions. It only compares with sums and products of older numbers, and those are worked out in the same way, down to 0.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
