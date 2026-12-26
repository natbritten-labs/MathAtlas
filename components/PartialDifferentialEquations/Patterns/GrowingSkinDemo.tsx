'use client';

import { useRef, useState } from 'react';
import { makeRng } from '@/lib/mechanics/numerics';
import { newStrip, peaks, stepStrip, stripeGap, stripLength, type Mix, type Strip } from '@/lib/pdes/patterns';
import { cssAt, LEOPARD } from '../shared/colours';
import { Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, label, LabeledSlider, OptionGroup, Panel, paste, picture, PlayButtons, Row, Stage, Stats, useRunning, useSimLoop } from '../shared/kit';

const MIX: Mix = { a: 0.1, b: 0.9, d: 20 };
const [H, DT] = [0.5, 0.003];
const [FIRST, FULL] = [24, 130];
const ROWS = 170;
const RATE = 0.012;
interface World {
  strip: Strip;
  owed: number;
  /** One row of shades for each moment kept, 255 beyond the end of the strip. */
  rows: Uint8Array[];
  /** Stripes at the start. */
  begun: number;
  since: number;
}
const ACROSS = 780;
const row = (s: Strip) => {
  const out = new Uint8Array(ACROSS).fill(255);
  let from = 0;
  s.size.forEach((v, i) => {
    const to = from + v;
    out.fill(Math.round(254 * clamp(0.5 * s.u[i], 0, 1)), Math.round((from / FULL) * ACROSS), Math.round((to / FULL) * ACROSS));
    from = to;
  });
  return out;
};
/** One step of growth, and now and then a line for the history. */
function grow(w: World, rate: number, where: 'everywhere' | 'tip') {
  stepStrip(w.strip, MIX, DT, rate, where, H);
  w.since += DT;
  if (w.since <= 0.9) return;
  w.since = 0;
  w.rows.push(row(w.strip));
  if (w.rows.length > ROWS) w.rows = w.rows.filter((_, i) => i % 2 === 0);
}
/** A strip with its first stripes, or one that has already grown for a while. */
const fresh = (seed: number, until = FIRST): World => {
  const strip = newStrip(FIRST, H, MIX, makeRng(seed).uniform);
  // Let the first stripes form before the skin starts to grow.
  for (let k = 0; k < 16000; k++) stepStrip(strip, MIX, DT, 0, 'everywhere', H);
  strip.time = 0;
  const w: World = { strip, owed: 0, rows: [row(strip)], begun: peaks(strip.u), since: 0 };
  while (stripLength(strip) < until) grow(w, RATE, 'everywhere');
  return w;
};
/** A strip of skin that grows while its stripes form: they split, or new ones join at the end. */
export function GrowingSkinDemo() {
  const [where, setWhere] = useState<'everywhere' | 'tip'>('everywhere');
  const [rate, setRate] = useState(RATE);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const seed = useRef(2);
  const drawn = useRef<{ last: Uint8Array; image: ReturnType<typeof picture> } | null>(null);
  const world = useRef<World | null>(null);
  world.current ??= fresh(2, 60);
  const w0 = world.current;
  const box = useRef<HTMLDivElement>(null);
  const long = stripLength(w0.strip);
  const grown = long >= FULL;
  useSimLoop((dt) => {
    const w = world.current!;
    if (stripLength(w.strip) >= FULL) return;
    w.owed = Math.min(w.owed + 9 * dt, 0.4);
    const until = performance.now() + 11;
    while (w.owed > DT && performance.now() < until) {
      grow(w, rate, where);
      w.owed -= DT;
    }
    tick((n) => n + 1);
  }, running && !grown, box);
  const restart = () => {
    world.current = fresh(++seed.current);
    setRunning(true);
    tick((n) => n + 1);
  };
  const count = peaks(w0.strip.u);
  const { begun } = w0;
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage label={`A strip of skin with ${count} stripes`} height={() => 84} draw={(ctx, w, h) => {
          const { size, u } = w0.strip;
          let a = 0;
          const s = (w - 16) / FULL;
          u.forEach((v, i) => {
            ctx.fillStyle = cssAt(LEOPARD, 0.5 * v);
            ctx.fillRect(8 + a * s, 14, size[i] * s + 0.6, h - 28);
            a += size[i];
          });
          ctx.strokeStyle = INK.wall;
          ctx.strokeRect(8, 14, long * s, h - 28);
        }} />
        <Panel title="Its history: each line is the strip at one moment, newest at the bottom">
          <Stage label="History of the stripes as the strip grew" height={(w) => clamp(w * 0.5, 250, 340)} draw={(ctx, w, h) => {
            const { rows } = w0;
            // Drawn anew only when a line has been added.
            if (drawn.current?.last !== rows[rows.length - 1]) {
              const image = picture(ACROSS, rows.length, (d) => {
                let at = 0;
                for (const shades of rows) for (const v of shades) {
                  if (v < 255) for (let k = 0; k < 4; k++) d[at + k] = LEOPARD[4 * v + k];
                  at += 4;
                }
              });
              drawn.current = { last: rows[rows.length - 1], image };
            }
            paste(ctx, drawn.current!.image, 8, 0, w - 16, (h * rows.length) / Math.max(60, rows.length), true);
            if (w0.rows.length < 8) label(ctx, 'The strip will grow downwards from here', w / 2, h / 2, INK.dim, 'center');
          }} />
        </Panel>
      </div>
      <DemoControls>
        <Row>
          <PlayButtons running={running && !grown} onToggle={() => (grown ? restart() : setRunning(!running))} onReset={restart} resetLabel="Start small again" />
          <OptionGroup aria-label="Where the skin grows" options={[{ value: 'everywhere', label: 'Grows everywhere' }, { value: 'tip', label: 'Grows at its end' }]} value={where} onValueChange={(v) => { setWhere(v); restart(); }} />
        </Row>
        <LabeledSlider label="Speed of growth" value={rate} min={0.004} max={0.03} step={0.001} displayValue={fmt(rate, 3)} onValueChange={setRate} />
        <Stats>
          <DemoStat value={`${count}`} label="stripes now" />
          <DemoStat value={`${begun}`} label="stripes at the start" />
          <DemoStat value={fmt(long, 0)} label="length of the strip" />
          <DemoStat value={count ? fmt(stripeGap(w0.strip), 1) : 'none'} label="average spacing" />
        </Stats>
        <Callout>
          {grown
            ? `Full grown: ${begun} stripes have become ${count}. Whenever the gaps grew too wide, new stripes came in. A pattern painted on the skin would simply have been stretched, to more than five times its size.`
            : where === 'everywhere'
              ? 'The gaps widen until the mixture finds them too wide. Then the stripes split or new ones rise between them, and the spacing drops back. It never strays far from what the mixture likes.'
              : 'Old stripes stay where they are, and each time enough new skin has grown, one more joins at the end.'}
        </Callout>
        <DemoNote>The same mixture on a line, with growth that thins out what is there. Cells are cut in two as they stretch. The run stops at a length of {FULL}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
