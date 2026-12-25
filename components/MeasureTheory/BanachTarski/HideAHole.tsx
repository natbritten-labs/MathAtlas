'use client';

import React, { useRef, useState } from 'react';
import { Board, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, disc, label, useSimLoop, useStill } from '../shared/kit';

const ANGLES = {
  one: { name: '1 radian', turn: 1 / (2 * Math.PI), back: 0 },
  golden: { name: 'golden angle', turn: (3 - Math.sqrt(5)) / 2, back: 0 },
  fifth: { name: '1/5 of a turn', turn: 1 / 5, back: 5 },
  twelfth: { name: '5/12 of a turn', turn: 5 / 12, back: 12 },
};
type Angle = keyof typeof ANGLES;

export function HideAHole() {
  const [angle, setAngle] = useState<Angle>('one');
  const [many, setMany] = useState(24);
  const [percent, setPercent] = useState(0);
  const [moving, setMoving] = useState(false);
  const goal = useRef(100);
  const still = useStill();
  const holder = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    const next = goal.current > percent ? Math.min(100, percent + 40 * dt) : Math.max(0, percent - 40 * dt);
    setPercent(next);
    if (next === goal.current) setMoving(false);
  }, moving, holder);
  const { turn: t, back } = ANGLES[angle];
  const shown = back ? Math.min(many, back - 1) : many;
  const draw = ({ ctx, x, y }: Pen) => {
    const r = x(1) - x(0);
    const at = (turns: number, k = 1): [number, number] => [x(k * Math.cos(2 * Math.PI * turns - Math.PI / 2)), y(-k * Math.sin(2 * Math.PI * turns - Math.PI / 2))];
    ctx.beginPath();
    ctx.arc(x(0), y(0), r, 0, 2 * Math.PI);
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK.other;
    ctx.stroke();
    // Every place that a flock member has left is open until the next one arrives.
    if (percent > 0) for (let k = 1; k <= shown; k++) {
      const [px, py] = at(k * t);
      disc(ctx, px, py, 5.5, INK.background);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = INK.muted;
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, 2 * Math.PI);
      ctx.stroke();
    }
    const [hx, hy] = at(0);
    disc(ctx, hx, hy, 8, INK.background);
    ctx.strokeStyle = INK.inner;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, hy, 8, 0, 2 * Math.PI);
    ctx.stroke();
    label(ctx, 'the hole', hx, hy - 20, INK.inner, 'center');
    for (let k = shown; k >= 1; k--) {
      const [px, py] = at((k - percent / 100) * t);
      disc(ctx, px, py, Math.max(2.5, 6 - k * 0.08), INK.set);
      const [lx, ly] = at((k - percent / 100) * t, 0.86);
      if (k <= 9) label(ctx, String(k), lx, ly, INK.dim, 'center');
    }
  };
  const go = () => {
    goal.current = percent > 50 ? 0 : 100;
    if (still) setPercent(goal.current);
    else setMoving(true);
  };
  return (
    <DemoFrame>
      <div ref={holder}>
        <Board view={[-1.25, 1.25, -1.25, 1.25]} height={380} even draw={draw} label="A circle with one point missing, and a flock of points on it" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Turn" value={angle} onValueChange={(v) => (setMoving(false), setAngle(v), setPercent(0))} options={Object.entries(ANGLES).map(([value, a]) => ({ value: value as Angle, label: a.name }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={go}>{percent > 50 ? 'Turn it back' : 'Turn the flock'}</ActionButton>
        </div>
        <LabeledSlider label="Turned so far" displayValue={`${Math.round(percent)}%`} value={Math.round(percent)} min={0} max={100} onValueChange={(v) => (setMoving(false), setPercent(v))} />
        <LabeledSlider label="Points of the flock drawn" value={many} min={5} max={80} onValueChange={setMany} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={back ? back - 1 : 'no end'} label="points in the flock" />
          <DemoStat value={back ? 'yes' : 'never'} label="does the flock come back to the hole?" />
        </div>
        <DemoCallout>
          {back
            ? `After ${back} steps this turn is back at the hole, so the flock has only ${back - 1} points. Turn it and point 1 fills the hole, but the place of point ${back - 1} is left empty. The hole has only moved.`
            : percent > 99
              ? `The hole is filled. Point 1 stands in it, point 2 stands where point 1 was, and so on for ever. Only ${shown} points are drawn, so the last place looks empty. In the endless flock someone fills it too. A circle with a hole and a whole circle are each made of the same two pieces.`
              : 'The red points are the places reached from the hole by 1, 2, 3, … turns of this size. They never repeat, so there is no last one. Together with the rest of the circle, in violet, they make a circle with a hole. Turn the red ones back by one step.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
