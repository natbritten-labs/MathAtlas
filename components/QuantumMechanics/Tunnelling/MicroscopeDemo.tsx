'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { current, currentRatio, heightFor, rowSurface } from '@/lib/quantum-mechanics/microscope';
import { CanvasBox, DemoCallout, INK, Key, Legend, PlayButtons, clamp, disc, drawAxes, drawCurve, fmt, line, makePlot, tick, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/** A tunnelling microscope's tip scanned along a row of atoms. */

const SPACING = 0.4;
const COUNT = 13;
const HALF = 2;
type Mode = 'current' | 'height';

export function MicroscopeDemo() {
  const [flaws, setFlaws] = useState(true);
  const [mode, setMode] = useState<Mode>('current');
  const [z, setZ] = useState(0.7);
  const [phi, setPhi] = useState(4.5);
  const [running, setRunning] = useState(true);
  const x = useRef(-0.7);
  const [tickNow, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const { surface, clean, path, trace, target } = useMemo(() => {
    const s = rowSurface(SPACING, COUNT, flaws ? 4 : null, flaws ? 8 : null, phi);
    const c = rowSurface(SPACING, COUNT, null, null, phi);
    // The current a clean stretch of the row gives at the chosen height, averaged over one spacing.
    const ref = Array.from({ length: 20 }, (_, i) => current(c, (i / 20) * SPACING, z)).reduce((a, b) => a + b, 0) / 20;
    const xs = Array.from({ length: 321 }, (_, i) => -HALF + (i / 320) * 2 * HALF);
    return {
      surface: s,
      clean: c,
      target: ref,
      path: xs.map((v) => [v, mode === 'height' ? z : heightFor(s, v, ref)] as [number, number]),
      trace: xs.map((v) => [v, current(s, v, z) / ref] as [number, number]),
    };
  }, [phi, z, mode, flaws]);

  useSimLoop(
    (dt) => {
      x.current += dt * 0.45;
      if (x.current > HALF) x.current = -HALF;
      redraw();
    },
    running,
    box,
  );

  const here = mode === 'height' ? z : heightFor(surface, x.current, target);
  const now = current(surface, x.current, here) / target;
  const heights = path.map((p) => p[1]);
  const ripple = heightFor(clean, 0, target) - heightFor(clean, SPACING / 2, target);
  const strongest = Math.max(...trace.map((p) => p[1]));

  const ref = useCanvas(
    (ctx, width, height) => {
      const top = height * 0.56;
      const scale = (width - 20) / (2 * HALF);
      const X = (v: number) => 10 + (v + HALF) * scale;
      const base = top - 14;
      const vs = Math.min(scale, (top - 50) / 1.6);
      const Y = (v: number) => base - v * vs;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, top);
      ctx.clip();
      for (const a of surface.atoms) {
        disc(ctx, X(a.x), Y(a.z), SPACING * 0.48 * vs, a.z > 0 ? INK.data : INK.wall);
      }
      // The path of the tip so far in this mode.
      ctx.beginPath();
      path.forEach(([a, b], i) => (i ? ctx.lineTo(X(a), Y(b)) : ctx.moveTo(X(a), Y(b))));
      ctx.strokeStyle = INK.energySoft;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const tx = X(x.current);
      const ty = Y(here);
      ctx.fillStyle = INK.potential;
      ctx.beginPath();
      ctx.moveTo(tx - 6, ty - 8);
      ctx.lineTo(tx - 26, -10);
      ctx.lineTo(tx + 26, -10);
      ctx.lineTo(tx + 6, ty - 8);
      ctx.closePath();
      ctx.globalAlpha = 0.55;
      ctx.fill();
      ctx.globalAlpha = 1;
      disc(ctx, tx, ty, Math.max(4, SPACING * 0.3 * vs), INK.potential);
      line(ctx, tx, ty, tx, Y(0), INK.prob, clamp(1 + 2 * now, 1, 8), [3, 3]);
      ctx.restore();
      ctx.save();
      ctx.translate(0, top);
      const lo = Math.min(...heights);
      const hi = Math.max(...heights);
      const p = mode === 'height' ? makePlot(width, height - top, [-HALF, HALF], [0, strongest * 1.12], { left: 62, right: 14, top: 10, bottom: 42 }) : makePlot(width, height - top, [-HALF, HALF], [lo - 0.15 * (hi - lo), hi + 0.15 * (hi - lo)], { left: 62, right: 14, top: 10, bottom: 42 });
            drawAxes(ctx, p, [-1, 0, 1], mode === 'height' ? [0, 1] : [lo, (lo + hi) / 2, hi], { xLabel: 'position of the tip (nm)', yLabel: mode === 'height' ? 'current' : 'height (nm)', fmtX: tick, fmtY: (v) => (mode === 'height' ? String(v) : fmt(v, hi - lo < 0.05 ? 4 : 2)) });
      drawCurve(ctx, p, mode === 'height' ? trace : path, INK.prob, 2.2);
      disc(ctx, p.x(x.current), p.y(mode === 'height' ? now : here), 5, INK.prob);
      ctx.restore();
    },
    [tickNow, surface, path, trace, mode],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[420px] w-full" role="img" aria-label={`A tip ${fmt(here, 2)} nanometres above a row of atoms, with ${fmt(now, 2)} times the usual current`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="How to scan"
          options={[
            { value: 'current', label: 'Hold the current, follow the height' },
            { value: 'height', label: 'Hold the height, read the current' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ToggleButton pressed={!flaws} onPressedChange={(v) => setFlaws(!v)} aria-label="Scan a clean row with no flaws">
            Clean row
          </ToggleButton>
        </PlayButtons>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Position of the tip" value={x.current} displayValue={`${fmt(x.current, 2)} nm`} min={-HALF} max={HALF} step={0.01} onValueChange={(v) => { x.current = v; setRunning(false); redraw(); }} />
          <LabeledSlider label="Working height" value={z} displayValue={`${fmt(z, 2)} nm`} min={0.5} max={1.2} step={0.01} onValueChange={setZ} />
          <LabeledSlider label="Work function" value={phi} displayValue={`${fmt(phi, 1)} eV`} min={2} max={6} step={0.1} onValueChange={setPhi} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`÷ ${fmt(1 / currentRatio(0.1, phi), 1)}`} label="current when the tip backs off by 0.1 nm" />
          <DemoStat value={`${fmt(now, 2)} ×`} label="current now, against a clean stretch" />
          <DemoStat value={ripple * 1000 < 0.05 ? 'under 0.05 pm' : `${fmt(ripple * 1000, 1)} pm`} label="rise and fall over a clean row" />
        </div>
        <DemoCallout>
          {!flaws ? (
            <>A clean row, with nothing to see but the atoms themselves. Over them the tip rides {fmt(ripple * 1000, 1)} thousandths of a nanometre higher than between them. Lower the working height and the ripple grows.</>
          ) : mode === 'height' && strongest > 6 ? (
            <>At a fixed height the raised atom multiplies the current by {fmt(strongest, 0)}. In a real microscope the tip might crash into it, which is why the other way of scanning is more common.</>
          ) : z > 0.95 ? (
            <>This far up, the ripples of the neighbouring atoms have almost merged. Only the missing atom and the extra one still show. Come closer for detail.</>
          ) : mode === 'current' ? (
            <>The tip rises and falls to keep the same current, and its path draws the surface: a dip where an atom is missing, and a hill where one sits on top. Choose the clean row to see the much smaller ripple of the atoms themselves.</>
          ) : (
            <>With the height fixed, the current does the drawing. It changes so steeply with distance that the last atom of the tip carries nearly all of it.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wall} dot>atoms of the surface</Key>
          <Key colour={INK.data} dot>an extra atom on top</Key>
          <Key colour={INK.potential} dot>end of the tip</Key>
          <Key colour={INK.prob}>what the microscope records</Key>
        </Legend>
        <DemoNote>
          A model: the density of each atom fades as e<sup>−2κr</sup>, and the current follows the density at the middle of the tip’s last atom, as in the theory of J. Tersoff and D. R. Hamann (1983). Atoms are {SPACING} nm apart, one is missing and one
          sits on top. The vertical and horizontal scales of the first picture may differ on a wide screen.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
