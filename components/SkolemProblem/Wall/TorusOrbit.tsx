'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { formatPoly } from '@/lib/skolem/poly';
import { charPoly, makeRecurrence } from '@/lib/skolem/recurrence';
import { type WallAnalysis, F, Fn, analyseWall, log10Band, orbitPoint, zeroCurve } from '@/lib/skolem/torus';
import { INK, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { num } from '../shared/format';
import { WallPicker, wallExample } from './WallPicker';

/**
 * The orbit (nθ₁, nθ₂) on the torus, the curve where the dominant part vanishes, and the band around
 * it, of half-width |c₃|ρⁿ, that the orbit point must hit for u(n) to be zero.
 */

const N_MAX = 600;
const GRID = 140;
const TWO_PI = 2 * Math.PI;

function heatImage(w: WallAnalysis, eps: number): ImageData {
  const img = new ImageData(GRID, GRID);
  const fMax = 2 * (w.c1 + w.c2);
  for (let j = 0; j < GRID; j++) {
    const t = TWO_PI * (1 - (j + 0.5) / GRID);
    for (let i = 0; i < GRID; i++) {
      const s = (TWO_PI * (i + 0.5)) / GRID;
      const f = Math.abs(F(w, s, t));
      const k = 4 * (j * GRID + i);
      if (f < eps) {
        img.data[k] = 56;
        img.data[k + 1] = 189;
        img.data[k + 2] = 248;
        img.data[k + 3] = 120;
      } else {
        // Darker where |F| is large, so the valley along the curve shows.
        const shade = Math.round(40 * (1 - Math.min(1, f / fMax)));
        img.data[k] = 20 + shade;
        img.data[k + 1] = 22 + shade;
        img.data[k + 2] = 48 + shade;
        img.data[k + 3] = 255;
      }
    }
  }
  return img;
}

export function TorusOrbit() {
  const [id, setId] = useState('eight-zeros');
  const [n, setN] = useState(9);
  const [playing, setPlaying] = useState(false);
  const example = wallExample(id);
  const rec = useMemo(() => makeRecurrence(example.coeffs, example.init), [example]);
  const w = useMemo(() => analyseWall(rec), [rec]);
  const curve = useMemo(() => (w ? zeroCurve(w, 600) : []), [w]);
  const lb = w ? log10Band(w, n) : -Infinity;
  const fNow = w ? Math.abs(Fn(w, n)) : NaN;
  const zeros = example.zeros;
  const offscreen = useRef<HTMLCanvasElement | null>(null);
  const clock = useRef(0);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.12) return;
    clock.current = 0;
    setN((m) => {
      if (m >= N_MAX) {
        setPlaying(false);
        return m;
      }
      return m + 1;
    });
  }, playing);

  const ref = useCanvas(
    (ctx, width, height) => {
      if (!w) return;
      const size = Math.min(width, height) - 36;
      const ox = (width - size) / 2 + 10;
      const oy = 8;
      const X = (s: number) => ox + (s / TWO_PI) * size;
      const Y = (t: number) => oy + (1 - t / TWO_PI) * size;
      if (!offscreen.current) offscreen.current = document.createElement('canvas');
      const off = offscreen.current;
      off.width = GRID;
      off.height = GRID;
      off.getContext('2d')?.putImageData(heatImage(w, 10 ** lb), 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, ox, oy, size, size);
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(ox, oy, size, size);
      // The curve F = 0, lifting the pen at gaps and wrap-arounds.
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, size, size);
      ctx.clip();
      ctx.strokeStyle = INK.dominant;
      ctx.lineWidth = 1.6;
      for (const branch of curve) {
        ctx.beginPath();
        let prev: { s: number; t: number } | null = null;
        for (const pt of branch) {
          if (!Number.isFinite(pt.t)) {
            prev = null;
            continue;
          }
          if (prev && Math.abs(pt.t - prev.t) < Math.PI) ctx.lineTo(X(pt.s), Y(pt.t));
          else ctx.moveTo(X(pt.s), Y(pt.t));
          prev = pt;
        }
        ctx.stroke();
      }
      ctx.restore();
      for (let m = 0; m <= n; m++) {
        const [s, t] = orbitPoint(w, m);
        if (zeros.includes(m)) continue;
        disc(ctx, X(s), Y(t), m === n ? 5 : 2, m === n ? INK.term : 'rgba(251, 191, 36, 0.6)');
      }
      for (const z of zeros) {
        if (z > n) continue;
        const [s, t] = orbitPoint(w, z);
        disc(ctx, X(s), Y(t), z === n ? 6 : 4, INK.zero);
      }
      label(ctx, 'nθ₁ mod 2π', ox + size / 2, oy + size + 16, INK.dim, 'center');
      ctx.save();
      ctx.translate(ox - 12, oy + size / 2);
      ctx.rotate(-Math.PI / 2);
      label(ctx, 'nθ₂ mod 2π', 0, 0, INK.dim, 'center');
      ctx.restore();
    },
    [w, curve, n, lb, zeros]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas
          ref={ref}
          className="mx-auto aspect-square w-full max-w-[460px] rounded"
          role="img"
          aria-label="The torus of angle pairs, the curve where the two cosines cancel, the thin band around it where a zero could happen, and the orbit points for n up to the slider"
        />
        <div className="grid grid-cols-2 content-start gap-3 lg:grid-cols-1">
          <DemoStat value={w ? `${num(w.modulus, 5)}` : '–'} label="common modulus M of the four dominant roots" tone="cyan" />
          <DemoStat value={w ? `${num(w.r, 3)} (ρ = ${num(w.rho, 3)})` : '–'} label="the smaller real root r" />
          <DemoStat value={w ? (fNow > 0 ? num(fNow, 3) : '0') : '–'} label={`|F| at the point for n = ${n}`} tone="amber" />
          <DemoStat value={w ? `10^${num(lb, 3)}` : '–'} label="half-width of the band a zero needs" tone="cyan" />
          <DemoStat value={zeros.join(', ')} label="zeros (all of them, certified)" tone="rose" />
        </div>
      </div>
      <DemoControls>
        <WallPicker
          value={id}
          onChange={(v) => {
            setId(v);
            setPlaying(false);
          }}
        />
        <p className="font-mono text-xs text-foreground/80">characteristic polynomial: {formatPoly(charPoly(rec.coeffs))}</p>
        <LabeledSlider label="n" min={0} max={N_MAX} step={1} value={n} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setN(0);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.dominant}>the curve F = 0, and the band |F| &lt; |c₃|ρⁿ</Key>
          <Key colour={INK.term}>orbit points (nθ₁, nθ₂), the current one larger</Key>
          <Key colour={INK.zero}>zeros of u</Key>
        </Legend>
        <TorusCallout w={w} n={n} lb={lb} zeros={zeros} />
        <DemoNote>
          With the four dominant roots M·e<sup>±iθ₁</sup>, M·e<sup>±iθ₂</sup> and the small root r, u(n) = Mⁿ·F(nθ₁, nθ₂) + c₃rⁿ, where F(s, t) = 2|c₁|cos(s + φ₁) + 2|c₂|cos(t + φ₂).
          The background darkens where |F| is small; the band is drawn where |F| is below |c₃|ρⁿ, the size the small term has relative to Mⁿ, and is invisible once it
          is thinner than a pixel. The zeros listed are complete: a p-adic certificate, of the kind built in Skolem Meets Schanuel, proves it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function TorusCallout({ w, n, lb, zeros }: { w: WallAnalysis | null; n: number; lb: number; zeros: readonly number[] }) {
  if (!w) return <DemoCallout tone="violet">This recurrence does not have the wall shape.</DemoCallout>;
  if (zeros.includes(n)) {
    return (
      <DemoCallout tone="rose">
        n = {n} is a zero: the orbit point lies in the band, at exactly the distance from the curve where the small term c₃rⁿ cancels Mⁿ·F. Early on the band is
        wide and such coincidences are easy.
      </DemoCallout>
    );
  }
  if (lb > -2) {
    return (
      <DemoCallout tone="cyan">
        At n = {n} the band is still about 10<sup>{num(lb, 2)}</sup> wide, visible on the torus: points that land in it may be zeros. Press Play and watch it thin
        out.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="violet">
      By n = {n} the band is 10<sup>{num(lb, 2)}</sup> wide, far thinner than a pixel, while the orbit keeps filling the torus and keeps crossing the curve. For a
      zero, a point would have to land within that distance of it. With one dominant pair the target is a pair of points, and Baker’s theorem keeps the orbit a
      polynomial distance away from points like these. Here the target is a whole curve, and no theorem says how close the orbit (nθ₁, nθ₂) can come to it.
    </DemoCallout>
  );
}
