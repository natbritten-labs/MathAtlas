'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { orbitFrom } from '@/lib/chaos/islands';
import { aim, type Place } from '@/lib/chaos/taming';
import { Callout, clamp, disc, fmt, Grip, INK, KeepPoint, Key, LabeledSlider, Legend, polyline, sci, Stage } from '../shared/kit';

const SIZE = 0.01;
const TRIES = 6000;
/** Chaos as a lever: a tiny nudge now saves thousands of steps later. */
export function AimDemo() {
  const [K, setK] = useState(2);
  const [from, setFrom] = useState<Place>([0.1, 0.35]);
  const [target, setTarget] = useState<Place>([0.8, 0.3]);
  const [power, setPower] = useState(2);
  const nudge = 10 ** -power;
  const input = useMemo(() => ({ K, from, target, nudge }), [K, from, target, nudge]);
  const late = useDeferredValue(input);
  const got = useMemo(() => aim(late.from, late.target, late.K, late.nudge, SIZE, { tries: TRIES, kicks: 60 }), [late]);
  const dust = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < 26; i++) out.push(...orbitFrom((i * 0.618034) % 1, (i * 0.381966 + 0.02) % 1, K, 420));
    return out;
  }, [K]);
  const path = got.steered?.path ?? null;
  const put = (f: (p: Place) => void) => (x: number, y: number) => f([clamp(x, 0, 1), clamp(y, 0, 1)]);
  return (
    <DemoFrame>
      <Stage
        label="The kicked rotor with a start, a target, and the steered path between them"
        height={(w) => Math.min(w, 560)}
        draw={(ctx, w, h) => {
          const s = Math.min(w, h);
          const o = (w - s) / 2;
          const P = (p: readonly [number, number]): [number, number] => [o + p[0] * s, (1 - p[1]) * s];
          ctx.fillStyle = 'rgba(56,189,248,0.4)';
          for (let i = 0; i < dust.length; i += 2) ctx.fillRect(o + dust[i] * s, (1 - dust[i + 1]) * s, 1.1, 1.1);
          if (path) {
            // Do not draw the jumps where the square wraps round.
            for (let i = 0; i + 1 < path.length; i++) if (Math.hypot(path[i][0] - path[i + 1][0], path[i][1] - path[i + 1][1]) < 0.6) polyline(ctx, [P(path[i]), P(path[i + 1])], 'rgba(232,121,249,0.6)', 1.4);
            path.forEach((p) => disc(ctx, ...P(p), 4, INK.one));
          }
          ctx.strokeStyle = INK.limit;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(...P(target), 13, 0, 2 * Math.PI);
          ctx.stroke();
          disc(ctx, ...P(target), 3, INK.limit);
          disc(ctx, ...P(from), 6, INK.two);
        }}
        overlay={(w, h) => {
          const s = Math.min(w, h);
          const o = (w - s) / 2;
          return ([[from, setFrom, INK.two, 'Start'], [target, setTarget, INK.limit, 'Target']] as const).map(([p, set, colour, name]) => (
            <Grip key={name} x={o + p[0] * s} y={(1 - p[1]) * s} colour={colour} clear name={name} value={`${fmt(p[0])}, ${fmt(p[1])}`} onMove={(x, y) => put(set)((x - o) / s, 1 - y / s)} onNudge={(dx, dy) => put(set)(p[0] + 0.01 * dx, p[1] + 0.01 * dy)} />
          ));
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.two} dot>start: drag it</Key>
          <Key colour={INK.limit}>target: drag it</Key>
          <Key colour={INK.one}>path after the best small nudge</Key>
          <Key colour={INK.crowd} dot>where other orbits go</Key>
        </Legend>
        <LabeledSlider label="Largest nudge, once, at the start" value={power} min={1.5} max={8} step={0.5} displayValue={withMath(sci(nudge, 0))} onValueChange={setPower} />
        <LabeledSlider label="Strength of the kicks" value={K} min={1} max={5} step={0.1} displayValue={fmt(K, 1)} onValueChange={setK} />
        <KeepPoint name="start" x={from[0]} y={from[1]} max={1.5} onRestore={put(setFrom)} />
        <KeepPoint name="target" x={target[0]} y={target[1]} max={1.5} onRestore={put(setTarget)} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={got.drift === null ? 'over 20,000' : got.drift.toLocaleString('en-US')} label="kicks until it arrives by itself" />
          <DemoStat value={path ? path.length - 1 : 'not within 60'} label="kicks with the nudge" />
        </div>
        <Callout>
          {path
            ? `A nudge of ${sci(Math.hypot(...got.steered!.nudge), 0)} at the start brings it to the target in ${path.length - 1} kicks. ${got.drift === null ? 'Left alone it would not have arrived in 20,000.' : got.drift > 3 * path.length ? `Left alone it would have needed ${got.drift.toLocaleString('en-US')}.` : 'It would not have needed much longer by itself this time. Try another target.'} The growth of small errors, the curse of the forecaster, does the work here.`
            : got.drift === null
              ? 'Neither the nudge nor patience gets there. Perhaps the target or the start lies on an island, which nothing from the sea can enter. Move it, or kick harder.'
              : `None of ${TRIES.toLocaleString('en-US')} nudges tried gets there within 60 kicks. Allow a larger nudge, or kick harder so that small differences grow faster.`}
        </Callout>
        <DemoNote>The target is a disc {2 * SIZE} across. {TRIES.toLocaleString('en-US')} nudges of up to the given size are tried, and the quickest is kept. After Shinbrot, Ott, Grebogi and Yorke (1990).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
