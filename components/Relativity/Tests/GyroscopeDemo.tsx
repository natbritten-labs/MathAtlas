'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { GPB_RADIUS, GRAVITY_PROBE_B, gyroYear } from '@/lib/relativity/experiments';
import { arrow, Callout, clamp, disc, fmt, INK, Key, label, Legend, line, makePlot, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const GP = GRAVITY_PROBE_B;
/** Fly a perfect gyroscope over the poles for a year and see where it points. */
export function GyroscopeDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [km, setKm] = useState(642);
  const [space, setSpace] = useState(1);
  const [spin, setSpin] = useState(1);
  const [t, setT] = useState(0.55);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setT((v) => (v > 1.25 ? 0 : v + 0.09 * dt)), running, box);
  const y = gyroYear(GPB_RADIUS + (km - 642) * 1000, space, spin);
  const f = Math.min(1, t);
  const at = km === 642;
  const bothFit = at && Math.abs(y.geodetic - GP.geodetic.observed) < 2 * GP.geodetic.error && Math.abs(y.dragging - GP.dragging.observed) < 2 * GP.dragging.error;

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The orbit over the poles, turning exaggerated 20,000 times">
            <Stage
              label="A gyroscope in polar orbit, slowly turning away from its guide star"
              height={(w) => clamp(w * 0.85, 290, 380)}
              draw={(ctx, w, h) => {
                const R = Math.min(w, h) * 0.2;
                const [cx, cy] = [w * 0.42, h / 2];
                const orbit = R * (1.35 + (km - 642) / 9000);
                for (let k = 0; k < 7; k++) line(ctx, 0, (h * (k + 0.5)) / 7, w, (h * (k + 0.5)) / 7, 'rgba(248,250,252,0.05)');
                label(ctx, '★ guide star', w - 8, 14, INK.event, 'right', SMALL);
                arrow(ctx, w - 92, 30, w - 10, 30, INK.event, 1.6);
                const e = ctx.createRadialGradient(cx - R / 3, cy - R / 3, 2, cx, cy, R);
                e.addColorStop(0, '#7dd3fc');
                e.addColorStop(1, '#0c4a6e');
                ctx.fillStyle = e;
                ctx.beginPath();
                ctx.arc(cx, cy, R, 0, 2 * Math.PI);
                ctx.fill();
                line(ctx, cx, cy - R * 1.2, cx, cy + R * 1.2, INK.home, 1.5, [3, 3]);
                // Meridians sweep past as the Earth turns.
                for (let k = 0; k < 6; k++) {
                  const a = ((k / 6 + 0.9 * t * spin) % 1) * Math.PI;
                  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
                  ctx.beginPath();
                  ctx.ellipse(cx, cy, Math.abs(Math.cos(a)) * R, R, 0, 0, 2 * Math.PI);
                  ctx.stroke();
                }
                ctx.strokeStyle = INK.moverSoft;
                ctx.beginPath();
                ctx.arc(cx, cy, orbit, 0, 2 * Math.PI);
                ctx.stroke();
                const a = -Math.PI / 2 + 2 * Math.PI * 6 * t;
                const [x, y0] = [cx + orbit * Math.cos(a), cy + orbit * Math.sin(a)];
                const turn = (y.geodetic * f * 20000 * Math.PI) / (180 * 3600 * 1000);
                line(ctx, x, y0, x + 62, y0, INK.event, 1.4, [3, 3]);
                arrow(ctx, x - 24 * Math.cos(turn), y0 - 24 * Math.sin(turn), x + 58 * Math.cos(turn), y0 + 58 * Math.sin(turn), INK.mover, 3, 10);
                disc(ctx, x, y0, 8, INK.mover);
              }}
            />
          </Panel>
          <Panel title="Where the axis points, against the guide star" tone={INK.mover}>
            <Stage
              label="Drift of the axis in the plane of the orbit and across it"
              height={(w) => clamp(w * 0.85, 290, 380)}
              draw={(ctx, w, h) => {
                const p = makePlot(w, h, [0, 100], [0, 9000], { left: 48, right: 14, top: 40, bottom: 40 });
                label(ctx, 'turned in the plane of the orbit,', 8, 11, INK.dim, 'left', SMALL);
                label(ctx, 'thousandths of an arcsecond', 8, 25, INK.dim, 'left', SMALL);
                for (const v of [0, 2000, 4000, 6000, 8000]) {
                  line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), v ? INK.grid : INK.axis);
                  label(ctx, String(v), p.left - 6, p.y(v), INK.dim, 'right', SMALL);
                }
                for (const v of [0, 25, 50, 75, 100]) {
                  line(ctx, p.x(v), p.top, p.x(v), p.top + p.height, v ? INK.grid : INK.axis);
                  label(ctx, String(v), p.x(v), p.top + p.height + 12, INK.dim, 'center', SMALL);
                }
                label(ctx, 'turned the way the Earth spins', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
                const [X, Y] = [p.x(GP.dragging.observed), p.y(GP.geodetic.observed)];
                const half = p.x(GP.dragging.error) - p.x(0);
                line(ctx, X - half, Y, X + half, Y, INK.data, 3);
                line(ctx, X, Y - 5, X, Y + 5, INK.data, 3);
                label(ctx, 'measured', X, Y - 16, INK.data, 'center', SMALL);
                const tip: [number, number] = [p.x(Math.min(100, y.dragging * f)), p.y(Math.min(9000, y.geodetic * f))];
                polyline(ctx, [[p.x(0), p.y(0)], tip], INK.mover, 2.6);
                disc(ctx, ...tip, 6, INK.mover);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.mover}>your gyroscope over one year</Key>
          <Key colour={INK.data}>Gravity Probe B, with its error</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Height of the orbit" value={km} min={300} max={6000} step={1} displayValue={`${km} km`} onValueChange={setKm} />
          <LabeledSlider label="Curved space, Einstein’s at 1" value={space} min={0} max={1.3} step={0.01} displayValue={fmt(space, 2)} onValueChange={setSpace} />
          <LabeledSlider label="Spin of the Earth" value={spin} min={0} max={2.5} step={0.05} displayValue={`${fmt(spin, 2)}×`} onValueChange={setSpin} />
        </div>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => { setKm(642); setSpace(1); setSpin(1); }}>The real mission</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(y.geodetic / 1000, 2)}″`} label="a year, from curved spacetime" />
          <DemoStat value={`${fmt(y.dragging / 1000, 3)}″`} label="a year, from the Earth’s spin" />
        </div>
        <Callout>
          {bothFit ? (
            <>Both turns agree with the mission. The larger one says that spacetime round the Earth is curved. The smaller, {fmt(y.dragging, 0)} thousandths of an arcsecond, says that the turning Earth drags spacetime round with it.</>
          ) : space < 0.9 ? (
            <>Too little. {space < 0.05 ? 'Curved time alone gives a third of the turning.' : 'Two thirds of the turning comes from curved space.'} An arrow carried round and round comes back turned, as on any curved surface.</>
          ) : spin < 0.05 ? (
            <>The Earth has stopped, and the small sideways drift is gone. Only the turning in the plane of the orbit is left.</>
          ) : !at ? (
            <>{km > 642 ? 'Higher up' : 'Lower down'}, spacetime is {km > 642 ? 'less' : 'more'} curved, and the orbits are {km > 642 ? 'fewer' : 'more'}. The mission flew at 642 km.</>
          ) : (
            <>This does not agree with what Gravity Probe B measured. Change one thing back at a time and see which measurement it affects.</>
          )}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Measured: C. W. F. Everitt and colleagues, Physical Review Letters 106, 221101 (2011): {fmt(GP.geodetic.observed, 1)} ± {GP.geodetic.error} and {GP.dragging.observed} ± {GP.dragging.error} thousandths of an arcsecond a year.</p>
      </DemoControls>
    </DemoFrame>
  );
}
