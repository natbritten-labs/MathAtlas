'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { spotsOnWall, type Beam } from '@/lib/relativity/paradoxes';
import { BOLD, Callout, clamp, disc, fmt, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, PlayButtons, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

/** The Moon's mean distance, in light-seconds. */
const D = 384400 / 299792.458;
const EDGE = 1.02;
const swing = (t: number, period: number) => EDGE * 0.97 * Math.sin((2 * Math.PI * t) / period);
function past(now: number, period: number): Beam[] {
  return Array.from({ length: 301 }, (_, i) => now - 5 + i / 60).map((t) => ({ t, theta: swing(t, period) }));
}

/** Sweep a lamp across a wall as far off as the Moon: the spot outruns light, and can split in two. */
export function LaserSpotDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [period, setPeriod] = useState(4);
  const [running, setRunning] = useRunning();
  const [byHand, setByHand] = useState<number | null>(null);
  const [state, setState] = useState(() => ({ now: 1.3, beams: past(1.3, 4), fastest: 0, most: 1 }));
  useSimLoop((dt) => {
    const step = Math.min(dt, 0.05);
    setState((s) => {
      const now = s.now + step;
      const last = s.beams[s.beams.length - 1].theta;
      const goal = byHand ?? swing(now, period);
      const n = Math.max(1, Math.ceil(Math.abs(goal - last) / 0.03));
      const beams = s.beams.filter((b) => b.t > now - 5);
      for (let k = 1; k <= n; k++) beams.push({ t: s.now + (step * k) / n, theta: last + ((goal - last) * k) / n });
      const spots = spotsOnWall(beams, now, D);
      return { now, beams, fastest: Math.max(s.fastest * 0.995, ...spots.map((q) => Math.min(999, Math.abs(q.v)))), most: Math.max(spots.length, s.now % 8 > now % 8 ? 0 : s.most) };
    });
  }, running, box);
  const { now, beams } = state;
  const spots = spotsOnWall(beams, now, D);
  const theta = beams[beams.length - 1].theta;
  const middle = ((D * 2 * Math.PI) / period) * EDGE * 0.97;
  const geo = (w: number, h: number) => ({ cx: w / 2, y0: h - 34, u: Math.min((h - 74) / D, w / (w < 560 ? 2.2 : 3) / D) });
  const hold = (a: number) => {
    setByHand(clamp(a, -EDGE, EDGE));
    setRunning(true);
  };

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="A lamp sweeping, its light on the way, and the spots on a distant wall"
          height={(w) => Math.round(w / (w < 560 ? 2.2 : 3)) + 80}
          draw={(ctx, w, h) => {
            const { cx, y0, u } = geo(w, h);
            const wall = y0 - D * u;
            line(ctx, 0, wall, w, wall, INK.home, 5);
            for (let k = -6; k <= 6; k++) {
              const x = cx + k * u;
              line(ctx, x, wall - 9, x, wall - 3, INK.home, 1.5);
            }
            // Light in flight: each short piece left the lamp a little later than the last.
            ctx.lineCap = 'round';
            for (let i = 1; i < beams.length; i++) {
              const a = beams[i - 1];
              const b = beams[i];
              const ra = Math.min(now - a.t, D / Math.cos(a.theta));
              const rb = Math.min(now - b.t, D / Math.cos(b.theta));
              if (now - a.t > D / Math.cos(a.theta) && now - b.t > D / Math.cos(b.theta)) continue;
              line(ctx, cx + ra * u * Math.sin(a.theta), y0 - ra * u * Math.cos(a.theta), cx + rb * u * Math.sin(b.theta), y0 - rb * u * Math.cos(b.theta), INK.light, 2.6);
            }
            // The first photon of each tenth of a second, to show that they fly straight out.
            for (const b of beams) {
              const k = Math.round(b.t * 6);
              if (Math.abs(b.t * 6 - k) > 0.04) continue;
              const r = now - b.t;
              if (r > D / Math.cos(b.theta)) continue;
              const [s, c] = [Math.sin(b.theta), Math.cos(b.theta)];
              line(ctx, cx + Math.max(0, r - 0.12) * u * s, y0 - Math.max(0, r - 0.12) * u * c, cx + r * u * s, y0 - r * u * c, 'rgba(253,224,71,0.55)', 1.2);
            }
            for (const s of spots) {
              disc(ctx, cx + s.x * u, wall, 11, 'rgba(251,113,133,0.35)');
              disc(ctx, cx + s.x * u, wall, 5.5, INK.data);
              const fast = Math.abs(s.v);
              label(ctx, fast > 99 ? '≫ c' : `${fmt(fast, 1)} c`, clamp(cx + s.x * u, 24, w - 24), wall - 20, fast > 1 ? INK.data : INK.text, 'center', BOLD);
            }
            line(ctx, cx, y0, cx + 34 * Math.sin(theta), y0 - 34 * Math.cos(theta), INK.event, 7);
            disc(ctx, cx, y0, 6, INK.event);
            label(ctx, `wall 1.28 light-seconds away, as far as the Moon`, w / 2, 12, INK.home, 'center', SMALL);
          }}
          overlay={(w, h) => {
            const { cx, y0 } = geo(w, h);
            const R = 62;
            return <Grip x={cx + R * Math.sin(theta)} y={y0 - R * Math.cos(theta)} colour={INK.light} size={20} name="Direction of the lamp" value={`${Math.round((theta * 180) / Math.PI)} degrees`} onMove={(x, y) => hold(Math.atan2(x - cx, Math.max(1, y0 - y)))} onNudge={(dx, dy) => hold(theta + 0.12 * (dx + dy))} />;
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.light}>light on its way, each piece flying straight out at c</Key>
          <Key colour={INK.data} dot>spots on the wall, with their speeds along it</Key>
        </Legend>
        <LabeledSlider label="One sweep there and back takes" value={period} min={1.5} max={14} step={0.1} displayValue={`${fmt(period, 1)} s`} onValueChange={(v) => { setPeriod(v); setByHand(null); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { setByHand(null); setState({ now: 1.3, beams: past(1.3, period), fastest: 0, most: 1 }); }} resetLabel="Sweep by itself" />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={spots.length} label="spots on the wall now" />
          <DemoStat value={byHand === null ? `${fmt(middle, 1)} c` : `${fmt(state.fastest, 1)} c`} label={byHand === null ? 'speed of the spot at mid-sweep' : 'fastest spot lately'} tone="rose" />
          <DemoStat value={`${fmt(D, 2)} s`} label="delay between lamp and wall" />
        </div>
        <Callout>
          {spots.length === 0 ? (
            <>Nothing on the wall at the moment: the light that will make the next spot is still on its way.</>
          ) : spots.length > 1 ? (
            <>
              {spots.length} spots from one lamp. When the sweep comes in from the side fast enough, light sent later but with less far to go overtakes, and lands first. The spot appears in the middle of nowhere and splits, one half running each way.
            </>
          ) : byHand !== null ? (
            <>You have the lamp. The spot obeys you {fmt(D, 1)} seconds late, and can cross the wall as fast as you can flick. No thing is moving along the wall, only the place where light happens to land.</>
          ) : middle > 1 ? (
            <>
              At mid-sweep the spot crosses the wall at {fmt(middle, 1)} times the speed of light, and no law is broken. Each piece of light goes straight out at c. The spot carries nothing from one place on the wall to the next. Take the ring and sweep it yourself.
            </>
          ) : (
            <>This slowly, the spot stays under light speed. Shorten the sweep below {fmt(D * 2 * Math.PI * EDGE * 0.97, 1)} s and it goes over.</>
          )}
        </Callout>
      </DemoControls>
      <Keep name="lamp" value={byHand ?? 9} min={-EDGE} max={9} onRestore={(a) => setByHand(a > EDGE ? null : a)} />
    </DemoFrame>
  );
}
