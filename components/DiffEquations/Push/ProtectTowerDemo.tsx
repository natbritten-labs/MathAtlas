'use client';

import { useMemo, useRef, useState } from 'react';
import { bestBall, denHartog, pushed, worstSway } from '@/lib/diff-equations/shake';
import { ActionButton, BOLD, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, ground, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, pieces, PlayButtons, Stage, Stats, ToggleButton, trace, useRunning, useSimLoop } from '../shared/kit';

const OWN = 0.01;
const H = 1 / 120;
/** Slowest swing of the tower: one in 6.8 seconds, about that of Taipei 101. */
const OMEGA = (2 * Math.PI) / 6.8;
const FAST = 3;
/** A slender tower in gusts that keep time with it, and a heavy ball hung inside to take up the swing. */
export function ProtectTowerDemo() {
  const box = useRef<HTMLDivElement>(null);
  const rest = useRef(0);
  const [mu, setMu] = useState(1);
  const [tune, setTune] = useState(1);
  const [share, setShare] = useState(1);
  const [beat, setBeat] = useState(1);
  const [locked, setLocked] = useState(false);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const s = useRef({ x: 0, v: 0, y: 0, u: 0, t: 0 });
  const m = mu / 100;
  const z = share / 100;
  const amp = (f: number) => (locked ? pushed(f, 0, 1, 0, OWN) : pushed(f, m, tune, z, OWN));
  const hartog = denHartog(m);
  const best = useMemo(() => bestBall(m, OWN), [m]);
  const step = () => {
    const q = s.current;
    // Time in units of the tower's own swing; the push is scaled so that a still push would move it by 1.
    const h = H * FAST * OMEGA;
    const acc = (x: number, v: number, y: number, u: number, t: number) => {
      const pull = locked ? 0 : m * (tune * tune * (y - x) + 2 * z * tune * (u - v));
      return [Math.cos(beat * t) - x - 2 * OWN * v + pull, locked ? 0 : -(tune * tune * (y - x) + 2 * z * tune * (u - v))];
    };
    const f = (a: number[], t: number) => {
      const [p, r] = acc(a[0], a[1], a[2], a[3], t);
      return [a[1], p, a[3], r];
    };
    const a = [q.x, q.v, locked ? q.x : q.y, locked ? q.v : q.u];
    const go = (k: number[], d: number) => a.map((c, i) => c + d * k[i]);
    const k1 = f(a, q.t);
    const k2 = f(go(k1, h / 2), q.t + h / 2);
    const k3 = f(go(k2, h / 2), q.t + h / 2);
    const k4 = f(go(k3, h), q.t + h);
    [q.x, q.v, q.y, q.u] = a.map((c, i) => c + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    if (locked) [q.y, q.u] = [q.x, q.v];
    q.t += h;
  };
  useSimLoop((dt) => {
    pieces(rest, dt, H, step, 20);
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  if (!s.current.t) for (let i = 0; i < 2400; i++) step();
  const now = amp(beat);
  const bare = pushed(beat, 0, 1, 0, OWN);
  const peak = locked ? worstSway(0, 1, 0, OWN) : worstSway(m, tune, z, OWN);
  // A still push of the same strength moves the top by 2 cm in this picture.
  const cm = (v: number) => 2 * v;
  const good = peak < best.peak * 1.08;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The tower, swaying in the wind">
            <Stage
              label="A tall tower with a heavy ball hung near its top"
              height={(w) => clamp(w * 0.95, 320, 420)}
              draw={(ctx, w, h) => {
                const [low, high] = [h - 26, 40];
                ground(ctx, 0, w, low);
                const X = s.current.x * 1.5;
                const bend = (k: number) => w / 2 + X * k ** 1.6;
                const at = (k: number) => low - (low - high) * k;
                ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
                ctx.strokeStyle = INK.wall;
                ctx.lineWidth = 2;
                ctx.beginPath();
                const half = (k: number) => 40 - 14 * k;
                for (let i = 0; i <= 20; i++) ctx.lineTo(bend(i / 20) - half(i / 20), at(i / 20));
                for (let i = 20; i >= 0; i--) ctx.lineTo(bend(i / 20) + half(i / 20), at(i / 20));
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                for (let i = 1; i < 14; i++) line(ctx, bend(i / 14) - half(i / 14), at(i / 14), bend(i / 14) + half(i / 14), at(i / 14), 'rgba(148, 163, 184, 0.35)', 1);
                const top = 0.98;
                const drop = 0.2;
                const off = clamp((s.current.y - s.current.x) * 0.42, -21, 21);
                const [bx, by] = [bend(top - drop) + off, at(top - drop)];
                for (const q of [-9, 9]) line(ctx, bend(top) + q, at(top), bx + q * 0.6, by, INK.start, 1.6);
                disc(ctx, bx, by, 7 + 3 * Math.sqrt(mu), locked ? INK.wall : INK.start);
                if (locked) label(ctx, 'ball locked', bx + 34, by, INK.dim, 'left');
                const wind = Math.cos(beat * s.current.t);
                for (const y of [0.55, 0.7, 0.85]) line(ctx, 14, at(y), 14 + 30 * Math.max(0, wind) + 4, at(y), INK.other, 2.5);
                label(ctx, `sways ± ${fmt(cm(now), 0)} cm in the end`, w / 2, 18, INK.exact, 'center', BOLD);
              }}
            />
          </Panel>
          <Panel title="Sway for every rhythm of the wind">
            <Stage
              label="Size of the sway against the rhythm of the wind, with and without the ball"
              height={(w) => clamp(w * 0.95, 320, 420)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0.7, 1.3], y: [0, 104], xTicks: [0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3], yTicks: [0, 25, 50, 75, 100], xName: 'rhythm of the gusts ÷ rhythm of the tower', yName: 'sway in cm, once it is steady' });
                c.level(cm(best.peak), INK.good, [6, 5]);
                c.curve(trace((f) => cm(pushed(f, 0, 1, 0, OWN)), 0.7, 1.3, 400), INK.wall, 1.8, [5, 4]);
                c.curve(trace((f) => cm(amp(f)), 0.7, 1.3, 400), INK.path, 2.6);
                c.upright(beat, INK.other, [], 1.6);
                c.dot(beat, cm(now), INK.path, 6);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>your tower</Key>
          <Key colour={INK.wall} dashed>with the ball locked</Key>
          <Key colour={INK.good} dashed>lowest peak possible with this ball</Key>
          <Key colour={INK.other}>rhythm of the wind</Key>
        </Legend>
        <LabeledSlider label="Rhythm of the gusts ÷ the tower’s own" value={beat} min={0.7} max={1.3} step={0.01} displayValue={fmt(beat, 2)} onValueChange={setBeat} />
        <LabeledSlider label="Mass of the ball ÷ mass of the tower" value={mu} min={0.2} max={5} step={0.1} displayValue={`${fmt(mu, 1)}%`} onValueChange={setMu} />
        <LabeledSlider label="Rhythm of the ball ÷ the tower’s own" value={tune} min={0.8} max={1.2} step={0.005} displayValue={fmt(tune, 3)} onValueChange={setTune} />
        <LabeledSlider label="Damping of the ball" value={share} min={0} max={30} step={0.5} displayValue={`${fmt(share, 1)}%`} onValueChange={setShare} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton primary onClick={() => { setLocked(false); setTune(Math.round(hartog.tune * 200) / 200); setShare(Math.round(hartog.share * 200) / 2); }}>Den Hartog’s setting</ActionButton>
          <ToggleButton pressed={locked} onPressedChange={setLocked} aria-label="Lock the ball">Lock the ball</ToggleButton>
        </PlayButtons>
        <Stats>
          <DemoStat value={`${fmt(cm(now), 0)} cm`} label="sway at this rhythm" />
          <DemoStat value={`${fmt(cm(bare), 0)} cm`} label="the same with the ball locked" />
          <DemoStat value={`${fmt(cm(peak), 0)} cm`} label="worst sway at any rhythm" />
        </Stats>
        <Callout>
          {locked
            ? 'With the ball locked, gusts in time with the tower swing it a hundred centimetres to each side. The wind is weak. It is only punctual.'
            : good
              ? `A ball of ${fmt(mu, 1)} per cent of the mass has cut the worst sway from 100 to ${fmt(cm(peak), 0)} centimetres. The curve now has two low humps of nearly the same height. Moving either slider makes one of them grow.`
              : now < 0.35 * bare && peak > 1.6 * best.peak
                ? `At this rhythm the ball does its work very well. But look along the curve: a wind of another rhythm would still swing the tower by ${fmt(cm(peak), 0)} centimetres.`
                : now > bare
                  ? 'At this rhythm the ball makes things worse. A second swing brings a second resonance with it.'
                  : `The worst sway is still ${fmt(cm(peak), 0)} centimetres, and ${fmt(cm(best.peak), 0)} is possible with this ball. Its rhythm must be a little below the tower’s, and its damping neither weak nor strong.`}
        </Callout>
        <DemoNote>The mass of the ball is compared with the mass that takes part in the sway. The tower has 1 per cent damping of its own and swings once in 6.8 seconds; the film runs {FAST} times as fast. Den Hartog’s setting is best for a tower without any damping, which this one nearly is.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
