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
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '../../shared/FunctionInput';
import {
  INK,
  type PlotView,
  clear,
  drawArrow,
  drawAxes,
  drawPoint,
  drawScreenText,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
} from '../../shared/plot';
import { clearGroup, contourSegments, useThreeScene } from '../../shared/three';
import { compile2, diff, parse } from '@/lib/calculus/expr';
import {
  type ConstrainedExtremum,
  type ConstraintPath,
  chainSegments,
  constraintPath,
  extremaAlong,
  lagrangeAt,
  pointAt,
  projectOnto,
} from '@/lib/calculus/constraint';
import { dotMesh, fmt } from '../sceneKit';
import {
  type Box2,
  type Landscape,
  buildLandscape,
  drawLandscape,
  dynamicTube,
  floorFrame,
  landscapeImage,
  landscapeSurface,
  sceneMap,
  setTube,
  squareBox,
  strokeSegments,
} from '../landscape';
import { MathText } from '@/components/shared/MathText';

/**
 * Lagrange multipliers. The contour map of f carries the constraint curve
 * g = c; a point slides along it with the gradients ∇f and ∇g drawn at it,
 * and the strip below plots f along the curve against arc length. Where f is
 * largest or smallest on the curve, the level curve of f through the point
 * just touches the constraint, so ∇f ∥ ∇g: ∇f = λ∇g. In 3D the curve is
 * lifted onto the surface: the constrained problem is the highest and lowest
 * points of a path on a hill.
 */

const HEIGHT = 400;
const STRIP = 160;
const SAMPLES = 360;
const GRAD_F = INK.df;
const GRAD_G = INK.good;
const CURVE = INK.ddf;
const PARALLEL_DEG = 1.5;

interface Preset {
  id: string;
  label: string;
  f: string;
  g: string;
  c: number;
  box: Box2;
}

const PRESETS: Preset[] = [
  { id: 'xy-circle', label: 'xy on the unit circle', f: 'x y', g: 'x^2 + y^2', c: 1, box: squareBox(1.6) },
  { id: 'line-ellipse', label: 'x + y on an ellipse', f: 'x + y', g: 'x^2/4 + y^2', c: 1, box: squareBox(2.5) },
  {
    id: 'fence',
    label: 'Fence by a river',
    f: 'x y',
    g: 'x + 2y',
    c: 4,
    box: { x0: -0.3, x1: 4.5, y0: -0.3, y1: 2.5 },
  },
  { id: 'distance', label: 'Nearest point to (2, 1)', f: '(x-2)^2 + (y-1)^2', g: 'x^2 + y^2', c: 1, box: squareBox(2.6) },
];

export function LagrangeMultipliers() {
  const [preset, setPreset] = useState(PRESETS[0]);
  const [fSrc, setFSrc] = useState(PRESETS[0].f);
  const [gSrc, setGSrc] = useState(PRESETS[0].g);
  const [c, setC] = useState(PRESETS[0].c);
  const [u, setU] = useState(0.06);
  const [playing, setPlaying] = useState(false);
  const [show3D, setShow3D] = useState(false);
  const box = preset.box;

  const F = useMemo(() => {
    const e = parse(fSrc, ['x', 'y']);
    return { f: compile2(e), fx: compile2(diff(e, 'x')), fy: compile2(diff(e, 'y')) };
  }, [fSrc]);
  const G = useMemo(() => {
    const e = parse(gSrc, ['x', 'y']);
    const g = compile2(e);
    // the range of g over the box sets the range of the c slider
    const vals: number[] = [];
    for (let j = 0; j <= 40; j++)
      for (let i = 0; i <= 40; i++) {
        const v = g(box.x0 + ((box.x1 - box.x0) * i) / 40, box.y0 + ((box.y1 - box.y0) * j) / 40);
        if (Number.isFinite(v)) vals.push(v);
      }
    vals.sort((a, b) => a - b);
    const lo = vals.length ? vals[Math.floor(0.02 * (vals.length - 1))] : -1;
    const hi = vals.length ? vals[Math.ceil(0.98 * (vals.length - 1))] : 1;
    return { g, gx: compile2(diff(e, 'x')), gy: compile2(diff(e, 'y')), lo, hi: hi > lo ? hi : lo + 1 };
  }, [gSrc, box]);

  const land = useMemo(() => buildLandscape(F.f, box), [F, box]);
  const image = useMemo(() => landscapeImage(land, 170), [land]);

  // the constraint curve: the longest piece of g = c in the box, resampled evenly by arc length
  const curve = useMemo(() => {
    const [{ segments }] = contourSegments(G.g, [box.x0, box.x1], [box.y0, box.y1], [c], 160);
    const lines = chainSegments(segments, 1e-9);
    if (!lines.length) return null;
    const paths = lines.map(constraintPath).sort((a, b) => b.length - a.length);
    const path: ConstraintPath = paths[0];
    if (!(path.length > 0)) return null;
    const project = (x: number, y: number) => projectOnto(G.g, G.gx, G.gy, c, x, y);
    // a closed curve wraps round, so its last sample repeats the first
    const n = SAMPLES + 1;
    const xs = new Float64Array(n);
    const ys = new Float64Array(n);
    const vs = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const t = (path.length * i) / SAMPLES;
      const [x, y] = project(...pointAt(path, t));
      xs[i] = x;
      ys[i] = y;
      vs[i] = F.f(x, y);
    }
    const extrema: ConstrainedExtremum[] = extremaAlong(F.f, path, project);
    const pieces = paths.length;
    return { path, project, xs, ys, vs, extrema, pieces, segments };
  }, [G, F, c, box]);

  useAnimationFrame((dt) => {
    if (!curve) return;
    const next = u + dt * 0.05;
    if (curve.path.closed) setU(next % 1);
    else if (next >= 1) {
      setU(1);
      setPlaying(false);
    } else setU(next);
  }, playing && !!curve);

  // the point on the curve and everything measured there
  const here = useMemo(() => {
    if (!curve) return null;
    const s = u * curve.path.length;
    const [x, y] = curve.project(...pointAt(curve.path, s));
    const fx = F.fx(x, y);
    const fy = F.fy(x, y);
    const gx = G.gx(x, y);
    const gy = G.gy(x, y);
    const { lambda, angle } = lagrangeAt(fx, fy, gx, gy);
    // the rate of change of f along the curve, in the direction of increasing s
    const h = curve.path.length * 1e-4;
    const a = curve.project(...pointAt(curve.path, s - h));
    const b = curve.project(...pointAt(curve.path, s + h));
    const slope = (F.f(...b) - F.f(...a)) / Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { s, x, y, value: F.f(x, y), fx, fy, gx, gy, lambda, angle, slope };
  }, [curve, u, F, G]);

  const parallel = !!here && (here.angle * 180) / Math.PI < PARALLEL_DEG;
  const levelHere = useMemo(
    () => (here ? contourSegments(F.f, [box.x0, box.x1], [box.y0, box.y1], [here.value], 110)[0].segments : []),
    [here, F, box]
  );

  // the contour map
  const viewRef = useRef<PlotView | null>(null);
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: box.x0, xMax: box.x1, yMin: box.y0, yMax: box.y1 }, width, height, { equal: true, pad: 4 });
      viewRef.current = view;
      clear(ctx, view);
      drawLandscape(ctx, view, land, image);
      drawAxes(ctx, view, { grid: false, xLabel: 'x', yLabel: 'y' });
      if (curve) {
        // the constraint with a soft glow
        ctx.save();
        ctx.globalAlpha = 0.35;
        strokeSegments(ctx, view, curve.segments, CURVE, 7);
        ctx.restore();
        strokeSegments(ctx, view, curve.segments, CURVE, 2.5);
      }
      if (here) {
        ctx.setLineDash([6, 4]);
        strokeSegments(ctx, view, levelHere, parallel ? INK.highlight : 'rgba(248, 250, 252, 0.8)', 1.6);
        ctx.setLineDash([]);
      }
      if (curve)
        for (const e of curve.extrema)
          drawPoint(ctx, view, e.x, e.y, { color: e.kind === 'max' ? '#fb923c' : '#22d3ee', r: 4.5, hollow: true });
      if (here) {
        const len = 0.16 * Math.min(box.x1 - box.x0, box.y1 - box.y0);
        const nf = Math.hypot(here.fx, here.fy);
        const ng = Math.hypot(here.gx, here.gy);
        if (nf > 1e-9) drawArrow(ctx, view, here.x, here.y, here.x + (len * here.fx) / nf, here.y + (len * here.fy) / nf, { color: GRAD_F, width: 2.5 });
        if (ng > 1e-9) drawArrow(ctx, view, here.x, here.y, here.x + (len * here.gx) / ng, here.y + (len * here.gy) / ng, { color: GRAD_G, width: 2.5 });
        if (parallel) {
          ctx.strokeStyle = INK.highlight;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(view.sx(here.x), view.sy(here.y), 13, 0, 2 * Math.PI);
          ctx.stroke();
        }
        drawPoint(ctx, view, here.x, here.y, { color: INK.white, r: 6 });
      }
      drawScreenText(ctx, '∇f', 10, 8, { color: GRAD_F, font: 'bold 13px ui-sans-serif, system-ui' });
      drawScreenText(ctx, '∇g', 34, 8, { color: GRAD_G, font: 'bold 13px ui-sans-serif, system-ui' });
      drawScreenText(ctx, `g = ${fmt(c, 2)}`, 60, 8, { color: CURVE, font: 'bold 13px ui-sans-serif, system-ui' });
      if (!curve) drawScreenText(ctx, 'g = c does not cross this window', width / 2, height / 2, { align: 'center', color: INK.muted });
      else drawScreenText(ctx, 'drag along the curve', 8, height - 20, { color: INK.muted, font: '11px ui-sans-serif, system-ui' });
    },
    [land, image, curve, here, levelHere, parallel, box, c]
  );

  // dragging snaps to the nearest sample on the curve
  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view || !curve) return;
    const [px, py] = pointerPos(e);
    const x = view.wx(px);
    const y = view.wy(py);
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < curve.xs.length; i++) {
      const d = (curve.xs[i] - x) ** 2 + (curve.ys[i] - y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    setPlaying(false);
    setU(best / SAMPLES);
  };

  // f along the constraint against arc length
  const { canvasRef: stripRef } = useCanvas(
    (ctx, width, height) => {
      if (!curve) {
        clear(ctx, { width, height });
        return;
      }
      let lo = Infinity;
      let hi = -Infinity;
      for (const v of curve.vs)
        if (Number.isFinite(v)) {
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      if (!(hi - lo > 1e-9)) {
        lo -= 1;
        hi += 1;
      }
      const pad = 0.15 * (hi - lo);
      const L = curve.path.length;
      const view = makeView({ xMin: -0.03 * L, xMax: 1.03 * L, yMin: lo - pad, yMax: hi + pad }, width, height);
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 's (arc length)', yLabel: 'f' });
      ctx.strokeStyle = INK.f;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < curve.vs.length; i++) {
        const px = view.sx((L * i) / SAMPLES);
        const py = view.sy(curve.vs[i]);
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
      for (const e of curve.extrema) drawPoint(ctx, view, e.s, e.value, { color: e.kind === 'max' ? '#fb923c' : '#22d3ee', r: 4, hollow: true });
      if (here) {
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
        ctx.beginPath();
        ctx.moveTo(view.sx(here.s), 0);
        ctx.lineTo(view.sx(here.s), height);
        ctx.stroke();
        // the tangent to the graph: its slope is the component of ∇f along the curve
        const span = 0.08 * L;
        ctx.strokeStyle = GRAD_F;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(view.sx(here.s - span), view.sy(here.value - span * here.slope));
        ctx.lineTo(view.sx(here.s + span), view.sy(here.value + span * here.slope));
        ctx.stroke();
        drawPoint(ctx, view, here.s, here.value, { color: parallel ? INK.highlight : INK.white, r: 5 });
      }
      drawScreenText(ctx, 'f along the constraint', 8, 8, { color: INK.f });
    },
    [curve, here, parallel]
  );

  const best = curve?.extrema.length
    ? curve.extrema.reduce((a, b) => (b.value > a.value ? b : a))
    : null;
  const worst = curve?.extrema.length
    ? curve.extrema.reduce((a, b) => (b.value < a.value ? b : a))
    : null;

  const callout = (() => {
    if (!curve || !here) return 'The level set g = c misses this window. Move the c slider or choose a preset.';
    const deg = (here.angle * 180) / Math.PI;
    if (parallel) {
      const near = curve.extrema.reduce<ConstrainedExtremum | null>(
        (a, e) => (!a || Math.abs(e.s - here.s) < Math.abs(a.s - here.s) ? e : a),
        null
      );
      const kind = near && Math.hypot(near.x - here.x, near.y - here.y) < 0.03 * curve.path.length ? near.kind : null;
      return `∇f and ∇g are parallel here (angle ${fmt(deg, 1)}°): the dashed level curve f = ${fmt(here.value, 3)} touches the constraint instead of crossing it, so f stops changing along the curve${
        kind ? `: a constrained ${kind === 'max' ? 'maximum' : 'minimum'}` : ''
      }. ∇f = λ∇g with λ = ${fmt(here.lambda, 3)}.`;
    }
    return `The angle between ∇f and ∇g is ${fmt(deg, 1)}°. ∇f has a component along the curve, so f is still ${
      here.slope > 0 ? 'rising' : 'falling'
    } as you move forward (df/ds = ${fmt(here.slope, 3)}): the dashed level curve of f crosses the constraint, and you can do better by sliding.`;
  })();

  const selectPreset = (id: string) => {
    const p = PRESETS.find((q) => q.id === id)!;
    setPreset(p);
    setFSrc(p.f);
    setGSrc(p.g);
    setC(p.c);
    setU(0.06);
  };

  return (
    <DemoFrame>
      <div className={show3D ? 'grid md:grid-cols-2' : ''}>
        <canvas
          ref={canvasRef}
          className="block w-full cursor-crosshair touch-none"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="Contour map of f with the constraint curve g = c, a point on it and the gradients of f and g. Drag along the curve to move the point."
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag(e);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e);
          }}
        />
        {show3D && <PathOnTheHill land={land} curve={curve} here={here} />}
      </div>
      <canvas
        ref={stripRef}
        className="block w-full border-t border-white/5"
        style={{ height: STRIP }}
        role="img"
        aria-label="The values of f along the constraint curve, plotted against arc length, with the constrained maxima and minima marked."
      />
      <DemoControls>
        <OptionGroup
          aria-label="Problem"
          value={preset.id}
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          onValueChange={selectPreset}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <FunctionInput label="f(x, y) =" value={fSrc} vars={['x', 'y']} onChange={(s) => setFSrc(s)} />
          <FunctionInput label="g(x, y) =" value={gSrc} vars={['x', 'y']} onChange={(s) => setGSrc(s)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={here ? fmt(here.value, 3) : '—'} label="f at the point" tone="cyan" />
          <DemoStat
            value={here ? `${fmt((here.angle * 180) / Math.PI, 1)}°` : '—'}
            label="angle between ∇f and ∇g"
            tone={parallel ? 'amber' : 'rose'}
          />
          <DemoStat value={here ? fmt(here.lambda, 3) : '—'} label="λ = ∇f·∇g / |∇g|²" tone="purple" />
          <DemoStat
            value={best && worst ? `${fmt(worst.value, 3)} … ${fmt(best.value, 3)}` : '—'}
            label="smallest … largest f on the curve"
            tone="emerald"
          />
        </div>
        <DemoCallout><MathText>{callout}</MathText></DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Position along the constraint"
            value={u}
            displayValue={here ? `s = ${fmt(here.s, 2)}` : '—'}
            min={0}
            max={1}
            step={0.001}
            onValueChange={(v) => {
              setPlaying(false);
              setU(v);
            }}
          />
          <LabeledSlider
            label="Constraint level c"
            value={c}
            displayValue={fmt(c, 2)}
            min={Math.min(G.lo, c)}
            max={Math.max(G.hi, c)}
            step={(G.hi - G.lo) / 400}
            onValueChange={setC}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)} disabled={!curve}>
            {playing ? 'Pause' : 'Slide along'}
          </ActionButton>
          {curve?.extrema.map((e, i) => (
            <ActionButton
              key={i}
              onClick={() => {
                setPlaying(false);
                setU(e.s / curve.path.length);
              }}
            >
              Go to {e.kind} ({fmt(e.x, 2)}, {fmt(e.y, 2)})
            </ActionButton>
          ))}
          <ToggleButton pressed={show3D} onPressedChange={setShow3D}>
            3D: path on the hill
          </ToggleButton>
        </div>
        <DemoNote>
          Arrows show the directions of ∇f (pink) and ∇g (green), not their lengths; λ is computed from the true
          gradients. The constraint is traced by marching squares and each point is pulled onto g = c by Newton steps;
          if g = c has several pieces in the window, the longest is used. Constrained extrema are local maxima and
          minima of f along the curve (end points of an open curve are not counted). “Fence by a river”: fencing on
          three sides with 4 units (x + 2y = 4) encloses the most area xy at x = 2, y = 1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

type Curve = {
  xs: Float64Array;
  ys: Float64Array;
  vs: Float64Array;
  extrema: ConstrainedExtremum[];
} | null;

/**
 * The 3D view, mounted only while it is switched on: the surface of f, the
 * constraint on the floor, a translucent curtain rising from it, and its
 * lift onto the surface, the path on the hill.
 */
function PathOnTheHill({
  land,
  curve,
  here,
}: {
  land: Landscape;
  curve: Curve;
  here: { x: number; y: number; value: number } | null;
}) {
  const stateRef = useRef({ land, curve, here });
  stateRef.current = { land, curve, here };
  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [7.4, -8.6, 6.2], target: [0, 0, -0.3] }, ({ scene }) => {
    const surface = landscapeSurface(90, 0.82);
    const frame = new THREE.Group();
    const lifted = dynamicTube(SAMPLES + 1, CURVE, 0.035);
    const floor = dynamicTube(SAMPLES + 1, CURVE, 0.015);
    // the curtain: a strip of quads between the floor curve and the lifted curve
    const curtainGeometry = new THREE.BufferGeometry();
    curtainGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SAMPLES + 1) * 2 * 3), 3));
    const index: number[] = [];
    for (let i = 0; i < SAMPLES; i++) {
      const a = 2 * i;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    curtainGeometry.setIndex(index);
    const curtain = new THREE.Mesh(
      curtainGeometry,
      new THREE.MeshBasicMaterial({ color: CURVE, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
    );
    curtain.frustumCulled = false;
    const dot = dotMesh(INK.white, 0.09);
    const extremaDots = Array.from({ length: 12 }, () => dotMesh('#ffffff', 0.07));
    scene.add(surface.mesh, frame, lifted, floor, curtain, dot, ...extremaDots);

    let built: Landscape | null = null;
    let builtCurve: Curve = null;
    let map = sceneMap(land);
    const top: [number, number, number][] = [];
    const bottom: [number, number, number][] = [];

    return () => {
      const s = stateRef.current;
      if (s.land !== built) {
        built = s.land;
        builtCurve = null;
        map = sceneMap(s.land);
        surface.update(s.land, map);
        clearGroup(frame);
        frame.add(floorFrame(map, -map.zHalf - 0.8));
      }
      const floorZ = -map.zHalf - 0.8;
      if (s.curve !== builtCurve) {
        builtCurve = s.curve;
        const cv = s.curve;
        lifted.visible = floor.visible = curtain.visible = !!cv;
        if (cv) {
          const n = cv.xs.length;
          top.length = 0;
          bottom.length = 0;
          const pos = curtainGeometry.getAttribute('position') as THREE.BufferAttribute;
          for (let i = 0; i < n; i++) {
            const X = map.X(cv.xs[i]);
            const Y = map.Y(cv.ys[i]);
            const Z = map.Z(cv.vs[i]) + 0.02;
            top.push([X, Y, Z]);
            bottom.push([X, Y, floorZ]);
            pos.setXYZ(2 * i, X, Y, floorZ);
            pos.setXYZ(2 * i + 1, X, Y, Z);
          }
          pos.needsUpdate = true;
          curtainGeometry.setDrawRange(0, 6 * (n - 1));
          setTube(lifted, top);
          setTube(floor, bottom);
        }
        extremaDots.forEach((d, i) => {
          const e = cv?.extrema[i];
          d.visible = !!e;
          if (!e) return;
          (d.material as THREE.MeshPhongMaterial).color.set(e.kind === 'max' ? '#fb923c' : '#22d3ee');
          d.position.set(map.X(e.x), map.Y(e.y), map.Z(e.value) + 0.02);
        });
      }
      dot.visible = !!s.here;
      if (s.here) dot.position.set(map.X(s.here.x), map.Y(s.here.y), map.Z(s.here.value) + 0.02);
    };
  });
  return (
    <div
      ref={containerRef}
      className="w-full touch-none border-t border-white/5 md:border-l md:border-t-0"
      style={{ height: HEIGHT }}
      role="img"
      aria-label="The surface of f with the constraint curve lifted onto it: the highest and lowest points of this path on the hill are the constrained extrema."
    />
  );
}
