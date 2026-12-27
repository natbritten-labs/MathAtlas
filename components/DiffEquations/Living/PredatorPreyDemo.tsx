'use client';

import { useMemo, useRef, useState } from 'react';
import { HUNT, huntHeight, huntLaw, huntRest, type Hunt } from '@/lib/diff-equations/flows';
import { pathFrom, step2, type Box } from '@/lib/diff-equations/plane';
import { Flow } from '../shared/flow';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, layout, Legend, OptionGroup, Pair, Panel, pieces, PlayButtons, restMark, Row, Stage, Stats, useRunning, useSimLoop, type Axes, type Points } from '../shared/kit';

const VIEW: Box = { x0: 0, x1: 12, y0: 0, y1: 8 };
const AXES: Axes = { x: [0, 12], y: [0, 8], xTicks: [0, 3, 6, 9, 12], yTicks: [0, 2, 4, 6, 8], xName: 'rabbits, in thousands', yName: 'foxes, in thousands', left: 30, bottom: 36 };
const H = 0.004;
const PAST = 26;
/** Share of predators (sharks, rays and other selachians) in the catch sold at Fiume, in per cent: U. D'Ancona's counts as used by Volterra in 1926. */
const FIUME: Points = [[1914, 11.9], [1915, 21.4], [1916, 22.1], [1917, 21.2], [1918, 36.4], [1919, 27.3], [1920, 16], [1921, 15.9], [1922, 14.8], [1923, 10.7]];
interface State {
  x: number;
  y: number;
  t: number;
  log: [number, number, number][];
}
const start = (): State => {
  const s: State = { x: 7, y: 2, t: 0, log: [] };
  for (let i = 0; i < PAST / H; i++) go(s, HUNT);
  return s;
};
function go(s: State, h: Hunt) {
  [s.x, s.y] = step2(huntLaw(h), s.x, s.y, H);
  s.t += H;
  if (Math.round(s.t / H) % 15 === 0) {
    s.log.push([s.t, s.x, s.y]);
    if (s.log.length > PAST / (15 * H) + 2) s.log.shift();
  }
}
/** Foxes and rabbits whose numbers chase each other round, and a hunter who makes things worse than expected. */
export function PredatorPreyDemo() {
  const box = useRef<HTMLDivElement>(null);
  const rest = useRef(0);
  const [hunt, setHunt] = useState(0);
  const [view, setView] = useState<'time' | 'fiume'>('time');
  const [said, setSaid] = useState<string | null>(null);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const flow = useRef<Flow | null>(null);
  flow.current ??= new Flow(1200);
  const state = useRef<State | null>(null);
  state.current ??= start();
  const s = state.current;
  const h = useMemo(() => ({ ...HUNT, e: hunt }), [hunt]);
  const law = useMemo(() => huntLaw(h), [h]);
  const middle = huntRest(h);
  useSimLoop((dt) => {
    pieces(rest, dt * 1.6, H, () => go(s, h), 60);
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  // The loop that the animals are on now: once round from where they are.
  const height = huntHeight(h, s.x, s.y);
  const key = Math.round(height * 500);
  const orbit = useMemo(() => {
    const path = pathFrom(law, s.x, s.y, 60, { x0: 0, x1: 60, y0: 0, y1: 40 }, 6000, 0.002);
    let away = 0;
    const end = path.findIndex(([a, b], i) => {
      const d = Math.hypot(a - path[0][0], b - path[0][1]);
      away = Math.max(away, d);
      return i > 20 && d < 0.02 * away + 1e-9 && away > 0.01;
    });
    return end > 0 ? [...path.slice(0, end), path[0]] : path;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [law, key]);
  const top = Math.max(...orbit.map((p) => p[0]));
  const least = Math.min(...orbit.map((p) => p[1]), ...orbit.map((p) => p[0]));
  const change = (f: () => void, words: string | null) => {
    f();
    setSaid(words);
    tick((v) => v + 1);
  };
  const place = (px: number, py: number, w: number, hh: number) => {
    const p = layout(w, hh, AXES);
    change(() => {
      s.x = clamp(p.atX(px), 0.15, 11.8);
      s.y = clamp(p.atY(py), 0.1, 7.8);
    }, null);
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Rabbits against foxes. Tap to set the numbers">
            <Stage
              label="The plane of rabbits and foxes with the loop the animals are on"
              height={(w) => clamp(w * 0.85, 290, 380)}
              onKeyDown={(e) => {
                const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
                if (!d || e.altKey || e.ctrlKey || e.metaKey) return;
                e.preventDefault();
                change(() => {
                  s.x = clamp(s.x + 0.25 * d[0], 0.15, 11.8);
                  s.y = clamp(s.y + 0.2 * d[1], 0.1, 7.8);
                }, null);
              }}
              pointer={{ start: (x, y, w, hh) => (place(x, y, w, hh), {}), move: (x, y, _s, w, hh) => place(x, y, w, hh) }}
              draw={(ctx, w, hh) => {
                const c = chart(ctx, w, hh, AXES);
                flow.current!.show(`${hunt}|${w}`, law, VIEW);
                flow.current!.draw(ctx, c, law, VIEW, running);
                c.curve(orbit, INK.path, 2.4);
                c.inside(() => restMark(ctx, c.X(middle[0]), c.Y(middle[1]), 'centre', 6));
                c.dot(s.x, s.y, INK.start, 6.5);
              }}
            />
          </Panel>
          <Panel title={view === 'time' ? 'The last years' : 'Predators in the catch at Fiume, 1914 to 1923'}>
            <Stage
              label={view === 'time' ? 'Rabbits and foxes through time' : 'Share of predatory fish in the catch at Fiume by year'}
              height={(w) => clamp(w * 0.85, 290, 380)}
              draw={(ctx, w, hh) => {
                if (view === 'time') {
                  const c = chart(ctx, w, hh, { x: [-PAST, 0], y: [0, 12], xTicks: [-24, -16, -8, 0], yTicks: [0, 3, 6, 9, 12], xText: (v) => (v ? String(v) : 'now'), xName: 'time', yName: 'thousands of animals', left: 30, bottom: 36 });
                  c.level(middle[0], 'rgba(251, 191, 36, 0.6)', [5, 5]);
                  c.level(middle[1], 'rgba(192, 132, 252, 0.6)', [5, 5]);
                  c.curve(s.log.map(([t, x]) => [t - s.t, x]) as Points, INK.start, 2.4);
                  c.curve(s.log.map(([t, , y]) => [t - s.t, y]) as Points, INK.other, 2.4);
                } else {
                  const c = chart(ctx, w, hh, { x: [1913.4, 1923.6], y: [0, 40], xTicks: [1914, 1917, 1920, 1923], yTicks: [0, 10, 20, 30, 40], yText: (v) => `${v}%`, xName: 'year', yName: 'sharks and other predators', left: 38, bottom: 36 });
                  FIUME.forEach(([t, v]) => c.bar(t - 0.36, t + 0.36, v, t >= 1915 && t <= 1918 ? INK.other : INK.otherSoft));
                }
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>rabbits</Key>
          <Key colour={INK.other}>foxes</Key>
          <Key colour={INK.path}>the loop they are on</Key>
          <Key colour={INK.wall} dashed>average over a round</Key>
        </Legend>
        <Row>
          <ActionButton primary onClick={() => change(() => (s.y = Math.max(0.1, s.y / 2)), 'fox')}>Shoot half the foxes</ActionButton>
          <ActionButton onClick={() => change(() => (s.x = Math.max(0.15, s.x / 2)), 'rabbit')}>Shoot half the rabbits</ActionButton>
          <OptionGroup aria-label="Second picture" options={[{ value: 'time', label: 'Through time' }, { value: 'fiume', label: 'Real fish, 1914–1923' }]} value={view} onValueChange={setView} />
        </Row>
        <LabeledSlider label="Steady hunting: share of both kinds taken per unit of time" value={hunt} min={0} max={0.6} step={0.02} displayValue={fmt(hunt, 2)} onValueChange={(v) => { setHunt(v); setSaid(null); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { state.current = start(); setHunt(0); setSaid(null); tick((v) => v + 1); }} />
        <Stats>
          <DemoStat value={`${fmt(middle[0], 1)} thousand`} label="rabbits, averaged over a round" />
          <DemoStat value={`${fmt(middle[1], 1)} thousand`} label="foxes, averaged over a round" />
          <DemoStat value={`${fmt(1000 * least, least < 0.1 ? 0 : 0)}`} label="fewest animals of one kind on this loop" alarming={least < 0.1} />
          <DemoStat value={`${fmt(top, 1)} thousand`} label="most rabbits on this loop" />
        </Stats>
        <Callout>
          {view === 'fiume'
            ? 'During the First World War little was fished in the Adriatic, and the share of predators in the catch went up. Umberto D’Ancona asked his future father-in-law, Vito Volterra, why. The equations give a reason: less fishing means fewer prey and more predators on average.'
            : said === 'fox'
              ? `You have moved the animals to another loop, on which rabbits climb as high as ${fmt(top, 1)} thousand. The averages have not changed at all. After a while the foxes will be back, fed by all those rabbits.`
              : said === 'rabbit'
                ? `Half the rabbits are gone, and the loop has changed: on this one the rarer kind falls to about ${fmt(1000 * least, 0)} animals. The averages over a round are the same as before.`
                : hunt > 0
                  ? `Hunters now take the same share of both kinds. The result: on average there are more rabbits (${fmt(middle[0], 1)} instead of ${fmt(huntRest(HUNT)[0], 1)} thousand) and fewer foxes (${fmt(middle[1], 1)} instead of ${fmt(huntRest(HUNT)[1], 1)}). This is Volterra’s paradox. It is also why spraying insects can end with more of the pest.`
                  : 'Many rabbits feed many foxes, many foxes leave few rabbits, and then the foxes starve. The path closes exactly, whatever the start. Shoot some foxes at a time when there are many rabbits and watch how far the loop swings out.'}
        </Callout>
        <DemoNote>x′ = x(1 − h − y/2), y′ = y(x/4 − 3/4 − h), with h for hunting. The loops close because x/4 − (3/4 + h) ln x + y/2 − (1 − h) ln y stays the same. Shares at Fiume after D’Ancona; other things changed in the war years as well.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
