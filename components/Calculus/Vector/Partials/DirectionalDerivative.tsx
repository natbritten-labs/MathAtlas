'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '../../shared/FunctionInput';
import {
  INK,
  type PlotView,
  clamp,
  clear,
  drawArrow,
  drawAxes,
  drawFunction,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
} from '../../shared/plot';
import { arrowMesh, axesGroup, contourSegments, setArrow, useThreeScene } from '../../shared/three';
import { compile2, diff, parse } from '@/lib/calculus/expr';
import { partials } from '@/lib/calculus/numeric';
import { dotMesh, fmt, polygonMesh, segmentMesh, setPolygon, setSegment } from '../sceneKit';
import {
  type Landscape,
  buildLandscape,
  drawLandscape,
  dynamicTube,
  landscapeImage,
  landscapeSurface,
  sceneMap,
  setTube,
  squareBox,
  strokeSegments,
} from '../landscape';
import { MathText } from '@/components/shared/MathText';

/**
 * The slope of a surface in any direction. Turn the unit vector u at a point:
 * the vertical plane through the point in direction u slices the surface,
 * and the slope of that slice is the directional derivative D_u f = ∇f · u.
 * Plotted in polar form, D_u f traces a circle through the origin whose
 * diameter is the gradient: largest along ∇f, zero along the level curve,
 * which is why the gradient is perpendicular to the contours.
 */

const HEIGHT = 400;
const LOWER = 220;
const DIR = INK.df; // u and the slope along it
const GRAD = INK.good; // the gradient
const LEVEL = INK.highlight;
const CURVE = 121;
const COMPASS = 52; // px

const PRESETS = [
  { label: 'two hills', value: 'e^(-(x-1)^2-y^2) + 0.8e^(-(x+1)^2-(y-0.6)^2)', L: 2.5 },
  { label: 'x e^(−x²−y²)', value: 'x e^(-x^2-y^2)', L: 2 },
  { label: '3 − x² − 2y²', value: '3 - x^2 - 2y^2', L: 1.6 },
  { label: 'x² − y²', value: 'x^2 - y^2', L: 1.6 },
  { label: 'sin x cos y', value: 'sin(x)cos(y)', L: 3 },
];

export function DirectionalDerivative() {
  const [src, setSrc] = useState(PRESETS[0].value);
  const [L, setL] = useState(PRESETS[0].L);
  const [pt, setPt] = useState<[number, number]>([0.3, -0.5]);
  const [theta, setTheta] = useState(0.6);
  const [spin, setSpin] = useState(false);

  const calc = useMemo(() => {
    const e = parse(src, ['x', 'y']);
    return { f: compile2(e), fx: compile2(diff(e, 'x')), fy: compile2(diff(e, 'y')) };
  }, [src]);
  const land = useMemo(() => buildLandscape(calc.f, squareBox(L)), [calc, L]);
  const image = useMemo(() => landscapeImage(land, 160), [land]);

  const [a, b] = pt;
  const fab = calc.f(a, b);
  const [nfx, nfy] = partials(calc.f, a, b);
  const gx = Number.isFinite(calc.fx(a, b)) ? calc.fx(a, b) : nfx;
  const gy = Number.isFinite(calc.fy(a, b)) ? calc.fy(a, b) : nfy;
  const gnorm = Math.hypot(gx, gy);
  const ux = Math.cos(theta);
  const uy = Math.sin(theta);
  const D = gx * ux + gy * uy;
  const phi = Math.atan2(gy, gx);
  const level = useMemo(
    () => contourSegments(land.f, [-L, L], [-L, L], [fab], 140)[0].segments,
    [land, L, fab]
  );

  useAnimationFrame((dt) => setTheta((t) => (t + dt * 0.8) % (2 * Math.PI)), spin);

  const stateRef = useRef({ land, pt, ux, uy, D, gx, gy, version: 0 });
  stateRef.current = { land, pt, ux, uy, D, gx, gy, version: stateRef.current.version + 1 };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [7.2, -8.4, 5.8], target: [0, 0, -0.4] }, ({ scene }) => {
    scene.add(axesGroup({ size: [3.4, 3.4, 2.1], grid: false }));
    const surface = landscapeSurface(96, 0.9);
    const slab = polygonMesh(4, DIR, 0.14);
    const slice = dynamicTube(CURVE, INK.f, 0.03);
    const tangent = segmentMesh(DIR, 0.028);
    const dot = dotMesh(INK.white, 0.085);
    const uArrow = arrowMesh(DIR, 0.03);
    const gArrow = arrowMesh(GRAD, 0.03);
    scene.add(surface.mesh, slab, slice, tangent, dot, uArrow, gArrow);
    let built: Landscape | null = null;
    let map = sceneMap(land);
    let seen = -1;
    const pts: [number, number, number][] = Array.from({ length: CURVE }, () => [0, 0, 0]);
    return () => {
      const s = stateRef.current;
      if (s.version === seen) return;
      seen = s.version;
      if (s.land !== built) {
        built = s.land;
        map = sceneMap(s.land);
        surface.update(s.land, map);
      }
      const { f, box } = s.land;
      const [A, B] = s.pt;
      // the parameter range where (A, B) + t·u stays in the box
      let t0 = -Infinity;
      let t1 = Infinity;
      for (const [p, d, lo, hi] of [
        [A, s.ux, box.x0, box.x1],
        [B, s.uy, box.y0, box.y1],
      ]) {
        if (Math.abs(d) < 1e-12) continue;
        const ta = (lo - p) / d;
        const tb = (hi - p) / d;
        t0 = Math.max(t0, Math.min(ta, tb));
        t1 = Math.min(t1, Math.max(ta, tb));
      }
      const top = map.zHalf + 0.8;
      const at = (t: number): [number, number] => [map.X(A + t * s.ux), map.Y(B + t * s.uy)];
      const [px0, py0] = at(t0);
      const [px1, py1] = at(t1);
      setPolygon(slab, [[px0, py0, -top], [px1, py1, -top], [px1, py1, top], [px0, py0, top]]);
      for (let i = 0; i < CURVE; i++) {
        const t = t0 + ((t1 - t0) * i) / (CURVE - 1);
        const x = A + t * s.ux;
        const y = B + t * s.uy;
        pts[i][0] = map.X(x);
        pts[i][1] = map.Y(y);
        pts[i][2] = map.Z(f(x, y));
      }
      setTube(slice, pts);
      const P: [number, number, number] = [map.X(A), map.Y(B), map.Z(f(A, B))];
      dot.position.set(...P);
      const d = new THREE.Vector3(map.k * s.ux, map.k * s.uy, map.kz * s.D).normalize().multiplyScalar(1.3);
      setSegment(tangent, [P[0] - d.x, P[1] - d.y, P[2] - d.z], [P[0] + d.x, P[1] + d.y, P[2] + d.z]);
      // the compass on the floor under the point
      const floor = -top + 0.02;
      const from = { x: P[0], y: P[1], z: floor };
      setArrow(uArrow, from, { x: s.ux * 0.9, y: s.uy * 0.9, z: 0 });
      const g = Math.hypot(s.gx, s.gy);
      setArrow(gArrow, from, g > 1e-9 ? { x: (s.gx / g) * 1.2, y: (s.gy / g) * 1.2, z: 0 } : { x: 0, y: 0, z: 0 });
    };
  });

  // the contour map with the compass
  const viewRef = useRef<PlotView | null>(null);
  const { canvasRef: mapRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -L, xMax: L, yMin: -L, yMax: L }, width, height, { equal: true, pad: 4 });
      viewRef.current = view;
      clear(ctx, view);
      drawLandscape(ctx, view, land, image);
      drawAxes(ctx, view, { grid: false, xLabel: 'x', yLabel: 'y' });
      strokeSegments(ctx, view, level, LEVEL, 2.5);
      const r = COMPASS / view.scaleX;
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(view.sx(a), view.sy(b), COMPASS, 0, 2 * Math.PI);
      ctx.stroke();
      // the line through the point in direction u
      drawSegment(ctx, view, a - 3 * L * ux, b - 3 * L * uy, a + 3 * L * ux, b + 3 * L * uy, { color: 'rgba(244, 114, 182, 0.45)', width: 1, dash: [4, 4] });
      if (gnorm > 1e-9) {
        drawArrow(ctx, view, a, b, a + (gx / gnorm) * r * 1.35, b + (gy / gnorm) * r * 1.35, { color: GRAD, width: 3 });
      }
      drawArrow(ctx, view, a, b, a + ux * r, b + uy * r, { color: DIR, width: 3 });
      drawPoint(ctx, view, a, b, { color: INK.white, r: 6 });
      drawScreenText(ctx, '∇f', 8, 8, { color: GRAD, font: 'italic 13px ui-serif, Georgia, serif' });
      drawScreenText(ctx, 'u', 34, 8, { color: DIR, font: 'italic 13px ui-serif, Georgia, serif' });
      drawScreenText(ctx, 'level curve', 52, 9, { color: LEVEL, font: '11px ui-sans-serif, system-ui' });
      drawScreenText(ctx, 'drag the point, or drag elsewhere to aim u', 8, height - 20, { color: INK.muted, font: '11px ui-sans-serif, system-ui' });
    },
    [land, image, level, a, b, ux, uy, gx, gy, gnorm, L]
  );

  const dragRef = useRef<'point' | 'aim' | null>(null);
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px, py] = pointerPos(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = Math.hypot(px - view.sx(a), py - view.sy(b)) < 14 ? 'point' : 'aim';
    onMove(e);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view || !dragRef.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const [px, py] = pointerPos(e);
    if (dragRef.current === 'point') setPt([clamp(view.wx(px), -L, L), clamp(view.wy(py), -L, L)]);
    else {
      const dx = px - view.sx(a);
      const dy = view.sy(b) - py;
      if (Math.hypot(dx, dy) > 4) {
        setSpin(false);
        setTheta((Math.atan2(dy, dx) + 2 * Math.PI) % (2 * Math.PI));
      }
    }
  };

  // polar plot: the point D_u f · u for every direction u
  const { canvasRef: polarRef } = useCanvas(
    (ctx, width, height) => {
      const R = Math.max(gnorm, 1e-3) * 1.15;
      const view = makeView({ xMin: -R, xMax: R, yMin: -R, yMax: R }, width, height, { equal: true, pad: 10 });
      clear(ctx, view);
      drawAxes(ctx, view, { labels: false });
      // circle of radius |∇f| for reference
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(view.sx(0), view.sy(0), gnorm * view.scaleX, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      // the D_u f circle: centre ∇f/2, radius |∇f|/2
      ctx.strokeStyle = DIR;
      ctx.lineWidth = 2.25;
      ctx.beginPath();
      ctx.arc(view.sx(gx / 2), view.sy(gy / 2), (gnorm / 2) * view.scaleX, 0, 2 * Math.PI);
      ctx.stroke();
      drawArrow(ctx, view, 0, 0, gx, gy, { color: GRAD, width: 2.5 });
      // u as a ray, and the current point D·u
      drawSegment(ctx, view, 0, 0, ux * R, uy * R, { color: 'rgba(244, 114, 182, 0.5)', width: 1, dash: [4, 4] });
      if (gnorm > 1e-9) {
        // the level-curve directions, where D_u f = 0
        const lx = -gy / gnorm;
        const ly = gx / gnorm;
        drawSegment(ctx, view, -lx * R, -ly * R, lx * R, ly * R, { color: LEVEL, width: 1, dash: [2, 4] });
      }
      drawPoint(ctx, view, D * ux, D * uy, { color: D >= 0 ? DIR : INK.bad, r: 6 });
      drawScreenText(ctx, 'polar plot of D_u f', 8, 8, { color: INK.muted, font: '11px ui-sans-serif, system-ui' });
      drawScreenText(ctx, D >= 0 ? 'D_u f > 0: drawn along u' : 'D_u f < 0: drawn along −u', 8, height - 20, {
        color: D >= 0 ? DIR : INK.bad,
        font: '11px ui-sans-serif, system-ui',
      });
    },
    [gx, gy, gnorm, ux, uy, D]
  );

  // D_u f against θ: a cosine wave of amplitude |∇f|
  const { canvasRef: waveRef } = useCanvas(
    (ctx, width, height) => {
      const R = Math.max(gnorm, 1e-3) * 1.25;
      const view = makeView({ xMin: 0, xMax: 2 * Math.PI, yMin: -R, yMax: R }, width, height, { pad: 6 });
      clear(ctx, view);
      drawAxes(ctx, view, { piTicks: true, xLabel: 'θ', yLabel: 'D_u f' });
      drawSegment(ctx, view, 0, gnorm, 2 * Math.PI, gnorm, { color: GRAD, width: 1, dash: [4, 4] });
      drawSegment(ctx, view, 0, -gnorm, 2 * Math.PI, -gnorm, { color: GRAD, width: 1, dash: [4, 4] });
      drawFunction(ctx, view, (t) => gx * Math.cos(t) + gy * Math.sin(t), { color: DIR });
      drawPoint(ctx, view, theta, D, { color: INK.white });
      drawScreenText(ctx, `±|∇f| = ±${fmt(gnorm, 3)}`, width - 8, 8, { color: GRAD, align: 'right', font: '11px ui-sans-serif, system-ui' });
    },
    [gx, gy, gnorm, theta, D]
  );

  const angleToGrad = gnorm > 1e-9 ? Math.acos(clamp(D / gnorm, -1, 1)) : NaN;
  const deg = (r: number) => `${Math.round((r * 180) / Math.PI)}°`;
  const callout = (() => {
    if (gnorm < 1e-6) return 'The gradient is zero here: every direction is level to first order. This is a critical point.';
    const ang = (angleToGrad * 180) / Math.PI;
    if (ang < 4) return `u points along ∇f, the direction of steepest ascent: D_u f = |∇f| = ${fmt(gnorm, 3)}, the largest slope available here.`;
    if (ang > 176) return `u points against ∇f, straight downhill: D_u f = −|∇f| = ${fmt(-gnorm, 3)}.`;
    if (Math.abs(ang - 90) < 3) return 'u is perpendicular to ∇f, along the yellow level curve: the slope is zero, because walking along a contour keeps your height.';
    return `u makes ${deg(angleToGrad)} with ∇f, so D_u f = |∇f| cos ${deg(angleToGrad)} = ${fmt(D, 3)}: ${D > 0 ? 'uphill' : 'downhill'}, but less steeply than along ∇f.`;
  })();

  return (
    <DemoFrame embedId="directional-derivative">
      <div className="grid md:grid-cols-5">
        <div
          ref={containerRef}
          className="w-full touch-none md:col-span-3"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="The surface cut by a vertical plane through the point in direction u, with the slice curve and its tangent line."
        />
        <canvas
          ref={mapRef}
          className="block w-full cursor-crosshair touch-none border-t border-white/5 md:col-span-2 md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="Contour map with the point, the direction u, the gradient and the level curve through the point. Drag the point, or drag elsewhere to aim u."
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (dragRef.current = null)}
        />
      </div>
      <div className="grid border-t border-white/5 sm:grid-cols-2">
        <canvas
          ref={polarRef}
          className="block w-full"
          style={{ height: LOWER }}
          role="img"
          aria-label="Polar plot of the directional derivative: a circle through the origin with the gradient as its diameter."
        />
        <canvas
          ref={waveRef}
          className="block w-full border-t border-white/5 sm:border-l sm:border-t-0"
          style={{ height: LOWER }}
          role="img"
          aria-label="The directional derivative against the angle of u: a cosine wave of amplitude |∇f|."
        />
      </div>
      <DemoControls>
        <FunctionInput
          label="f(x, y) ="
          value={src}
          vars={['x', 'y']}
          presets={PRESETS.map(({ label, value }) => ({ label, value }))}
          onChange={(s) => {
            setSrc(s);
            const preset = PRESETS.find((p) => p.value === s);
            if (preset) {
              setL(preset.L);
              setPt(([x, y]) => [clamp(x, -preset.L, preset.L), clamp(y, -preset.L, preset.L)]);
            }
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`(${fmt(gx, 2)}, ${fmt(gy, 2)})`} label={<MathText>{'∇f = (f_x, f_y)'}</MathText>} tone="emerald" />
          <DemoStat value={fmt(gnorm, 3)} label="|∇f|: the steepest slope" tone="emerald" />
          <DemoStat value={`(${fmt(ux, 2)}, ${fmt(uy, 2)})`} label={`u at θ = ${deg(theta)}`} tone="rose" />
          <DemoStat value={fmt(D, 3)} label={<MathText>{'D_u f = ∇f · u'}</MathText>} tone="rose" />
        </div>
        <DemoCallout><MathText>{callout}</MathText></DemoCallout>
        <LabeledSlider
          label="Direction θ of u"
          tone="rose"
          value={theta}
          displayValue={deg(theta)}
          min={0}
          max={2 * Math.PI}
          step={0.005}
          onValueChange={(v) => {
            setSpin(false);
            setTheta(v);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={spin} onPressedChange={setSpin} tone="rose">
            Spin u
          </ToggleButton>
          <ActionButton
            tone="emerald"
            disabled={gnorm < 1e-9}
            onClick={() => {
              setSpin(false);
              setTheta((phi + 2 * Math.PI) % (2 * Math.PI));
            }}
          >
            Point u along ∇f
          </ActionButton>
          <ActionButton
            tone="amber"
            disabled={gnorm < 1e-9}
            onClick={() => {
              setSpin(false);
              setTheta((phi + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI));
            }}
          >
            Along the level curve
          </ActionButton>
        </div>
        <DemoNote>
          The pink plane contains the point and the direction u; the curve where it meets the surface is the slice
          whose slope is D<sub>u</sub> f. The 3D height is rescaled to fit, so read slopes from the numbers. In the polar plot
          each direction u is marked at distance D<sub>u</sub> f along u (along −u when D<sub>u</sub> f is negative, which lands on the
          same circle): the circle with diameter ∇f.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
