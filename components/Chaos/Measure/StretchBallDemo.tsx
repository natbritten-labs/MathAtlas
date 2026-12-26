'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { sheet, SHEETS, stretchAlong, type Place, type SheetId } from '@/lib/chaos/stretch';
import { Callout, chart, clamp, fmt, Grip, INK, KeepPoint, Key, LabeledSlider, layout, Legend, Pair, Panel, Stage } from '../shared/kit';

const RIM = 1440;
const MOST = 14;
const RADIUS = { henon: 0.03, cat: 0.03, baker: 0.03, turn: 0.03 } as const;
/** A small disc of starts is carried along: it grows in one direction and shrinks in another. */
export function StretchBallDemo() {
  const [id, setId] = useState<SheetId>('henon');
  const [start, setStart] = useState<Place>(() => sheet('henon').start);
  const [steps, setSteps] = useState(7);
  const s = sheet(id);
  const cloud = useMemo(() => {
    if (id !== 'henon') return null;
    const out: number[] = [];
    let p: Place = [0.1, 0.1];
    for (let i = 0; i < 6000; i++) {
      p = s.step(...p);
      if (i > 50) out.push(...p);
    }
    return out;
  }, [id, s]);
  const rim = useMemo(() => {
    let ring: Place[] = Array.from({ length: RIM + 1 }, (_, i) => {
      const a = (2 * Math.PI * i) / RIM;
      return [start[0] + RADIUS[id] * Math.cos(a), start[1] + RADIUS[id] * Math.sin(a) * (id === 'henon' ? 0.3 : 1)];
    });
    let centre = start;
    for (let i = 0; i < steps; i++) {
      ring = ring.map((p) => s.step(...p));
      centre = s.step(...centre);
    }
    return { ring, centre };
  }, [id, s, start, steps]);
  const rows = useMemo(() => Array.from({ length: MOST + 1 }, (_, n) => ({ n, ...stretchAlong(s, start, n) })), [s, start]);
  const far = useMemo(() => {
    const long = stretchAlong(s, start, 4000);
    return { up: long.long / 4000, down: long.short / 4000 };
  }, [s, start]);
  const now = rows[steps];
  const axes = { x: s.view.x, y: s.view.y, xTicks: id === 'henon' ? [-1, 0, 1] : [0, 0.5, 1], yTicks: id === 'henon' ? [-0.4, 0, 0.4] : [0, 0.5, 1], xName: 'x', yName: 'y' };
  const lost = !Number.isFinite(far.up) || Math.abs(rim.centre[0]) > 50;
  const spin = id === 'turn';
  const place = (x: number, y: number) => setStart([clamp(x, s.view.x[0] + 0.02, s.view.x[1] - 0.02), clamp(y, s.view.y[0] + 0.02, s.view.y[1] - 0.02)]);
  const tall = (w: number) => clamp(w * 0.8, 260, 380);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The disc, and what has become of it">
          <Stage
            label="A small disc of starts and its image after some steps"
            height={tall}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, axes);
              if (cloud) c.dust(cloud, INK.crowdSoft, 1.2);
              const ink = (pts: Place[], colour: string, width: number) => {
                // Cuts and wraps tear the rim; do not draw across a tear.
                let part: Place[] = [];
                for (const p of pts) {
                  const q = part[part.length - 1];
                  if (q && Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.4) {
                    c.curve(part, colour, width);
                    part = [];
                  }
                  part.push(p);
                }
                c.curve(part, colour, width);
              };
              ink(Array.from({ length: 61 }, (_, i): Place => [start[0] + RADIUS[id] * Math.cos((Math.PI * i) / 30), start[1] + RADIUS[id] * Math.sin((Math.PI * i) / 30) * (id === 'henon' ? 0.3 : 1)]), INK.two, 2);
              if (steps) ink(rim.ring, INK.one, 1.8);
              if (steps && !lost) c.dot(...rim.centre, INK.theory, 3);
            }}
            overlay={(w, h) => {
              const p = layout(w, h, axes);
              return <Grip x={p.X(start[0])} y={p.Y(start[1])} colour={INK.two} clear name="Centre of the disc" value={`${fmt(start[0])}, ${fmt(start[1])}`} onMove={(x, y) => place(p.atX(x), p.atY(y))} onNudge={(dx, dy) => place(start[0] + 0.02 * dx, start[1] + 0.01 * dy)} />;
            }}
          />
        </Panel>
        <Panel title="Length and width of a very small disc">
          <Stage
            label="Longest and shortest axis against the number of steps, on a logarithmic scale"
            height={tall}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, MOST], y: [-18, 15], xTicks: [0, 4, 8, 12], yTicks: [-13.816, -6.908, 0, 6.908, 13.816], yText: (v) => ['a millionth', '1/1000', '1', '1000', 'a million'][Math.round(v / 6.908) + 2], xName: 'steps', yName: 'times its first size', left: 72 });
              if (!lost) {
                c.curve([[0, 0], [MOST, MOST * far.up]], INK.theory, 1.4, [5, 4]);
                c.curve([[0, 0], [MOST, MOST * far.down]], INK.theory, 1.4, [5, 4]);
              }
              c.curve(rows.map((r) => [r.n, r.long]), INK.one, 2.4);
              c.curve(rows.map((r) => [r.n, r.short]), INK.crowd, 2.4);
              c.dot(steps, now.long, INK.one, 5);
              c.dot(steps, now.short, INK.crowd, 5);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.two}>the disc at the start: drag it</Key>
          <Key colour={INK.one}>the same points later; its length</Key>
          <Key colour={INK.crowd}>its width</Key>
          <Key colour={INK.theory} dashed>average pace over 4,000 steps</Key>
        </Legend>
        <OptionGroup aria-label="Rule" options={SHEETS.map((x) => ({ value: x.id, label: x.name }))} value={id} onValueChange={(v) => { setId(v); setStart(sheet(v).start); }} />
        <LabeledSlider label="Steps" value={steps} min={0} max={MOST} onValueChange={setSteps} />
        <KeepPoint name="disc" x={start[0]} y={start[1]} max={2} onRestore={place} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={lost ? '—' : `× ${fmt(Math.exp(far.up), 3)}`} label="length per step, on average" />
          <DemoStat value={lost ? '—' : `× ${fmt(Math.exp(far.down), 3)}`} label="width per step, on average" />
        </div>
        <Callout>
          {lost
            ? 'This start runs away to infinity. Put the disc closer to the blue shape.'
            : spin
              ? 'A turn moves every point and stretches nothing: the exponent is 0. The disc comes round again and again as it was. However long you wait, a small error stays small.'
              : id === 'henon'
                ? `The disc grows longer by a factor of about ${fmt(Math.exp(far.up), 2)} a step and thinner much faster, so its area shrinks to 0.3 of itself each time. The largest exponent is ln ${fmt(Math.exp(far.up), 2)} ≈ ${fmt(far.up, 2)}. As soon as the thread is as long as the shape itself, it has to fold.`
                : `Length × ${fmt(Math.exp(far.up), 2)}, width ÷ ${fmt(Math.exp(-far.down), 2)}: the area stays the same. After ${steps} step${steps === 1 ? '' : 's'} a very small disc is ${fmt(Math.exp(now.long - now.short), 0)} times as long as it is wide. The exponents are ±${fmt(far.up, 3)}.`}
        </Callout>
        <p className="text-xs text-muted-foreground">Rule: {s.rule}</p>
      </DemoControls>
    </DemoFrame>
  );
}
