'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { farFriends, passLetter } from '@/lib/graph-theory/random';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { DemoCallout, INK, Key, Legend, PIECES, chart, clamp, cssPoint, label, polyline, several, useCanvas, useSimLoop, useStill } from '../shared/kit';

const SIDE = 60;
const TOWNS = [30, 100, 300] as const;
const POWERS = Array.from({ length: 17 }, (_, i) => i / 4);
const TINT = [PIECES[4], PIECES[2], PIECES[0]];

/** The mean number of steps a letter takes between two people picked at random, over several towns. */
export function meanSteps(side: number, power: number, letters: number, seed: number): number {
  const rand = makeRandom(seed);
  const far = farFriends(side, power, rand);
  let total = 0;
  for (let k = 0; k < letters; k++) total += passLetter(side, far, Math.floor(rand() * side * side), Math.floor(rand() * side * side)).length - 1;
  return total / letters;
}

export function PassTheLetter() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [power, setPower] = useState(2);
  const [seed, setSeed] = useState(7);
  const [ends, setEnds] = useState<[number, number]>([6 * SIDE + 5, 52 * SIDE + 50]);
  const [cursor, setCursor] = useState<number | null>(null);
  const [step, setStep] = useState(999);
  const [means, setMeans] = useState<(number | null)[][]>(() => TOWNS.map(() => POWERS.map(() => null)));
  const due = useRef(0);
  const rand = useRef(makeRandom(12));
  const far = useMemo(() => farFriends(SIDE, power, makeRandom(seed)), [power, seed]);
  const way = useMemo(() => passLetter(SIDE, far, ends[0], ends[1]), [far, ends]);
  const at = Math.min(step, way.length - 1);
  const flights = way.slice(1).filter((v, i) => Math.abs((v % SIDE) - (way[i] % SIDE)) + Math.abs(Math.floor(v / SIDE) - Math.floor(way[i] / SIDE)) > 1).length;
  useSimLoop((dt) => {
    due.current += 9 * dt;
    if (due.current < 1) return;
    due.current = 0;
    setStep(at + 1);
  }, at < way.length - 1, box);
  const missing = means.some((m) => m.includes(null));
  useSimLoop(() => {
    // One point of the chart per picture, small towns first.
    const i = means.findIndex((m) => m.includes(null));
    if (i < 0) return;
    const j = means[i].indexOf(null);
    const value = meanSteps(TOWNS[i], POWERS[j], 700, 100 * i + j + 1);
    setMeans(means.map((m, a) => (a === i ? m.map((v, b) => (b === j ? value : v)) : m)));
  }, missing, box);
  const send = (next: [number, number]) => {
    setEnds(next);
    setStep(still ? 999 : 0);
  };
  const geometry = (w: number, h: number) => {
    const s = (Math.min(w, h) - 24) / (SIDE - 1);
    return { s, x0: (w - s * (SIDE - 1)) / 2, y0: (h - s * (SIDE - 1)) / 2 };
  };
  const canvas = useCanvas((ctx, w, h) => {
    const { s, x0, y0 } = geometry(w, h);
    const p = (v: number): [number, number] => [x0 + s * (v % SIDE), y0 + s * Math.floor(v / SIDE)];
    ctx.fillStyle = '#334155';
    for (let v = 0; v < SIDE * SIDE; v++) {
      const [x, y] = p(v);
      ctx.fillRect(x - 0.9, y - 0.9, 1.8, 1.8);
    }
    // The acquaintances that were not used, for those who held the letter.
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= at; i++) {
      ctx.moveTo(...p(way[i]));
      ctx.lineTo(...p(far[way[i]]));
    }
    ctx.stroke();
    polyline(ctx, way.slice(0, at + 1).map(p), INK.pick, 3);
    for (let i = 0; i <= at; i++) {
      const [x, y] = p(way[i]);
      ctx.fillStyle = INK.pick;
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, 2 * Math.PI);
      ctx.fill();
    }
    for (const [v, c, name] of [[ends[0], INK.node, 'from'], [ends[1], INK.warn, 'to']] as const) {
      const [x, y] = p(v);
      ctx.fillStyle = c;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      label(ctx, name, x + (x > w / 2 ? -12 : 12), y - 12, INK.text, x > w / 2 ? 'right' : 'left');
    }
    if (cursor !== null) {
      const [x, y] = p(cursor);
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }, [far, way, at, ends, cursor]);
  const plotted = useCanvas((ctx, w, h) => {
    const top = 180;
    const plot = chart(ctx, w, h, { x: [0, 4], y: [0, top], xName: 'how quickly acquaintances thin out', yName: 'mean number of steps', xTicks: [0, 1, 2, 3, 4], yTicks: [0, 60, 120, 180] });
    ctx.save();
    ctx.beginPath();
    ctx.rect(plot.left, plot.top, plot.width, plot.height);
    ctx.clip();
    means.forEach((m, i) => {
      const pts = m.flatMap((v, j): [number, number][] => (v === null ? [] : [[plot.x(POWERS[j]), plot.y(v)]]));
      polyline(ctx, pts, TINT[i], 2.5);
    });
    ctx.strokeStyle = INK.pick;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(plot.x(power), plot.top);
    ctx.lineTo(plot.x(power), plot.top + plot.height);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }, [means, power]);
  const best = means.map((m) => (m.includes(null) ? null : POWERS[(m as number[]).indexOf(Math.min(...(m as number[])))]));
  const drag = useSinglePointerDrag<true>({
    onStart: (e) => {
      const [x, y] = cssPoint(e);
      const { s, x0, y0 } = geometry(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
      setCursor(null);
      const v = clamp(Math.round((y - y0) / s), 0, SIDE - 1) * SIDE + clamp(Math.round((x - x0) / s), 0, SIDE - 1);
      if (v !== ends[1]) send([ends[1], v]);
      return true;
    },
    onMove: () => {},
  });
  const apart = Math.abs((ends[0] % SIDE) - (ends[1] % SIDE)) + Math.abs(Math.floor(ends[0] / SIDE) - Math.floor(ends[1] / SIDE));
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas
          ref={canvas}
          {...drag}
          tabIndex={0}
          role="application"
          data-keyboard-scope
          aria-label={`A town of ${SIDE} by ${SIDE} people. The letter took ${way.length - 1} steps. Arrow keys move a mark and Enter sends the letter on to that person.`}
          onKeyDown={(e) => {
            if (e.altKey || e.ctrlKey || e.metaKey) return;
            const c = cursor ?? ends[1];
            const by = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
            if (by) setCursor(clamp((c % SIDE) + by[0], 0, SIDE - 1) + SIDE * clamp(Math.floor(c / SIDE) + by[1], 0, SIDE - 1));
            else if ((e.key === 'Enter' || e.key === ' ') && c !== ends[1]) send([ends[1], c]);
            else if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
          }}
          className="block h-[360px] w-full cursor-crosshair outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[480px]"
          style={{ background: INK.background, touchAction: 'pan-y pinch-zoom' }}
        />
        <canvas ref={plotted} role="img" aria-label="Mean number of steps by how quickly acquaintances thin out, for three sizes of town." className="block h-[230px] w-full border-t border-white/10" style={{ background: INK.background }} />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.pick}>the way of the letter</Key>
          <Key colour="rgba(148, 163, 184, 0.6)">the one distant acquaintance of each holder</Key>
          {TOWNS.map((n, i) => <Key key={n} colour={TINT[i]}>{n} by {n} people</Key>)}
        </Legend>
        <LabeledSlider label="How quickly acquaintances thin out with distance" value={power} displayValue={power === 0 ? 'not at all' : power === 1 ? 'as 1/distance' : `as 1/distance to the power ${power}`} min={0} max={4} step={0.25} onValueChange={(v) => (setPower(v), setStep(still ? 999 : 0))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => {
            const a = Math.floor(rand.current() * SIDE * SIDE);
            send([a, (a + 1 + Math.floor(rand.current() * (SIDE * SIDE - 1))) % (SIDE * SIDE)]);
          }}>A letter between two others</ActionButton>
          <ActionButton onClick={() => (setSeed(seed + 1), setStep(still ? 999 : 0))}>Other acquaintances</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={way.length - 1} label="steps for this letter" />
          <DemoStat value={apart} label="steps from door to door" />
          <DemoStat value={flights} label={flights === 1 ? 'long step' : 'long steps'} />
        </div>
        <DemoCallout>
          {power < 1.25
            ? 'The distant acquaintances live anywhere. The first few steps cover much ground, but near the goal nobody knows anyone who is just a little closer, and the letter has to go from door to door.'
            : power > 2.5
              ? 'Nearly all acquaintances live close by. Every step is a small one, and the letter crawls.'
              : 'Acquaintances at every scale: some across the town, some a few streets away. At each stage somebody soon knows a person much nearer the goal.'}
          {best[2] !== null && ` In these towns the letters were fastest at ${best[0]}, ${best[1]} and ${best[2]}. For ever larger towns the best value tends to 2, but slowly.`}
          {missing && ` Still sending letters in larger towns: ${several(means.flat().filter((v) => v === null).length, 'point')} to go.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
