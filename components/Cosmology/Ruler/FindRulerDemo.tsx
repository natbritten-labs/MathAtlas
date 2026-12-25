'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { BOSS_FAR, BOSS_NEAR } from '@/lib/cosmology/data/boss';
import { countPairs, makeSurvey } from '@/lib/cosmology/survey';
import { Callout, chart, clamp, disc, fmt, INK, Key, LabeledSlider, layout, Legend, Pair, Panel, Stage } from '../shared/kit';

const MODES = [{ value: 'toy', label: 'A made-up map' }, { value: 'near', label: 'Real galaxies, nearer half' }, { value: 'far', label: 'Real galaxies, farther half' }] as const;
const SIZE = 2000;
const RULER = 150;
/** A distance that galaxies prefer, found by counting pairs. */
export function FindRulerDemo() {
  const [mode, setMode] = useState<(typeof MODES)[number]['value']>('toy');
  const [n, setN] = useState(6000);
  const [share, setShare] = useState(0.4);
  const [seed, setSeed] = useState(5);
  const [show, setShow] = useState(false);
  const [r, setR] = useState(90);
  const survey = useMemo(() => makeSurvey({ size: SIZE, galaxies: n, ruler: RULER, blur: 9, share, perCentre: 12, seed }), [n, share, seed]);
  const pairs = useMemo(() => countPairs(survey, 220, 44), [survey]);
  const real = mode === 'toy' ? null : mode === 'near' ? BOSS_NEAR : BOSS_FAR;
  const H = 0.676;
  const points: (readonly [number, number, number])[] = real ? real.map(([s, x, e]) => [s / H, (s * s * x) / H / H, (s * s * e) / H / H] as const) : pairs.r.map((x, i) => [x, 100 * pairs.excess[i], 100 * pairs.error[i]] as const);
  const within = points.filter((p) => p[0] > 25);
  const peak = Math.max(...within.map((p) => p[1] + p[2]));
  const low = Math.min(0, ...within.map((p) => p[1] - p[2]));
  const axes = { x: [real ? 40 : 25, real ? 260 : 220] as [number, number], y: [low * 1.1, peak * 1.12] as [number, number], xTicks: [50, 100, 150, 200, 250], yTicks: [0], yText: () => '0', xName: 'distance between two galaxies, Mpc', yName: real ? 'more pairs than by chance × distance²' : 'more pairs than by chance', left: 26 };
  const set = (v: number) => setR(clamp(Math.round(v), 26, 219));
  // Signal at the reader's distance, against its error.
  const here = points.filter((p) => Math.abs(p[0] - r) < 9);
  const sure = here.reduce((s, p) => s + p[1] / p[2], 0) / Math.sqrt(Math.max(1, here.length));
  const right = Math.abs(r - RULER) < 9;
  return (
    <DemoFrame>
      <Pair>
        <Panel title={mode === 'toy' ? `${n.toLocaleString('en-US')} galaxies on a map` : 'Your circle, on the made-up map'}>
          <Stage<true>
            label="A map of galaxies with a circle of the chosen radius"
            height={(w) => clamp(w, 320, 420)}
            pointer={{ start: (x, y, w, h) => (set((Math.hypot(x - w / 2, y - h / 2) / Math.min(w, h)) * 1000), true), move: (x, y, _s, w, h) => set((Math.hypot(x - w / 2, y - h / 2) / Math.min(w, h)) * 1000) }}
            draw={(ctx, w, h) => {
              // The middle quarter of the map.
              const k = Math.min(w, h) / 1000;
              const X = (v: number) => w / 2 + (v - SIZE / 2) * k;
              const Y = (v: number) => h / 2 + (v - SIZE / 2) * k;
              const mid = survey.centres.reduce((b, c) => (Math.hypot(c.x - 1000, c.y - 1000) < Math.hypot(b.x - 1000, b.y - 1000) ? c : b), survey.centres[0]);
              ctx.fillStyle = '#cbd5e1';
              for (let i = 0; i < n; i++) {
                const [x, y] = [X(survey.x[i]), Y(survey.y[i])];
                if (x > -2 && x < w + 2 && y > -2 && y < h + 2) ctx.fillRect(x - 0.9, y - 0.9, 1.8, 1.8);
              }
              if (show) {
                ctx.strokeStyle = 'rgba(251, 146, 60, 0.6)';
                ctx.lineWidth = 1;
                for (const c of survey.centres) {
                  ctx.beginPath();
                  ctx.arc(X(c.x), Y(c.y), RULER * k, 0, 2 * Math.PI);
                  ctx.stroke();
                }
              }
              ctx.strokeStyle = INK.model;
              ctx.lineWidth = 2;
              const [cx, cy] = show ? [X(mid.x), Y(mid.y)] : [w / 2, h / 2];
              ctx.beginPath();
              ctx.arc(cx, cy, r * k, 0, 2 * Math.PI);
              ctx.stroke();
              disc(ctx, cx, cy, 3.5, INK.model);
            }}
          />
        </Panel>
        <Panel title={real ? `Pairs among ${mode === 'near' ? '604,000' : '594,000'} real galaxies` : 'Pairs counted, by distance'}>
          <Stage<true>
            label="How many more pairs than by chance, against their distance"
            height={(w) => clamp(w, 320, 420)}
            pointer={{ start: (x, _y, w, h) => (set(layout(w, h, axes).atX(x)), true), move: (x, _y, _s, w, h) => set(layout(w, h, axes).atX(x)) }}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, axes);
              c.level(0, INK.axis);
              c.curve(points.filter((p) => p[0] > axes.x[0]).map((p) => [p[0], p[1]]), INK.dataSoft, 1.4);
              points.forEach(([x, y, e]) => { if (x > axes.x[0]) c.dot(x, y, INK.data, 3, e); });
              c.upright(r, INK.model, [], 1.8);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.data} dot>pairs counted</Key>
          <Key colour={INK.model}>your circle</Key>
          {show && <Key colour={INK.gas}>rings that were hidden in the map</Key>}
        </Legend>
        <OptionGroup aria-label="Survey" value={mode} onValueChange={setMode} options={MODES} />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Your circle" value={r} min={26} max={219} step={1} displayValue={`${fmt(r * 3.2616, 0)} m ly`} onValueChange={setR} />
          <LabeledSlider label="Galaxies" value={n} min={500} max={16000} step={500} disabled={!!real} onValueChange={setN} />
          <LabeledSlider label="Share of them on rings" value={share} min={0} max={0.8} step={0.05} disabled={!!real} displayValue={`${fmt(100 * share, 0)}%`} onValueChange={setShare} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={!!real} onClick={() => setSeed((s) => (s % 999) + 1)}>Another map</ActionButton>
          <ToggleButton pressed={show} onPressedChange={setShow}>Show the hidden rings</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${r} Mpc`} label={`${fmt(r * 3.2616, 0)} million light years`} />
          <DemoStat value={fmt(sure, 1)} label={real ? 'distance from zero near your circle, in standard errors' : 'signal near your circle, in standard errors'} />
        </div>
        <Callout>
          {real ? (Math.abs(r - 150) < 10 ? <>There it is, in the real universe: a bump at about {r} Mpc, or {fmt(r * 3.2616, 0)} million light years. Sound put it there before the first atom formed.</> : <>These are real galaxies. The curve falls and then has a bump. Bring your line to it.</>) : share === 0 ? <>No rings this time. Whatever bumps you see are chance, and this is why the size of the errors matters.</> : right && sure > 4 ? <>Found it. In the map nobody could see a thing, but {fmt((n * (n - 1)) / 2e6, 1)} million pairs do not lie: too many galaxies are {r} Mpc apart.</> : right ? <>This is the right distance, but there is too little here to be sure. More galaxies, please.</> : <>Can you see rings in the map? Neither can astronomers. Look at the counted pairs, and move your line to the bump.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">The made-up map has far stronger rings than the real sky, where the effect is about one extra pair in a hundred. Real data: BOSS, A. Ross and colleagues, 2017. Neighbouring points there are not independent, and the waves were sharpened by undoing some of the galaxies’ later motion.</p>
      </DemoControls>
    </DemoFrame>
  );
}
