'use client';

import { useMemo, useRef, useState } from 'react';
import { clapHeard } from '@/lib/pdes/waves';
import { ramp } from '../shared/colours';
import { Callout, chart, DemoControls, DemoFrame, DemoNote, disc, fmt, INK, Key, LabeledSlider, Legend, paintGrid, Panel, PlayButtons, Row, Stage, ToggleButton, useRunning, useSimLoop } from '../shared/kit';

const END = 12;
const WIDTH = 0.09;
const GAP = 0.7;
const PICTURE = 210;
/** The strength shown at half brightness. One scale serves all three worlds, and what is louder is squeezed. */
const HALF = 0.07;
const shades = (colour: string) => ramp([[0, '#070719'], [0.45, colour], [1, '#ffffff']]);
const WORLDS = [
  { d: 1 as const, name: 'On a line', colour: INK.start, shade: shades(INK.start) },
  { d: 2 as const, name: 'On a plane', colour: INK.other, shade: shades(INK.other) },
  { d: 3 as const, name: 'In space', colour: INK.now, shade: shades(INK.now) },
];
/** The same claps in worlds of one, two and three dimensions, as a listener at a distance hears them. */
export function ClapDemo() {
  const [beats, setBeats] = useState(() => [true, false, true, true, false, false, false, false]);
  const [r, setR] = useState(3);
  const [time, setTime] = useState(4.2);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setTime((t) => (t + dt) % END), running, box);
  const heard = useMemo(
    () =>
      WORLDS.map(({ d }) => {
        // One clap by one, then shifted copies.
        const n = 480;
        const one = Float64Array.from({ length: n + 1 }, (_, i) => clapHeard(d, r, (i / n) * END, WIDTH));
        const all = new Float64Array(n + 1);
        beats.forEach((on, b) => {
          const s = Math.round(((b * GAP) / END) * n);
          if (on) for (let i = s; i <= n; i++) all[i] += one[i - s];
        });
        const top = Math.max(1e-9, ...one) * (d === 1 ? Math.max(1, beats.filter(Boolean).length) : 1.35);
        return { all, top, n };
      }),
    [beats, r],
  );
  const count = beats.filter(Boolean).length;
  const last = beats.lastIndexOf(true) * GAP;
  const passed = time > last + r + 0.5;
  return (
    <DemoFrame>
      <div ref={box}>
        <div className="grid gap-px bg-border md:grid-cols-3">
          {WORLDS.map(({ d, name, colour, shade }, k) => (
            <Panel key={d} title={name} tone={colour}>
              <Stage
                label={`${name}: the sound of the claps on its way, and what is heard at distance ${fmt(r, 1)}`}
                height={() => PICTURE + 126}
                draw={(ctx, w, h) => {
                  // Above: the sound on its way. Below: the reading.
                  const mid = PICTURE / 2;
                  const unit = (w - 50) / 7;
                  const cell = 2;
                  const [nx, ny] = [Math.max(1, Math.ceil(w / cell)), Math.ceil(PICTURE / cell)];
                  // The strength depends only on the distance from the clap, so one row of distances serves the whole picture.
                  const fine = 2;
                  const far = Math.ceil((Math.hypot(w, mid) / cell) * fine) + 2;
                  const level = Float64Array.from({ length: far }, (_, i) => {
                    const q = Math.max(0.12, (i * cell) / fine / unit);
                    const v = beats.reduce((sum, on, b) => (on && time > b * GAP ? sum + clapHeard(d, q, time - b * GAP, WIDTH) : sum), 0);
                    return v / (v + HALF);
                  });
                  paintGrid(ctx, nx, ny, (_i, x, y) => {
                    const [dx, dy] = [(x + 0.5) * cell - 22, (y + 0.5) * cell - mid];
                    if (d === 1) return Math.abs(dy) > 26 ? 0 : level[Math.min(far - 1, Math.round((Math.abs(dx) / cell) * fine))];
                    return level[Math.min(far - 1, Math.round((Math.hypot(dx, dy) / cell) * fine))];
                  }, shade, { x: 0, y: 0, w: nx * cell, h: ny * cell });
                  disc(ctx, 22, mid, 5, INK.exact);
                  disc(ctx, 22 + r * unit, mid, 6, INK.warn);
                  ctx.save();
                  ctx.translate(0, PICTURE);
                  const { all, top, n } = heard[k];
                  const c = chart(ctx, w, h - PICTURE, { x: [0, END], y: [-0.03 * top, top * 1.08], xTicks: [0, 3, 6, 9, 12], xName: 'time', left: 12, top: 8, bottom: 34 });
                  const pts = Array.from(all, (v, i) => [(i / n) * END, v] as const);
                  c.curve(pts, `${colour}44`, 1.6);
                  c.curve(pts.filter(([t]) => t <= time), colour, 2.6);
                  c.upright(time, INK.wall);
                  ctx.restore();
                }}
              />
            </Panel>
          ))}
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.exact} dot>you clap here</Key>
          <Key colour={INK.warn} dot>and are heard here</Key>
        </Legend>
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">Your rhythm: tap the beats on which to clap</p>
          <Row>
            {beats.map((on, i) => (
              <ToggleButton key={i} aria-label={`Clap on beat ${i + 1}`} pressed={on} onPressedChange={(v) => setBeats(beats.map((q, j) => (j === i ? v : q)))}>{i + 1}</ToggleButton>
            ))}
          </Row>
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setTime(0)} resetLabel="Clap again" />
        <LabeledSlider label="Time" value={time} min={0} max={END} step={0.02} displayValue={fmt(time, 1)} onValueChange={(v) => { setRunning(false); setTime(v); }} />
        <LabeledSlider label="Distance of the listener" value={r} min={0.5} max={6} step={0.1} displayValue={fmt(r, 1)} onValueChange={setR} />
        <Callout>
          {!count
            ? 'Silence sounds the same in every world. Tap a beat.'
            : passed
              ? `In space it is quiet again: ${count === 1 ? 'the clap has' : 'all claps have'} gone by and left nothing. On the plane every clap is still ringing faintly, and on the line the level has stepped up ${count === 1 ? 'once' : `${count} times`} and stays there.`
              : 'In space each clap arrives once, sharp and finished. Only there can your rhythm be written down exactly from what the listener hears at each moment.'}
        </Callout>
        <DemoNote>The pictures show the strength of the sound at this moment, all three on one scale, with loud places toned down. The curves are exact answers for a clap {fmt(WIDTH, 2)} long, each on its own scale. In space the strength falls as 1/distance. In the plane a tail remains that dies away as 1/time.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
