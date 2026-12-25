'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { gamma, judgeFrame, type Event2 } from '@/lib/relativity/minkowski';
import { arrow, BOLD, Callout, clamp, drawCone, drawPlane, drawWorldline, fmt, Grip, INK, Keep, Key, label, Legend, line, makePlane, Stage } from '../shared/kit';

const OK = 0.035;
/** The reader builds the change of frame, by dragging the moving frame's one-second tick and one-light-second mark. */
export function BuildABoostDemo() {
  const [tick, setTick] = useState<Event2>({ x: 0.6, t: 1 });
  const [mark, setMark] = useState<Event2>({ x: 1, t: 0 });
  const [grid, setGrid] = useState(true);
  const j = judgeFrame({ tick, mark });
  const real = Math.abs(j.beta) < 0.9999;
  const g = real ? gamma(j.beta) : Infinity;
  const lightOk = j.lightError < OK;
  const fairOk = j.symmetryError < OK;
  const done = lightOk && fairOk && real;
  const plane = (w: number, h: number) => makePlane(w, h, Math.min(w / 5, h / 4.1), w / 2, h * 0.7);
  const limit = (e: Event2, lo: number): Event2 => ({ x: clamp(e.x, -2.2, 2.2), t: clamp(e.t, lo, 2.6) });
  const snap = (v: number) => Math.round(v * 100) / 100;
  const moveTick = (e: Event2) => setTick(limit({ x: snap(e.x), t: snap(e.t) }, 0.3));
  const moveMark = (e: Event2) => setMark({ x: clamp(snap(e.x), 0.3, 2.4), t: clamp(snap(e.t), -1.1, 2.2) });
  const show = (v: number) => (Number.isFinite(v) && Math.abs(v) < 100 ? `${fmt(v, 2)} c` : 'off the scale');
  const Rule = ({ ok, children }: { ok: boolean; children: React.ReactNode }) => (
    <li className="flex gap-2 text-sm">
      <span aria-hidden className={ok ? 'text-emerald-400' : 'text-rose-400'}>{ok ? '✓' : '✗'}</span>
      <span>
        <span className="sr-only">{ok ? 'Holds: ' : 'Fails: '}</span>
        {children}
      </span>
    </li>
  );
  return (
    <DemoFrame>
      <Stage
        label="The moving frame's grid, set by two draggable points, over the home grid"
        height={(w) => (w < 560 ? 350 : 440)}
        draw={(ctx, w, h) => {
          const p = plane(w, h);
          drawPlane(ctx, p);
          if (grid) {
            for (let k = -8; k <= 8; k++) {
              const at = (a: number, b: number) => ({ x: a * tick.x + b * mark.x, t: a * tick.t + b * mark.t });
              drawWorldline(ctx, p, [at(-9, k), at(9, k)], 'rgba(232,121,249,0.3)', 1);
              drawWorldline(ctx, p, [at(k, -9), at(k, 9)], 'rgba(232,121,249,0.3)', 1);
            }
          }
          drawCone(ctx, p, { x: 0, t: 0 }, { width: 2 });
          // What the moving frame would call light: one mark per tick, both ways.
          for (const s of [1, -1]) {
            const d = { x: tick.x + s * mark.x, t: tick.t + s * mark.t };
            drawWorldline(ctx, p, [{ x: 0, t: 0 }, { x: 9 * d.x, t: 9 * d.t }], lightOk ? INK.exact : INK.data, 2, [8, 5]);
          }
          const O = [p.px(0), p.py(0)] as const;
          arrow(ctx, ...O, p.px(tick.x), p.py(tick.t), INK.mover, 3.5, 12);
          arrow(ctx, ...O, p.px(mark.x), p.py(mark.t), INK.mover, 3.5, 12);
          line(ctx, p.px(0) - 5, p.py(1), p.px(0) + 5, p.py(1), INK.home, 3);
          line(ctx, p.px(1), p.py(0) - 5, p.px(1), p.py(0) + 5, INK.home, 3);
          label(ctx, 'home, 1 s', p.px(0) - 9, p.py(1), INK.home, 'right', BOLD);
          label(ctx, '1 light-second', p.px(1), p.py(0) + 17, INK.home, 'center', BOLD);
        }}
        overlay={(w, h) => {
          const p = plane(w, h);
          const say = (e: Event2) => `${fmt(e.x, 2)} light-seconds, ${fmt(e.t, 2)} seconds`;
          return (
            <>
              <Grip x={p.px(tick.x)} y={p.py(tick.t)} colour={INK.mover} size={20} name="The moving clock's first tick" value={say(tick)} onMove={(x, y) => moveTick(p.at(x, y))} onNudge={(a, b) => moveTick({ x: tick.x + a * 0.01, t: tick.t + b * 0.01 })} />
              <Grip x={p.px(mark.x)} y={p.py(mark.t)} colour={INK.mover} size={20} name="The end of the moving ruler" value={say(mark)} onMove={(x, y) => moveMark(p.at(x, y))} onNudge={(a, b) => moveMark({ x: mark.x + a * 0.01, t: mark.t + b * 0.01 })} />
            </>
          );
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.home}>home: one second, one light-second</Key>
          <Key colour={INK.mover}>the moving clock’s first tick and its ruler</Key>
          <Key colour={INK.light} dashed>light</Key>
          <Key colour={lightOk ? INK.exact : INK.data} dashed>what your moving frame would take for light</Key>
        </Legend>
        <ul className="space-y-1.5">
          <Rule ok={lightOk}>Light goes one ruler per tick for the travellers too. Yours goes at {show(j.lightRight)} one way and {show(j.lightLeft)} the other.</Rule>
          <Rule ok={fairOk}>
            Fair both ways: undoing the change must be the same change with the velocity reversed. For that, tick and ruler must span an area of exactly 1. Yours span {fmt(j.determinant, 2)}.
          </Rule>
        </ul>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setTick({ x: tick.x / tick.t, t: 1 }); setMark({ x: 1, t: 0 }); }}>Newton’s answer</ActionButton>
          <ActionButton onClick={() => setMark({ x: clamp(tick.t, 0.3, 2.4), t: clamp(tick.x, -1.1, 2.2) })}>Mirror the ruler in the light line</ActionButton>
          <ActionButton
            disabled={!real}
            onClick={() => {
              const k = gamma(clamp(j.beta, -0.85, 0.85));
              const b = clamp(j.beta, -0.85, 0.85);
              setTick({ x: k * b, t: k });
              setMark({ x: k, t: k * b });
            }}
          >
            Einstein’s answer
          </ActionButton>
          <ToggleButton aria-label="Show the moving grid" pressed={grid} onPressedChange={setGrid}>Moving grid</ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={show(j.beta)} label="speed of your moving frame" alarming={!real} />
          <DemoStat value={fmt(tick.t, 3)} label="when its first tick comes, home time" />
          <DemoStat value={real ? fmt(g, 3) : 'none'} label="γ at that speed" />
        </div>
        <Callout>
          {!real ? (
            <>Your moving clock keeps up with light. No choice of ruler can rescue that: pull its first tick back inside the light lines.</>
          ) : done ? (
            Math.abs(j.beta) < 0.02 ? (
              <>Both rules hold, but your frame is not moving. Drag the tick sideways and find the pair again.</>
            ) : (
              <>
                You have found the Lorentz transformation. At {fmt(Math.abs(j.beta), 2)} c the first tick comes at {fmt(tick.t, 2)} s, which is γ, and the ruler has tilted by exactly as much as the clock’s line. No other pair of points at this speed will pass.
              </>
            )
          ) : lightOk ? (
            <>
              Light behaves. But your moving frame is {j.determinant > 1 ? 'too large' : 'too small'}: its people would find home clocks slow by a different factor from the one you find for theirs. {j.determinant > 1 ? 'Shorten' : 'Lengthen'} both arrows together.
            </>
          ) : Math.abs(mark.t) < 0.005 && Math.abs(j.determinant - 1) < OK ? (
            <>
              This is Newton’s change of frame: the same seconds for everybody, and a ruler that stays level. It is fair, but it sends light at {show(j.lightRight)} one way and {show(j.lightLeft)} the other. Tilt the ruler up.
            </>
          ) : (
            <>The dashed lines should lie on the yellow ones. The tick and the ruler must be mirror images in the light line.</>
          )}
        </Callout>
      </DemoControls>
      <Keep name="tick x" value={tick.x} min={-9} max={9} onRestore={(x) => moveTick({ ...tick, x })} />
      <Keep name="tick t" value={tick.t} min={-9} max={9} onRestore={(t) => moveTick({ ...tick, t })} />
      <Keep name="ruler x" value={mark.x} min={-9} max={9} onRestore={(x) => moveMark({ ...mark, x })} />
      <Keep name="ruler t" value={mark.t} min={-9} max={9} onRestore={(t) => moveMark({ ...mark, t })} />
    </DemoFrame>
  );
}
