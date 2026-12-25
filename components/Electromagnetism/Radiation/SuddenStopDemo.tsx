'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { aberrate, between, joltPath, thrown, turnLine, type Jolt } from '@/lib/electromagnetism/lienard';
import type { Vec } from '@/lib/electromagnetism/charges';
import { DemoCallout, INK, Key, Legend, PlayButtons, arrow, disc, drawCharge, fmt, label, line, useCanvas, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** One change of velocity, and the shell of kinked field that it sends out. */

const WIDE = 12;
const LINES = 32;
const FROM = -2.2;
const TO = 6.4;
const NAMES: Record<Jolt, string> = { stop: 'Stop it', start: 'Kick it off', reverse: 'Turn it back', turn: 'Round a corner' };

export function SuddenStopDemo() {
  const [kind, setKind] = useState<Jolt>('stop');
  const [v, setV] = useState(0.85);
  const [lasts, setLasts] = useState(0.35);
  const [lobes, setLobes] = useState(false);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [frame, redraw] = useRedraw();
  const clock = useRef(2.6);
  useSimLoop(
    (dt) => {
      clock.current += 1.25 * dt;
      if (clock.current > TO) clock.current = FROM;
      redraw();
    },
    running,
    box,
  );
  const t = clock.current;
  const path = useMemo(() => joltPath(kind, v, lasts, Math.max(lasts, 0.02)), [kind, v, lasts]);
  /** Every line's direction at each sample of the jolt. */
  const fans = useMemo(() => {
    const s = path.samples;
    return Array.from({ length: LINES }, (_, k) => {
      const out: Vec[] = [aberrate((2 * Math.PI * (k + 0.5)) / LINES, s[0].vx, s[0].vy)];
      for (let i = 1; i < s.length; i++) out.push(turnLine(out[i - 1], s[i - 1], s[i], path.dt));
      return out;
    });
  }, [path]);
  const lobe = useMemo(() => {
    const f = Array.from({ length: 181 }, (_, i) => thrown(path, (2 * Math.PI * i) / 180));
    const top = Math.max(...f, 1e-12);
    return f.map((q) => q / top);
  }, [path]);
  const end = path.samples[path.samples.length - 1];
  const place = (at: number): Vec => {
    if (at <= end.t) {
      const m = between(path, at);
      return [m.x, m.y];
    }
    return [end.x + end.vx * (at - end.t), end.y + end.vy * (at - end.t)];
  };
  const before = path.samples[0];
  const g0 = 1 / Math.sqrt(1 - v * v);
  const u = w / WIDE;
  const mid: Vec = [kind === 'turn' ? w * 0.42 : w / 2, kind === 'turn' ? h * 0.62 : h / 2];
  const canvas = useCanvas(
    (ctx) => {
      if (!w) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      const P = (p: Vec): Vec => [mid[0] + p[0] * u, mid[1] - p[1] * u];
      const far = 2.2 * WIDE;
      // The shell between news of the start and news of the end of the jolt.
      if (t > 0) {
        const [a, b] = [P([0, 0]), P([end.x, end.y])];
        ctx.beginPath();
        ctx.arc(a[0], a[1], t * u, 0, 2 * Math.PI);
        if (t > end.t) ctx.arc(b[0], b[1], (t - end.t) * u, 0, 2 * Math.PI, true);
        ctx.fillStyle = INK.powerSoft;
        ctx.fill('evenodd');
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.75)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(a[0], a[1], t * u, 0, 2 * Math.PI);
        ctx.stroke();
      }
      if (lobes) {
        const R = 0.38 * Math.min(w, h);
        const c = P([end.x, end.y]);
        ctx.beginPath();
        lobe.forEach((q, i) => {
          const an = (2 * Math.PI * i) / 180;
          const x = c[0] + R * q * Math.cos(an);
          const y = c[1] - R * q * Math.sin(an);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(192, 132, 252, 0.3)';
        ctx.fill();
        ctx.strokeStyle = INK.power;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      ctx.strokeStyle = INK.E;
      ctx.lineWidth = 1.7;
      ctx.lineJoin = 'round';
      const here = place(t);
      for (const fan of fans) {
        ctx.beginPath();
        ctx.moveTo(...P(here));
        // Sent since the jolt ended: a straight line from the charge.
        if (t > end.t) {
          const n = fan[fan.length - 1];
          ctx.lineTo(...P([end.x + (t - end.t) * n[0], end.y + (t - end.t) * n[1]]));
        }
        for (let i = fan.length - 1; i >= 0; i--) {
          const m = path.samples[i];
          if (m.t > t) continue;
          ctx.lineTo(...P([m.x + (t - m.t) * fan[i][0], m.y + (t - m.t) * fan[i][1]]));
        }
        // Sent before it: straight, but aimed at where the charge would be by now.
        const n = fan[0];
        const at = -far;
        ctx.lineTo(...P([before.vx * at + (t - at) * n[0], before.vy * at + (t - at) * n[1]]));
        ctx.stroke();
      }
      if (t > 0 && kind !== 'start') {
        const ghost = P([before.vx * t, before.vy * t]);
        disc(ctx, ghost[0], ghost[1], 9, INK.pos);
        disc(ctx, ghost[0], ghost[1], 7.2, '#2a1626');
        if (ghost[0] < w - 10) label(ctx, 'where it was going', Math.min(ghost[0], w - 62), ghost[1] + 22, INK.text, 'center');
      }
      const c = P(here);
      const m = t <= 0 ? before : t >= end.t ? end : between(path, t);
      drawCharge(ctx, c[0], c[1], 12, 1);
      if (Math.hypot(m.vx, m.vy) > 0.02) arrow(ctx, c[0], c[1], c[0] + 64 * m.vx, c[1] - 64 * m.vy, INK.force, 2.6);
      line(ctx, 14, h - 16, 14 + u, h - 16, INK.measured, 2.4);
      label(ctx, 'light goes this far in one unit of time', 22 + u, h - 16, INK.measured);
    },
    [w, h, frame, fans, lobes, kind],
  );
  const best = lobe.indexOf(1);
  const aim = Math.abs(((best * 2 + 180) % 360) - 180);
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[340px] w-full overflow-hidden sm:h-[480px]" style={{ background: INK.background }}>
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" role="img" aria-label={`Field lines of a charge ${t < 0 ? 'before' : 'after'} a sudden change of velocity.`} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="What happens to the charge" options={(Object.keys(NAMES) as Jolt[]).map((k) => ({ value: k, label: NAMES[k] }))} value={kind} onValueChange={(k) => { setKind(k); clock.current = running ? FROM : 2.6; }} />
        <LabeledSlider label="Time, with the change at zero" value={t} displayValue={fmt(t, 2)} min={FROM} max={TO} step={0.01} onValueChange={(q) => { clock.current = q; setRunning(false); redraw(); }} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Speed" value={v} displayValue={`${fmt(v, 2)} c`} min={0.05} max={0.97} step={0.01} onValueChange={setV} />
          <LabeledSlider label="How long the change takes" value={lasts} displayValue={fmt(lasts, 2)} min={0.05} max={1.5} step={0.05} onValueChange={setLasts} />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <OptionGroup aria-label="Show where the energy goes" options={[{ value: 'no', label: 'Field only' }, { value: 'yes', label: 'Where the energy goes' }]} value={lobes ? 'yes' : 'no'} onValueChange={(q) => setLobes(q === 'yes')} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`× ${fmt(g0, 2)}`} label="field beside a charge at this speed, against one at rest" />
          <DemoStat value={`× ${fmt(1 / (g0 * g0), 2)}`} label="field straight ahead of it" />
          <DemoStat value={`${aim}°`} label="from the first direction, where most energy goes" />
        </div>
        <DemoCallout>
          {t <= 0 ? (
            kind === 'start' ? <>The charge is at rest and its lines run out evenly, for ever. Nobody far off can tell what is about to happen.</> : <>In steady motion the field travels with the charge, squeezed towards the plane across its path. Every line points to where the charge is now, not to where it was. Nothing is being sent out.</>
          ) : kind === 'stop' ? (
            <>Outside the purple shell nothing has changed. The news has not arrived, and the lines still aim at the place the charge was heading for. Inside, they aim at where it stopped. Lines cannot break, so in the shell they run sideways to join up. That sideways field is the radiation.</>
          ) : kind === 'start' ? (
            <>Outside the shell the lines still point to where the charge used to rest. The shell joins the old field to the new one, and it is the only part that carries energy away.</>
          ) : kind === 'reverse' ? (
            <>Twice the change of velocity in the same time gives twice the kink of a stop at low speed, and four times the energy.</>
          ) : (
            <>The speed never changed, only the direction, and still a shell goes out. {v > 0.6 ? 'At this speed most of it is thrown forwards, like light from a headlamp.' : 'At low speed it goes out nearly evenly on two sides.'}</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.E}>electric field lines</Key>
          <Key colour={INK.power}>shell sent out while the velocity changed{lobes ? ', and energy sent each way' : ''}</Key>
          <Key colour={INK.pos} dot>the charge</Key>
          <Key colour={INK.force}>its velocity</Key>
        </Legend>
        <DemoNote>The shell is as thick as the change was long. X-ray tubes work by the first case: electrons at up to half the speed of light and more are stopped by a block of tungsten. J. J. Thomson explained radiation with this drawing of joined-up lines. The lines are a flat slice, spread evenly in the frame of the charge.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
