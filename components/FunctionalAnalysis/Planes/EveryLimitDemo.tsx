'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { growingBlocks, runningMeans, windowRange } from '@/lib/functional-analysis/theorems';
import { Callout, cellText, chart, clamp, fmt, INK, Key, label, LabeledSlider, layout, Legend, line, region, SMALL, Stage } from '../shared/kit';

const SHOWN = 512;
const WIDTHS = [1, 2, 3, 5, 8, 12, 20, 32, 50, 80, 128, 200, 256, 512];
const AXES = { x: [1, SHOWN] as const, y: [0, 1] as const, logX: true, xTicks: [1, 4, 16, 64, 256], yTicks: [0, 0.5, 1], yName: 'average. Drag across', xName: 'how many terms are averaged' };
const CELL = 22;
export function EveryLimitDemo() {
  const [mode, setMode] = useState<'pattern' | 'blocks'>('pattern');
  const [pattern, setPattern] = useState([1, 0, 1, 1, 0]);
  const [k, setK] = useState(4);
  const n = WIDTHS[k];
  const list = useMemo(() => (mode === 'pattern' ? Array.from({ length: SHOWN }, (_, i) => pattern[i % pattern.length]) : growingBlocks(2, SHOWN)), [mode, pattern]);
  const range = useMemo(() => Array.from({ length: SHOWN }, (_, i) => {
    if (mode === 'pattern') return windowRange(pattern, i + 1);
    // Blocks that go on growing contain a window of 0s and a window of 1s of any width: the block of 2^j terms begins at term 2^j.
    const j = Math.ceil(Math.log2(i + 1) - 1e-9);
    return { from: 0, to: 1, low: 2 ** (j + (j % 2)) - 1, high: 2 ** (j + 1 - (j % 2)) - 1 };
  }), [mode, pattern]);
  const means = useMemo(() => runningMeans(list), [list]);
  const now = range[n - 1];
  const pick = (px: number, w: number, h: number) => {
    const v = layout(w, h, AXES).atX(px);
    setK(WIDTHS.reduce((b, q, i) => (Math.abs(Math.log(q / v)) < Math.abs(Math.log(WIDTHS[b] / v)) ? i : b), 0));
  };
  const share = pattern.reduce((a, b) => a + b, 0) / pattern.length;
  const settled = mode === 'pattern';
  return (
    <DemoFrame>
      <Stage<number>
        label="The sequence, one cell for each term"
        height={() => 116}
        pointer={mode === 'pattern' ? { start: (px, _y, w) => { const cells = Math.floor((w - 20) / 22); const i = Math.floor((px - 10) / 22); if (i >= 0 && i < cells) setPattern((p) => p.map((v, q) => (q === i % p.length ? 1 - v : v))); return 0; }, move: () => {} } : undefined}
        draw={(ctx, w) => {
          const cell = CELL;
          label(ctx, mode === 'pattern' ? 'the sequence. Touch a cell to change the pattern' : 'the sequence: blocks of 0s and 1s, each twice as long', 10, 13, INK.dim, 'left', SMALL);
          for (let i = 0; i < Math.floor((w - 20) / cell); i++) {
            const v = list[i];
            ctx.fillStyle = v ? INK.one : 'rgba(148, 163, 184, 0.14)';
            ctx.fillRect(10 + i * cell, 28, cell - 2, 34);
            cellText(ctx, String(v), 10 + i * cell + cell / 2 - 1, 45, v ? INK.background : INK.dim);
            if (mode === 'pattern' && i % pattern.length === 0) label(ctx, '•', 10 + i * cell + cell / 2 - 1, 72, INK.two, 'center', SMALL);
          }
          // One window with the lowest average and one with the highest, as far as they fit.
          for (const [start, colour, y] of [[now.low, INK.gap, 88], [now.high, INK.aid, 104]] as const) {
            const [a, b] = [10 + start * cell, 10 + (start + n) * cell - 2];
            if (a > w - 30) {
              label(ctx, `${n} × ${colour === INK.gap ? 0 : 1} from term ${(start + 1).toLocaleString('en-US')} on →`, w - 10, y, colour, 'right', SMALL);
              continue;
            }
            line(ctx, a, y, Math.min(b, w), y, colour, 3);
            line(ctx, a, y - 5, a, y + 5, colour, 2);
            if (b < w) line(ctx, b, y - 5, b, y + 5, colour, 2);
          }
        }}
      />
      <Stage<number>
        label="Averages over windows, and over the first terms"
        height={(w) => clamp(w * 0.42, 200, 290)}
        pointer={{ start: (px, _y, w, h) => { pick(px, w, h); return 0; }, move: (px, _y, _s, w, h) => pick(px, w, h) }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, AXES);
          c.inside(() => region(ctx, [...range.map((r, i) => [c.X(i + 1), c.Y(r.to)] as const), ...range.map((r, i) => [c.X(i + 1), c.Y(r.from)] as const).reverse()], INK.crowdSoft, INK.crowd, 1.4));
          c.curve(means.map((v, i): [number, number] => [i + 1, v]), INK.out, 2);
          c.upright(n, INK.two);
          c.dot(n, now.from, INK.gap, 4.5);
          c.dot(n, now.to, INK.aid, 4.5);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.crowd}>averages of all windows of that length, wherever they lie</Key>
          <Key colour={INK.out}>average of the first terms</Key>
          <Key colour={INK.gap}>a window with the lowest average</Key>
          <Key colour={INK.aid}>one with the highest</Key>
        </Legend>
        <OptionGroup aria-label="Sequence" value={mode} onValueChange={setMode} options={[{ value: 'pattern', label: 'A pattern for ever' }, { value: 'blocks', label: 'Longer and longer blocks' }]} />
        {mode === 'pattern' ? (
          <div className="flex flex-wrap items-center gap-2">
            {pattern.map((v, i) => <ActionButton key={i} primary={!!v} aria-label={`Term ${i + 1} of the pattern is ${v}. Change it`} onClick={() => setPattern((p) => p.map((q, j) => (j === i ? 1 - q : q)))}>{v}</ActionButton>)}
            <ActionButton onClick={() => setPattern((p) => [...p, 0])} disabled={pattern.length >= 12}>Longer pattern</ActionButton>
            <ActionButton onClick={() => setPattern((p) => p.slice(0, -1))} disabled={pattern.length < 2}>Shorter</ActionButton>
          </div>
        ) : null}
        <LabeledSlider label="Length of the window" value={k} min={0} max={WIDTHS.length - 1} onValueChange={setK} displayValue={n} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(now.from, 3)} label="lowest average of a window" />
          <DemoStat value={fmt(now.to, 3)} label="highest average of a window" />
          <DemoStat value={settled ? fmt(share, 3) : 'not fixed'} label="what every such limit must give" alarming={!settled} />
        </div>
        <Callout tone={settled ? 'teal' : 'orange'}>
          {settled
            ? share === 0 || share === 1
              ? <>The sequence is {share} for ever, so its limit is {share} in every sense.</>
              : <>The sequence jumps about for ever and has no ordinary limit. But every window of a given length gives nearly the same average, and the longer the window, the nearer. So any limit that ignores where the sequence starts has no choice: it must be {fmt(share, 3)}.</>
            : <>There are windows of nothing but 0s and windows of nothing but 1s, as long as you like. A limit for this sequence exists too, in fact infinitely many, anywhere from 0 to 1. The Hahn–Banach theorem promises them, and nobody can write one down.</>}
        </Callout>
        <DemoNote>These generalized limits are called Banach limits: linear, never negative on sequences that aren’t, equal to 1 on 1, 1, 1, …, and unchanged when the sequence is shifted. George Lorentz showed in 1948 that they all agree exactly when the averages of all windows of length n close in on one value. For the blocks the blue band is what holds for the whole endless sequence, not only for the {SHOWN} terms used here.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
