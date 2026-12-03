'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { coexistence, gasFraction, vdwLatentHeat, vdwPressure } from '@/lib/thermo/van-der-waals';
import { INK, disc, drawAxes, drawCurve, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line, useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { PHASE, heading } from './shared';
import { P_TICKS, T_MAX, T_MIN, V_MAX, V_TICKS, drawCylinder, drawDome, isotherm, pvPlot } from './vdwPicture';

/** Squeeze a fluid in a cylinder: along the flat part it turns from gas to liquid at one pressure. Or seal it and heat. */

const V_LOW = 0.5;

export function CylinderPanel() {
  const [t, setT] = useState(0.88);
  const [v, setV] = useState(2.2);
  const [playing, setPlaying] = useState<'squeeze' | 'heat' | null>('squeeze');
  const [way, setWay] = useState(-1);
  const [visible, watch] = useVisible();
  const c = useMemo(() => coexistence(t), [t]);
  const inside = c !== null && v > c.liquid && v < c.gas;
  const x = c ? gasFraction(v, c) : 1;
  const pressure = inside ? c.p : vdwPressure(v, t);
  const curve = useMemo(() => isotherm(t), [t]);
  const L = useMemo(() => vdwLatentHeat(t), [t]);

  useAnimationLoop((dt) => {
    if (playing === 'squeeze') {
      const next = v + way * dt * (0.25 + 0.25 * v);
      if (next <= V_LOW) setWay(1);
      if (next >= 4.8) setWay(-1);
      setV(clamp(next, V_LOW, 4.8));
    } else {
      const next = t + dt * 0.035;
      setT(Math.min(T_MAX, next));
      if (next >= T_MAX) setPlaying(null);
    }
  }, playing !== null && visible);

  const pvRef = useCanvas(
    (ctx, w, h) => {
      const plot = pvPlot(w, h);
      drawAxes(ctx, plot, V_TICKS, P_TICKS, { xLabel: 'volume ÷ critical volume', yLabel: 'pressure ÷ critical', fmtY: (n) => fixed(n, 1) });
      heading(ctx, plot, 'drag the point along');
      drawDome(ctx, plot, false);
      if (c) {
        drawCurve(ctx, plot, curve.filter(([a]) => a <= c.liquid).concat([[c.liquid, c.p]]), INK.pressure, 2.5);
        drawCurve(ctx, plot, [[c.liquid, c.p], ...curve.filter(([a]) => a >= c.gas)], INK.pressure, 2.5);
        drawCurve(ctx, plot, curve.filter(([a]) => a > c.liquid && a < c.gas), INK.muted, 1.25, [3, 3]);
        if (inside) {
          line(ctx, plot.x(c.liquid), plot.y(c.p) + 12, plot.x(v), plot.y(c.p) + 12, PHASE.gas, 3);
          line(ctx, plot.x(v), plot.y(c.p) + 12, plot.x(Math.min(c.gas, V_MAX)), plot.y(c.p) + 12, PHASE.liquid, 3);
        }
      } else drawCurve(ctx, plot, curve, INK.pressure, 2.5);
      disc(ctx, plot.x(v), plot.y(clamp(pressure, -0.2, 1.8)), 7, INK.measured);
    },
    [c, v, curve, pressure, inside],
  );
  const drag = useDrag((px) => {
    const el = pvRef.current;
    if (!el) return;
    setPlaying(null);
    setV(clamp(pvPlot(el.clientWidth, el.clientHeight).xInv(px), V_LOW, 4.8));
  });
  const cylinderRef = useCanvas(
    (ctx, w, h) => {
      const wide = Math.min(130, w * 0.4);
      const left = Math.max(16, w / 2 - wide - 10);
      drawCylinder(ctx, left, 34, wide, h - 50, v, x, c);
      const tx = left + wide + 18;
      label(ctx, c ? (inside ? 'liquid and gas' : x === 0 ? 'all liquid' : 'all gas') : 'one fluid', tx, h * 0.3, INK.text);
      if (c) {
        label(ctx, `${fixed(100 * (1 - x), 0)}% of it liquid`, tx, h * 0.3 + 22, PHASE.liquid);
        label(ctx, `${fixed(100 * x, 0)}% of it gas`, tx, h * 0.3 + 44, PHASE.gas);
      } else label(ctx, 'neither liquid nor gas', tx, h * 0.3 + 22, INK.dim);
    },
    [c, v, x, inside],
  );

  const sealed = playing === 'heat';
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={cylinderRef} className="h-[300px] w-full" role="img" aria-label={c ? `A cylinder of volume ${fixed(v, 2)} in which ${fixed(100 * x, 0)} per cent is gas.` : `A cylinder of volume ${fixed(v, 2)} holding one fluid.`} />
        <canvas ref={pvRef} className="h-[300px] w-full cursor-ew-resize touch-none" role="img" aria-label="The isotherm with the level stretch where liquid and gas live together." {...drag} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary={playing === null} onClick={() => setPlaying(playing === 'squeeze' ? null : 'squeeze')}>
            {playing === 'squeeze' ? 'Pause' : 'Squeeze and let go'}
          </ActionButton>
          {[
            { at: 0.75, name: 'Seal it fairly full and heat' },
            { at: 1, name: 'Seal it at the critical volume and heat' },
            { at: 2, name: 'Seal it fairly empty and heat' },
          ].map(({ at, name }) => (
            <ActionButton
              key={at}
              onClick={() => {
                setV(at);
                setT(0.86);
                setPlaying('heat');
              }}
            >
              {name}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Volume ÷ critical volume (or drag the point)"
            value={v}
            displayValue={fixed(v, 2)}
            min={V_LOW}
            max={4.8}
            step={0.01}
            onValueChange={(n) => {
              setPlaying(null);
              setV(n);
            }}
            tone="amber"
          />
          <LabeledSlider
            label="Temperature ÷ critical temperature"
            value={t}
            displayValue={fixed(t, 3)}
            min={T_MIN}
            max={T_MAX}
            step={0.005}
            onValueChange={(n) => {
              if (sealed) setPlaying(null);
              setT(n);
            }}
            tone="rose"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(pressure, 3)} label="pressure ÷ critical" tone="purple" />
          <DemoStat value={c ? `${fixed(1 / c.liquid, 2)} and ${fixed(1 / c.gas, 2)}` : fixed(1 / v, 2)} label={c ? 'densities of liquid and gas ÷ critical' : 'density ÷ critical: one value only'} tone="cyan" />
          <DemoStat value={inside && c ? `${fixed(v - c.liquid, 2)} : ${fixed(c.gas - v, 2)}` : '—'} label={inside ? 'gas to liquid: the two arms of the lever' : 'no lever here: one phase only'} />
          <DemoStat value={fixed((3 / 8 / t) * L, 2)} label="latent heat ÷ RT" tone="orange" />
        </div>
        <DemoCallout>
          {t >= 1
            ? 'Above the critical temperature there is nothing to see: no surface, no drops, and a pressure that rises smoothly all the way.'
            : sealed
              ? 'The tube is sealed, so the volume stays put while the dome closes in. Fairly full, the surface climbs until there is only liquid; fairly empty, it sinks and dries out. At the critical volume it does neither: the two phases grow alike, and the surface fades away where it stands.'
              : inside
                ? 'You are squeezing and the pressure does not rise. Every bit of volume lost is gas turning to liquid; the pressure is fixed by the temperature alone until the last of the gas has gone.'
                : x === 0
                  ? 'All liquid now, and a liquid hardly gives: the curve goes up like a wall.'
                  : 'All gas, and it gives like a gas. Squeeze until the first drop appears.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.pressure}>pressure in the cylinder</Key>
          <Key colour={INK.exact} dashed>
            edge of the two-phase region
          </Key>
          <Key colour={INK.muted} dashed>
            van der Waals’s loop, not followed
          </Key>
          <Key colour={PHASE.liquid}>liquid</Key>
          <Key colour={PHASE.gas}>gas</Key>
        </Legend>
        <DemoNote>
          A drawing driven by van der Waals’s equation with Maxwell’s level line, not a simulation of particles; dots are shared out by the lever rule. It assumes that drops and bubbles form as soon as they may (the
          last demo drops that) and that gravity collects the liquid at the bottom without otherwise mattering. Real tubes near the critical point turn milky, and van der Waals’s dome is too pointed: its
          top closes as the square root of T<sub>c</sub> − T, and that of a real fluid as a power near 0.326. The module’s lesson on critical points takes that up.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
