'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ELEMENTS, ionRadius, ionSpeed, massAt, throughSlit, type Element } from '@/lib/electromagnetism/spectrometer';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, above, clamp, disc, drawAxes, drawCurve, fmt, label, line, panel, percent, tick, ticks, useCanvas, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** Atoms of one element sorted by weight: a magnet bends the heavier ones less. */

/** Width of the spot each beam makes, and of the slit, in metres. */
const BLUR = 0.0011;
const SLIT = 0.003;
const HUES = ['#38bdf8', '#fb7185', '#a3e635', '#fbbf24', '#c084fc', '#2dd4bf'];
const NAMES: Record<Element, string> = { lithium: 'Li', neon: 'Ne', magnesium: 'Mg', chlorine: 'Cl', krypton: 'Kr' };

export function LorentzForceDemo() {
  const [element, setElement] = useState<Element>('neon');
  const [volts, setVolts] = useState(2000);
  const [B, setB] = useState(0.2);
  const [slit, setSlit] = useState(0.27);
  const [sweeping, setSweeping] = useState(false);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [now, redraw] = useRedraw();
  const clock = useRef(0);
  const isotopes = ELEMENTS[element];
  const stacked = w < 640;
  const pic = stacked ? { w, h: h * 0.56 } : { w: w * 0.54, h };
  // Entry on the left of the base line; 44 cm of it are in view.
  const base = pic.h - 46;
  const s = Math.min((pic.w - 44) / 0.42, (base - 18) / 0.215);
  const x0 = Math.max(24, (pic.w - 0.42 * s) / 2);
  const X = (d: number) => x0 + d * s;

  const [m0, m1] = [isotopes[0].m, isotopes[isotopes.length - 1].m];
  const lo = m0 - Math.max(1.2, 0.06 * m0);
  const hi = m1 + Math.max(1.2, 0.06 * m1);
  /** The field that brings mass m to the slit. */
  const fieldFor = (m: number) => (2 * ionRadius(m, volts, 1)) / slit;
  const spectrum = useMemo(
    () =>
      Array.from({ length: 420 }, (_, i) => {
        const m = lo + (i / 419) * (hi - lo);
        return [m, 100 * throughSlit(element, volts, (2 * ionRadius(m, volts, 1)) / slit, slit, SLIT, BLUR)] as [number, number];
      }),
    [element, volts, slit, lo, hi],
  );
  const aimed = massAt(slit, volts, B);
  const caught = throughSlit(element, volts, B, slit, SLIT, BLUR);

  useSimLoop(
    (dt) => {
      clock.current += dt;
      if (sweeping) {
        const next = B + dt * (fieldFor(hi) - fieldFor(lo)) * 0.16;
        if (next > fieldFor(hi)) setSweeping(false);
        else setB(next);
      }
      redraw();
    },
    running,
    box,
  );

  const chart = panel(w, h, stacked ? { x: 0, y: h * 0.56, w, h: h * 0.44 } : { x: pic.w, y: 0, w: w - pic.w, h }, [lo, hi], [0, 104], { left: 46, right: 16, top: 34, bottom: 42 });
  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      ctx.fillStyle = 'rgba(45, 212, 191, 0.09)';
      ctx.fillRect(0, 0, pic.w, base);
      // The field points out of the page: dots.
      const step = clamp(34 - 26 * Math.sqrt(B), 13, 34);
      for (let y = base - step / 2; y > 4; y -= step) for (let x = step / 2; x < pic.w; x += step) disc(ctx, x, y, 1.4, 'rgba(45, 212, 191, 0.55)');
      line(ctx, 0, base, pic.w, base, INK.metal, 2);
      isotopes.forEach((iso, i) => {
        const r = ionRadius(iso.m, volts, B) * s;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, pic.w, base);
        ctx.clip();
        ctx.strokeStyle = HUES[i];
        ctx.globalAlpha = 0.35 + 0.6 * Math.sqrt(iso.p / 100);
        ctx.lineWidth = 1 + 4 * Math.sqrt(iso.p / 100);
        ctx.beginPath();
        ctx.arc(X(0) + r, base, r, Math.PI, 2 * Math.PI);
        ctx.stroke();
        ctx.globalAlpha = 1;
        const n = Math.max(1, Math.round(9 * Math.sqrt(iso.p / 100)));
        // Heavier ions take longer round the half circle: the time grows with the mass.
        const rate = (0.32 * 20 * (B / 0.2)) / iso.m;
        for (let k = 0; k < n; k++) {
          const a = Math.PI * ((clock.current * rate + k / n) % 1);
          disc(ctx, X(0) + r - r * Math.cos(a), base - r * Math.sin(a), 3, '#ffffff');
        }
        ctx.restore();
        const land = X(0) + 2 * r;
        if (land < pic.w - 6) {
          ctx.fillStyle = HUES[i];
          ctx.fillRect(land - 2.5, base + 2, 5, 4 + 16 * Math.sqrt(iso.p / 100));
        }
      });
      // Source, and the slit with its cup.
      line(ctx, X(0), base + 38, X(0), base, INK.force, 2, [3, 3]);
      ctx.fillStyle = INK.metal;
      ctx.fillRect(X(0) - 9, base + 26, 18, 16);
      const sx = X(slit);
      ctx.strokeStyle = INK.measured;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx - 9, base + 4);
      ctx.lineTo(sx - 9, base + 24);
      ctx.lineTo(sx + 9, base + 24);
      ctx.lineTo(sx + 9, base + 4);
      ctx.stroke();
      label(ctx, 'ions in', X(0) + 14, base + 34, INK.dim);

      drawAxes(ctx, chart, ticks(lo, hi, 5), [0, 25, 50, 75, 100], { xLabel: 'mass the slit is tuned to (u)', fmtX: tick, fmtY: tick });
      above(ctx, chart, 'share of all the ions that go through the slit (%)');
      drawCurve(ctx, chart, spectrum, INK.power, 2.4);
      isotopes.forEach((iso, i) => {
        const top = 100 * throughSlit(element, volts, fieldFor(iso.m), slit, SLIT, BLUR);
        const y = clamp(chart.y(top) - 11, chart.top + 8, chart.top + chart.height - 8);
        const crowded = isotopes.some((o) => o !== iso && Math.abs(chart.x(o.m) - chart.x(iso.m)) < 30 && o.p > iso.p);
        if (!crowded) label(ctx, `${Math.round(iso.m)}`, chart.x(iso.m), y, HUES[i], 'center', 'bold 12px ui-sans-serif, system-ui');
      });
      if (aimed >= lo && aimed <= hi) {
        line(ctx, chart.x(aimed), chart.top, chart.x(aimed), chart.top + chart.height, INK.measured, 1.6, [5, 4]);
        disc(ctx, chart.x(aimed), chart.y(100 * caught), 5, INK.measured);
      }
    },
    [now, element, volts, B, slit, spectrum, w, h],
  );

  const on = isotopes.findIndex((iso) => Math.abs(2 * ionRadius(iso.m, volts, B) - slit) < SLIT * 0.8);
  const lost = 2 * ionRadius(isotopes[0].m, volts, B) * s > pic.w - x0;
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[600px] w-full overflow-hidden sm:h-[420px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`Ions of ${element} bent into half circles by a field of ${fmt(B, 3)} teslas. The slit catches ${percent(caught)}.`} />
        {w > 0 && <Grips grips={[{ x: X(slit), y: base + 14, name: 'Slit', value: `${fmt(slit * 100, 1)} centimetres from the source`, ring: false }]} step={2} onMove={(_, x) => setSlit(clamp((x - x0) / s, 0.08, 0.41))} />}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Element"
          options={(Object.keys(ELEMENTS) as Element[]).map((e) => ({ value: e, label: e[0].toUpperCase() + e.slice(1) }))}
          value={element}
          onValueChange={(e) => {
            setElement(e);
            setSweeping(false);
            const main = ELEMENTS[e].reduce((a, b) => (b.p > a.p ? b : a));
            setB((2 * ionRadius(main.m, volts, 1)) / 0.25);
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Magnetic field" value={B} displayValue={`${fmt(B, 3)} T`} min={0.05} max={0.8} step={0.0005} onValueChange={(v) => { setSweeping(false); setB(v); }} />
          <LabeledSlider label="Accelerating voltage" value={volts} displayValue={`${volts} V`} min={500} max={5000} step={50} onValueChange={(v) => { setSweeping(false); setVolts(v); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={sweeping} onClick={() => { setB(fieldFor(lo)); setSweeping(true); setRunning(true); }}>{sweeping ? 'Sweeping…' : 'Sweep the magnet'}</ActionButton>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(aimed, 2)} u`} label="mass that lands on the slit" />
          <DemoStat value={percent(caught)} label="of the ions go through" />
          <DemoStat value={`${fmt(ionSpeed(isotopes[0].m, volts) / 1000, 0)} km/s`} label={`speed of the lightest, ${NAMES[element]}-${Math.round(isotopes[0].m)}`} />
          <DemoStat value={`${fmt(200 * ionRadius(isotopes[0].m, volts, B), 1)} cm`} label="across its half circle" />
        </div>
        <DemoCallout>
          {lost ? (
            <>This field is too weak for ions so fast. Their circles are wider than the instrument. Strengthen the magnet or lower the voltage.</>
          ) : on >= 0 ? (
            <>
              {NAMES[element]}-{Math.round(isotopes[on].m)} is landing on the slit. It makes up {isotopes[on].p}% of {element} on Earth.
            </>
          ) : (
            <>Nothing much is going through at present. Slide the magnet, or sweep it, and each kind of {element} atom crosses the slit in its turn.</>
          )}
        </DemoCallout>
        <Legend>
          {isotopes.map((iso, i) => (
            <Key key={iso.m} colour={HUES[i]}>
              {NAMES[element]}-{Math.round(iso.m)}, {iso.p}%
            </Key>
          ))}
          <Key colour={INK.B} dot>magnetic field, out of the page</Key>
          <Key colour={INK.measured}>slit</Key>
        </Legend>
        <DemoNote>
          Each ion has lost one electron. Circles are to scale and speeds are slowed enormously, in the right proportion to one another. The slit is {fmt(SLIT * 1000, 0)} mm wide. Masses and abundances: NIST, Atomic Weights and Isotopic Compositions with Relative Atomic Masses.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
