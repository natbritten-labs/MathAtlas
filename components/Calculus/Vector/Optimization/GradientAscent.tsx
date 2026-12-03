'use client';

import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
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
  drawAxes,
  drawPoint,
  drawScreenText,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
} from '../../shared/plot';
import { useThreeScene } from '../../shared/three';
import { compile2, diff, parse } from '@/lib/calculus/expr';
import { hessian, seededRandom } from '@/lib/calculus/numeric';
import { basins, flowStep, type FlowStatus } from '@/lib/calculus/gradientFlow';
import { hessianEigen } from '@/lib/calculus/critical';
import { dotMesh, dynamicLine, fmt, setLine } from '../sceneKit';
import {
  type Box2,
  type Landscape,
  buildLandscape,
  drawLandscape,
  floorFrame,
  landscapeImage,
  landscapeSurface,
  sceneMap,
  squareBox,
} from '../landscape';
import { MathText } from '@/components/shared/MathText';

/**
 * Hikers on a landscape. Click the contour map to drop one: it repeatedly
 * steps η∇f uphill (or −η∇f downhill), and its path is drawn on the map and
 * on the surface. Small steps creep, large ones overshoot and zig-zag across
 * narrow valleys; different starting points climb different peaks, and the
 * basin colouring shows which start leads where.
 */

const HEIGHT = 420;
const MAX_HIKERS = 16;
const MAX_POINTS = 2400;
const STEPS_PER_FRAME = 3;
const BASIN_N = 56;
const HIKER_COLORS = ['#f8fafc', '#f472b6', '#34d399', '#fbbf24', '#a78bfa', '#38bdf8', '#fb7185', '#2dd4bf'];
const BASIN_COLORS: [number, number, number][] = [
  [244, 114, 182],
  [52, 211, 153],
  [251, 191, 36],
  [167, 139, 250],
  [56, 189, 248],
  [251, 113, 133],
  [45, 212, 191],
  [253, 186, 116],
];

type Mode = 'ascent' | 'descent';

interface Preset {
  id: string;
  label: string;
  src: string;
  box: Box2;
  mode: Mode;
  /** log₁₀ of the default step size */
  s: number;
  log?: boolean;
}

const PRESETS: Preset[] = [
  {
    id: 'peaks',
    label: 'Three peaks',
    src: '2e^(-((x-1)^2+(y-0.8)^2)) + 1.6e^(-((x+1.3)^2+(y+0.4)^2)/0.7) + 1.2e^(-((x-0.4)^2+(y+1.6)^2)/0.5)',
    box: squareBox(3),
    mode: 'ascent',
    s: -0.8,
  },
  { id: 'valley', label: 'Narrow valley', src: 'x^2/4 + 4y^2', box: squareBox(2.5), mode: 'descent', s: -0.7 },
  { id: 'rosenbrock', label: 'Rosenbrock banana', src: '(1-x)^2 + 100(y-x^2)^2', box: { x0: -2, x1: 2, y0: -1, y1: 3 }, mode: 'descent', s: -3, log: true },
  { id: 'himmelblau', label: 'Himmelblau', src: '(x^2+y-11)^2 + (x+y^2-7)^2', box: squareBox(5), mode: 'descent', s: -2, log: true },
  { id: 'saddle', label: 'Saddle', src: '(x^2 - y^2) e^(-(x^2+y^2)/3)', box: squareBox(3), mode: 'ascent', s: -0.4 },
];

interface Hiker {
  pts: number[];
  status: FlowStatus;
  color: string;
}

export function GradientAscent() {
  const [preset, setPreset] = useState(PRESETS[0]);
  const [src, setSrc] = useState(PRESETS[0].src);
  const [mode, setMode] = useState<Mode>(PRESETS[0].mode);
  const [s, setS] = useState(PRESETS[0].s);
  const [field, setField] = useState(true);
  const [showBasins, setShowBasins] = useState(false);
  const [version, setVersion] = useState(0);
  const hikersRef = useRef<Hiker[]>([]);
  const colorIndex = useRef(0);
  const eta = Math.pow(10, s);
  const sign = mode === 'ascent' ? 1 : -1;

  const calc = useMemo(() => {
    const e = parse(src, ['x', 'y']);
    return { f: compile2(e), fx: compile2(diff(e, 'x')), fy: compile2(diff(e, 'y')) };
  }, [src]);
  const box = preset.box;
  const land = useMemo(() => buildLandscape(calc.f, box, { log: preset.log }), [calc, box, preset.log]);
  const image = useMemo(() => landscapeImage(land, 170), [land]);

  // clear the hikers whenever the landscape changes
  useEffect(() => {
    hikersRef.current = [];
    setVersion((v) => v + 1);
  }, [land]);

  const addHiker = (x: number, y: number) => {
    const list = hikersRef.current;
    if (list.length >= MAX_HIKERS) list.shift();
    list.push({ pts: [x, y], status: 'running', color: HIKER_COLORS[colorIndex.current++ % HIKER_COLORS.length] });
    setVersion((v) => v + 1);
  };

  const running = hikersRef.current.some((h) => h.status === 'running');
  useAnimationFrame(() => {
    const opts = { eta, sign: sign as 1 | -1, tol: 1e-6 * (box.x1 - box.x0), box };
    for (const h of hikersRef.current) {
      for (let k = 0; k < STEPS_PER_FRAME && h.status === 'running'; k++) {
        const n = h.pts.length;
        const r = flowStep(calc.fx, calc.fy, h.pts[n - 2], h.pts[n - 1], opts);
        if (r.status !== 'diverged') h.pts.push(r.x, r.y);
        h.status = r.status;
        if (h.status === 'running' && h.pts.length / 2 >= MAX_POINTS) h.status = 'stalled';
      }
    }
    setVersion((v) => v + 1);
  }, running);

  const deferredEta = useDeferredValue(eta);
  const basinData = useMemo(() => {
    if (!showBasins) return null;
    const b = basins(calc.fx, calc.fy, box, BASIN_N, { eta: deferredEta, sign: sign as 1 | -1, maxSteps: 700 });
    if (typeof document === 'undefined') return { ...b, image: null };
    const canvas = document.createElement('canvas');
    canvas.width = BASIN_N;
    canvas.height = BASIN_N;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { ...b, image: null };
    const img = ctx.createImageData(BASIN_N, BASIN_N);
    for (let j = 0; j < BASIN_N; j++)
      for (let i = 0; i < BASIN_N; i++) {
        const label = b.labels[j * BASIN_N + i];
        // image rows run top-down, grid rows bottom-up
        const p = 4 * ((BASIN_N - 1 - j) * BASIN_N + i);
        const [r, g, bl] = label < 0 ? [100, 116, 139] : BASIN_COLORS[label % BASIN_COLORS.length];
        img.data[p] = r;
        img.data[p + 1] = g;
        img.data[p + 2] = bl;
        img.data[p + 3] = label < 0 ? 90 : 120;
      }
    ctx.putImageData(img, 0, 0);
    return { ...b, image: canvas };
  }, [showBasins, calc, box, deferredEta, sign]);

  const stateRef = useRef({ land, version, hikers: hikersRef.current });
  stateRef.current = { land, version, hikers: hikersRef.current };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [7.4, -8.6, 6.4], target: [0, 0, -0.3] }, ({ scene }) => {
    const surface = landscapeSurface(100, 0.88);
    scene.add(surface.mesh);
    const frameGroup = new THREE.Group();
    scene.add(frameGroup);
    const lines = Array.from({ length: MAX_HIKERS }, () => dynamicLine(MAX_POINTS, '#ffffff'));
    const heads = Array.from({ length: MAX_HIKERS }, () => dotMesh('#ffffff', 0.07));
    lines.forEach((l) => scene.add(l));
    heads.forEach((h) => scene.add(h));
    let built: Landscape | null = null;
    let map = sceneMap(land);
    let seen = -1;
    const buf: [number, number, number][] = [];
    return () => {
      const st = stateRef.current;
      if (st.version === seen && st.land === built) return;
      seen = st.version;
      if (st.land !== built) {
        built = st.land;
        map = sceneMap(st.land);
        surface.update(st.land, map);
        for (const c of [...frameGroup.children]) {
          frameGroup.remove(c);
          c.traverse((o) => {
            (o as THREE.Mesh).geometry?.dispose();
          });
        }
        frameGroup.add(floorFrame(map, -map.zHalf - 0.8));
      }
      const f = st.land.f;
      lines.forEach((line, i) => {
        const h = st.hikers[i];
        line.visible = !!h;
        heads[i].visible = !!h;
        if (!h) return;
        const n = h.pts.length / 2;
        while (buf.length < n) buf.push([0, 0, 0]);
        for (let k = 0; k < n; k++) {
          const x = h.pts[2 * k];
          const y = h.pts[2 * k + 1];
          buf[k][0] = map.X(x);
          buf[k][1] = map.Y(y);
          buf[k][2] = map.Z(f(x, y)) + 0.03;
        }
        setLine(line, buf.slice(0, n));
        (line.material as THREE.LineBasicMaterial).color.set(h.color);
        (heads[i].material as THREE.MeshPhongMaterial).color.set(h.color);
        heads[i].position.set(...buf[n - 1]);
      });
    };
  });

  // the contour map
  const viewRef = useRef<PlotView | null>(null);
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: box.x0, xMax: box.x1, yMin: box.y0, yMax: box.y1 }, width, height, { equal: true, pad: 4 });
      viewRef.current = view;
      clear(ctx, view);
      drawLandscape(ctx, view, land, image);
      if (basinData?.image) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(basinData.image, view.sx(box.x0), view.sy(box.y1), (box.x1 - box.x0) * view.scaleX, (box.y1 - box.y0) * view.scaleY);
      }
      drawAxes(ctx, view, { grid: false, xLabel: 'x', yLabel: 'y' });
      if (field) {
        const n = 15;
        const cell = Math.min(box.x1 - box.x0, box.y1 - box.y0) / n;
        ctx.lineWidth = 1.2;
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const x = box.x0 + (i + 0.5) * ((box.x1 - box.x0) / n);
            const y = box.y0 + (j + 0.5) * ((box.y1 - box.y0) / n);
            const gx = sign * calc.fx(x, y);
            const gy = sign * calc.fy(x, y);
            const g = Math.hypot(gx, gy);
            if (!(g > 1e-9)) continue;
            const len = 0.38 * cell;
            const px = view.sx(x);
            const py = view.sy(y);
            const dx = ((gx / g) * len) * view.scaleX;
            const dy = (-(gy / g) * len) * view.scaleY;
            ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
            ctx.fillStyle = 'rgba(248, 250, 252, 0.55)';
            ctx.beginPath();
            ctx.moveTo(px - dx, py - dy);
            ctx.lineTo(px + dx, py + dy);
            ctx.stroke();
            const hx = dx / Math.hypot(dx, dy);
            const hy = dy / Math.hypot(dx, dy);
            ctx.beginPath();
            ctx.moveTo(px + dx, py + dy);
            ctx.lineTo(px + dx - 4 * hx - 2.5 * hy, py + dy - 4 * hy + 2.5 * hx);
            ctx.lineTo(px + dx - 4 * hx + 2.5 * hy, py + dy - 4 * hy - 2.5 * hx);
            ctx.fill();
          }
      }
      if (basinData) for (const [x, y] of basinData.attractors) drawPoint(ctx, view, x, y, { color: INK.white, r: 4, hollow: true });
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const h of hikersRef.current) {
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let k = 0; k < h.pts.length; k += 2) {
          const px = view.sx(h.pts[k]);
          const py = view.sy(h.pts[k + 1]);
          if (k) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
      for (const h of hikersRef.current) {
        drawPoint(ctx, view, h.pts[0], h.pts[1], { color: h.color, r: 3, hollow: true });
        const n = h.pts.length;
        drawPoint(ctx, view, h.pts[n - 2], h.pts[n - 1], { color: h.color, r: 5 });
      }
      drawScreenText(ctx, hikersRef.current.length ? '' : 'click to drop a hiker', 8, height - 20, {
        color: INK.muted,
        font: '11px ui-sans-serif, system-ui',
      });
    },
    [land, image, basinData, field, calc, sign, box, version]
  );

  const last = hikersRef.current[hikersRef.current.length - 1];
  const lastStats = (() => {
    if (!last) return null;
    const n = last.pts.length;
    const x = last.pts[n - 2];
    const y = last.pts[n - 1];
    const [[a, b], [, c]] = hessian(calc.f, x, y, 1e-4);
    const [l1, l2] = hessianEigen(a, b, c);
    return { x, y, steps: n / 2 - 1, value: calc.f(x, y), grad: Math.hypot(calc.fx(x, y), calc.fy(x, y)), lam: Math.max(Math.abs(l1), Math.abs(l2)) };
  })();

  const callout = (() => {
    if (!last || !lastStats) return `Click anywhere on the map to drop a hiker. Each step moves η times the gradient ${mode === 'ascent' ? 'uphill' : 'downhill'}; steep ground gives long steps and flat ground short ones.`;
    const kappa = eta * lastStats.lam;
    const over = kappa > 2 ? ` Here η × (largest curvature) = ${fmt(kappa, 2)} is more than 2, so every step overshoots by more than it gains.` : '';
    switch (last.status) {
      case 'converged':
        return `The last hiker settled at (${fmt(lastStats.x)}, ${fmt(lastStats.y)}), f = ${fmt(lastStats.value, 3)}, after ${lastStats.steps} steps: the gradient vanishes there, so the steps shrink to nothing.`;
      case 'diverged':
      case 'left':
        return `The last hiker was thrown off the map: the step is too large for the curvature of the ground.${over}`;
      case 'stalled':
        return `After ${lastStats.steps} steps the last hiker is still creeping (|∇f| = ${fmt(lastStats.grad, 4)}). In a long flat-bottomed valley the gradient is tiny along the valley floor, so progress is slow.`;
      default:
        return kappa > 1
          ? `η × (largest curvature) = ${fmt(kappa, 2)}: each step overshoots the bottom of the valley across its steep direction, so the path zig-zags.${over}`
          : `Climbing: ${lastStats.steps} steps so far, f = ${fmt(lastStats.value, 3)}, |∇f| = ${fmt(lastStats.grad, 3)}.`;
    }
  })();

  const dropRandom = () => {
    const rand = seededRandom(Math.floor(Math.random() * 1e9));
    for (let i = 0; i < 6; i++) addHiker(box.x0 + rand() * (box.x1 - box.x0), box.y0 + rand() * (box.y1 - box.y0));
  };

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <div
          ref={containerRef}
          className="w-full touch-none"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="The landscape as a surface with the hikers’ paths drawn on it."
        />
        <canvas
          ref={canvasRef}
          className="block w-full cursor-crosshair touch-none border-t border-white/5 md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="Contour map with gradient arrows. Click to drop a hiker who follows the gradient."
          onPointerDown={(e) => {
            const view = viewRef.current;
            if (!view) return;
            const [px, py] = pointerPos(e);
            const x = view.wx(px);
            const y = view.wy(py);
            if (x < box.x0 || x > box.x1 || y < box.y0 || y > box.y1) return;
            addHiker(x, y);
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Landscape"
          value={preset.id}
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          onValueChange={(id) => {
            const p = PRESETS.find((q) => q.id === id)!;
            setPreset(p);
            setSrc(p.src);
            setMode(p.mode);
            setS(p.s);
          }}
        />
        <FunctionInput label="f(x, y) =" value={src} vars={['x', 'y']} onChange={(v) => setSrc(v)} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={hikersRef.current.length} label="hikers" />
          <DemoStat value={lastStats ? lastStats.steps : '—'} label="steps (last hiker)" />
          <DemoStat value={lastStats ? fmt(lastStats.value, 3) : '—'} label="f at the last hiker" tone="cyan" />
          <DemoStat
            value={lastStats ? fmt(eta * lastStats.lam, 2) : '—'}
            label="η × largest curvature there (> 2 overshoots)"
            alarming={!!lastStats && eta * lastStats.lam > 2}
          />
        </div>
        <DemoCallout><MathText>{callout}</MathText></DemoCallout>
        <LabeledSlider
          label="Step size η (log scale)"
          value={s}
          displayValue={eta < 0.01 ? eta.toExponential(1) : fmt(eta, 3)}
          min={-4}
          max={0.3}
          step={0.01}
          onValueChange={setS}
        />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Direction"
            value={mode}
            options={[
              { value: 'ascent', label: 'Ascent (+∇f)' },
              { value: 'descent', label: 'Descent (−∇f)' },
            ]}
            onValueChange={setMode}
          />
          <ToggleButton pressed={field} onPressedChange={setField}>
            Gradient arrows
          </ToggleButton>
          <ToggleButton pressed={showBasins} onPressedChange={setShowBasins}>
            Basins
          </ToggleButton>
          <ActionButton onClick={dropRandom}>Drop 6 hikers</ActionButton>
          <ActionButton
            onClick={() => {
              hikersRef.current = [];
              setVersion((v) => v + 1);
            }}
          >
            Clear
          </ActionButton>
        </div>
        <DemoNote>
          Each hiker takes the fixed-step update (x, y) ← (x, y) ± η∇f(x, y), three steps per frame, using the exact
          gradient. The arrows show the direction of ±∇f only, not its size. Basins colour each starting cell of a{' '}
          {BASIN_N} × {BASIN_N} grid by the point its hiker settles on with the current η and direction (grey: it
          left the map or had not settled after 700 steps); hollow rings mark those points. For Rosenbrock and
          Himmelblau the contour levels are spaced geometrically and the 3D height is log(1 + f − min).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
