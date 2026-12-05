'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { TINY, panel, pct, useOnScreen, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { GOODWIN_DEFAULTS as P, conserved, equilibrium, trajectory, type GoodwinState } from '@/lib/economics/cycles-and-chaos/goodwin';
import { EMPLOYMENT, FUCHSIA, WAGES, withAlpha } from '../shared/colors';

/**
 * Closed orbits are a knife-edge. Three economies leave the same point:
 * the exact Goodwin model integrated carefully (RK4) closes its loop
 * forever; the same equations stepped crudely with Euler's method spiral
 * outward, a numerical artefact that looks like ever-wilder cycles; and a
 * Goodwin economy in which wages also respond to the wage share itself
 * spirals into its centre. The chart below tracks the "conserved" quantity H for each: flat
 * for the true model, rising for Euler, falling with damping. Any small
 * change to the model's structure breaks the closed orbits, which is why
 * economists call it structurally unstable.
 */

const YEARS = 150;
const START: GoodwinState = { u: 0.77, v: 0.9 };
const V_RANGE: [number, number] = [0.74, 1.06];
const U_RANGE: [number, number] = [0.62, 1.06];
const EXACT = '#e2e8f0';
const EULER = '#fb7185';
const DAMPED = '#34d399';

export function FragileOrbits() {
  const [eulerStep, setEulerStep] = useState(0.5);
  const [damping, setDamping] = useState(0.1);
  const [playing, setPlaying] = useState(true);
  const tRef = useRef(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);

  const exact = useMemo(() => trajectory(START, P, YEARS, 0.05), []);
  const euler = useMemo(() => {
    // big steps can throw the crude economy out of the plane entirely; stop it there
    const path = trajectory(START, P, YEARS, eulerStep, 'euler');
    const bad = path.findIndex((s) => !(s.u > 0.01 && s.v > 0.01 && s.u < 3 && s.v < 3));
    return bad < 0 ? path : path.slice(0, bad);
  }, [eulerStep]);
  const damped = useMemo(() => trajectory(START, P, YEARS, 0.05, 'rk4', damping), [damping]);
  const runs = [
    { path: exact, dt: 0.05, color: EXACT, label: 'exact (RK4)' },
    { path: euler, dt: eulerStep, color: EULER, label: `Euler, ${eulerStep.toFixed(2)}-year steps` },
    { path: damped, dt: 0.05, color: DAMPED, label: `wage-share feedback, κ = ${damping.toFixed(2)}` },
  ];
  const h0 = conserved(START, P);
  const hMin = conserved(equilibrium(P), P);

  useAnimationFrame((dt) => {
    tRef.current += dt * 12;
    if (tRef.current > YEARS) tRef.current = 0;
    redraw();
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const narrow = width < 620;
      const planeBox: Box = narrow ? { x: 8, y: 8, w: width - 16, h: height * 0.58 } : { x: 8, y: 8, w: width * 0.5, h: height - 16 };
      const hBox: Box = narrow ? { x: 8, y: height * 0.58 + 16, w: width - 16, h: height * 0.42 - 24 } : { x: width * 0.5 + 16, y: 8, w: width * 0.5 - 24, h: height - 16 };
      const t = tRef.current;
      const b = panel(ctx, planeBox, 'Same start, three economies', { padLeft: 36, padBottom: 22 });
      const sx = (v: number) => b.x + ((v - V_RANGE[0]) / (V_RANGE[1] - V_RANGE[0])) * b.w;
      const sy = (u: number) => b.y + b.h - ((u - U_RANGE[0]) / (U_RANGE[1] - U_RANGE[0])) * b.h;
      for (const v of [0.8, 0.9, 1]) drawScreenText(ctx, pct(v), sx(v), b.y + b.h + 3, { color: ECON.muted, align: 'center', font: TINY });
      for (const u of [0.7, 0.8, 0.9, 1]) drawScreenText(ctx, pct(u), b.x - 4, sy(u), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      drawScreenText(ctx, 'employment rate →', b.x + b.w, b.y + b.h + 12, { color: EMPLOYMENT, align: 'right', font: TINY });
      drawScreenText(ctx, '↑ wage share', b.x + 4, b.y + 2, { color: WAGES, font: TINY });
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.x, b.y, b.w, b.h);
      ctx.clip();
      for (const run of runs) {
        const n = Math.min(run.path.length, Math.floor(t / run.dt) + 1);
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const s = run.path[i];
          if (i) ctx.lineTo(sx(s.v), sy(s.u));
          else ctx.moveTo(sx(s.v), sy(s.u));
        }
        ctx.strokeStyle = withAlpha(run.color, run.color === EXACT ? 0.8 : 0.65);
        ctx.lineWidth = run.color === EXACT ? 2 : 1.4;
        ctx.stroke();
        const s = run.path[n - 1];
        ctx.fillStyle = run.color;
        ctx.beginPath();
        ctx.arc(sx(s.v), sy(s.u), 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      const e = equilibrium(P);
      ctx.strokeStyle = ECON.equilibrium;
      ctx.beginPath();
      ctx.moveTo(sx(e.v) - 5, sy(e.u));
      ctx.lineTo(sx(e.v) + 5, sy(e.u));
      ctx.moveTo(sx(e.v), sy(e.u) - 5);
      ctx.lineTo(sx(e.v), sy(e.u) + 5);
      ctx.stroke();
      ctx.fillStyle = FUCHSIA;
      ctx.beginPath();
      ctx.arc(sx(START.v), sy(START.u), 3, 0, Math.PI * 2);
      ctx.fill();
      // H over time
      const hb = panel(ctx, hBox, 'The conserved quantity H over time', { padLeft: 36, padBottom: 18 });
      const hHi = h0 + (h0 - hMin) * 1.6;
      const my = (h: number) => hb.y + hb.h - ((h - hMin) / (hHi - hMin)) * hb.h;
      const mx = (yr: number) => hb.x + (yr / YEARS) * hb.w;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.beginPath();
      ctx.moveTo(hb.x, my(h0));
      ctx.lineTo(hb.x + hb.w, my(h0));
      ctx.stroke();
      drawScreenText(ctx, 'start', hb.x - 4, my(h0), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      drawScreenText(ctx, 'centre', hb.x - 4, my(hMin), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      ctx.save();
      ctx.beginPath();
      ctx.rect(hb.x, hb.y, hb.w, hb.h);
      ctx.clip();
      runs.forEach((run, k) => {
        const n = Math.min(run.path.length, Math.floor(t / run.dt) + 1);
        const stride = Math.max(1, Math.floor(n / 400));
        ctx.beginPath();
        for (let i = 0; i < n; i += stride) {
          const x = mx(i * run.dt);
          const y = my(conserved(run.path[i], P));
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.strokeStyle = run.color;
        ctx.lineWidth = 1.75;
        ctx.stroke();
        drawScreenText(ctx, run.label, hb.x + 6, hb.y + 4 + k * 13, { color: run.color, font: TINY });
      });
      ctx.restore();
      drawScreenText(ctx, `year ${t.toFixed(0)} of ${YEARS}`, hb.x + hb.w, hb.y + hb.h + 3, { color: ECON.muted, align: 'right', font: TINY });
    },
    [euler, damped]
  );

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="block h-[600px] w-full min-[620px]:h-[360px]"
          role="img"
          aria-label={`Three Goodwin economies from the same start: an exact closed orbit, an Euler approximation with ${eulerStep.toFixed(2)}-year steps spiralling outward, and a version where wages respond to the wage share with strength ${damping.toFixed(2)}, spiralling inward.`}
        />
      </div>
      <DemoControls>
        <DemoCallout>
          {damping === 0
            ? 'With κ at zero the green economy is the exact model again and its line merges with the white one. Any positive value, however small, eventually brings it to rest.'
            : 'White closes its loop and its H stays perfectly flat. Rose is the same model computed carelessly: each Euler step overshoots the curve a little, so the cycles grow. Green adds a gentle pull of wages toward their centre and the cycles die away. The closed loops survive only if nothing at all is added.'}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Euler step (years)" value={eulerStep} min={0.05} max={1} step={0.05} displayValue={eulerStep.toFixed(2)} onValueChange={setEulerStep} tone="rose" />
          <LabeledSlider label="Wages respond to the wage share, κ" value={damping} min={0} max={0.4} step={0.01} displayValue={damping.toFixed(2)} onValueChange={setDamping} tone="emerald" />
        </div>
        <Playback playing={playing} onPlayingChange={setPlaying} onReset={() => (tRef.current = 0)} resetLabel="Restart" />
        <DemoNote>
          The feedback adds −κ(u − u*)·u to the change in the wage share, a pull toward its long-run level; then H falls at the rate
          κ(u − u*)²/σ. Twelve years pass each second.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
