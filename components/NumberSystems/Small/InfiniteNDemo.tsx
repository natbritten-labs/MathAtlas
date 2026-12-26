'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { atN, compareRatios, judge, readRatio, settlesAt, termText, type Judged, type Ratio } from '@/lib/number-systems/small';
import { textQ, toNumber } from '@/lib/real-analysis/rational';
import { BIG, BOLD, Callout, clamp, disc, fade, glow, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, polyline, Row, Rows, sgn, SMALL, Stage, TextField } from '../shared/kit';

const SAMPLES: [string, string][] = [['1/N', '0'], ['(2N+1)/N', '2'], ['N^2', '100N'], ['1/N', '1/N^2'], ['N/(N+1)', '1'], ['3-5/N', '3']];
const nice = (s: string) => s.replace(/\^2/g, '²').replace(/-/g, '−');
const kind = (j: Judged): string => {
  if (j.size === 'zero') return '0';
  const s = j.sign < 0 ? 'negative and ' : '';
  if (j.size === 'huge') return `${s}infinite, about ${termText(j.lead!)}`;
  if (j.size === 'tiny') return `${s}infinitely small, about ${termText(j.lead!)}`;
  return j.rest ? `infinitely close to ${textQ(j.near!)}, and ${j.rest.c.n > BigInt(0) ? 'above' : 'below'} it by about ${termText({ c: j.rest.c.n < BigInt(0) ? { n: -j.rest.c.n, d: j.rest.c.d } : j.rest.c, e: j.rest.e })}` : `the ordinary number ${textQ(j.near!)}`;
};
const isRatio = (r: Ratio | { problem: string }): r is Ratio => !('problem' in r);
export function InfiniteNDemo() {
  const [a, setA] = useState('(2N+1)/N');
  const [b, setB] = useState('2');
  const [n, setN] = useState(24);
  const [jury, setJury] = useState<'even' | 'odd'>('even');
  const [ra, rb] = useMemo(() => [readRatio(a), readRatio(b)], [a, b]);
  const both = isRatio(ra) && isRatio(rb) ? [ra, rb] as const : null;
  const order = both ? compareRatios(both[0], both[1]) : 0;
  const from = both ? settlesAt(both[0], both[1]) : null;
  const points = (r: Ratio) => Array.from({ length: n }, (_, i) => { const v = atN(r, i + 1); return v === null ? null : toNumber(v); });
  const flat = (v: number) => Math.sign(v) * Math.log1p(Math.abs(v));
  const lists = both ? both.map(points) : [];
  const all = lists.flat().filter((v): v is number => v !== null).map(flat);
  const [lo, hi] = all.length ? [Math.min(...all), Math.max(...all)] : [0, 1];
  const pad = Math.max(0.05, (hi - lo) * 0.12);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The two values at n = 1, 2, 3, …">
          <Stage
            height={() => 290}
            label={both ? `Two sequences up to n = ${n}. ${from ? `From n = ${from} on their order does not change.` : ''}` : 'Two sequences'}
            draw={(ctx, w, h) => {
              const X = (k: number) => 16 + ((k - 0.5) / n) * (w - 32);
              const Y = (v: number) => h - 34 - ((flat(v) - lo + pad) / (hi - lo + 2 * pad)) * (h - 60);
              if (from && from <= n) { ctx.fillStyle = fade(INK.good, 0.1); ctx.fillRect(X(from) - (w - 32) / n / 2, 6, w, h - 32); label(ctx, 'order settled', clamp(X(from) + 4, 8, w - 84), 14, INK.good, 'left', SMALL); }
              line(ctx, 8, h - 24, w - 8, h - 24, INK.axis);
              const gap = Math.ceil((n * 24) / (w - 32));
              for (let k = 1; k <= n; k += gap) label(ctx, String(k), X(k), h - 12, INK.dim, 'center', SMALL);
              lists.forEach((l, i) => { const c = i ? INK.two : INK.one; polyline(ctx, l.flatMap((v, k): [number, number][] => (v === null ? [] : [[X(k + 1), Y(v)]])), fade(c, 0.5), 1.4); l.forEach((v, k) => { if (v !== null) disc(ctx, X(k + 1), Y(v), clamp(110 / n, 2, 5), c); }); });
            }}
          />
        </Panel>
        <Panel title="At the infinite N, under a microscope" tone={INK.out}>
          <Stage
            height={() => 290}
            label={both ? `First: ${kind(judge(both[0]))}. Second: ${kind(judge(both[1]))}.` : 'Nothing to show yet'}
            draw={(ctx, w) => {
              if (!both) return;
              const [ja, jb] = both.map(judge);
              // Finite numbers on the line, and a lens over the place where the values are.
              const y = 58;
              line(ctx, 0, y, w, y, INK.axis, 1.5);
              const where = (j: Judged) => (j.size === 'huge' ? (j.sign > 0 ? w - 22 : 22) : w / 2 + clamp(toNumber(j.near!) * 0.05, -0.32, 0.32) * w);
              for (const k of [-5, 0, 5]) { line(ctx, w / 2 + k * 0.05 * w, y - 4, w / 2 + k * 0.05 * w, y + 4, INK.dim); label(ctx, sgn(k), w / 2 + k * 0.05 * w, y - 14, INK.dim, 'center', SMALL); }
              label(ctx, 'infinite', w - 6, y - 32, INK.dim, 'right', SMALL);
              label(ctx, 'infinite', 6, y - 32, INK.dim, 'left', SMALL);
              const [xa, xb] = [where(ja), where(jb)];
              const near = Math.abs(xa - xb) < 3;
              const c = near ? xa : (xa + xb) / 2;
              const [ly, r] = [184, Math.min(84, w / 2 - 14)];
              if (near) { line(ctx, c - 5, y + 5, w / 2 - r * 0.9, ly - r * 0.45, INK.axis); line(ctx, c + 5, y + 5, w / 2 + r * 0.9, ly - r * 0.45, INK.axis); }
              ctx.beginPath();
              ctx.arc(w / 2, ly, r, 0, 2 * Math.PI);
              ctx.fillStyle = fade(INK.third, 0.12);
              ctx.fill();
              ctx.strokeStyle = INK.third;
              ctx.lineWidth = 2;
              ctx.stroke();
              line(ctx, w / 2 - r, ly, w / 2 + r, ly, INK.axis, 1.5);
              glow(ctx, xa, y, 5, INK.one);
              glow(ctx, xb, y, near ? 3 : 5, INK.two);
              if (order === 0) { disc(ctx, w / 2, ly, 7, INK.one); disc(ctx, w / 2, ly, 3.5, INK.two); label(ctx, 'the same number', w / 2, ly + 28, INK.exact, 'center', BOLD); } else {
                disc(ctx, w / 2 + order * r * 0.5, ly, 7, INK.one);
                disc(ctx, w / 2 - order * r * 0.5, ly, 7, INK.two);
                label(ctx, '<', w / 2, ly - 1, INK.exact, 'center', BIG);
                label(ctx, near ? (ja.size === 'huge' ? 'both infinite, and still different' : 'apart, but not by any ordinary amount') : 'far apart', w / 2, ly + r + 13, INK.dim, 'center', SMALL);
              }
            }}
          />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.one}>first number</Key>
        <Key colour={INK.two}>second number</Key>
        <Key colour={INK.good}>from here on the order stays</Key>
      </Legend>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="First number, made with N" value={a} onChange={setA} problem={isRatio(ra) ? null : ra.problem} mono />
          <TextField label="Second number" value={b} onChange={setB} problem={isRatio(rb) ? null : rb.problem} mono />
        </div>
        <div className="flex flex-wrap gap-2">{SAMPLES.map(([p, q]) => <ActionButton key={`${p}|${q}`} onClick={() => { setA(p); setB(q); }}>{nice(p)} and {nice(q)}</ActionButton>)}</div>
        <LabeledSlider label="Show n up to" value={n} min={5} max={120} onValueChange={setN} />
        {both ? (
          <Rows>
            <Row name="first number">{kind(judge(both[0]))}</Row>
            <Row name="second number">{kind(judge(both[1]))}</Row>
          </Rows>
        ) : null}
        <Callout tone={both ? 'emerald' : 'rose'}>
          {!both ? 'Waiting for two numbers that can be read.' : order === 0 ? 'They are the same number, since the two sequences are the same as far as both have values.' : <><strong>The first is {order > 0 ? 'larger' : 'smaller'}.</strong> {from ? `From n = ${from} on, the first sequence is always ${order > 0 ? 'above' : 'below'} the second, as far as was looked, which is n = 400. What holds from some n on, holds for N.` : 'It takes more than 400 steps before the sequences show it, but the leading terms decide.'}</>}
        </Callout>
        <div className="space-y-2 rounded-lg border p-3 text-sm">
          <p><strong>And 1, −1, 1, −1, …?</strong> This sequence never settles. Is it 1 or −1 at N? Something has to decide whether N counts as even or as odd. You choose:</p>
          <OptionGroup aria-label="Whether N is even" value={jury} onValueChange={setJury} options={[{ value: 'even', label: 'N is even' }, { value: 'odd', label: 'N is odd' }]} />
          <p className="text-muted-foreground">Then (−1)<sup>N</sup> is {jury === 'even' ? '1' : '−1'}. A system of hyperreal numbers needs such a decision for every set of whole numbers at once, and the decisions must fit together. That is an ultrafilter. One exists by the axiom of choice, and nobody can write one down.</p>
        </div>
        <DemoNote>In the first picture heights are squeezed, so that large values fit. The lens does not show a scale, only the order. Fractions in N, like those that you can type here, need no ultrafilter, because their order always settles.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
