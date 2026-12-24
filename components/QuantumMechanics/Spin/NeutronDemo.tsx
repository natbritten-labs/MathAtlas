'use client';

import React, { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { direction, fieldForTurn, pointing, sameDirectionShare, turnAboutZ } from '@/lib/quantum-mechanics/spin';
import { CanvasBox, DemoCallout, INK, Key, Legend, PlayButtons, disc, drawAxes, drawCurve, fmt, label, line, makePlot, percent, useCanvas, useSimLoop } from '../shared/kit';

/** One neutron, two paths, a magnetic field on one of them: a full turn changes the sign. */

const WAVELENGTH = 0.18;

export function NeutronDemo() {
  const [degrees, setDegrees] = useState(360);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setDegrees((d) => (d + 60 * Math.min(dt, 0.05)) % 720), running, box);
  const alpha = (degrees * Math.PI) / 180;
  const chance = sameDirectionShare(alpha);
  const [sx, sy] = direction(turnAboutZ(pointing(Math.PI / 2), alpha));

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = h * 0.5;
      const y1 = 34;
      const y2 = top - 34;
      const mid = (y1 + y2) / 2;
      const [x0, x1, x2, x3] = [14, w * 0.2, w * 0.7, w - 60];
      line(ctx, x0, mid, x1, mid, INK.muted, 2);
      for (const y of [y1, y2]) {
        line(ctx, x1, mid, x1 + 24, y, INK.muted, 2);
        line(ctx, x2 - 24, y, x2, mid, INK.muted, 2);
      }
      ctx.fillStyle = INK.potentialSoft;
      ctx.fillRect(x1 + 34, y1 - 22, x2 - x1 - 68, 44);
      label(ctx, 'magnetic field', (x1 + x2) / 2, y1 - 14, INK.potential, 'center');
      // The spin in the plane of the turn, at five points along the field.
      for (let i = 0; i <= 4; i++) {
        const [a, b] = direction(turnAboutZ(pointing(Math.PI / 2), (alpha * i) / 4));
        const x = x1 + 50 + ((x2 - x1 - 100) * i) / 4;
        line(ctx, x, y1 + 8, x + 11 * a, y1 + 8 - 11 * b, INK.prob, 2.2);
        disc(ctx, x, y1 + 8, 2.4, INK.prob);
        line(ctx, x, y2, x + 11, y2, INK.prob, 2.2);
        disc(ctx, x, y2, 2.4, INK.prob);
      }
      line(ctx, x2, mid, x3, mid, INK.prob, 1 + 7 * chance);
      label(ctx, 'counter', w - 6, mid - 16, INK.dim, 'right');
      label(ctx, percent(chance, 0), w - 6, mid + 4, INK.prob, 'right');
      ctx.save();
      ctx.translate(0, top);
      const p = makePlot(w, h - top, [0, 720], [0, 1.05], { left: 50, right: 16, top: 10, bottom: 42 });
      drawAxes(ctx, p, [0, 180, 360, 540, 720], [0, 0.5, 1], { xLabel: 'turn of the spin on the first path (degrees)', yLabel: 'share counted' });
      drawCurve(ctx, p, Array.from({ length: 145 }, (_, i): [number, number] => [i * 5, sameDirectionShare((i * 5 * Math.PI) / 180)]), INK.prob, 2.2);
      disc(ctx, p.x(degrees), p.y(chance), 6, INK.exact);
      line(ctx, p.x(716.8), p.y(0.86), p.x(716.8), p.y(1.03), INK.data, 2);
      line(ctx, p.x(713), p.y(0.94), p.x(720), p.y(0.94), INK.data, 2);
      ctx.restore();
    },
    [degrees, chance, alpha],
  );

  const near = (d: number) => Math.abs(degrees - d) < 8;
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[380px] w-full" role="img" aria-label={`A turn of ${fmt(degrees, 0)} degrees on one path sends ${percent(chance, 0)} of the neutrons to the counter`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { setRunning(false); setDegrees(0); }} />
        <LabeledSlider label="Turn of the spin" value={Math.round(degrees)} displayValue={`${fmt(degrees, 0)}°`} min={0} max={720} step={5} onValueChange={(v) => { setRunning(false); setDegrees(v); }} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(chance, 0)} label="counted" />
          <DemoStat value={fmt(Math.cos(alpha / 2), 2)} label="how far the paths are in step, cos(α/2)" />
          <DemoStat value={`${fmt(fieldForTurn(alpha, WAVELENGTH) * 1000, 1)} mT·m`} label="field times its length" />
        </div>
        <DemoCallout>
          {near(360) ? (
            <>One full turn. The arrow points exactly as it did at the start ({fmt(sx, 2)}, {fmt(sy, 2)}), yet the wave has been multiplied by −1. It cancels the wave from the other path and the counter falls silent.</>
          ) : near(720) || near(0) ? (
            <>{near(0) ? 'No turn: the two waves arrive in step.' : 'Two full turns, and the wave is itself again. The count is back to where it started.'}</>
          ) : (
            <>The arrow has turned by {fmt(degrees, 0)}°, and the phase of the wave by half as much. The two paths are {chance > 0.5 ? 'partly in step' : 'mostly out of step'}.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.prob}>spin along each path; share counted</Key>
          <Key colour={INK.potential}>magnetic field</Key>
          <Key colour={INK.data}>period measured in 1978: 716.8 ± 3.8 degrees</Key>
        </Legend>
        <DemoNote>An ideal interferometer, for neutrons of wavelength {WAVELENGTH} nm; a real one never cancels completely. Measurement: H. Rauch and colleagues, Zeitschrift für Physik B 29, 281 (1978).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
