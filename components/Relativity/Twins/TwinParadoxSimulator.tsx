'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { dopplerAlong, properTime, ticksAlong, type Event2 } from '@/lib/relativity/minkowski';
import { ageAt, eventAtAge, yearlySignals } from '@/lib/relativity/trips';
import { BOLD, Callout, clamp, disc, drawPlane, drawWorldline, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, makePlane, Pair, Panel, PlayButtons, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const T = 10;
const years = (n: number) => `${n} ${n === 1 ? 'year' : 'years'}`;

/** One twin stays, one goes. The reader sets the turning point; yearly letters by light tell the story. */
export function TwinParadoxSimulator() {
  const box = useRef<HTMLDivElement>(null);
  const [turn, setTurn] = useState<Event2>({ x: 4, t: 5 });
  const [show, setShow] = useState<'home' | 'away' | 'nows'>('home');
  const [now, setNow] = useState(10);
  const [running, setRunning] = useRunning(false);
  useSimLoop((dt) => setNow((v) => {
    if (v >= T) { setRunning(false); return T; }
    return Math.min(T, v + 1.6 * dt);
  }), running, box);
  const home: Event2[] = [{ x: 0, t: 0 }, { x: 0, t: T }];
  const away: Event2[] = [{ x: 0, t: 0 }, turn, { x: 0, t: T }];
  const out = turn.x / turn.t;
  const back = -turn.x / (T - turn.t);
  const age = properTime(away);
  const homeLetters = yearlySignals(home, away);
  const awayLetters = yearlySignals(away, home);
  const turnAge = properTime([away[0], turn]);
  const early = homeLetters.filter((s) => s.receiverAge <= turnAge + 1e-9).length;
  const setT = (e: Event2) => {
    const t = clamp(e.t, 0.6, T - 0.6);
    const most = 0.97 * Math.min(t, T - t);
    setTurn({ t: Math.round(t * 100) / 100, x: Math.round(clamp(e.x, -most, most) * 100) / 100 });
  };
  const plane = (w: number, h: number) => makePlane(w, h, Math.min((h - 44) / T, w / 10.4), w * 0.5, h - 22);
  const me = eventAtAge(away, ageAt(away, now));
  const same = Math.abs(turn.x) < 0.05;

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Years at home go up. Drag the turning point.">
            <Stage
              label="World lines of the two twins, with letters travelling at the speed of light"
              height={() => 460}
              draw={(ctx, w, h) => {
                const p = plane(w, h);
                drawPlane(ctx, p, { labels: false });
                if (show === 'nows') {
                  // Lines the traveller would call "now", every half year, on each leg.
                  for (const [a, b, v] of [[away[0], turn, out], [turn, away[2], back]] as const)
                    ticksAlong([a, b], 0.5).forEach((e) => drawWorldline(ctx, p, [e, { x: 0, t: e.t - v * e.x }], 'rgba(232,121,249,0.55)', 1.2));
                  const [lo, hi] = [turn.t - out * turn.x, turn.t - back * turn.x];
                  ctx.fillStyle = INK.dataSoft;
                  ctx.fillRect(p.px(0) - 5, p.py(hi), 10, p.py(lo) - p.py(hi));
                } else for (const s of show === 'home' ? homeLetters : awayLetters) if (s.sent.t <= now) {
                  const k = Math.min(1, (now - s.sent.t) / Math.max(1e-9, s.got.t - s.sent.t));
                  const tip = { x: s.sent.x + k * (s.got.x - s.sent.x), t: s.sent.t + k * (s.got.t - s.sent.t) };
                  drawWorldline(ctx, p, [s.sent, tip], INK.light, 1.5);
                  disc(ctx, p.px(tip.x), p.py(tip.t), 2.6, INK.light);
                }
                drawWorldline(ctx, p, home, INK.home, 3);
                drawWorldline(ctx, p, away, INK.mover, 3);
                ticksAlong(home, 1).forEach((e) => disc(ctx, p.px(e.x), p.py(e.t), 4, INK.home));
                ticksAlong(away, 1).forEach((e) => disc(ctx, p.px(e.x), p.py(e.t), 4, INK.mover));
                if (now < T) {
                  line(ctx, 0, p.py(now), w, p.py(now), INK.axis, 1, [3, 4]);
                  disc(ctx, p.px(0), p.py(now), 7, INK.home);
                  disc(ctx, p.px(me.x), p.py(me.t), 7, INK.mover);
                }
                label(ctx, 'part', p.px(0), h - 9, INK.event, 'center', SMALL);
                label(ctx, 'meet again', p.px(0), p.py(T) - 13, INK.event, 'center', SMALL);
              }}
              overlay={(w, h) => {
                const p = plane(w, h);
                return <Grip x={p.px(turn.x)} y={p.py(turn.t)} colour={INK.event} size={20} name="Turning point" value={`${fmt(turn.x, 1)} light-years away after ${fmt(turn.t, 1)} years`} onMove={(x, y) => setT(p.at(x, y))} onNudge={(a, b) => setT({ x: turn.x + 0.1 * a, t: turn.t + 0.1 * b })} />;
              }}
            />
          </Panel>
          <Panel title="Birthdays, as each twin lives them">
            <Stage
              label="Two strips of candles: the age of each twin, and when letters arrive"
              height={() => 460}
              draw={(ctx, w, h) => {
                const y0 = 60;
                const k = (h - 120) / T;
                const cols = [w * 0.27, w * 0.7];
                const ages = [now, ageAt(away, now)];
                ages.forEach((a, i) => {
                  const c = i ? INK.mover : INK.home;
                  const full = i ? age : T;
                  ctx.fillStyle = i ? INK.moverSoft : INK.homeSoft;
                  ctx.fillRect(cols[i] - 26, y0 + (T - full) * k, 52, full * k);
                  ctx.fillStyle = c;
                  ctx.globalAlpha = 0.55;
                  ctx.fillRect(cols[i] - 26, y0 + (T - a) * k, 52, a * k);
                  ctx.globalAlpha = 1;
                  for (let n = 1; n < full; n++) line(ctx, cols[i] - 26, y0 + (T - n) * k, cols[i] + 26, y0 + (T - n) * k, INK.background, 1.5);
                  label(ctx, i ? 'traveller' : 'at home', cols[i], 24, c, 'center', BOLD);
                  label(ctx, `${fmt(a, 2)} years older`, cols[i], h - 34, INK.text, 'center');
                });
                if (show !== 'nows') {
                  const [from, to, letters] = show === 'home' ? [0, 1, homeLetters] : [1, 0, awayLetters];
                  letters.forEach((s, n) => {
                    if (s.got.t > now) return;
                    const ys = y0 + (T - (n + 1)) * k;
                    const yr = y0 + (T - s.receiverAge) * k;
                    const dir = to > from ? 1 : -1;
                    line(ctx, cols[from] + 28 * dir, ys, cols[to] - 28 * dir, yr, INK.light, 1.3);
                  });
                  label(ctx, 'letters: age when posted, age when read', w / 2, h - 12, INK.light, 'center', SMALL);
                }
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Show on the diagram" value={show} onValueChange={setShow} options={[{ value: 'home', label: 'Letters from home' }, { value: 'away', label: 'Letters from the traveller' }, { value: 'nows', label: 'The traveller’s now' }]} />
        <Legend>
          <Key colour={INK.home} dot>home, one dot a year</Key>
          <Key colour={INK.mover} dot>traveller, one dot a year</Key>
          {show === 'nows' ? <Key colour={INK.data}>years at home skipped by the turn</Key> : <Key colour={INK.light}>a letter posted every birthday, sent by light</Key>}
        </Legend>
        <LabeledSlider label="Time at home" value={now} min={0} max={T} step={0.05} displayValue={`${fmt(now, 1)} years`} onValueChange={(v) => { setNow(v); setRunning(false); }} />
        <PlayButtons running={running} onToggle={() => { if (now >= T) setNow(0); setRunning(!running); }} onReset={() => { setTurn({ x: 4, t: 5 }); setNow(T); setRunning(false); }} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(T, 0)} y`} label="years passed at home" />
          <DemoStat value={`${fmt(age, 2)} y`} label="years passed for the traveller" tone="fuchsia" />
          <DemoStat value={`${fmt(Math.abs(out), 2)} c`} label="speed going out" />
          <DemoStat value={`${fmt(Math.abs(back), 2)} c`} label="speed coming back" />
        </div>
        <Callout>
          {same ? (
            <>The “traveller” has barely left, so both age ten years. Drag the turning point sideways.</>
          ) : show === 'home' ? (
            <>
              On the way out the traveller hears from home every {fmt(1 / dopplerAlong(Math.abs(out)), 1)} years, {early === 0 ? 'and not one letter comes' : `${early} in all`} before the turn. Coming back, a letter comes every {fmt(dopplerAlong(Math.abs(back)), 2)} years. By the
              reunion all {homeLetters.length} have been read, in {fmt(age, 1)} years of the traveller’s life. No one ever saw the other age backwards or jump.
            </>
          ) : show === 'away' ? (
            <>
              Home hears late about the turn: the light from it takes {years(Math.round(Math.abs(turn.x) * 10) / 10)} to arrive. So slow letters come for the first {fmt(turn.t + Math.abs(turn.x), 1)} years and quick ones are packed into the last {fmt(T - turn.t - Math.abs(turn.x), 1)}. For the traveller the change comes at the turn itself, {fmt(turnAge, 1)} years into a journey of {fmt(age, 1)}. That is where the two stories stop being alike.
            </>
          ) : (
            <>
              While coasting, the traveller also finds home’s clock slow. The turn swaps one now for another: the red stretch, {fmt(Math.abs((out - back) * turn.x), 1)} years, is counted on neither leg. Nothing happened at home then; the traveller changed the question.
            </>
          )}
        </Callout>
      </DemoControls>
      <Keep name="turn x" value={turn.x} min={-9} max={9} onRestore={(x) => setT({ ...turn, x })} />
      <Keep name="turn t" value={turn.t} min={0} max={T} onRestore={(t) => setT({ ...turn, t })} />
    </DemoFrame>
  );
}
