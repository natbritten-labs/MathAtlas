'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '../../shared/FunctionInput';
import { INK, type PlotView, clamp, clear, drawAxes, drawScreenText, makeView, pointerPos, useCanvas } from '../../shared/plot';
import { clearGroup, useThreeScene } from '../../shared/three';
import { parse } from '@/lib/calculus/expr';
import {
  type CriticalKind,
  type CriticalPoint,
  derivativesOf,
  findCriticalPoints2,
  hessianEigen,
  quadraticAt,
} from '@/lib/calculus/critical';
import { fmt } from '../sceneKit';
import {
  type Landscape,
  buildLandscape,
  drawLandscape,
  floorFrame,
  gridGeometry,
  landscapeImage,
  landscapeSurface,
  sceneMap,
  squareBox,
  writeSurface,
} from '../landscape';
import { MathText } from '@/components/shared/MathText';

/**
 * The second-derivative test. Newton’s method on ∇f = 0, started from a grid
 * of seeds, finds the critical points; each is classified by the Hessian
 * determinant D = f_xx f_yy − f_xy² and marked by shape on the map and the
 * surface. Selecting one overlays its quadratic approximation (a bowl, a dome
 * or a saddle) on a window round the point, and a slider morphs the surface
 * into that quadric. Where D = 0 the quadric is flat in some direction and
 * the test is silent; a look at f on a small circle says what really happens.
 */

const HEIGHT = 420;
const PATCH = 40;
const MAX_POINTS = 40;

const KIND_COLOR: Record<CriticalKind, string> = {
  max: '#fb923c',
  min: '#22d3ee',
  saddle: '#34d399',
  degenerate: '#e2e8f0',
};
const KIND_LABEL: Record<CriticalKind, string> = {
  max: 'local max',
  min: 'local min',
  saddle: 'saddle',
  degenerate: 'inconclusive (D = 0)',
};
const QUADRIC = '#a78bfa';

const PRESETS = [
  { label: 'x³ − 3x + y²', value: 'x^3 - 3x + y^2', L: 2.2 },
  { label: 'monkey saddle x³ − 3xy²', value: 'x^3 - 3x y^2', L: 1.4 },
  { label: 'x⁴ + y⁴', value: 'x^4 + y^4', L: 1.4 },
  { label: 'xy e^(−(x²+y²)/2)', value: 'x y e^(-(x^2+y^2)/2)', L: 3 },
  {
    label: 'peaks',
    value: '3(1-x)^2 e^(-x^2-(y+1)^2) - 10(x/5 - x^3 - y^5) e^(-x^2-y^2) - e^(-(x+1)^2-y^2)/3',
    L: 3,
  },
];

/** The marker shape for each kind, drawn on the 2D map. */
function drawMarker(ctx: CanvasRenderingContext2D, px: number, py: number, kind: CriticalKind, r = 7) {
  ctx.fillStyle = KIND_COLOR[kind];
  ctx.strokeStyle = 'rgba(10, 10, 26, 0.95)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (kind === 'max') {
    ctx.moveTo(px, py - r);
    ctx.lineTo(px + r * 0.95, py + r * 0.7);
    ctx.lineTo(px - r * 0.95, py + r * 0.7);
    ctx.closePath();
  } else if (kind === 'min') {
    ctx.moveTo(px, py + r);
    ctx.lineTo(px + r * 0.95, py - r * 0.7);
    ctx.lineTo(px - r * 0.95, py - r * 0.7);
    ctx.closePath();
  } else if (kind === 'saddle') {
    const w = r * 0.38;
    // a plus sign: up and down in one direction, the other way across
    ctx.rect(px - r, py - w, 2 * r, 2 * w);
    ctx.rect(px - w, py - r, 2 * w, 2 * r);
  } else {
    ctx.moveTo(px, py - r);
    ctx.lineTo(px + r, py);
    ctx.lineTo(px, py + r);
    ctx.lineTo(px - r, py);
    ctx.closePath();
  }
  ctx.fill('nonzero');
  ctx.stroke();
}

/** A 3D marker of the same shape language: cone up, cone down, a cross of bars, a diamond. */
function markerMesh(kind: CriticalKind): THREE.Object3D {
  const material = new THREE.MeshPhongMaterial({ color: KIND_COLOR[kind], shininess: 70 });
  if (kind === 'max' || kind === 'min') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 18), material);
    // cones are built along +y; turn them to point up (max) or down (min) in the z-up scene
    cone.rotation.x = kind === 'max' ? Math.PI / 2 : -Math.PI / 2;
    cone.position.z = kind === 'max' ? 0.14 : -0.14;
    const g = new THREE.Group();
    g.add(cone);
    return g;
  }
  if (kind === 'saddle') {
    const g = new THREE.Group();
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.07), material);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.07), material);
    g.add(a, b);
    return g;
  }
  return new THREE.Mesh(new THREE.OctahedronGeometry(0.12), material);
}

export function SecondDerivativeTest() {
  const [src, setSrc] = useState(PRESETS[0].value);
  const [L, setL] = useState(PRESETS[0].L);
  const [selected, setSelected] = useState(0);
  const [quadric, setQuadric] = useState(true);
  const [morph, setMorph] = useState(0);
  const [animate, setAnimate] = useState(false);
  const [windowFrac, setWindowFrac] = useState(0.3);

  const calc = useMemo(() => {
    const d = derivativesOf(parse(src, ['x', 'y']));
    const box = squareBox(L);
    const points = findCriticalPoints2(d, box, { seeds: 16 })
      .sort((a, b) => b.value - a.value)
      .slice(0, MAX_POINTS);
    return { d, box, points };
  }, [src, L]);
  const land = useMemo(() => buildLandscape(calc.d.f, calc.box), [calc]);
  const image = useMemo(() => landscapeImage(land, 170), [land]);

  // a new function brings a new list; keep the selection in range
  useEffect(() => {
    setSelected((s) => (s < calc.points.length ? s : 0));
  }, [calc.points]);

  const point: CriticalPoint | null = calc.points[selected] ?? null;
  const w = windowFrac * L;
  const Q = useMemo(() => (point ? quadraticAt(point) : null), [point]);

  // how far the quadric is from f over the window: of order w³ at a non-degenerate point
  const gap = useMemo(() => {
    if (!point || !Q) return NaN;
    let worst = 0;
    for (let j = 0; j <= 20; j++)
      for (let i = 0; i <= 20; i++) {
        const x = point.x + w * (i / 10 - 1);
        const y = point.y + w * (j / 10 - 1);
        const d = Math.abs(calc.d.f(x, y) - Q(x, y));
        if (Number.isFinite(d)) worst = Math.max(worst, d);
      }
    return worst;
  }, [point, Q, w, calc]);

  const stateRef = useRef({ land, points: calc.points, point, Q, w, quadric, morph, animate, version: 0 });
  stateRef.current = { land, points: calc.points, point, Q, w, quadric, morph, animate, version: stateRef.current.version + 1 };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [7.4, -8.4, 6], target: [0, 0, -0.3] }, ({ scene }) => {
    const surface = landscapeSurface(96, 0.92);
    const frame = new THREE.Group();
    const markers = new THREE.Group();
    const patchGeometry = gridGeometry(PATCH);
    const patch = new THREE.Mesh(
      patchGeometry,
      new THREE.MeshPhongMaterial({
        color: QUADRIC,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
        shininess: 60,
      })
    );
    const patchWire = new THREE.Mesh(
      patchGeometry,
      new THREE.MeshBasicMaterial({ color: '#ddd6fe', wireframe: true, transparent: true, opacity: 0.25 })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.025, 8, 40),
      new THREE.MeshBasicMaterial({ color: INK.white })
    );
    scene.add(surface.mesh, frame, markers, patch, patchWire, ring);

    let built: Landscape | null = null;
    let builtPoints: CriticalPoint[] | null = null;
    let map = sceneMap(land);
    let seen = -1;
    let shown = -1;

    return (time) => {
      const s = stateRef.current;
      const t = s.animate ? 0.5 - 0.5 * Math.cos(time * 1.6) : s.morph;
      if (s.version === seen && (!s.animate || Math.abs(t - shown) < 1e-3)) return;
      seen = s.version;
      shown = t;
      if (s.land !== built) {
        built = s.land;
        map = sceneMap(s.land);
        surface.update(s.land, map);
        clearGroup(frame);
        frame.add(floorFrame(map, -map.zHalf - 0.8));
      }
      if (s.points !== builtPoints) {
        builtPoints = s.points;
        clearGroup(markers);
        for (const p of s.points) {
          const m = markerMesh(p.kind);
          m.position.set(map.X(p.x), map.Y(p.y), map.Z(p.value));
          markers.add(m);
        }
      }
      const p = s.point;
      ring.visible = !!p;
      patch.visible = patchWire.visible = !!p && !!s.Q && s.quadric;
      if (!p || !s.Q) return;
      ring.position.set(map.X(p.x), map.Y(p.y), map.Z(p.value));
      if (!patch.visible) return;
      const f = s.land.f;
      const Q = s.Q;
      writeSurface(
        patchGeometry,
        PATCH,
        (u, v, out) => {
          const x = p.x + s.w * (2 * u - 1);
          const y = p.y + s.w * (2 * v - 1);
          const z = (1 - t) * f(x, y) + t * Q(x, y);
          out[0] = map.X(x);
          out[1] = map.Y(y);
          // lift the patch a hair so it is not lost inside the surface at t = 0
          out[2] = map.Z(z) + 0.01;
        },
        () => 0.5
      );
    };
  });

  // the contour map with the markers; click a marker to select it
  const viewRef = useRef<PlotView | null>(null);
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -L, xMax: L, yMin: -L, yMax: L }, width, height, { equal: true, pad: 4 });
      viewRef.current = view;
      clear(ctx, view);
      drawLandscape(ctx, view, land, image);
      drawAxes(ctx, view, { grid: false, xLabel: 'x', yLabel: 'y' });
      if (point && quadric) {
        ctx.strokeStyle = QUADRIC;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(view.sx(point.x - w), view.sy(point.y + w), 2 * w * view.scaleX, 2 * w * view.scaleY);
        ctx.setLineDash([]);
      }
      calc.points.forEach((p, i) => {
        const px = view.sx(p.x);
        const py = view.sy(p.y);
        if (i === selected) {
          ctx.strokeStyle = INK.white;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, 12, 0, 2 * Math.PI);
          ctx.stroke();
        }
        drawMarker(ctx, px, py, p.kind);
      });
      // legend
      const kinds: CriticalKind[] = ['max', 'min', 'saddle', 'degenerate'];
      kinds.forEach((k, i) => {
        drawMarker(ctx, 14, 14 + 18 * i, k, 6);
        drawScreenText(ctx, KIND_LABEL[k], 26, 7 + 18 * i, { color: INK.text, font: '11px ui-sans-serif, system-ui' });
      });
      if (!calc.points.length)
        drawScreenText(ctx, 'no critical points found in this window', width / 2, height / 2, {
          align: 'center',
          color: INK.muted,
        });
      else
        drawScreenText(ctx, 'click a marker to select it', 8, height - 20, {
          color: INK.muted,
          font: '11px ui-sans-serif, system-ui',
        });
    },
    [land, image, calc, selected, point, quadric, w, L]
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px, py] = pointerPos(e);
    let best = -1;
    let bestD = 18;
    calc.points.forEach((p, i) => {
      const d = Math.hypot(view.sx(p.x) - px, view.sy(p.y) - py);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best >= 0) setSelected(best);
  };

  const counts = calc.points.reduce<Record<CriticalKind, number>>(
    (acc, p) => ({ ...acc, [p.kind]: acc[p.kind] + 1 }),
    { max: 0, min: 0, saddle: 0, degenerate: 0 }
  );

  const callout = (() => {
    if (!point) return 'No critical points in this window. Try a preset, or widen the domain.';
    const at = `At (${fmt(point.x)}, ${fmt(point.y)})`;
    const Dtext = `D = (${fmt(point.fxx, 3)})(${fmt(point.fyy, 3)}) − (${fmt(point.fxy, 3)})² = ${fmt(point.D, 3)}`;
    const [l1, l2] = hessianEigen(point.fxx, point.fxy, point.fyy);
    switch (point.kind) {
      case 'min':
        return `${at}: ${Dtext} > 0 and f_xx > 0. Both principal curvatures (${fmt(l1, 2)}, ${fmt(l2, 2)}) are positive, so the quadric is a bowl and f has a local minimum.`;
      case 'max':
        return `${at}: ${Dtext} > 0 and f_xx < 0. Both principal curvatures (${fmt(l1, 2)}, ${fmt(l2, 2)}) are negative, so the quadric is a dome and f has a local maximum.`;
      case 'saddle':
        return `${at}: ${Dtext} < 0. The principal curvatures (${fmt(l1, 2)}, ${fmt(l2, 2)}) have opposite signs: the quadric curves up one way and down the other, a saddle.`;
      default:
        return `${at}: D = ${fmt(point.D, 4)}, so the quadric is flat in at least one direction and the test is inconclusive. The cubic and quartic terms decide; sampling f on a small circle round the point shows it behaves like a ${
          point.probe === 'flat' ? 'flat spot' : point.probe === 'saddle' ? 'saddle' : `local ${point.probe}imum`
        }.`;
    }
  })();

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-5">
        <div
          ref={containerRef}
          className="w-full touch-none md:col-span-3"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="The surface z = f(x, y) with its critical points marked by type, and the quadratic approximation at the selected point."
        />
        <canvas
          ref={canvasRef}
          className="block w-full cursor-pointer touch-none border-t border-white/5 md:col-span-2 md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="Contour map with the critical points marked: triangles up for maxima, down for minima, plus signs for saddles, diamonds where the test is inconclusive. Click one to select it."
          onPointerDown={pick}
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
            setSelected(0);
            const preset = PRESETS.find((p) => p.value === s);
            if (preset) setL(preset.L);
          }}
        />
        {calc.points.length > 0 && (
          <OptionGroup
            aria-label="Critical point"
            value={selected}
            options={calc.points.map((p, i) => ({
              value: i,
              label: `${p.kind === 'max' ? '▲' : p.kind === 'min' ? '▼' : p.kind === 'saddle' ? '✚' : '◆'} (${fmt(p.x, 2)}, ${fmt(p.y, 2)})`,
            }))}
            onValueChange={setSelected}
          />
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={point ? fmt(point.value, 3) : '—'} label="f at the point" tone="cyan" />
          <DemoStat
            value={point ? `${fmt(point.fxx, 2)}, ${fmt(point.fyy, 2)}, ${fmt(point.fxy, 2)}` : '—'}
            label={<MathText>{'f_xx, f_yy, f_xy'}</MathText>}
            tone="purple"
          />
          <DemoStat value={point ? fmt(point.D, 3) : '—'} label={<MathText>{'D = f_xx f_yy − f_xy²'}</MathText>} tone="amber" />
          <DemoStat value={point ? KIND_LABEL[point.kind] : '—'} label="second-derivative test" tone="emerald" />
        </div>
        <DemoCallout><MathText>{callout}</MathText></DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Morph: surface → quadric"
            value={morph}
            displayValue={animate ? 'animating' : `${Math.round(morph * 100)}%`}
            min={0}
            max={1}
            step={0.01}
            disabled={animate || !quadric}
            onValueChange={setMorph}
          />
          <LabeledSlider
            label="Window half-width w"
            value={windowFrac}
            displayValue={fmt(w, 2)}
            min={0.05}
            max={0.6}
            step={0.01}
            onValueChange={setWindowFrac}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={quadric} onPressedChange={setQuadric}>
            Quadratic approximation
          </ToggleButton>
          <ToggleButton pressed={animate} onPressedChange={setAnimate} disabled={!quadric}>
            Animate morph
          </ToggleButton>
          <LabeledSlider
            className="min-w-[12rem] flex-1"
            label="Domain: −L ≤ x, y ≤ L"
            value={L}
            displayValue={`L = ${L.toFixed(1)}`}
            min={0.6}
            max={5}
            step={0.1}
            onValueChange={(v) => setL(clamp(v, 0.6, 5))}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={counts.max} label="maxima" tone="orange" />
          <DemoStat value={counts.min} label="minima" tone="cyan" />
          <DemoStat value={counts.saddle} label="saddles" tone="emerald" />
          <DemoStat value={Number.isFinite(gap) ? gap.toPrecision(3) : '—'} label="max |f − Q| on the window" tone="purple" />
        </div>
        <DemoNote>
          Critical points come from Newton’s method on ∇f = 0 started at a 16 × 16 grid of seeds, with duplicates
          merged, so a point can be missed if no seed is drawn to it. The Hessian entries are exact (symbolic second
          derivatives). The violet patch is (1 − t)f + tQ on the dashed window, where Q = f(a, b) + ½(f<sub>xx</sub> Δx² +
          2f<sub>xy</sub> ΔxΔy + f<sub>yy</sub> Δy²); at a non-degenerate point max |f − Q| shrinks like w³ as the window shrinks. Heights
          in 3D are rescaled to fit the scene.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
