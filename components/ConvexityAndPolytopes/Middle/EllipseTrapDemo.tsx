'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { ellipseArea, ellipseLoop, halve, halvingFactor, type Ellipse } from '@/lib/polytopes/climb';
import { area, clip, hull2, shift, stretch, type P2 } from '@/lib/polytopes/flat';
import { direction, random } from '@/lib/polytopes/vec';
import { Callout, chart, clamp, disc, fmt, frame2, Grip, INK, Key, KeepPoint, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, plural, polygon, Stage, tiny, useSimLoop } from '../shared/kit';

const RADIUS = 1.3;
const FACTOR = halvingFactor(2);
interface Frame { ellipse: Ellipse; cut: P2 | null }
/** Trap a hidden region in ellipses, each smaller than the last by the same factor. */
export function EllipseTrapDemo() {
  const [at, setAt] = useState<P2>([0.62, -0.35]);
  const [small, setSmall] = useState(2);
  const [seed, setSeed] = useState(3);
  const [step, setStep] = useState(3);
  const [running, setRunning] = useState(false);
  const [near, setNear] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const target = useMemo(() => {
    const rnd = random(seed * 53);
    const h = hull2(Array.from({ length: 6 }, () => direction(2, rnd) as unknown as P2));
    return shift(stretch(h, 0.32 * 10 ** (-small / 2)), at);
  }, [seed, small, at]);
  const frames = useMemo(() => {
    const out: Frame[] = [];
    let e: Ellipse = { centre: [0, 0], shape: [[RADIUS ** 2, 0], [0, RADIUS ** 2]] };
    for (let i = 0; i < 200; i++) {
      // The wall of the target that the centre breaks most.
      let worst = 1e-12;
      let cut: P2 | null = null;
      target.forEach((a, j) => {
        const b = target[(j + 1) % target.length];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const n: P2 = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
        const over = n[0] * (e.centre[0] - a[0]) + n[1] * (e.centre[1] - a[1]);
        if (over > worst) [worst, cut] = [over, n];
      });
      out.push({ ellipse: e, cut });
      if (!cut) break;
      e = halve(e, cut);
    }
    return out;
  }, [target]);
  const last = frames.length - 1;
  const k = Math.min(step, last);
  const now = frames[k];
  const clock = useRef(0);
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.6) return;
    clock.current = 0;
    if (k >= last) setRunning(false);
    else setStep(k + 1);
  }, running, box);
  const size = area(target);
  const most = Math.log((Math.PI * RADIUS ** 2) / size) / -Math.log(FACTOR);
  const move = (p: P2) => {
    const l = Math.hypot(...p);
    const s = Math.min(1, (RADIUS - 0.36) / (l || 1));
    setAt([p[0] * s, p[1] * s]);
  };
  const done = !now.cut;
  const bigAxis = Math.sqrt(Math.max(now.ellipse.shape[0][0], now.ellipse.shape[1][1]));
  const zoom = near ? clamp(1.5 * bigAxis, 1e-4, 1.7) : 1.7;
  const centre: P2 = near ? [now.ellipse.centre[0], now.ellipse.centre[1]] : [0, 0];
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Somewhere in the yellow ellipse lies the target" tone={INK.answer}>
            <Stage
              label="An ellipse round a small target, cut through its centre"
              height={(w) => Math.min(440, Math.max(310, w * 0.95))}
              draw={(ctx, w, h) => {
                const f = frame2(w, h, zoom, centre);
                for (let i = Math.max(0, k - 6); i < k; i++) polygon(ctx, f, ellipseLoop(frames[i].ellipse), null, 'rgba(253, 224, 71, 0.2)', 1);
                const loop = ellipseLoop(now.ellipse);
                const c = now.ellipse.centre;
                if (now.cut) {
                  const n = now.cut;
                  polygon(ctx, f, clip(loop, n, n[0] * c[0] + n[1] * c[1]), INK.answerSoft, null);
                  const l = 4 * zoom;
                  line(ctx, f.X(c[0] - l * n[1]), f.Y(c[1] + l * n[0]), f.X(c[0] + l * n[1]), f.Y(c[1] - l * n[0]), INK.cut, 2);
                  polygon(ctx, f, ellipseLoop(frames[k + 1].ellipse), null, INK.answer, 1.4, [5, 5]);
                }
                polygon(ctx, f, loop, null, INK.answer, 2.6);
                polygon(ctx, f, target, INK.shapeSoft, INK.shape, 2);
                disc(ctx, f.X(c[0]), f.Y(c[1]), 5, done ? INK.answer : INK.law);
              }}
              overlay={(w, h) => {
                if (near) return null;
                const f = frame2(w, h, zoom, centre);
                return <Grip x={f.X(at[0])} y={f.Y(at[1])} size={26} colour={INK.shape} name="Target" value={`${fmt(at[0])}, ${fmt(at[1])}`} onMove={(x, y) => move(f.at(x, y))} onNudge={(dx, dy) => move([at[0] + 0.03 * dx, at[1] + 0.03 * dy])} />;
              }}
            />
          </Panel>
          <Panel title="Area left to search" tone={INK.answer}>
            <Stage
              label="The area of the ellipse after each step"
              height={(w) => Math.min(440, Math.max(250, w * 0.75))}
              draw={(ctx, w, h) => {
                const low = Math.floor(Math.log10(size));
                const x1 = Math.max(10, Math.ceil(most) + 1);
                const c = chart(ctx, w, h, { x: [0, x1], y: [low, 1], xTicks: Array.from({ length: 6 }, (_, i) => Math.round((i * x1) / 5)), yTicks: Array.from({ length: 2 - low }, (_, i) => low + i), yText: (v) => (v >= -2 ? String(10 ** v) : `10^${v}`).replace('-', '−'), yName: 'area (each line is a tenth of the last)', xName: 'steps' });
                c.level(Math.log10(size), INK.shape, [5, 5], 2);
                const pts = frames.map((fr, i): [number, number] => [i, Math.log10(ellipseArea(fr.ellipse))]);
                c.curve([[0, pts[0][1]], [x1, pts[0][1] + x1 * Math.log10(FACTOR)]], INK.law, 1.3, [4, 5]);
                pts.forEach(([a, b], i) => c.dot(a, b, i <= k ? INK.answer : 'rgba(253, 224, 71, 0.3)', i === k ? 5.5 : 3.2));
                c.upright(most, INK.wrong);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => { clock.current = 0; if (!running && k >= last) setStep(0); setRunning(!running); }}>
          <ActionButton onClick={() => setNear(!near)}>{near ? 'See it all' : 'Look closer'}</ActionButton>
          <ActionButton onClick={() => { setSeed((s) => (s % 900) + 1); setStep(0); }}>Another target</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Step" value={k} min={0} max={Math.max(1, last)} displayValue={`${k} of ${last}`} onValueChange={(v) => { setRunning(false); setStep(v); }} />
        <LabeledSlider label="How small the target is" value={small} min={0} max={8} displayValue={`area ${tiny(size)}`} onValueChange={setSmall} />
        <KeepPoint name="target" x={at[0]} y={at[1]} max={2} onRestore={(x, y) => move([x, y])} />
        <Legend>
          <Key colour={INK.shape}>the target, and its area</Key>
          <Key colour={INK.cut}>a cut through the centre</Key>
          <Key colour={INK.answer} dashed>the next ellipse</Key>
          <Key colour={INK.wrong} dashed>no search can last longer</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`× ${FACTOR.toFixed(4)}`} label="area, at every step" />
          <DemoStat value={last} label="steps to land in this target" />
          <DemoStat value={Math.floor(most)} label="steps at most, for any target of this area" />
        </div>
        <Callout>
          {done
            ? `The centre has landed in the target after ${plural(k, 'step')}.`
            : 'The white centre is not in the target, so it breaks one of the target’s walls. Cut through the centre along that wall. The target is on the shaded side, and the dashed ellipse is the smallest one round that half.'}
        </Callout>
        <DemoNote>The search never sees the target. It only asks, for one point at a time, whether it is inside, and if not, for one wall that it breaks.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
