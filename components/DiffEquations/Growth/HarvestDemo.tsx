'use client';

import { useRef, useState } from 'react';
import { bestCatch, harvestRests } from '@/lib/diff-equations/one';
import type { Kind } from '@/lib/diff-equations/plane';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, Pair, Panel, pieces, PlayButtons, restMark, Stage, Stats, trace, useRunning, useSimLoop, type Points } from '../shared/kit';

const [R, K] = [0.5, 100];
const H = 1 / 50;
const YEARS = 40;
type Rule = 'amount' | 'share';
interface Lake {
  n: number;
  t: number;
  caught: number;
  log: [number, number, number][];
}
const take = (rule: Rule, amount: number, share: number, n: number) => (rule === 'amount' ? (n > 0 ? amount : 0) : (share / 100) * n);
const go = (l: Lake, rule: Rule, amount: number, share: number) => {
  const c = take(rule, amount, share, l.n);
  const f = (n: number) => R * n * (1 - n / K) - take(rule, amount, share, n);
  const next = l.n + H * f(l.n + (H / 2) * f(l.n));
  l.caught += Math.min(c * H, l.n);
  l.n = next < 0.05 ? 0 : next;
  l.t += H;
  if (Math.round(l.t / H) % 10 === 0) l.log.push([l.t, l.n, l.n > 0 ? c : 0]);
  if (l.log.length > (YEARS / H) / 10) l.log.shift();
};
const fresh = (): Lake => {
  const l: Lake = { n: K, t: 0, caught: 0, log: [[0, K, 0]] };
  for (let i = 0; i < 39 / H; i++) go(l, 'amount', i < 20 / H ? 8 : 11, 0);
  return l;
};
/** A lake that gives a steady catch, up to a limit at which it gives nothing any more. */
export function HarvestDemo() {
  const box = useRef<HTMLDivElement>(null);
  const rest = useRef(0);
  const [rule, setRule] = useState<Rule>('amount');
  const [amount, setAmount] = useState(11);
  const [share, setShare] = useState(20);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const lake = useRef<Lake | null>(null);
  lake.current ??= fresh();
  const l = lake.current;
  useSimLoop((dt) => {
    pieces(rest, dt * 2.5, H, () => go(l, rule, amount, share), 30);
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  const top = bestCatch(R, K);
  // At the largest catch the two points of rest are one, which holds from above and gives way below.
  const edge = rule === 'amount' && Math.abs(amount - top) < 1e-9;
  const homes: [number, Kind][] = rule === 'amount' ? harvestRests(R, K, amount).map((n, i, a) => [n, edge ? 'degenerate' : i === a.length - 1 ? 'sink' : 'source'] as [number, Kind]) : [[Math.max(0, K * (1 - share / 100 / R)), 'sink']];
  const net = R * l.n * (1 - l.n / K) - take(rule, amount, share, l.n);
  const dead = l.n === 0;
  const low = rule === 'amount' && (homes.length === 2 || edge) ? homes[0][0] : null;
  const settled = Math.abs(net) < 0.05;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="How fast the fish grow back">
            <Stage
              label="Growth of the stock against its size, with the catch"
              height={(w) => clamp(w * 0.8, 270, 350)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, 105], y: [0, 20], xTicks: [0, 25, 50, 75, 100], yTicks: [0, 5, 10, 15, 20], xName: 'fish in the lake, tonnes', yName: 'tonnes a year', left: 30, bottom: 36 });
                c.curve(trace((n) => R * n * (1 - n / K), 0, 100, 200), INK.good, 2.6);
                c.curve(rule === 'amount' ? [[0, amount], [105, amount]] : [[0, 0], [105, 1.05 * share]], INK.start, 2.6);
                c.inside(() => homes.forEach(([n, kind]) => restMark(ctx, c.X(n), c.Y(R * n * (1 - n / K)), kind, 6)));
                c.upright(l.n, INK.path, [], 1.6);
                c.dot(l.n, R * l.n * (1 - l.n / K), INK.path, 5.5);
              }}
            />
          </Panel>
          <Panel title="The last forty years">
            <Stage
              label="Stock and catch through the years"
              height={(w) => clamp(w * 0.8, 270, 350)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [-YEARS, 0], y: [0, 110], xTicks: [-40, -30, -20, -10, 0], yTicks: [0, 25, 50, 75, 100], xText: (v) => (v ? String(v) : 'now'), xName: 'years', yName: 'fish in the lake, and catch a year', left: 32, bottom: 36 });
                if (low !== null) c.level(low, INK.warn, [5, 5]);
                c.curve(l.log.map(([t, n]) => [t - l.t, n]) as Points, INK.path, 2.8);
                c.curve(l.log.map(([t, , q]) => [t - l.t, q]) as Points, INK.start, 2.2);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.good}>growth of the stock</Key>
          <Key colour={INK.start}>catch</Key>
          <Key colour={INK.path}>fish in the lake</Key>
          {low !== null && <Key colour={INK.warn} dashed>point of no return</Key>}
        </Legend>
        <OptionGroup aria-label="Rule for the boats" options={[{ value: 'amount', label: 'A fixed amount each year' }, { value: 'share', label: 'A fixed share of the stock' }]} value={rule} onValueChange={setRule} />
        {rule === 'amount' ? (
          <LabeledSlider label="Catch in tonnes a year" value={amount} min={0} max={18} step={0.1} displayValue={fmt(amount, 1)} onValueChange={setAmount} />
        ) : (
          <LabeledSlider label="Share caught in a year" value={share} min={0} max={60} step={1} displayValue={`${share}%`} onValueChange={setShare} />
        )}
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { lake.current = fresh(); setAmount(11); setRule('amount'); tick((v) => v + 1); }}>
          <ActionButton onClick={() => { l.n *= 0.7; tick((v) => v + 1); }}>A bad winter: 30% die</ActionButton>
        </PlayButtons>
        <Stats>
          <DemoStat value={`${fmt(l.n, 0)} t`} label="in the lake now" alarming={l.n < 15} />
          <DemoStat value={`${net >= 0 ? '+' : ''}${fmt(net, 1)} t`} label="change a year at this moment" alarming={net < -0.5} />
          <DemoStat value={`${fmt(l.caught, 0)} t`} label={`caught in ${fmt(l.t, 0)} years`} />
          <DemoStat value={`${fmt(top, 1)} t`} label="largest catch that can last" />
        </Stats>
        <Callout>
          {dead
            ? 'There are no fish left, and none will come back by themselves. Lowering the catch now helps nobody. Reset the lake.'
            : rule === 'share'
              ? share / 100 >= R
                ? 'You take at least as large a share as the fish can replace even in a nearly empty lake. The stock shrinks towards nothing.'
                : `Take a fixed share, and the catch shrinks when the fish do. There is one point of rest, at ${fmt(homes[0][0], 0)} tonnes, and it draws every stock back to it. A bad winter does no lasting harm. The yearly catch there is ${fmt((share / 100) * homes[0][0], 1)} tonnes.`
              : amount > top + 1e-9
                ? `The catch lies above the green curve everywhere. The two points of rest have met and vanished, and the stock falls whatever its size.${amount < 14 && l.n > 30 ? ` Near ${K / 2} tonnes this is so slow for a while that everything seems in order.` : ''}`
                : low !== null && l.n < low
                  ? `The stock is below the point of no return at ${fmt(low, 0)} tonnes. With this catch it will die out, although a larger stock would survive the same catch. Fish less, and soon.`
                  : edge
                    ? `Exactly at the limit the two points of rest are one, at ${fmt(low!, 0)} tonnes. A larger stock sinks towards it, ever more slowly. Below it every stock dies out. One bad winter is enough.`
                  : settled
                    ? `Steady at ${fmt(l.n, 0)} tonnes with ${fmt(amount, 1)} tonnes caught a year. It looks safe. Raise the catch a little at a time, up to ${fmt(top, 1)} and beyond, or send a bad winter when you are near the edge.`
                    : `The stock is on its way to ${fmt(homes.at(-1)![0], 0)} tonnes, where the two curves cross.${low !== null && low > 0 ? ` The other crossing, at ${fmt(low, 0)}, is the point of no return.` : ''}`}
        </Callout>
        <DemoNote>N′ = rN(1 − N/K) minus the catch, with r = 0.5 a year and K = 100 tonnes, numbers made up for the lake. Real stocks vary from year to year and are hard to count, which makes the edge more dangerous.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
