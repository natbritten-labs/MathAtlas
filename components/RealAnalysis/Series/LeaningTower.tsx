'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { bestTower, blocksFor, checkTower } from '@/lib/real-analysis/series-tests';
import { INK, Key, Legend, Stage, Stat, DemoCallout, box, caption, clamp, count, cross, line, makeFrame, plain, sci, useSimLoop } from '../shared/kit';

const START = 7;

/** Blocks stacked over the edge of a table, one on each level: drag them, and see what tips. */
export function LeaningTower() {
  const [ends, setEnds] = useState<number[]>(() => bestTower(START).map((e, k) => (k === START - 1 ? e : e - 0.08)));
  const [picked, setPicked] = useState(0);
  const [wish, setWish] = useState(2);
  const [fall, setFall] = useState(0);
  const [falling, setFalling] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const grab = useRef<{ k: number; off: number } | null>(null);
  const n = ends.length;
  const check = useMemo(() => checkTower(ends), [ends]);
  const lean = Math.max(...ends, 0);
  useSimLoop((dt) => {
    const next = Math.min(1, fall + dt * 1.6);
    setFall(next);
    if (next >= 1) setFalling(false);
  }, falling, ref);
  const still = () => (setFall(0), setFalling(false));
  const move = (k: number, end: number) => {
    still();
    setEnds(ends.map((e, i) => (i === k ? clamp(Math.round(end * 1000) / 1000, -0.9, 5) : e)));
  };
  const resize = (m: number) => {
    still();
    setEnds(bestTower(m));
    setPicked(0);
  };
  const tip = check.tipsAt;
  // the group above the failure turns about the edge it rests on
  const pivot = tip === null ? 0 : (tip + 1 < n ? ends[tip + 1] : 0);
  const heavy = tip === null ? 0 : check.centres[tip];
  const about = tip === null ? 0 : heavy > pivot ? pivot : pivot - 1;
  const angle = fall * fall * 0.9 * (heavy > pivot ? 1 : -1);
  return (
    <DemoFrame>
      <div ref={ref}>
        <Stage
          height={(w) => clamp(w * 0.55, 300, 430)}
          label={`Tower of ${n} blocks, leaning out ${lean.toFixed(2)} block lengths${check.stands ? '' : ', falling'}`}
          frame={(w, h) => makeFrame(w, h, [-1.15, Math.max(1.75, lean + 0.35)], [n + 0.9, -0.9], { left: 0, right: 0, top: 8, bottom: 0 })}
          deps={[ends, picked, fall]}
          scrub={(x, y, phase) => {
            if (phase === 'end' || phase === 'cancel') {
              grab.current = null;
              return;
            }
            if (phase === 'start') {
              const k = Math.floor(y);
              if (k < 0 || k >= n) return;
              grab.current = { k, off: ends[k] - x };
              setPicked(k);
            } else if (grab.current) move(grab.current.k, x + grab.current.off);
          }}
          draw={(ctx, f) => {
            const tall = Math.abs(f.y(1) - f.y(0));
            const table = f.y(n);
            box(ctx, 0, table, f.x(0), f.h - table, '#334155', '#64748b');
            line(ctx, f.x(0), 0, f.x(0), f.h, INK.grid, 1, [4, 4]);
            ends.forEach((end, k) => {
              ctx.save();
              const fails = tip !== null && k <= tip;
              if (fails && fall > 0) {
                ctx.translate(f.x(about), f.y(tip! + 1));
                ctx.rotate(angle);
                ctx.translate(-f.x(about), -f.y(tip! + 1));
              }
              const [x, y] = [f.x(end - 1), f.y(k)];
              const wide = f.x(end) - x;
              box(ctx, x + 0.5, y + 0.5, wide - 1, tall - 1, fails ? 'rgba(251, 113, 133, 0.55)' : k === picked ? '#34d399' : k % 2 ? '#0f9f72' : '#0b7f5c', fails ? INK.fail : 'rgba(167, 243, 208, 0.6)');
              ctx.restore();
            });
            // centres of mass of everything above each joint
            check.centres.forEach((c, k) => {
              if (tip !== null && fall > 0 && k <= tip) return;
              const [x, y] = [f.x(c), f.y(k + 1)];
              if (tip === k) cross(ctx, x, y, 5);
              else {
                ctx.fillStyle = INK.point;
                ctx.beginPath();
                ctx.moveTo(x, y - 1);
                ctx.lineTo(x - 5, y - 9);
                ctx.lineTo(x + 5, y - 9);
                ctx.fill();
              }
            });
            const x = f.x(lean);
            line(ctx, x, 4, x, f.h, INK.other, 1.5, [5, 4]);
            caption(ctx, `${lean.toFixed(3)} blocks out`, Math.min(x - 6, f.w - 6), f.h - 14, INK.text, 'right');
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour="#10b981">blocks: drag any of them</Key>
          <Key colour={INK.point} dot>balance point of everything above each joint</Key>
          <Key colour={INK.fail} dot>a joint that tips</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => resize(n)}>Lean as far as possible</ActionButton>
          <ActionButton disabled={check.stands} onClick={() => (setFall(0), setFalling(true))}>Let go</ActionButton>
          <ActionButton onClick={() => (still(), setEnds(ends.map(() => 0)))}>Straighten</ActionButton>
        </div>
        <LabeledSlider label="Blocks" value={n} min={1} max={60} onValueChange={resize} />
        <LabeledSlider label={`Block ${picked + 1} from the top sticks out by`} displayValue={ends[picked].toFixed(3)} value={ends[picked]} min={-0.9} max={5} step={0.001} onValueChange={(v) => move(picked, v)} />
        <LabeledSlider label="How far would you like to go?" displayValue={`${wish} block lengths`} value={wish} min={1} max={50} onValueChange={setWish} tone="blue" />
        <div className="grid grid-cols-3 gap-3">
          <Stat value={check.stands ? 'stands' : 'falls'} label={check.stands ? 'every balance point has a block or the table under it' : `the top ${tip! + 1} tip together`} alarming={!check.stands} />
          <Stat value={plain(Number(bestTower(n)[0].toFixed(4)))} label={`the most that ${n} ${n === 1 ? 'block' : 'blocks'} can reach, one on each level`} />
          <Stat value={blocksFor(wish) < 1e6 ? count(Math.ceil(blocksFor(wish))) : sci(blocksFor(wish))} label={`blocks needed to reach ${wish} block lengths`} tone="blue" />
        </div>
        <DemoCallout>
          {check.stands
            ? `The best tower pushes the top block out by 1/2 of its length, the next by 1/4, then 1/6, 1/8 and so on: half the harmonic series. Because that series passes every bound, so does the lean.`
            : 'A group of blocks tips as soon as its balance point has nothing under it. Press “Let go” to see it.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
