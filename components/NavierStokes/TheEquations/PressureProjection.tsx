'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { helmholtz, sampleGrid } from '@/lib/navier-stokes/flow2d';
import { fmt } from '../shared/LineChart';
import { INK, divergingRgb } from '../shared/palette';

/**
 * What the pressure does: split a velocity field into a divergence-free part and a gradient. The
 * reader mixes a spinning and a spreading motion and sees the projection take the spreading away.
 */

type Place = 'together' | 'apart' | 'wave';
const N = 32;
const DRAW = 16;
const TAU = 2 * Math.PI;

interface Field {
  u: Float64Array;
  v: Float64Array;
}

function build(place: Place, spin: number, spread: number): Field {
  if (place === 'wave') {
    // A shear wave sin y across and a sound-like wave sin x along.
    return {
      u: sampleGrid(N, (x, y) => spin * Math.sin(y) + spread * Math.sin(x)),
      v: sampleGrid(N, () => 0),
    };
  }
  const off = place === 'apart' ? Math.PI / 2 : 0;
  const bump = (x: number, y: number, cx: number) => Math.exp(-2 * (2 - Math.cos(x - cx) - Math.cos(y - Math.PI)));
  return {
    u: sampleGrid(N, (x, y) => bump(x, y, Math.PI - off) * -spin * 2 * Math.sin(y - Math.PI) + bump(x, y, Math.PI + off) * spread * 2 * Math.sin(x - Math.PI - off)),
    v: sampleGrid(N, (x, y) => bump(x, y, Math.PI - off) * spin * 2 * Math.sin(x - Math.PI + off) + bump(x, y, Math.PI + off) * spread * 2 * Math.sin(y - Math.PI)),
  };
}

/** Divergence by the spectral-accurate identity div u = div of the gradient part, via central differences for drawing. */
function divergence(f: Field): Float64Array {
  const out = new Float64Array(N * N);
  const h = TAU / N;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const xp = (x + 1) % N;
      const xm = (x + N - 1) % N;
      const yp = ((y + 1) % N) * N;
      const ym = ((y + N - 1) % N) * N;
      out[y * N + x] = (f.u[y * N + xp] - f.u[y * N + xm] + f.v[yp + x] - f.v[ym + x]) / (2 * h);
    }
  return out;
}

const energy = (f: Field) => f.u.reduce((s, u, i) => s + u * u + f.v[i] * f.v[i], 0) / (2 * N * N);

function Arrows({ field, title, scale, divScale }: { field: Field; title: string; scale: number; divScale: number }) {
  const div = useMemo(() => divergence(field), [field]);
  return (
    <div>
      <p className="mb-1 text-xs" style={{ color: INK.text }}>
        {title}
      </p>
      <PixelSvg height={(w) => Math.min(w, 340)} label={`${title}: arrows show velocity; orange and blue shading shows where it spreads out and runs together.`}>
        {(w, h) => {
          const s = Math.min(w, h);
          const left = (w - s) / 2;
          const c = s / DRAW;
          const step = N / DRAW;
          const cells = [];
          for (let j = 0; j < DRAW; j++)
            for (let i = 0; i < DRAW; i++) {
              const k = j * step * N + i * step;
              const cx = left + (i + 0.5) * c;
              const cy = s - (j + 0.5) * c;
              const [r, g, b] = divergingRgb(div[k] / divScale);
              const dx = (field.u[k] / scale) * c * 1.15;
              const dy = (-field.v[k] / scale) * c * 1.15;
              const len = Math.hypot(dx, dy);
              cells.push(
                <g key={k}>
                  <rect x={left + i * c} y={s - (j + 1) * c} width={c + 0.5} height={c + 0.5} fill={`rgb(${r},${g},${b})`} opacity={0.75} />
                  {len > 1.2 && <line x1={cx - dx / 2} y1={cy - dy / 2} x2={cx + dx / 2} y2={cy + dy / 2} stroke={INK.text} strokeWidth={1.2} />}
                  {len > 1.2 && <circle cx={cx + dx / 2} cy={cy + dy / 2} r={1.9} fill={INK.highlight} />}
                </g>,
              );
            }
          return <>{cells}</>;
        }}
      </PixelSvg>
    </div>
  );
}

export function PressureProjection() {
  const [place, setPlace] = useState<Place>('apart');
  const [spin, setSpin] = useState(6);
  const [spread, setSpread] = useState(6);
  const { all, free, gradient, scale, divScale } = useMemo(() => {
    const f = build(place, spin / 10, spread / 10);
    const h = helmholtz(f.u, f.v, N);
    let m = 1e-9;
    for (let i = 0; i < N * N; i++) m = Math.max(m, Math.hypot(f.u[i], f.v[i]));
    let d = 0.2;
    for (const v of divergence(f)) d = Math.max(d, Math.abs(v));
    return { all: f, free: h.free, gradient: h.gradient, scale: m, divScale: d };
  }, [place, spin, spread]);
  const e = { all: energy(all), free: energy(free), gradient: energy(gradient) };
  const share = e.all > 0 ? (100 * e.gradient) / e.all : 0;

  let callout: string;
  if (spin === 0 && spread === 0) callout = 'There is no motion. Turn up either slider.';
  else if (spread === 0) callout = 'This motion only spins, so its divergence is already zero and the pressure has nothing to take away: the middle picture is the same as the first.';
  else if (spin === 0)
    callout = 'This motion only spreads out and runs together. An incompressible fluid cannot do that at all, so the pressure cancels everything and the middle picture is empty.';
  else
    callout = `The motion splits into a part that only circulates, with ${(100 - share).toFixed(0)}% of the energy, and a gradient part with ${share.toFixed(0)}%, which the pressure removes. The two energies add up exactly (${fmt(e.free)} + ${fmt(e.gradient)} = ${fmt(e.all)}) because the parts are perpendicular, like the legs of a right triangle.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-3" style={{ background: INK.background }}>
        <Arrows field={all} title="What the fluid would like to do" scale={scale} divScale={divScale} />
        <Arrows field={free} title="What it can do: no divergence" scale={scale} divScale={divScale} />
        <Arrows field={gradient} title="What the pressure removes: a gradient" scale={scale} divScale={divScale} />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Arrangement"
          options={[
            { value: 'apart', label: 'Side by side' },
            { value: 'together', label: 'Same place' },
            { value: 'wave', label: 'Waves' },
          ]}
          value={place}
          onValueChange={setPlace}
        />
        <LabeledSlider label="Spinning motion" value={spin} min={-10} max={10} displayValue={(spin / 10).toFixed(1)} onValueChange={(v) => setSpin(Math.round(v))} />
        <LabeledSlider label="Spreading motion" value={spread} min={-10} max={10} displayValue={(spread / 10).toFixed(1)} onValueChange={(v) => setSpread(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(e.all)} label="Energy asked for" />
          <DemoStat value={fmt(e.free)} label="Energy kept" tone="emerald" />
          <DemoStat value={fmt(e.gradient)} label="Energy removed" tone="rose" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Each arrow ends at its yellow dot. Shading is the divergence: orange where fluid spreads out, blue where it runs together. The split is computed exactly
          with Fourier series on a {N} × {N} periodic grid, the same operation the solver performs four times in every time step.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
