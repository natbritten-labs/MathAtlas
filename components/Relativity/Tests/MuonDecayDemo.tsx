'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { FRISCH_SMITH, MUON_LIFE, muonSurvival } from '@/lib/relativity/experiments';
import { C } from '@/lib/relativity/constants';
import { gamma } from '@/lib/relativity/minkowski';
import { Callout, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, percent, PlayButtons, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const N = 240;
/** Fixed lives and places, so that the same muons fall whatever the settings. Lives in units of the mean life. */
const MUONS = (() => {
  let s = 12345;
  const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
  return Array.from({ length: N }, () => ({ x: r(), start: r(), life: -Math.log(1 - r()) }));
})();

/** Muons raining on a mountain, counted at the top and at the bottom, with and without time dilation. */
export function MuonDecayDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(1907);
  // γ on a logarithmic slider.
  const [lg, setLg] = useState(Math.log10(gamma(FRISCH_SMITH.beta)));
  const [dilation, setDilation] = useState(false);
  const [t, setT] = useState(0.4);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setT((v) => v + 0.32 * dt), running, box);
  const g = 10 ** lg;
  const beta = Math.sqrt(1 - 1 / (g * g));
  const live = muonSurvival(height, beta, dilation);
  const real = muonSurvival(height, beta, true);
  const trip = height / (beta * C);
  /** Mean number of lives used up on the way down, by the rule switched on. */
  const used = trip / MUON_LIFE / (dilation ? g : 1);
  const landed = useMemo(() => MUONS.filter((m) => m.life > used).length, [used]);
  const expected = FRISCH_SMITH.top * live;
  const theirs = Math.abs(height - 1907) < 10 && Math.abs(beta - FRISCH_SMITH.beta) < 0.0004;
  const thin = height / g;

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Seen from the ground" tone={INK.home}>
            <Stage
              label="Muons falling past a mountain; those that decay on the way flash"
              height={() => 360}
              draw={(ctx, w, h) => {
                const [top, floor] = [40, h - 26];
                const Y = (f: number) => top + f * (floor - top);
                ctx.fillStyle = '#1f2937';
                ctx.beginPath();
                ctx.moveTo(w * 0.52, floor);
                ctx.lineTo(w * 0.8, top + 14);
                ctx.lineTo(w * 0.86, top + 14);
                ctx.lineTo(w + 20, floor);
                ctx.fill();
                line(ctx, 0, floor, w, floor, INK.axis, 2);
                line(ctx, w * 0.74, top + 13, w * 0.92, top + 13, INK.home, 4);
                line(ctx, w * 0.06, floor - 1, w * 0.3, floor - 1, INK.home, 4);
                label(ctx, `${fmt(height, 0)} m up`, w - 8, 24, INK.home, 'right', SMALL);
                label(ctx, 'counter at the foot', 8, floor + 13, INK.home, 'left', SMALL);
                for (const m of MUONS) {
                  const q = (m.start + t) % 1.25;
                  const dead = m.life / Math.max(1e-9, used);
                  const x = m.x * w;
                  if (q < Math.min(1, dead)) {
                    line(ctx, x, Y(q) - 9, x, Y(q), 'rgba(232,121,249,0.5)', 1.5);
                    disc(ctx, x, Y(q), 2.4, INK.mover);
                  } else if (dead < 1 && q - dead < 0.07) {
                    ctx.globalAlpha = 1 - (q - dead) / 0.07;
                    disc(ctx, x, Y(dead), 3 + 60 * (q - dead), INK.dataSoft);
                    disc(ctx, x, Y(dead), 2.5, INK.data);
                    ctx.globalAlpha = 1;
                  }
                }
              }}
            />
          </Panel>
          <Panel title="Seen by the muons: the ground rushes up" tone={INK.mover}>
            <Stage
              label="In the muons' frame the mountain is flattened"
              height={() => 360}
              draw={(ctx, w, h) => {
                const y0 = 60;
                const full = h - 90;
                const tall = Math.max(2, full / (dilation ? g : 1));
                const f = (t * 0.9) % 1.3;
                // The mountain rises past the muons, which sit still.
                const base = y0 + tall + (1 - f) * tall;
                ctx.fillStyle = '#1f2937';
                ctx.beginPath();
                ctx.moveTo(w * 0.1, base);
                ctx.lineTo(w * 0.42, base - tall);
                ctx.lineTo(w * 0.5, base - tall);
                ctx.lineTo(w * 0.9, base);
                ctx.fill();
                line(ctx, 0, base, w, base, INK.home, 3);
                const age = Math.min(f, 1) * used;
                for (const m of MUONS.slice(0, 80)) {
                  if (m.life < age) continue;
                  disc(ctx, w * (0.04 + 0.92 * m.x), y0 + tall + 5 * Math.sin(40 * m.start), 2.6, INK.mover);
                }
                label(ctx, dilation ? `the mountain is ${fmt(thin, 0)} m thick` : 'without relativity it keeps its full height', 10, 24, INK.dim, 'left', SMALL);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.mover} dot>muon</Key>
          <Key colour={INK.data} dot>decay</Key>
          <Key colour={INK.home}>counters</Key>
        </Legend>
        <ToggleButton pressed={dilation} onPressedChange={setDilation} aria-label="Relativity">Relativity {dilation ? 'on' : 'off'}</ToggleButton>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Speed of the muons" value={lg} min={0.05} max={2} step={0.005} displayValue={`${beta.toFixed(beta > 0.99 ? 4 : 3)}c`} onValueChange={setLg} />
          <LabeledSlider label="Height of the upper counter" value={height} min={200} max={15000} step={1} displayValue={`${fmt(height, 0)} m`} onValueChange={setHeight} />
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={withMath(percent(live))} label="should reach the foot" />
          <DemoStat value={`${landed} of ${N}`} label="did, in this picture" />
        </div>
        <Callout>
          {!dilation ? (
            <>A muon at rest lives 2.2 millionths of a second on average, and the way down takes {fmt(trip * 1e6, 1)}. {theirs ? `By that reckoning, of 563 an hour at the top about ${fmt(expected, 0)} should arrive. In 1962 some 410 did.` : real > 2 * live ? 'Hardly any should arrive. Yet they do.' : ''} Switch on relativity.</>
          ) : theirs ? (
            <>Now {fmt(expected, 0)} of 563 arrive in an hour. David Frisch and James Smith counted about 410 at sea level. Some slow down in the air on the way, which costs a few more than this simple estimate. The muons’ clocks run {fmt(g, 1)} times slow.</>
          ) : (
            <>From the ground, the muons’ clocks run {fmt(g, 1)} times slow. The muons think their clocks are fine; for them the way is only {fmt(thin, 0)} m long instead of {fmt(height, 0)}. Both agree on how many arrive.</>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
