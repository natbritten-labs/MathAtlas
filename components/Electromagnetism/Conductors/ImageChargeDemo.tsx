'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { contour, fieldLines, potential, type Bounds, type Charge } from '@/lib/electromagnetism/charges';
import { ballDensity, ballForce, ballImages, planeDensity, planeForce } from '@/lib/electromagnetism/images';
import { DemoCallout, Grips, INK, Key, Legend, arrow, clamp, disc, drawCharge, drawFieldLine, fmt, label, paintGrid, sci, signed, useCanvas, useOverlay, written } from '../shared/kit';

/** A charge near metal feels a pull, as if a second charge stood behind the surface. */

const nC = 1e-9;
/** The picture is 24 cm high. */
const TALL = 0.24;
const FLOOR = -0.05;
const R = 0.045;
type Metal = 'plane' | 'earthed' | 'alone';

export function ImageChargeDemo() {
  const [metal, setMetal] = useState<Metal>('plane');
  const [behind, setBehind] = useState(false);
  const [q, setQ] = useState(2);
  const [at, setAt] = useState<[number, number]>([-0.03, -0.005]);
  const [box, w, h] = useOverlay();
  const s = h > 0 ? h / TALL : 1;
  const half = w / 2 / s;
  const [cx, cy] = [w / 2, h / 2];
  const X = (x: number) => cx + x * s;
  const Y = (y: number) => cy - y * s;
  const charge = q * nC;
  const plane = metal === 'plane';
  const d = plane ? at[1] - FLOOR : Math.hypot(...at);
  const images = useMemo<Charge[]>(() => (plane ? [{ x: at[0], y: 2 * FLOOR - at[1], q: -charge }] : ballImages(charge, at[0], at[1], R, metal === 'earthed')), [plane, at, charge, metal]);
  const all = useMemo(() => [{ x: at[0], y: at[1], q: charge }, ...images], [at, charge, images]);
  const inside = (x: number, y: number) => (plane ? y < FLOOR : Math.hypot(x, y) < R);
  const surface = plane ? 0 : potential(all, at[0] === 0 && at[1] > 0 ? R : 0, at[0] === 0 && at[1] > 0 ? 0 : R, 0);

  const drawn = useMemo(() => {
    if (!w || !q) return null;
    const b: Bounds = { x0: -half, x1: half, y0: -TALL / 2, y1: TALL / 2 };
    const nx = 130;
    const ny = Math.max(20, Math.round((nx * h) / w));
    const V = new Float64Array(nx * ny);
    for (let k = 0; k < V.length; k++) V[k] = potential(all, -half + ((k % nx) / (nx - 1)) * 2 * half, TALL / 2 - (Math.floor(k / nx) / (ny - 1)) * TALL);
    return { nx, ny, V, lines: fieldLines(all, b, { unit: nC, perUnit: 9 }) };
  }, [all, w, h, half, q]);

  const force = q === 0 ? 0 : plane ? planeForce(charge, d) : ballForce(charge, d, R, metal === 'earthed');
  const ref = useCanvas(
    (ctx, cw, ch) => {
      if (!w) return;
      if (drawn) {
        paintGrid(ctx, drawn.nx, drawn.ny, { x: 0, y: 0, w: cw, h: ch }, (k, c) => signed(drawn.V[k] / (Math.abs(drawn.V[k]) + 500), c, 0.55));
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let l = -12; l <= 12; l++)
          for (const [a, b, c, e] of l ? contour(drawn.V, drawn.nx, drawn.ny, l * 80) : []) {
            ctx.moveTo((a / (drawn.nx - 1)) * cw, (b / (drawn.ny - 1)) * ch);
            ctx.lineTo((c / (drawn.nx - 1)) * cw, (e / (drawn.ny - 1)) * ch);
          }
        ctx.stroke();
        for (const l of drawn.lines) {
          // Cut each line where it meets the metal; the rest belongs to the imagined charges.
          let run: [number, number][] = [];
          let real = !inside(...l.points[0]);
          const flush = () => {
            if (run.length > 1 && (real || behind)) drawFieldLine(ctx, run, real ? INK.E : 'rgba(251, 191, 36, 0.32)', real ? 1.5 : 1);
            run = [];
          };
          for (const p of l.points) {
            if (!inside(...p) !== real) {
              run.push([X(p[0]), Y(p[1])]);
              flush();
              real = !real;
            }
            run.push([X(p[0]), Y(p[1])]);
          }
          flush();
        }
      }
      ctx.fillStyle = behind ? 'rgba(100, 116, 139, 0.32)' : '#46536a';
      ctx.strokeStyle = INK.metal;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (plane) ctx.rect(-4, Y(FLOOR), cw + 8, ch);
      else ctx.arc(X(0), Y(0), R * s, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      // The charge gathered on the surface, as a layer whose thickness is its density.
      if (q !== 0) {
        const n = plane ? Math.round(cw / 4) : 120;
        const top = plane ? Math.abs(planeDensity(charge, 0.03, 0)) : Math.abs(ballDensity(charge, R + 0.03, R, 0, true));
        for (let i = 0; i < n; i++) {
          const a = (2 * Math.PI * (i + 0.5)) / n;
          const x = -half + ((i + 0.5) / n) * 2 * half;
          const rho = plane ? planeDensity(charge, d, x - at[0]) : ballDensity(charge, d, R, a - Math.atan2(at[1], at[0]), metal === 'earthed');
          const t = Math.min(30, 20 * Math.sqrt(Math.abs(rho) / top));
          if (t < 0.6) continue;
          ctx.fillStyle = ctx.strokeStyle = rho > 0 ? INK.pos : INK.neg;
          if (plane) ctx.fillRect((i / n) * cw, Y(FLOOR) - 1, cw / n + 0.5, t);
          else {
            ctx.lineWidth = (2 * Math.PI * R * s) / n + 1;
            ctx.beginPath();
            ctx.moveTo(X(R * Math.cos(a)), Y(R * Math.sin(a)));
            ctx.lineTo(X((R - t / s) * Math.cos(a)), Y((R - t / s) * Math.sin(a)));
            ctx.stroke();
          }
        }
      }
      if (behind)
        for (const i of images) {
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = i.q > 0 ? INK.pos : INK.neg;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(X(i.x), Y(i.y), 13, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.setLineDash([]);
          label(ctx, i.q > 0 ? '+' : '−', X(i.x), Y(i.y), INK.force, 'center', 'bold 16px ui-sans-serif, system-ui');
        }
      drawCharge(ctx, X(at[0]), Y(at[1]), 12, q);
      if (Math.abs(force) > 0) {
        const u: [number, number] = plane ? [0, -1] : [-at[0] / d, -at[1] / d];
        const l = clamp(30 + 26 * Math.log10(force / 1e-6), 14, Math.max(16, (plane ? d : d - R) * s - 16));
        arrow(ctx, X(at[0]) + u[0] * 14, Y(at[1]) - u[1] * 14, X(at[0]) + u[0] * (14 + l), Y(at[1]) - u[1] * (14 + l), INK.force, 3.5);
      }
      if (!q) disc(ctx, X(at[0]), Y(at[1]), 3, INK.dim);
    },
    [drawn, behind, metal, at, q, w, h],
  );

  const gathered = plane ? -q : metal === 'earthed' ? images[0].q / nC : 0;
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[380px] w-full overflow-hidden sm:h-[480px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`A charge ${fmt((plane ? d : d - R) * 100, 1)} centimetres from metal, pulled towards it with ${written(force * 1e6)} micronewtons`} />
        <Grips
          grips={[{ x: X(at[0]), y: Y(at[1]), name: 'Charge', value: `${fmt((plane ? d : d - R) * 100, 1)} centimetres from the metal`, ring: false, size: 52 }]}
          onMove={(_, x, y) => {
            let p: [number, number] = [clamp((x - cx) / s, -half + 0.008, half - 0.008), clamp((cy - y) / s, -TALL / 2 + 0.008, TALL / 2 - 0.008)];
            if (plane) p[1] = Math.max(p[1], FLOOR + 0.008);
            else {
              const l = Math.hypot(...p);
              if (l < R + 0.008) p = l > 1e-6 ? [(p[0] / l) * (R + 0.008), (p[1] / l) * (R + 0.008)] : [0, R + 0.008];
            }
            setAt(p);
          }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup
            aria-label="Metal"
            options={[{ value: 'plane', label: 'Flat sheet, earthed' }, { value: 'earthed', label: 'Ball, earthed' }, { value: 'alone', label: 'Ball on its own' }]}
            value={metal}
            onValueChange={(m) => {
              setMetal(m);
              setAt(m === 'plane' ? [-0.03, -0.005] : [-0.075, 0.03]);
            }}
          />
          <ToggleButton aria-label="Show the charges behind the surface" pressed={behind} onPressedChange={setBehind}>Look behind the surface</ToggleButton>
        </div>
        <LabeledSlider label="Charge" value={q} displayValue={`${fmt(q, 1)} nC`} min={-4} max={4} step={0.5} onValueChange={setQ} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt((plane ? d : d - R) * 100, 1)} cm`} label="from the metal" />
          <DemoStat value={`${sci(force * 1e6, 1)} µN`} label="pull towards the metal" />
          <DemoStat value={`${fmt(gathered, 2)} nC`} label="total charge drawn onto the metal" />
          <DemoStat value={`${fmt(Math.abs(surface) < 0.5 ? 0 : surface, 0)} V`} label="potential of the metal" />
        </div>
        <DemoCallout>
          {q === 0 ? (
            <>Without a charge nothing happens to the metal.</>
          ) : behind ? (
            plane ? (
              <>Take the metal away and put {fmt(-q, 1)} nC as far behind the surface as the real charge is in front. Above the surface the field is the same in every detail.</>
            ) : metal === 'earthed' ? (
              <>For a ball the image is smaller, {fmt(images[0].q / nC, 2)} nC, and closer to the surface: at R²/d from the centre.</>
            ) : (
              <>Nothing can flow on or off this ball, so a second image of the opposite sign sits at the centre and the total stays zero.</>
            )
          ) : metal === 'alone' ? (
            <>The ball as a whole has no charge and is pulled all the same. The side facing the charge has the opposite sign and is nearer. A rubbed balloon picks up bits of paper in much the same way.</>
          ) : (
            <>The charge pulls the opposite kind up from the earth onto the surface below it, and that layer pulls back.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.pos}>positive charge, real or on the metal</Key>
          <Key colour={INK.neg}>negative</Key>
          <Key colour={INK.E}>field lines</Key>
          <Key colour={INK.force}>pull on the charge</Key>
        </Legend>
        <DemoNote>
          A slice through a point charge and a {plane ? 'sheet that is taken to go on for ever' : `ball ${fmt(2 * R * 100, 0)} cm across`}. The picture is 24 cm high. The coloured layer is thicker where the surface charge is denser, though not in proportion. Contours are 80 V apart, and the arrow grows with the logarithm of the force.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
