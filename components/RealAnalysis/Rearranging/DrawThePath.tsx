'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { steerPlane, type Vec } from '@/lib/real-analysis/rearrange';
import { INK, Key, Legend, PlayButtons, Stage, Stat, DemoCallout, clamp, count, disc, equalScales, useSimLoop, useStill } from '../shared/kit';

const STEPS = 24000;
/** Term n points in the direction of n radians and is 0.12/√n long. */
const term = (n: number): Vec => ({ x: (0.12 * Math.cos(n)) / Math.sqrt(n), y: (0.12 * Math.sin(n)) / Math.sqrt(n) });
type Pt = [number, number];
const SHAPES: Record<string, Pt[]> = {
  Heart: Array.from({ length: 121 }, (_, i) => {
    const t = (i / 120) * 2 * Math.PI;
    return [0.075 * 16 * Math.sin(t) ** 3 * 0.8, 0.06 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
  }),
  Infinity: Array.from({ length: 121 }, (_, i) => {
    const t = (i / 120) * 2 * Math.PI;
    return [(1.6 * Math.cos(t)) / (1 + Math.sin(t) ** 2), (1.9 * Math.sin(t) * Math.cos(t)) / (1 + Math.sin(t) ** 2)];
  }),
  Star: Array.from({ length: 6 }, (_, i) => [1.05 * Math.sin((i * 4 * Math.PI) / 5), 1.05 * Math.cos((i * 4 * Math.PI) / 5)]),
};

/** The point a given part of the way along a stroke, by length. */
function along(stroke: readonly Pt[]) {
  const at = [0];
  for (let i = 1; i < stroke.length; i++) at.push(at[i - 1] + Math.hypot(stroke[i][0] - stroke[i - 1][0], stroke[i][1] - stroke[i - 1][1]));
  const total = at[at.length - 1];
  let i = 1;
  return (part: number): Vec => {
    const s = part * total;
    if (at[i - 1] > s) i = 1;
    while (i < at.length - 1 && at[i] < s) i++;
    const u = at[i] > at[i - 1] ? clamp((s - at[i - 1]) / (at[i] - at[i - 1]), 0, 1) : 0;
    return { x: stroke[i - 1][0] + u * (stroke[i][0] - stroke[i - 1][0]), y: stroke[i - 1][1] + u * (stroke[i][1] - stroke[i - 1][1]) };
  };
}

/** Draw a line, and one fixed series is put in an order whose partial sums trace it. */
export function DrawThePath() {
  const [stroke, setStroke] = useState<Pt[]>(SHAPES.Heart);
  const [name, setName] = useState<string | null>('Heart');
  const [draft, setDraft] = useState<Pt[] | null>(null);
  const still = useStill();
  const [part, setPart] = useState(still ? 1 : 0.3);
  const [play, setPlay] = useState(!still);
  const ref = useRef<HTMLDivElement>(null);
  const walk = useMemo(() => {
    const p = along(stroke);
    // the steps get shorter like 1/√k, so the target slows down in the same way; then it waits at the end
    return steerPlane(term, (k) => p(Math.min(1, Math.sqrt(k / (0.9 * STEPS)))), STEPS);
  }, [stroke]);
  useSimLoop((dt) => {
    const next = part + dt * 0.12;
    if (next >= 1) setPlay(false);
    setPart(Math.min(1, next));
  }, play && !draft, ref);
  const k = Math.max(1, Math.round(part * part * STEPS));
  const end = stroke[stroke.length - 1];
  const gap = Math.hypot(walk.path[2 * STEPS] - end[0], walk.path[2 * STEPS + 1] - end[1]);
  const show = (s: Pt[], n: string | null) => {
    setStroke(s);
    setName(n);
    setPart(still ? 1 : 0);
    setPlay(!still);
  };
  return (
    <DemoFrame>
      <div ref={ref}>
        <Stage
          height={(w) => clamp(w * 0.58, 300, 470)}
          label="A curve you draw, traced by the partial sums of a rearranged series"
          frame={(w, h) => equalScales(w, h, [-1.65, 1.65], [-1.2, 1.2])}
          deps={[walk, k, draft]}
          scrub={(x, y, phase) => {
            if (phase === 'start') setDraft([[x, y]]);
            else if (phase === 'cancel') setDraft(null);
            else if (phase === 'end') {
              if (draft && draft.length > 4) show(draft, null);
              setDraft(null);
            } else setDraft((d) => (d && Math.hypot(d[d.length - 1][0] - x, d[d.length - 1][1] - y) > 0.012 ? [...d, [x, y]] : d));
          }}
          draw={(ctx, f) => {
            const goal = draft ?? stroke;
            ctx.strokeStyle = draft ? INK.point : 'rgba(251, 191, 36, 0.45)';
            ctx.lineWidth = draft ? 3 : 7;
            ctx.lineJoin = ctx.lineCap = 'round';
            ctx.globalAlpha = draft ? 1 : 0.4;
            ctx.beginPath();
            goal.forEach(([x, y]) => ctx.lineTo(f.x(x), f.y(y)));
            ctx.stroke();
            ctx.globalAlpha = 1;
            if (draft) return;
            const p = walk.path;
            // in runs of one colour: hue by direction would be noise, so shade by progress
            ctx.save();
            ctx.shadowColor = INK.curve;
            ctx.shadowBlur = 5;
            for (let from = 0; from < k; from += 600) {
              const u = Math.sqrt(from / STEPS);
              ctx.strokeStyle = `hsl(${158 + 40 * u} 75% ${62 - 6 * u}%)`;
              ctx.lineWidth = 1.7 - 0.5 * u;
              ctx.beginPath();
              for (let i = from; i <= Math.min(k, from + 600); i++) ctx.lineTo(f.x(p[2 * i]), f.y(p[2 * i + 1]));
              ctx.stroke();
            }
            ctx.restore();
            disc(ctx, f.x(p[2 * k]), f.y(p[2 * k + 1]), 5, INK.exact);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.point}>your drawing: one stroke, anywhere in the picture</Key>
          <Key colour={INK.curve}>the terms of the series, laid end to end</Key>
        </Legend>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Shapes">
          {Object.entries(SHAPES).map(([n, s]) => <ActionButton key={n} primary={name === n} onClick={() => show(s, n)}>{n}</ActionButton>)}
        </div>
        <PlayButtons running={play} onToggle={() => (!play && part >= 1 && setPart(0), setPlay(!play))} />
        <LabeledSlider label="Terms used" displayValue={count(k)} value={part} min={0} max={1} step={0.005} onValueChange={(v) => (setPlay(false), setPart(v))} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={Array.from(walk.order.slice(Math.max(0, k - 5), k), count).join(', ')} label="numbers of the last five terms used" />
          <Stat value={gap.toFixed(4)} label={`distance from the end of your line after ${count(STEPS)} terms`} tone="amber" />
        </div>
        <DemoCallout>
          Term n is an arrow of length 0.12/√n that points in the direction of n radians. The arrows never change. Only their order does, and at every tenth step the oldest arrow still unused gets its turn, so none is left out for ever.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
