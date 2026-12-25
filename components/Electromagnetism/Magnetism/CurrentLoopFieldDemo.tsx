'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { loopField, mutualInductance, outOfPage } from '@/lib/electromagnetism/biot';
import { contour } from '@/lib/electromagnetism/charges';
import { DemoCallout, Grips, INK, Key, Legend, above, arrow, clamp, disc, drawAxes, drawCurve, fmt, paintGrid, panel, sci, tick, ticks, useCanvas, useOverlay, written } from '../shared/kit';

/** Coils on one axis: move them until the field between them is as even as it can be. */

/** The cross-section is 40 cm high. */
const HALF = 0.2;
interface Coil {
  z: number;
  a: number;
  /** Amperes times turns; negative runs the other way. */
  I: number;
}
type Preset = 'one' | 'helmholtz' | 'maxwell' | 'solenoid' | 'opposed' | 'own';
const A = 0.1;
const PRESETS: Record<Exclude<Preset, 'own'>, Coil[]> = {
  one: [{ z: 0, a: A, I: 100 }],
  helmholtz: [{ z: -A / 2, a: A, I: 100 }, { z: A / 2, a: A, I: 100 }],
  maxwell: [{ z: -A * Math.sqrt(3 / 7), a: A * Math.sqrt(4 / 7), I: 76.6 }, { z: 0, a: A, I: 100 }, { z: A * Math.sqrt(3 / 7), a: A * Math.sqrt(4 / 7), I: 76.6 }],
  solenoid: Array.from({ length: 8 }, (_, i) => ({ z: (i - 3.5) * 0.028, a: 0.06, I: 60 })),
  opposed: [{ z: -A / 2, a: A, I: 100 }, { z: A / 2, a: A, I: -100 }],
};
const field = (coils: readonly Coil[], rho: number, z: number): [number, number] => {
  let [r, k] = [0, 0];
  for (const c of coils) {
    const [p, q] = loopField(c.a, c.I, rho, z - c.z);
    r += p;
    k += q;
  }
  return [r, k];
};

export function CurrentLoopFieldDemo() {
  const [preset, setPreset] = useState<Preset>('helmholtz');
  const [coils, setCoils] = useState(PRESETS.helmholtz);
  const [chosen, setChosen] = useState(0);
  const [box, w, h] = useOverlay();
  const ph = h * 0.64;
  const s = ph / (2 * HALF);
  const wide = Math.max(0.05, w / 2 / s);

  const map = useMemo(() => {
    // The same cells, a little over 3 mm, at any width of the picture, so that the volume does not depend on it.
    const nr = 61;
    const nx = 2 * Math.round((wide / HALF) * (nr - 1)) + 1;
    // Half the picture is enough: the other half is its mirror image.
    const B = new Float64Array(nx * nr);
    const flux = new Float64Array(nx * nr);
    const mid = Math.hypot(...field(coils, 0, 0));
    let even = 0;
    for (let j = 0; j < nr; j++)
      for (let i = 0; i < nx; i++) {
        const z = (i / (nx - 1) - 0.5) * 2 * wide;
        const rho = (j / (nr - 1)) * HALF;
        const k = j * nx + i;
        const [r, a] = field(coils, rho, z);
        B[k] = Math.hypot(r, a);
        flux[k] = rho > 0 ? coils.reduce((t, c) => t + c.I * mutualInductance(c.a, rho, z - c.z), 0) : 0;
      }
    // The even region: joined to the middle, with B within 1% of its value there. A ring of the plane sweeps out a volume.
    const ok = new Uint8Array(nx * nr);
    if (mid > 1e-9) {
      const start = Math.round((nx - 1) / 2);
      const stack = [start];
      ok[start] = 1;
      const dz = (2 * wide) / (nx - 1);
      const dr = HALF / (nr - 1);
      while (stack.length) {
        const k = stack.pop() as number;
        const [i, j] = [k % nx, Math.floor(k / nx)];
        even += 2 * Math.PI * Math.max(j * dr, dr / 8) * dr * dz;
        for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
          if (a < 0 || b < 0 || a >= nx || b >= nr) continue;
          const q = b * nx + a;
          if (!ok[q] && Math.abs(B[q] / mid - 1) < 0.01) {
            ok[q] = 1;
            stack.push(q);
          }
        }
      }
    }
    return { nx, nr, B, flux, ok, mid, even };
  }, [coils, wide]);

  const axis = useMemo(() => Array.from({ length: 241 }, (_, i) => { const z = (i / 240 - 0.5) * 2 * wide; return [z * 100, field(coils, 0, z)[1] * 1000] as [number, number]; }), [coils, wide]);
  const top = Math.max(0.05, ...axis.map((p) => p[1])) * 1.15;
  const bottom = Math.min(0, ...axis.map((p) => p[1])) * 1.15;
  const chart = panel(w, h, { x: 0, y: ph, w, h: h - ph }, [-wide * 100, wide * 100], [bottom, top], { left: 44, right: 14, top: 28, bottom: 40 });

  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      const { nx, nr, B, flux, ok, mid } = map;
      const scale = Math.max(mid, 2e-4);
      // Two pixels to a cell, with the field drawn straight between cells, so that the even region has a smooth edge.
      const fine = 2;
      const across = fine * (nx - 1) + 1;
      paintGrid(ctx, across, 2 * fine * (nr - 1) + 1, { x: 0, y: 0, w, h: ph }, (k, c) => {
        const y = Math.abs(Math.floor(k / across) - fine * (nr - 1)) / fine;
        const x = (k % across) / fine;
        const i = Math.min(nx - 2, Math.floor(x));
        const j = Math.min(nr - 2, Math.floor(y));
        const u = x - i;
        const v = y - j;
        const q = j * nx + i;
        const b = (1 - v) * ((1 - u) * B[q] + u * B[q + 1]) + v * ((1 - u) * B[q + nx] + u * B[q + nx + 1]);
        const t = 1 - Math.exp(-b / scale / 1.4);
        c[0] = 10 + 20 * t;
        c[1] = 10 + 120 * t;
        c[2] = 26 + 105 * t;
        if ((ok[q] || ok[q + 1] || ok[q + nx] || ok[q + nx + 1]) && Math.abs(b / mid - 1) < 0.01) {
          c[0] += 95;
          c[1] += 55;
          c[2] += 120;
        }
      });
      const most = Math.max(...Array.from(flux, Math.abs));
      ctx.strokeStyle = 'rgba(94, 234, 212, 0.75)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      // Equal steps of flux from one line to the next.
      const heads: [number, number][] = [];
      // Arrowheads where the lines cross three uprights: through the coils, and well out to each side.
      const mean = coils.reduce((t, c) => t + c.z, 0) / coils.length;
      const posts = [mean, mean - 0.6 * wide, mean + 0.6 * wide].map((z) => (z / wide + 1) * 0.5 * (nx - 1) + 1e-4);
      const stepFlux = Math.max(most / 26, 1e-12);
      for (let l = -26; l <= 26; l++) {
        if (!l) continue;
        for (const [a, b, c, d] of contour(flux, nx, nr, Math.sign(l) * stepFlux * Math.abs(l) * 0.98))
          {
            for (const p of posts) if ((a - p) * (c - p) < 0) heads.push([p, b + ((p - a) / (c - a)) * (d - b)]);
            for (const side of [1, -1]) {
            ctx.moveTo((a / (nx - 1)) * w, ph / 2 - side * (b / (nr - 1)) * (ph / 2));
            ctx.lineTo((c / (nx - 1)) * w, ph / 2 - side * (d / (nr - 1)) * (ph / 2));
            }
          }
      }
      ctx.stroke();
      const kept: [number, number][] = [];
      for (const [i, j] of heads) {
        const [px, py] = [(i / (nx - 1)) * w, (j / (nr - 1)) * (ph / 2)];
        // Where the lines crowd together, one head speaks for its neighbours.
        if (kept.some(([a, b]) => Math.hypot(a - px, b - py) < 15)) continue;
        kept.push([px, py]);
        const [r, z] = field(coils, (j / (nr - 1)) * HALF, (i / (nx - 1) - 0.5) * 2 * wide);
        const b = Math.hypot(r, z);
        if (!(b > 0)) continue;
        for (const side of [1, -1]) {
          const [ux, uy] = [z / b, (-side * r) / b];
          const y = ph / 2 - side * py;
          arrow(ctx, px - 5 * ux, y - 5 * uy, px + 5 * ux, y + 5 * uy, 'rgb(153, 246, 228)', 2);
        }
      }
      coils.forEach((c, i) => {
        for (const side of [1, -1] as const) {
          const [x, y] = [w / 2 + c.z * s, ph / 2 - side * c.a * s];
          disc(ctx, x, y, i === chosen ? 11 : 9, INK.current);
          ctx.strokeStyle = ctx.fillStyle = '#0a0a1a';
          ctx.lineWidth = 2;
          // A dot where the current comes out of the page, a cross where it goes in.
          if (!c.I) continue;
          if (outOfPage(side, c.I) < 0) {
            ctx.beginPath();
            for (const q of [1, -1]) {
              ctx.moveTo(x - 4.5, y - 4.5 * q);
              ctx.lineTo(x + 4.5, y + 4.5 * q);
            }
            ctx.stroke();
          } else disc(ctx, x, y, 3, '#0a0a1a');
        }
      });
      drawAxes(ctx, chart, ticks(-wide * 100, wide * 100, 6), ticks(bottom, top, 4), { xLabel: 'distance along the axis (cm)', fmtX: tick, fmtY: tick });
      above(ctx, chart, 'field on the axis (mT)');
      drawCurve(ctx, chart, axis, INK.B, 2.6);
    },
    [map, coils, chosen, axis, w, h],
  );

  const own = (next: Coil[]) => {
    setPreset('own');
    setCoils(next);
  };
  const pick = Math.min(chosen, coils.length - 1);
  const c = coils[pick];
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[480px] w-full overflow-hidden sm:h-[600px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`${coils.length} coils seen from the side. The field in the middle is ${written(map.mid * 1000)} milliteslas.`} />
        {w > 0 && (
          <Grips
            grips={coils.map((k, i) => ({ x: w / 2 + k.z * s, y: ph / 2 - k.a * s, name: `Coil ${i + 1}`, value: `radius ${fmt(k.a * 100, 1)}, position ${fmt(k.z * 100, 1)} centimetres`, ring: false, size: 36 }))}
            step={2}
            onSelect={setChosen}
            onMove={(i, x, y) => own(coils.map((k, j) => (j === i ? { ...k, z: clamp((x - w / 2) / s, -wide * 0.95, wide * 0.95), a: clamp((ph / 2 - y) / s, 0.015, HALF * 0.95) } : k)))}
          />
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Arrangement of coils"
          options={[{ value: 'one', label: 'One coil' }, { value: 'helmholtz', label: 'Helmholtz pair' }, { value: 'maxwell', label: 'Maxwell’s three' }, { value: 'solenoid', label: 'Solenoid' }, { value: 'opposed', label: 'Opposed pair' }, { value: 'own', label: 'Your own', disabled: preset !== 'own' }]}
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            if (p !== 'own') setCoils(PRESETS[p]);
            setChosen(0);
          }}
        />
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[220px] flex-1" label={`Coil ${pick + 1}: current × turns`} aria-label="Current times turns" value={Math.round(c.I)} displayValue={`${fmt(c.I, 0)} A`} min={-150} max={150} step={1} onValueChange={(I) => own(coils.map((k, i) => (i === pick ? { ...k, I } : k)))} />
          <ActionButton disabled={coils.length >= 8} onClick={() => { own([...coils, { z: 0.02 * coils.length - 0.05, a: 0.08, I: 100 }]); setChosen(coils.length); }}>Add a coil</ActionButton>
          <ActionButton disabled={coils.length < 2} onClick={() => { own(coils.filter((_, i) => i !== pick)); setChosen(0); }}>Remove</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${sci(map.mid * 1000, 2)} mT`} label="field in the middle" />
          <DemoStat value={map.mid > 1e-7 ? `${fmt(map.even * 1e6, 0)} cm³` : 'none'} label="of space where it is even to 1%" />
        </div>
        <DemoCallout>
          {coils.every((k) => !k.I) ? (
            <>No current, no field. Give the coil some.</>
          ) : preset === 'opposed' ? (
            <>In the middle the two fields cancel exactly, and the field grows in every direction from there. Clouds of cold atoms are held in fields like this.</>
          ) : preset === 'helmholtz' ? (
            <>Two equal coils one radius apart. At that distance the dip that each leaves is filled by the other, and the lilac region is {fmt(map.even * 1e6, 0)} cm³. See if you can beat it with coils no larger.</>
          ) : preset === 'maxwell' ? (
            <>Maxwell set three coils on the surface of a sphere, each outer one with {fmt(100 * (49 / 64), 0)}% of the middle one’s current. The even region is much larger than the pair can manage.</>
          ) : preset === 'solenoid' ? (
            <>A row of turns makes a long even field inside and a weak one outside. MRI scanners are built on this plan.</>
          ) : map.mid < 1e-7 ? (
            <>In the middle the fields of your coils cancel, so there is no even region there to measure.</>
          ) : (
            <>The lilac region is where the field stays within 1% of its value in the middle. It is {fmt(map.even * 1e6, 0)} cm³ now. A Helmholtz pair of radius 10 cm is a good score to aim at.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.current} dot>coils cut through: cross for current into the page, dot for out</Key>
          <Key colour={INK.B}>field lines, with their direction</Key>
          <Key colour="#8b7bb8">even to 1%</Key>
        </Legend>
        <DemoNote>A cut through coils that share one axis, which runs across the middle. A positive current sends the field along the axis from the first side of the picture to the second. The picture is {200 * HALF} cm high. Each coil is taken as a thin ring, whose field is known exactly in terms of elliptic integrals. Between one field line and the next there is the same magnetic flux.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
