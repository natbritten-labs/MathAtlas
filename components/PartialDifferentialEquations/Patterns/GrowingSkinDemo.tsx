'use client';

import { useRef, useState } from 'react';
import { makeRng } from '@/lib/mechanics/numerics';
import { newStrip, peaks, stepStrip, stripLength, type Mix, type Strip } from '@/lib/pdes/patterns';
import { cssAt, LEOPARD } from '../shared/colours';
import { Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, label, LabeledSlider, OptionGroup, Panel, PlayButtons, Row, Stage, Stats, useRunning, useSimLoop } from '../shared/kit';

const MIX: Mix = { a: 0.1, b: 0.9, d: 20 };
const [H, DT] = [0.5, 0.003];
const [FIRST, FULL] = [24, 130];
const ROWS = 170;
interface World {
  strip: Strip;
  owed: number;
  /** One row for each moment kept: where each cell ends, and its shade. */
  rows: { ends: Float64Array; u: Float64Array }[];
  since: number;
}
const row = (s: Strip) => {
  let x = 0;
  return { ends: s.size.map((v) => (x += v)), u: Float64Array.from(s.u) };
};
const fresh = (seed: number): World => {
  const strip = newStrip(FIRST, H, MIX, makeRng(seed).uniform);
  // Let the first stripes form before the skin starts to grow.
  for (let k = 0; k < 16000; k++) stepStrip(strip, MIX, DT, 0, 'everywhere', H);
  strip.time = 0;
  return { strip, owed: 0, rows: [row(strip)], since: 0 };
};
/** A strip of skin that grows while its stripes form: they split, or new ones join at the end. */
export function GrowingSkinDemo() {
  const [where, setWhere] = useState<'everywhere' | 'tip'>('everywhere');
  const [rate, setRate] = useState(0.012);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const seed = useRef(2);
  const world = useRef<World | null>(null);
  world.current ??= fresh(2);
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
      stepStrip(w.strip, MIX, DT, rate, where, H);
      w.owed -= DT;
      w.since += DT;
      if (w.since > 0.9) {
        w.since = 0;
        w.rows.push(row(w.strip));
        if (w.rows.length > ROWS) w.rows = w.rows.filter((_, i) => i % 2 === 0);
      }
    }
    tick((n) => n + 1);
  }, running && !grown, box);
  const restart = () => {
    world.current = fresh(++seed.current);
    setRunning(true);
    tick((n) => n + 1);
  };
  const count = peaks(w0.strip.u);
  const begun = peaks(w0.rows[0].u);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage label={`A strip of skin with ${count} stripes`} height={() => 84} draw={(ctx, w, h) => {
          const { ends, u } = row(w0.strip);
          const s = (w - 16) / FULL;
          u.forEach((v, i) => {
            const a = i ? ends[i - 1] : 0;
            ctx.fillStyle = cssAt(LEOPARD, 0.5 * v);
            ctx.fillRect(8 + a * s, 14, (ends[i] - a) * s + 0.6, h - 28);
          });
          ctx.strokeStyle = INK.wall;
          ctx.strokeRect(8, 14, long * s, h - 28);
        }} />
        <Panel title="Its history: each line is the strip at one moment, newest at the bottom">
          <Stage label="History of the stripes as the strip grew" height={(w) => clamp(w * 0.5, 250, 340)} draw={(ctx, w, h) => {
            const s = (w - 16) / FULL;
            const tall = h / Math.max(60, w0.rows.length);
            w0.rows.forEach(({ ends, u }, k) => {
              let from = 0;
              let shade = Math.round(12 * clamp(0.5 * u[0], 0, 1));
              for (let i = 0; i <= u.length; i++) {
                const next = i < u.length ? Math.round(12 * clamp(0.5 * u[i], 0, 1)) : -1;
                if (next === shade) continue;
                const end = i ? ends[i - 1] : 0;
                ctx.fillStyle = cssAt(LEOPARD, shade / 12);
                ctx.fillRect(8 + from * s, k * tall, (end - from) * s + 0.4, tall + 0.6);
                [from, shade] = [end, next];
              }
            });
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
          <DemoStat value={count ? fmt(long / count, 1) : 'none'} label="average spacing" />
        </Stats>
        <Callout>
          {grown
            ? `Full grown: ${begun} stripes have become ${count}, and the spacing is about what it was. A pattern painted on the skin would simply have been stretched.`
            : where === 'everywhere'
              ? 'The gaps widen until the mixture finds them too wide. Then stripes split in two or new ones rise between them. The spacing is kept, not the picture.'
              : 'Old stripes stay where they are, and each time enough new skin has grown, one more joins at the end.'}
        </Callout>
        <DemoNote>The same mixture on a line, with growth that thins out what is there. Cells are cut in two as they stretch. The run stops at a length of {FULL}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
