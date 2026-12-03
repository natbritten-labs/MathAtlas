'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bergerSphere, unitS3BallVolume } from '@/lib/poincare/monotone';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt } from '../RicciFlow/flowKit';
import { plotTitle } from './kit';

/**
 * Collapsing with bounded curvature: the Berger spheres. S³ with its Hopf circles shrunk by ε. The
 * curvature stays at most 4 while the volume 2π²ε, and with it Vol B(x, r)/r³ at the curvature scale,
 * goes to 0 (bounds from the Hopf map in lib/poincare/monotone.ts). This is what Perelman proved cannot
 * happen, at the scale of the curvature, in a Ricci flow from a closed 3-manifold.
 */

const PICTURE_HEIGHT = 300;
const EPS_MIN = 0.02;
const ROUND_RATIO = unitS3BallVolume(1)!; // ε = 1: the round unit S³, where r = 1.
const RATIO_TOP = 18;

/** A unit vector on the base sphere from latitude and longitude (degrees). */
const onSphere = (lat: number, lon: number): [number, number, number] => {
  const a = (lat * Math.PI) / 180;
  const b = (lon * Math.PI) / 180;
  return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
};

/** Tilt the view by 20° about the horizontal axis, so the top of the sphere shows. */
const TILT = (20 * Math.PI) / 180;
const view = ([x, y, z]: [number, number, number]): [number, number, number] => [x, y * Math.cos(TILT) - z * Math.sin(TILT), y * Math.sin(TILT) + z * Math.cos(TILT)];

export function BergerPanel() {
  const [eps, setEps] = useState(0.4);
  const [shrinking, setShrinking] = useState(false);
  const b = useMemo(() => bergerSphere(eps), [eps]);

  useAnimationLoop((dt) => {
    const next = Math.max(EPS_MIN, Math.round((eps - dt * 0.18) * 1000) / 1000);
    setEps(next);
    if (next <= EPS_MIN) setShrinking(false);
  }, shrinking);

  const toggleShrink = () => {
    if (shrinking) {
      setShrinking(false);
      return;
    }
    if (eps <= EPS_MIN) setEps(1);
    setShrinking(true);
  };

  // Curves against ε, computed once.
  const curves = useMemo(() => {
    const kMax: [number, number][] = [];
    const kMin: [number, number][] = [];
    const lo: [number, number][] = [];
    const hi: [number, number][] = [];
    for (let i = 0; i <= 200; i++) {
      const e = Math.max(1e-3, i / 200);
      const q = bergerSphere(e);
      if (!q) continue;
      kMax.push([e, q.kHorizontal]);
      kMin.push([e, q.kVertical]);
      lo.push([e, q.ratioLower]);
      hi.push([e, q.ratioUpper]);
    }
    return { kMax, kMin, lo, hi };
  }, []);

  // --- Schematic: the base 2-sphere, each point carrying a Hopf circle of length 2πε. ---
  const pictureCanvas = useCanvas(
    (ctx, w, h) => {
      if (!b) return;
      const R = Math.min(w * 0.36, h * 0.36);
      const cx = w / 2;
      const cy = h / 2 + 8;
      const P = (v: [number, number, number]): [number, number, number] => {
        const [x, y, z] = view(v);
        return [cx + x * R, cy - y * R, z];
      };
      const grad = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.32)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0.08)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = INK.surface;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // The ball’s shadow on the base: a cap of geodesic radius r on the sphere of radius ½ (angle 2r).
      const x0 = onSphere(25, -25);
      const cap = (angle: number) => {
        // Orthonormal frame at x0.
        const up: [number, number, number] = [0, 1, 0];
        const dot = up[0] * x0[0] + up[1] * x0[1] + up[2] * x0[2];
        let e1: [number, number, number] = [up[0] - dot * x0[0], up[1] - dot * x0[1], up[2] - dot * x0[2]];
        const n1 = Math.hypot(...e1);
        e1 = [e1[0] / n1, e1[1] / n1, e1[2] / n1];
        const e2: [number, number, number] = [x0[1] * e1[2] - x0[2] * e1[1], x0[2] * e1[0] - x0[0] * e1[2], x0[0] * e1[1] - x0[1] * e1[0]];
        const pts: [number, number, number][] = [];
        for (let k = 0; k <= 96; k++) {
          const phi = (2 * Math.PI * k) / 96;
          const c = Math.cos(angle);
          const sn = Math.sin(angle);
          pts.push(P([c * x0[0] + sn * (Math.cos(phi) * e1[0] + Math.sin(phi) * e2[0]), c * x0[1] + sn * (Math.cos(phi) * e1[1] + Math.sin(phi) * e2[1]), c * x0[2] + sn * (Math.cos(phi) * e1[2] + Math.sin(phi) * e2[2])]));
        }
        return pts;
      };
      const outer = cap(Math.min(Math.PI, 2 * b.scale));
      ctx.fillStyle = INK.accentSoft;
      ctx.beginPath();
      for (const [x, y] of outer) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const innerAngle = 2 * (b.scale - Math.PI * eps);
      if (innerAngle > 0) {
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        for (const [x, y] of cap(innerAngle)) ctx.lineTo(x, y);
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Hopf circles standing on the front half of the sphere (a schematic: their size is proportional to ε).
      const ring = Math.max(0.6, eps * R * 0.16);
      ctx.lineWidth = 1.4;
      for (const lat of [-60, -30, 0, 30, 60])
        for (let lon = -180; lon < 180; lon += lat === 0 ? 30 : 40) {
          const v = onSphere(lat, lon);
          const [x, y, z] = P(v);
          if (z < 0.15) continue;
          ctx.strokeStyle = `rgba(251, 191, 36, ${(0.35 + 0.6 * z).toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(x, y - ring * 0.5, ring, ring * 0.45, 0, 0, 2 * Math.PI);
          ctx.stroke();
        }
      const [px, py] = P(x0);
      disc(ctx, px, py, 4, INK.accent);
      label(ctx, 'x', px + 7, py - 6, INK.accent);
      label(ctx, 'a 2-sphere of radius ½;', 12, 16, INK.muted);
      label(ctx, 'each point carries a Hopf circle', 12, 32, INK.muted);
      label(ctx, 'shaded: where the ball B(x, r) sits', 12, h - 30, INK.accent);
      label(ctx, `circle length 2πε = ${b.fibreLength.toFixed(3)}`, 12, h - 12, INK.loop);
    },
    [b, eps]
  );

  // --- Curvature and the ratio against ε. ---
  const chartCanvas = useCanvas(
    (ctx, w, h) => {
      if (!b) return;
      const half = Math.floor(h / 2);
      const top = makePlot(w, half, [0, 1], [0, 4.5], { left: 44, right: 14, top: 24, bottom: 30 });
      drawAxes(ctx, top, [0, 0.5, 1], [0, 1, 2, 3, 4], { fmtX: (v) => String(v) });
      drawCurve(ctx, top, curves.kMin, INK.positive, 1.5, [5, 4]);
      drawCurve(ctx, top, curves.kMax, INK.positive, 2.5);
      drawCurve(ctx, top, [[eps, 0], [eps, 4.5]], INK.accent, 1.2);
      plotTitle(ctx, top, 'sectional curvatures: bounded');
      ctx.save();
      ctx.translate(0, half);
      const bottom = makePlot(w, h - half, [0, 1], [0, RATIO_TOP], { left: 44, right: 14, top: 24, bottom: 36 });
      drawAxes(ctx, bottom, [0, 0.25, 0.5, 0.75, 1], [0, 5, 10, 15], { xLabel: 'ε, the size of the Hopf circles', fmtX: (v) => String(v) });
      // The band where Vol B/r³ must lie.
      ctx.save();
      ctx.beginPath();
      ctx.rect(bottom.left, bottom.top, bottom.width, bottom.height);
      ctx.clip();
      ctx.beginPath();
      for (const [e, v] of curves.hi) ctx.lineTo(bottom.x(e), bottom.y(Math.min(v, RATIO_TOP)));
      for (let i = curves.lo.length - 1; i >= 0; i--) ctx.lineTo(bottom.x(curves.lo[i][0]), bottom.y(curves.lo[i][1]));
      ctx.closePath();
      ctx.fillStyle = INK.badSoft;
      ctx.fill();
      ctx.restore();
      drawCurve(ctx, bottom, curves.hi, INK.bad, 1.5);
      drawCurve(ctx, bottom, curves.lo, INK.bad, 1.5);
      drawCurve(ctx, bottom, [[eps, 0], [eps, RATIO_TOP]], INK.accent, 1.2);
      disc(ctx, bottom.x(1), bottom.y(ROUND_RATIO), 4.5, INK.spherical);
      label(ctx, 'round S³', bottom.x(1) - 8, bottom.y(ROUND_RATIO) - 10, INK.spherical, 'right');
      plotTitle(ctx, bottom, 'Vol B(x, r) ÷ r³ lies in the band: → 0');
      ctx.restore();
    },
    [b, eps, curves]
  );

  if (!b) return null;
  const message =
    eps <= 0.05
      ? `The circles are tiny: the whole space has volume ${fmt(b.volume, 3)}, yet its curvature is still at most ${fmt(b.kHorizontal, 2)}. At the curvature scale the ball holds almost nothing, between ${fmt(b.ratioLower, 3)} and ${fmt(b.ratioUpper, 3)} times r³. That is collapse, and Perelman proved Ricci flow never does it.`
      : `Shrink ε. The largest curvature, 4 − 3ε², never passes 4, so the curvature scale r stays near ½. But every ball of that radius wraps round the tiny circles, and its volume falls with ε.`;

  return (
    <>
      <div className="grid md:grid-cols-2">
        <canvas ref={pictureCanvas} className="block w-full border-b md:border-b-0 md:border-r" style={{ height: PICTURE_HEIGHT }} aria-label="The base 2-sphere of the Hopf map with small Hopf circles on it" />
        <canvas ref={chartCanvas} className="block w-full" style={{ height: PICTURE_HEIGHT }} aria-label="Sectional curvatures and the noncollapsing ratio against epsilon" />
      </div>
      <DemoControls>
        <LabeledSlider
          label="ε: how much the Hopf circles are shrunk (1 is the round S³)"
          value={eps}
          displayValue={eps.toFixed(3)}
          min={EPS_MIN}
          max={1}
          step={0.005}
          onValueChange={(v) => {
            setShrinking(false);
            setEps(v);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary={!shrinking} onClick={toggleShrink}>
            {shrinking ? 'Pause' : 'Shrink the circles'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setShrinking(false);
              setEps(1);
            }}
          >
            Back to round
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(b.volume, 3)} label="volume 2π²ε" />
          <DemoStat value={fmt(b.kHorizontal, 3)} label="largest curvature 4 − 3ε²" tone="orange" />
          <DemoStat value={fmt(b.scale, 3)} label="curvature scale r" tone="rose" />
          <DemoStat value={eps === 1 ? fmt(ROUND_RATIO, 3) : `${fmt(b.ratioLower, 2)}–${fmt(b.ratioUpper, 2)}`} label={eps === 1 ? 'Vol B ÷ r³ (round: exact)' : 'Vol B ÷ r³ lies between'} alarming={b.ratioUpper < 1} />
        </div>
        <DemoCallout tone={eps <= 0.05 ? 'rose' : undefined}>{message}</DemoCallout>
        <Legend>
          <Key colour={INK.loop}>Hopf circles</Key>
          <Key colour={INK.positive}>curvature of the horizontal plane, 4 − 3ε²</Key>
          <Key colour={INK.positive} dashed>
            planes containing a circle, ε²
          </Key>
          <Key colour={INK.bad}>bounds on Vol B ÷ r³</Key>
        </Legend>
        <DemoNote>
          The Hopf map sends each circle to one point of a 2-sphere of radius ½, and the ball B(x, r) lies between the circles over the cap of radius r (solid outline) and
          those over the cap of radius r − πε (dashed), which gives the band. It is narrow for small ε and wide near the round sphere, where the exact value is shown.
        </DemoNote>
      </DemoControls>
    </>
  );
}
