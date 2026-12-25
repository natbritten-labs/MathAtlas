'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { ringMove } from '@/lib/relativity/waves';
import { Callout, clamp, disc, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const TAU = 2 * Math.PI;
/** A ring of floating masses, seen face on, as a wave comes straight at you. */
export function PolarizationModes() {
  const box = useRef<HTMLDivElement>(null);
  const [plus, setPlus] = useState(0.5);
  const [cross, setCross] = useState(0);
  const [lag, setLag] = useState(0);
  const [arm, setArm] = useState(0);
  const [t, setT] = useState(0.1);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setT((v) => v + 0.42 * dt), running, box);
  const wave = (time: number): [number, number] => [plus * Math.cos(TAU * time), cross * Math.cos(TAU * time - lag)];
  const [hp, hc] = wave(t);
  /** Difference between the two arms of an L turned by `arm`. */
  const signal = (time: number) => {
    const [p, c] = wave(time);
    return p * Math.cos(2 * arm) + c * Math.sin(2 * arm);
  };
  const loud = Math.hypot(plus * Math.cos(2 * arm) + cross * Math.sin(2 * arm) * Math.cos(lag), cross * Math.sin(2 * arm) * Math.sin(lag));
  const most = Math.sqrt((plus ** 2 + cross ** 2 + Math.sqrt((plus ** 2 - cross ** 2) ** 2 + (2 * plus * cross * Math.cos(lag)) ** 2)) / 2);
  const round = plus > 0.05 && Math.abs(plus - cross) < 0.03 && Math.abs(Math.sin(lag)) > 0.98;
  const geo = (w: number, h: number) => ({ u: Math.min(w, h) / 3.4, cx: w / 2, cy: h / 2 });

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Floating masses, the wave coming towards you">
            <Stage
              label="A ring of masses stretched and squeezed by a passing wave, with a detector's two arms"
              height={(w) => clamp(w * 0.9, 300, 400)}
              draw={(ctx, w, h) => {
                const { u, cx, cy } = geo(w, h);
                const at = (x: number, y: number): [number, number] => {
                  const [a, b] = ringMove(x, y, hp, hc);
                  return [cx + a * u, cy - b * u];
                };
                for (let k = -6; k <= 6; k++) {
                  const v = k * 0.28;
                  polyline(ctx, [at(v, -1.68), at(v, 1.68)], INK.grid, 1);
                  polyline(ctx, [at(-1.68, v), at(1.68, v)], INK.grid, 1);
                }
                ctx.setLineDash([4, 4]);
                ctx.strokeStyle = INK.old;
                ctx.beginPath();
                ctx.arc(cx, cy, u, 0, TAU);
                ctx.stroke();
                ctx.setLineDash([]);
                for (const r of [0.5, 1]) for (let i = 0; i < (r === 1 ? 24 : 12); i++) {
                  const a = (i * TAU) / (r === 1 ? 24 : 12);
                  disc(ctx, ...at(r * Math.cos(a), r * Math.sin(a)), r === 1 ? 5 : 3.5, INK.mass);
                }
                for (const s of [0, 1]) {
                  const a = arm + (s * Math.PI) / 2;
                  const end = at(1.25 * Math.cos(a), 1.25 * Math.sin(a));
                  line(ctx, cx, cy, ...end, s ? INK.exact : INK.data, 3.4);
                  disc(ctx, ...end, 4.5, s ? INK.exact : INK.data);
                }
              }}
              overlay={(w, h) => {
                const { u, cx, cy } = geo(w, h);
                const turn = (a: number) => setArm(((a % Math.PI) + Math.PI) % Math.PI);
                return <Grip x={cx + 1.45 * u * Math.cos(arm)} y={cy - 1.45 * u * Math.sin(arm)} colour={INK.event} name="Turn the detector" value={`${fmt((arm * 180) / Math.PI, 0)} degrees`} onMove={(x, y) => turn(Math.atan2(cy - y, x - cx))} onNudge={(d, e) => turn(arm + 0.05 * (d + e))} />;
              }}
            />
          </Panel>
          <Panel title="One arm’s length minus the other’s" tone={INK.light}>
            <Stage
              label="Signal of the detector against time"
              height={(w) => clamp(w * 0.9, 240, 400)}
              draw={(ctx, w, h) => {
                const mid = h / 2;
                const k = (h / 2 - 30) / 0.9;
                line(ctx, 0, mid, w, mid, INK.axis);
                label(ctx, 'now', w - 8, 13, INK.dim, 'right', SMALL);
                label(ctx, 'time →', 8, h - 12, INK.dim, 'left', SMALL);
                polyline(ctx, Array.from({ length: 200 }, (_, i) => [(i / 199) * w, mid - k * clamp(signal(t - 3 * (1 - i / 199)), -1, 1)]), INK.light, 2.6);
                disc(ctx, w - 5, mid - k * signal(t), 5, INK.light);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.mass} dot>free masses</Key>
          <Key colour={INK.data}>first arm</Key>
          <Key colour={INK.exact}>second arm</Key>
          <Key colour={INK.light}>signal</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Plus: along the axes" value={plus} min={0} max={0.6} step={0.01} displayValue={fmt(plus, 2)} onValueChange={setPlus} />
          <LabeledSlider label="Cross: along the diagonals" value={cross} min={0} max={0.6} step={0.01} displayValue={fmt(cross, 2)} onValueChange={setCross} />
          <LabeledSlider label="Cross comes later by" value={lag} min={0} max={Math.PI} step={0.01} displayValue={`${fmt((lag / TAU) * 100, 0)}% of a wave`} onValueChange={setLag} />
        </div>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => { setPlus(0.5); setCross(0); }}>Plus only</ActionButton>
          <ActionButton onClick={() => { setPlus(0); setCross(0.5); }}>Cross only</ActionButton>
          <ActionButton onClick={() => { setPlus(0.45); setCross(0.45); setLag(Math.PI / 2); }}>From above an orbit</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={most ? `${fmt((100 * loud) / most, 0)}%` : '—'} label="of the best signal, at this angle" />
          <DemoStat value={`${fmt((arm * 180) / Math.PI, 0)}°`} label="detector turned by" />
        </div>
        <Callout>
          {most < 0.02 ? (
            <>No wave. Turn up plus or cross.</>
          ) : round ? (
            <>The ellipse keeps its shape and simply turns, half as fast as the wave repeats. This is the wave you receive when you look straight down on an orbiting pair. Every detector angle hears it equally well.</>
          ) : loud / most < 0.12 ? (
            <>Deaf. Both arms stretch and shrink together, so their difference is nothing. Turn the detector by 45° and it hears best.</>
          ) : loud / most > 0.97 ? (
            <>Best angle: one arm grows just as the other shrinks. Now turn the detector to where it hears nothing.</>
          ) : (
            <>No mass moves towards you or away; all the motion is across the wave’s path. As one direction stretches, the other shrinks, and the area of the ring hardly changes. A quarter turn brings the pattern back with its sign reversed.</>
          )}
        </Callout>
      </DemoControls>
      <Keep name="arm" value={arm} min={-7} max={7} onRestore={setArm} />
    </DemoFrame>
  );
}
