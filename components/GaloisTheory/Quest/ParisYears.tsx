'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoNote } from '@/components/shared/DemoControls';
import { arrowKey, Callout, clamp, disc, fade, INK, Key, label, LabeledSlider, Legend, line, MIST, PlayButtons, ring, Row, Rows, SMALL, Stage, tags, useSimLoop } from '../shared/kit';
import { LANES, LAST_NIGHT, PARIS, RANGE, type Holder } from './paris';

const HUES: Record<Holder, string> = { self: INK.one, academy: INK.two, lost: INK.bad, print: INK.good, friend: INK.third, school: MIST, prison: '#fb923c' };
const PAD = 12;
const X = (year: number, w: number) => PAD + ((year - RANGE[0]) / (RANGE[1] - RANGE[0])) * (w - 2 * PAD);
/** Where each paper of Galois was, month by month. */
export function ParisYears({ switcher }: { switcher: React.ReactNode }) {
  const [k, setK] = useState(5);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const clock = useRef(0);
  useSimLoop((dt) => { clock.current += dt; if (clock.current > 4) { clock.current = 0; setK((v) => (v + 1) % PARIS.length); } }, running, box);
  const m = PARIS[k];
  const go = (v: number) => { setRunning(false); setK(clamp(v, 0, PARIS.length - 1)); };
  const pick = (x: number, y: number, w: number, h: number) => {
    const row = (h - 44) / LANES.length;
    let [best, cost] = [0, Infinity];
    PARIS.forEach((e, i) => { const c = Math.abs(X(e.at, w) - x) + 0.6 * Math.max(0, Math.abs(30 + (e.lane + 0.5) * row - y) - row / 2); if (c < cost) [best, cost] = [i, c]; });
    go(best);
  };
  return (
    <>
      <div ref={box}>
        <Stage height={(w) => (w < 480 ? 400 : 380)} label={`Where the papers of Galois were from 1829 to 1832. Chosen: ${m.when}, ${m.name}`} pointer={{ start: (x, y, w, h) => { pick(x, y, w, h); return null; }, move: () => {} }} onKeyDown={(e) => { const d = arrowKey(e); if (d) go(k + (d[0] || -d[1])); }} draw={(ctx, w, h) => {
          const bottom = h - 14;
          const row = (h - 44) / LANES.length;
          for (let y = 1829; y <= 1833; y++) { const x = X(y, w); line(ctx, x, 26, x, h - 24, INK.grid); if (y < 1833) label(ctx, String(y), x + 4, bottom, INK.dim, 'left', SMALL); }
          LANES.forEach((lane, i) => {
            const y = 30 + i * row;
            const mid = y + 0.66 * row;
            if (i === LANES.length - 1) line(ctx, 0, y - 2, w, y - 2, INK.axis);
            label(ctx, lane.name, PAD, y + 11, i === m.lane ? INK.exact : INK.dim, 'left', SMALL);
            for (const s of lane.spans) {
              const [a, b] = [X(s.from, w), X(s.to, w)];
              const past = s.from <= m.at + 1e-9;
              if (s.who === 'lost') line(ctx, a, mid, b, mid, fade(HUES.lost, past ? 0.9 : 0.25), 2, [5, 5]);
              else {
                ctx.fillStyle = fade(HUES[s.who], past ? 0.8 : 0.22);
                ctx.fillRect(a, mid - 9, Math.max(3, b - a - 1), 18);
              }
              if (s.text && b - a > 6.4 * s.text.length + 8) label(ctx, s.text, (a + b) / 2, s.who === 'lost' ? mid - 9 : mid, s.who === 'lost' ? HUES.lost : past ? '#0a0a1a' : INK.dim, 'center', SMALL);
            }
            for (const d of lane.dots ?? []) disc(ctx, X(d, w), mid, 5, fade(HUES.print, d <= m.at ? 1 : 0.35));
          });
          const night = X(LAST_NIGHT, w);
          line(ctx, night, 26, night, h - 24, fade(INK.exact, 0.7), 1.5, [2, 4]);
          const x = X(m.at, w);
          line(ctx, x, 24, x, h - 24, INK.out, 2);
          ring(ctx, x, 30 + (m.lane + 0.66) * row, 12, INK.out, 2.5);
          tags(ctx, w)(m.name, x, 13, INK.out, 'center');
        }} />
      </div>
      <Legend>
        <Key colour={HUES.academy}>with the Academy</Key>
        <Key colour={HUES.self}>with Galois</Key>
        <Key colour={HUES.friend}>with his friend</Key>
        <Key colour={HUES.lost}>lost</Key>
        <Key dot colour={HUES.print}>in print</Key>
        <Key colour={HUES.prison}>in prison</Key>
        <Key colour={INK.exact}>dotted line: the last night</Key>
      </Legend>
      <DemoControls>
        {switcher}
        <LabeledSlider label="Moment" value={k + 1} displayValue={m.when} min={1} max={PARIS.length} onValueChange={(v) => go(v - 1)} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Callout><strong>{m.when}, {m.name}.</strong> {m.what}</Callout>
        <Rows>
          <Row name="And then">{m.more}</Row>
          {m.tale ? <Row name="Tale and papers">{m.tale}</Row> : null}
        </Rows>
        <DemoNote>Dates follow Peter Neumann’s edition of the papers (2011). The month of the prize paper is probable, not certain. The tales are weighed in an article by Tony Rothman from 1982.</DemoNote>
      </DemoControls>
    </>
  );
}
