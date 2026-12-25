'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { boost, type Event2 } from '@/lib/relativity/minkowski';
import { answerSpeed, telegraph } from '@/lib/relativity/paradoxes';
import { arrow, BOLD, Callout, clamp, disc, drawAxes, drawCone, drawEvent, drawPlane, drawWorldline, fmt, Grip, INK, Key, label, LabeledSlider, Legend, makePlane, makePlot, Pair, Panel, SMALL, Stage, useSimLoop } from '../shared/kit';

const D = 1.2;
/** Letters faster than light, and the friend whose answer arrives before the question. */
export function TachyonTelegraphDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [beta, setBeta] = useState(0.8);
  const [w1, setW] = useState(4);
  const [view, setView] = useState<'you' | 'friend'>('you');
  const [morph, setMorph] = useState(0);
  const target = view === 'you' ? 0 : 1;
  useSimLoop((dt) => setMorph((m) => (Math.abs(m - target) < 0.004 ? target : m + (target - m) * Math.min(1, 5 * dt))), morph !== target, box);
  const post = telegraph(D, beta, w1)!;
  const early = -post.answered.t;
  const need = answerSpeed(w1);
  const sent: Event2 = { x: 0, t: 0 };
  const see = (e: Event2) => boost(e, beta * morph);
  const readB = boost(post.read, beta);
  const answeredB = boost(post.answered, beta);
  const reach = Math.max(1.6, post.read.x * 0.8, Math.abs(post.answered.t) * 0.9, 0.62 * Math.abs(see(post.answered).x), 0.8 * Math.abs(see(post.read).x));
  const plane = (w: number, h: number) => makePlane(w, h, Math.min(w, h) / (2 * reach), w * 0.4, h * 0.5);

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={view === 'you' ? 'Your picture: you stand still' : 'Your friend’s picture: they stand still'} tone={view === 'you' ? INK.home : INK.mover}>
            <Stage
              label="Spacetime diagram of a letter and its answer, both faster than light"
              height={() => 380}
              draw={(ctx, w, h) => {
                const p = plane(w, h);
                drawPlane(ctx, p, { step: reach > 8 ? 5 : reach > 3 ? 2 : 1 });
                drawCone(ctx, p, see(sent), { width: 1 });
                const long = 60;
                drawWorldline(ctx, p, [see({ x: 0, t: -long }), see({ x: 0, t: long })], INK.home, 3);
                drawWorldline(ctx, p, [see({ x: D - beta * long, t: -long }), see({ x: D + beta * long, t: long })], INK.mover, 3);
                const go = (a: Event2, b: Event2, colour: string) => {
                  const [s, e] = [see(a), see(b)];
                  arrow(ctx, p.px(s.x), p.py(s.t), p.px(e.x), p.py(e.t), colour, 3, 12);
                };
                go(sent, post.read, INK.data);
                go(post.read, post.answered, INK.exact);
                const S = see(sent);
                const Q = see(post.read);
                const A = see(post.answered);
                drawEvent(ctx, p.px(S.x), p.py(S.t), 'sent', INK.event, 'left');
                drawEvent(ctx, p.px(Q.x), p.py(Q.t), 'read');
                if (Math.hypot(p.px(A.x) - p.px(S.x), p.py(A.t) - p.py(S.t)) > 14) drawEvent(ctx, p.px(A.x), p.py(A.t), 'answer', early > 0 ? INK.data : INK.event, 'left');
                else disc(ctx, p.px(A.x), p.py(A.t), 4, INK.data);
              }}
            />
          </Panel>
          <Panel title="Where the trouble starts. Drag the ring.">
            <Stage
              label="Map of letter speed against friend's speed, with the region where answers come too early"
              height={() => 380}
              draw={(ctx, w, h) => {
                const p = makePlot(w, h, [0, 0.95], [1, 10], { left: 40, right: 14, top: 34, bottom: 40 });
                ctx.fillStyle = 'rgba(251,113,133,0.22)';
                ctx.beginPath();
                let first = true;
                for (let k = 0; k <= 90; k++) {
                  const w0 = 1 + (9 * k) / 90;
                  const b = Math.min(0.95, answerSpeed(w0));
                  if (first) ctx.moveTo(p.x(b), p.y(w0));
                  else ctx.lineTo(p.x(b), p.y(w0));
                  first = false;
                }
                ctx.lineTo(p.x(0.95), p.y(10));
                ctx.lineTo(p.x(0.95), p.y(1));
                ctx.fill();
                drawAxes(ctx, p, [0, 0.2, 0.4, 0.6, 0.8], [1, 2, 4, 6, 8, 10], { xLabel: 'friend’s speed, parts of c' });
                label(ctx, 'letter’s speed, times c', 8, 14, INK.dim, 'left', SMALL);
                label(ctx, 'answer before', p.x(0.68), p.y(8.6), INK.data, 'center', BOLD);
                label(ctx, 'the question', p.x(0.68), p.y(8.6) + 16, INK.data, 'center', BOLD);
                label(ctx, 'answer after', p.x(0.16), p.y(2.4), INK.text, 'center', SMALL);
              }}
              overlay={(w, h) => {
                const p = makePlot(w, h, [0, 0.95], [1, 10], { left: 40, right: 14, top: 34, bottom: 40 });
                const set = (b: number, v: number) => {
                  setBeta(clamp(Math.round(b * 100) / 100, 0, 0.95));
                  setW(clamp(Math.round(v * 10) / 10, 1.1, 10));
                };
                return <Grip x={p.x(beta)} y={p.y(w1)} colour={INK.event} size={20} name="Speeds of friend and letter" value={`friend ${fmt(beta, 2)} c, letter ${fmt(w1, 1)} c`} onMove={(x, y) => set(p.xInv(x), 1 + (9 * (p.top + p.height - y)) / p.height)} onNudge={(a, b) => set(beta + 0.01 * a, w1 + 0.1 * b)} />;
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.home}>you</Key>
          <Key colour={INK.mover}>your friend, flying away</Key>
          <Key colour={INK.data}>your letter</Key>
          <Key colour={INK.exact}>the answer, just as fast for your friend</Key>
          <Key colour={INK.light} dashed>light</Key>
        </Legend>
        <OptionGroup aria-label="Whose picture" value={view} onValueChange={setView} options={[{ value: 'you', label: 'Your picture' }, { value: 'friend', label: 'Your friend’s picture' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Speed of your friend" value={beta} min={0} max={0.95} step={0.01} displayValue={`${fmt(beta, 2)} c`} onValueChange={setBeta} />
          <LabeledSlider label="Speed of a letter" value={w1} min={1.1} max={10} step={0.1} displayValue={`${fmt(w1, 1)} c`} onValueChange={setW} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(post.answered.t, 2)} s`} label="answer arrives, by your clock (letter left at 0)" alarming={early > 0} />
          <DemoStat value={`${fmt(answeredB.t - readB.t, 2)} s`} label="answer’s travel time, by your friend’s clock" />
          <DemoStat value={`${fmt(need, 2)} c`} label="friend’s speed at which trouble starts" />
        </div>
        <Callout>
          {early > 0.005 ? (
            <>
              You read the answer {fmt(early, 2)} s before you write the letter. If it says “do not write”, what then? Each hop looks innocent to whoever sends it: forward in time, just very fast. That is why, in relativity, messages faster than light and messages into the past are the same thing.
            </>
          ) : early > -0.005 ? (
            <>The answer arrives at the very moment you post the letter. This is the edge.</>
          ) : (
            <>
              The answer comes back after {fmt(-early, 2)} s, so nothing is wrong yet. Your friend would have to recede at {need > 0.99 ? 'more than 0.99 c, though still slower than light' : `more than ${fmt(need, 2)} c, which is slower than light`}. No letter speed above c is safe from some friend.
            </>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
