'use client';

import React, { useMemo, useState } from 'react';
import { circleOrbit, inArc, type Orbit } from '@/lib/measure-theory/ergodic';
import { Board, axes, curve, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, Key, LabeledSlider, Legend, OptionGroup, clamp, count, disc, fmt, line } from '../shared/kit';

const LAST = 50000;
const GOLDEN = (Math.sqrt(5) - 1) / 2;

export function TimeAgainstSpace() {
  const [kind, setKind] = useState<Orbit>('turn');
  const [angle, setAngle] = useState(GOLDEN);
  const [from, setFrom] = useState(0.1);
  const [width, setWidth] = useState(0.3);
  const [exp, setExp] = useState(2);
  const [seed, setSeed] = useState(1);
  const n = Math.round(10 ** exp);
  const orbit = useMemo(() => circleOrbit(kind, angle, LAST, seed), [kind, angle, seed]);
  const shares = useMemo(() => {
    const out: [number, number][] = [];
    let [hits, next] = [0, 1];
    for (let i = 0; i < LAST; i++) {
      if (inArc(orbit[i], from, width)) hits++;
      if (i + 1 >= next) {
        out.push([Math.log10(i + 1), hits / (i + 1)]);
        next = Math.max(i + 2, (i + 1) * 1.03);
      }
    }
    return out;
  }, [orbit, from, width]);
  let hits = 0;
  for (let i = 0; i < n && i < LAST; i++) if (inArc(orbit[i], from, width)) hits++;
  const share = hits / Math.min(n, LAST);
  // A turn by a fraction with a small denominator closes up; look for one.
  const closes = kind === 'turn' ? Array.from({ length: 40 }, (_, i) => i + 1).find((q) => Math.abs(angle * q - Math.round(angle * q)) < 1e-9) : undefined;
  const circle = (pen: Pen) => {
    const { ctx, x, y } = pen;
    const r = x(1) - x(0);
    const at = (t: number, k = 1): [number, number] => [x(k * Math.cos(2 * Math.PI * t - Math.PI / 2)), y(-k * Math.sin(2 * Math.PI * t - Math.PI / 2))];
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(148,163,184,0.16)';
    ctx.beginPath();
    ctx.arc(x(0), y(0), r, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = INK.outerSoft;
    ctx.beginPath();
    ctx.arc(x(0), y(0), r, (from - 0.25) * 2 * Math.PI, (from + width - 0.25) * 2 * Math.PI);
    ctx.stroke();
    // The first steps are joined up; later ones sit on rings further in, so that they can be told apart.
    const shown = Math.min(n, 1200);
    if (n <= 24) for (let i = 1; i < n; i++) line(ctx, ...at(orbit[i - 1]), ...at(orbit[i]), 'rgba(148,163,184,0.35)', 1);
    for (let i = shown - 1; i >= 0; i--) {
      const [px, py] = at(orbit[i], n <= 24 ? 1 : 1 - 0.6 * (i / shown));
      disc(ctx, px, py, n <= 24 ? 5 : 2.1, inArc(orbit[i], from, width) ? INK.set : INK.muted);
    }
  };
  const chart = (pen: Pen) => {
    axes(pen, [0, 1, 2, 3, 4], [0, 0.5, 1], { yName: 'share of the time spent in the arc', xName: 'steps', fx: (v) => (10 ** v).toLocaleString('en-US') });
    curve(pen, [[0, width], [Math.log10(LAST), width]], INK.outer, { dash: [5, 4], width: 2 });
    curve(pen, shares, INK.set, { width: 2.2 });
    line(pen.ctx, pen.x(exp), pen.top, pen.x(exp), pen.bottom, INK.exact, 1, [3, 4]);
  };
  const end = (t: number): [number, number] => [1.17 * Math.cos(2 * Math.PI * t - Math.PI / 2), -1.17 * Math.sin(2 * Math.PI * t - Math.PI / 2)];
  const turns = (x: number, y: number) => (((Math.atan2(-y, x) / (2 * Math.PI) + 0.25) % 1) + 1) % 1;
  const [p, q] = [end(from), end(from + width)];
  return (
    <DemoFrame>
      <div className="grid grid-cols-1 sm:grid-cols-2">
        <Board view={[-1.32, 1.32, -1.32, 1.32]} height={350} even draw={circle} label="An orbit on a circle, with an arc marked" handles={[
          { id: 'arc-start', label: 'start of the arc', x: p[0], y: p[1], colour: INK.outer, step: 0.06, says: `${fmt(from, 2)} of a turn`, onMove: (x, y) => setFrom(turns(x, y)) },
          { id: 'arc-end', label: 'end of the arc', x: q[0], y: q[1], colour: INK.outer, step: 0.06, says: `${fmt((from + width) % 1, 2)} of a turn`, onMove: (x, y) => setWidth(clamp((((turns(x, y) - from) % 1) + 1) % 1, 0.02, 0.98)) },
        ]} />
        <Board view={[0, Math.log10(LAST), 0, 1]} height={350} margin={{ left: 34, right: 18, top: 30, bottom: 42 }} draw={chart} label="Share of the time spent in the arc against the number of steps" />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.set}>share of the time so far</Key>
          <Key colour={INK.outer}>length of the arc</Key>
        </Legend>
        <OptionGroup aria-label="Map" value={kind} onValueChange={setKind} options={[{ value: 'turn', label: 'Turn by a fixed angle' }, { value: 'double', label: 'Double the angle' }]} />
        <LabeledSlider label="Angle, in turns" displayValue={fmt(angle, 4)} value={angle} min={0.01} max={0.99} step={0.005} disabled={kind === 'double'} onValueChange={(v) => setAngle(Math.round(v * 1000) / 1000)} />
        <LabeledSlider label="Steps" displayValue={count(n)} value={exp} min={0} max={4.6} step={0.05} onValueChange={setExp} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setKind('turn'), setAngle(GOLDEN))}>Golden angle</ActionButton>
          <ActionButton onClick={() => (setKind('turn'), setAngle(0.4))}>2/5 of a turn</ActionButton>
          <ActionButton onClick={() => setSeed(seed + 1)}>Another start</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(share, 4)} label={`share of the first ${count(n)} steps`} />
          <DemoStat value={fmt(width, 4)} label="length of the arc, as a share of the circle" />
        </div>
        <DemoCallout>
          {closes
            ? `This turn comes back after ${closes} ${closes === 1 ? 'step' : 'steps'}, so the orbit visits only ${closes} places. The share settles, but at a value that can depend on where you start.`
            : kind === 'turn' && angle !== GOLDEN
              ? 'This angle closes up as well, after a longer round. Until then the points spread out, and the share stays near the length of the arc.'
              : `The time spent in the arc closes in on its length. ${kind === 'turn' ? 'Here that holds for every start. The points are spread very evenly, though nothing about them is random.' : 'Here it holds for almost every start, not for all: a start at 0 never moves. This start is a long random string of digits.'}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
