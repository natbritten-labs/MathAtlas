'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { redshiftMap, type CameraSettings } from '@/lib/black-holes/raytrace';
import { ISCO } from '@/lib/black-holes/schwarzschild';
import { CanvasBox, DEG, INK, cssPoint, fmt, label, useCanvas } from '../shared/kit';

/**
 * The frequency ratio g = ν_received/ν_emitted across the image of a thin disk seen from 100M,
 * from the ray tracer: each pixel's ray is followed back to the disk, and g is computed from the
 * photon's angular momentum and the gas's four-velocity there. Blue means g > 1, red g < 1.
 */

const W = 128;
const H = 80;
const DISK = { on: true, rIn: ISCO, rOut: 20 };

function colourFor(g: number): [number, number, number] {
  // log g from −0.6 (deep red) to +0.6 (deep blue); 1 is white.
  const t = Math.max(-1, Math.min(1, Math.log(g) / 0.6));
  if (t >= 0) return [255 - 200 * t, 255 - 120 * t, 255];
  return [255, 255 + 170 * t, 255 + 215 * t];
}

export function RedshiftMapDemo() {
  const [inc, setInc] = useState(75);
  const [probe, setProbe] = useState<{ x: number; y: number } | null>(null);
  const cam: CameraSettings = useMemo(() => ({ r: 100, inclination: inc * DEG, azimuth: 0, yaw: 0, pitch: 0, fov: 18 * DEG }), [inc]);
  const map = useMemo(() => redshiftMap(cam, DISK, W, H), [cam]);
  const stats = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const g of map.g) {
      if (!Number.isFinite(g)) continue;
      lo = Math.min(lo, g);
      hi = Math.max(hi, g);
    }
    return { lo, hi };
  }, [map]);
  const picked = probe ? { g: map.g[probe.y * W + probe.x], r: map.r[probe.y * W + probe.x] } : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      const img = new ImageData(W, H);
      for (let k = 0; k < W * H; k++) {
        const g = map.g[k];
        const o = 4 * k;
        if (Number.isFinite(g)) {
          const [r, gg, b] = colourFor(g);
          img.data[o] = r;
          img.data[o + 1] = gg;
          img.data[o + 2] = b;
        } else {
          img.data[o] = 10;
          img.data[o + 1] = 10;
          img.data[o + 2] = 26;
        }
        img.data[o + 3] = 255;
      }
      const off = document.createElement('canvas');
      off.width = W;
      off.height = H;
      off.getContext('2d')?.putImageData(img, 0, 0);
      const s = Math.min(width / W, height / H);
      const x0 = (width - W * s) / 2;
      const y0 = (height - H * s) / 2;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, x0, y0, W * s, H * s);
      if (probe) {
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x0 + probe.x * s - 3, y0 + probe.y * s - 3, s + 6, s + 6);
      }
      label(ctx, 'approaching', x0 + 8, y0 + H * s - 12, INK.dim);
      label(ctx, 'receding', x0 + W * s - 8, y0 + H * s - 12, INK.dim, 'right');
    },
    [map, probe],
  );

  const onPick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = cssPoint(e);
    const el = e.currentTarget;
    const s = Math.min(el.clientWidth / W, el.clientHeight / H);
    const x = Math.floor((px - (el.clientWidth - W * s) / 2) / s);
    const y = Math.floor((py - (el.clientHeight - H * s) / 2) / s);
    if (x >= 0 && x < W && y >= 0 && y < H) setProbe({ x, y });
  };

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} onPointerDown={onPick} className="h-[260px] w-full cursor-crosshair sm:h-[320px]" role="img" aria-label={`Redshift map of the disk at ${inc}° inclination: g runs from ${fmt(stats.lo, 2)} to ${fmt(stats.hi, 2)}`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Angle from the disk’s axis" value={inc} displayValue={`${inc}°`} min={1} max={89} step={1} onValueChange={setInc} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(stats.hi, 3)} label="largest g (bluest)" tone="cyan" />
          <DemoStat value={fmt(stats.lo, 3)} label="smallest g (reddest)" tone="rose" />
          <DemoStat value={fmt((stats.hi / stats.lo) ** 4, 0)} label="brightness ratio, (g_max/g_min)⁴" tone="amber" />
          <DemoStat value={picked && Number.isFinite(picked.g) ? `g ${fmt(picked.g, 3)} at ${fmt(picked.r, 1)} M` : 'tap the disk'} label="the pixel you picked" />
        </div>
        <DemoCallout>
          {inc < 20 ? (
            <>
              Seen almost face on, the gas moves across the line of sight, and g is below 1 everywhere: {fmt(stats.lo, 2)} at the inner edge. That is gravitational redshift together with the time
              dilation of gas moving at half the speed of light. No ordinary Doppler shift survives.
            </>
          ) : (
            <>
              The approaching side reaches g = {fmt(stats.hi, 2)} and the receding side drops to {fmt(stats.lo, 2)}. A source’s brightness goes as g⁴, so one side outshines the other{' '}
              {fmt((stats.hi / stats.lo) ** 4, 0)} times. Even the approaching side is redshifted near the inner edge, where gravity wins.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          g = 1/(√(1 − 2M/r<sub>obs</sub>) · uᵗ · (1 − Ωλ)), with uᵗ = 1/√(1 − 3M/r), Ω = √(M/r³) and λ the photon’s angular momentum per unit energy about the disk’s axis, read off each traced ray.
          Camera at 100M, disk from 6M to 20M, {W} × {H} rays.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
