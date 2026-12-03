'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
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
  drawAxes,
  drawFunction,
  drawLine,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  pointerPos,
  useCanvas,
} from '../../shared/plot';
import { axesGroup, useThreeScene } from '../../shared/three';
import { compile2, diff, parse, toText } from '@/lib/calculus/expr';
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
} from '../landscape';
import { MathText } from '@/components/shared/MathText';

/**
 * Partial derivatives as slopes of slices. Two vertical planes through the
 * point (x₀, y₀) cut the surface z = f(x, y): the plane y = y₀ along a curve
 * whose slope is f_x, the plane x = x₀ along one whose slope is f_y. Beside
 * the surface each slice is drawn as an ordinary graph of one variable with
 * its tangent line, because that is all a partial derivative is.
 */

const HEIGHT = 400;
const SLICE_HEIGHT = 190;
const FX = INK.df; // the x-direction: pink
const FY = INK.good; // the y-direction: emerald
const CURVE = 121;

const PRESETS = [
  { label: 'x e^(−x²−y²)', value: 'x e^(-x^2-y^2)', L: 2 },
  { label: 'x² − y²', value: 'x^2 - y^2', L: 1.6 },
  { label: '3 − x² − 2y²', value: '3 - x^2 - 2y^2', L: 1.6 },
  { label: 'sin x cos y', value: 'sin(x)cos(y)', L: 3 },
  { label: 'sin(xy)', value: 'sin(x y)', L: 2.2 },
  { label: 'x²y', value: 'x^2 y', L: 1.5 },
];

export function SlicingTheSurface() {
  const [src, setSrc] = useState(PRESETS[0].value);
  const [L, setL] = useState(PRESETS[0].L);
  const [pt, setPt] = useState<[number, number]>([-0.5, 0.35]);
  const [second, setSecond] = useState(false);
  const [planes, setPlanes] = useState(true);

  const calc = useMemo(() => {
    const e = parse(src, ['x', 'y']);
    const ex = diff(e, 'x');
    const ey = diff(e, 'y');
    const exx = diff(ex, 'x');
    const eyy = diff(ey, 'y');
    const exy = diff(ex, 'y');
    const eyx = diff(ey, 'x');
    const f = compile2(e);
    return {
      f,
      fx: compile2(ex),
      fy: compile2(ey),
      fxx: compile2(exx),
      fyy: compile2(eyy),
      fxy: compile2(exy),
      fyx: compile2(eyx),
      text: { fx: toText(ex), fy: toText(ey), fxx: toText(exx), fyy: toText(eyy), fxy: toText(exy), fyx: toText(eyx) },
    };
  }, [src]);
  const land = useMemo(() => buildLandscape(calc.f, squareBox(L)), [calc, L]);
  const image = useMemo(() => landscapeImage(land, 160), [land]);

  const [x0, y0] = pt;
  const z0 = calc.f(x0, y0);
  // symbolic partials, with a numerical fallback where the formula is 0/0
  const [nfx, nfy] = partials(calc.f, x0, y0);
  const sfx = calc.fx(x0, y0);
  const sfy = calc.fy(x0, y0);
  const fx = Number.isFinite(sfx) ? sfx : nfx;
  const fy = Number.isFinite(sfy) ? sfy : nfy;

  const stateRef = useRef({ land, pt, fx, fy, planes, version: 0 });
  stateRef.current = { land, pt, fx, fy, planes, version: stateRef.current.version + 1 };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [7.4, -8.2, 5.6], target: [0, 0, -0.3] }, ({ scene }) => {
    scene.add(axesGroup({ size: [3.4, 3.4, 2.1], grid: false }));
    const surface = landscapeSurface(96, 0.9);
    const planeX = polygonMesh(4, FX, 0.13);
    const planeY = polygonMesh(4, FY, 0.13);
    const curveX = dynamicTube(CURVE, INK.f, 0.03);
    const curveY = dynamicTube(CURVE, INK.f, 0.03);
    const tanX = segmentMesh(FX, 0.025);
    const tanY = segmentMesh(FY, 0.025);
    const dot = dotMesh(INK.white, 0.085);
    scene.add(surface.mesh, planeX, planeY, curveX, curveY, tanX, tanY, dot);

    let built: Landscape | null = null;
    let map = sceneMap(land);
    let seen = -1;
    const ptsX: [number, number, number][] = Array.from({ length: CURVE }, () => [0, 0, 0]);
    const ptsY: [number, number, number][] = Array.from({ length: CURVE }, () => [0, 0, 0]);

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
      const [a, b] = s.pt;
      const top = map.zHalf + 0.8;
      const Ya = map.Y(b);
      const Xa = map.X(a);
      setPolygon(planeX, [[-map.hx, Ya, -top], [map.hx, Ya, -top], [map.hx, Ya, top], [-map.hx, Ya, top]]);
      setPolygon(planeY, [[Xa, -map.hy, -top], [Xa, map.hy, -top], [Xa, map.hy, top], [Xa, -map.hy, top]]);
      planeX.visible = s.planes;
      planeY.visible = s.planes;
      for (let i = 0; i < CURVE; i++) {
        const t = box.x0 + ((box.x1 - box.x0) * i) / (CURVE - 1);
        const u = box.y0 + ((box.y1 - box.y0) * i) / (CURVE - 1);
        ptsX[i][0] = map.X(t);
        ptsX[i][1] = Ya;
        ptsX[i][2] = map.Z(f(t, b));
        ptsY[i][0] = Xa;
        ptsY[i][1] = map.Y(u);
        ptsY[i][2] = map.Z(f(a, u));
      }
      setTube(curveX, ptsX);
      setTube(curveY, ptsY);
      const P: [number, number, number] = [Xa, Ya, map.Z(f(a, b))];
      dot.position.set(...P);
      // tangent directions in scene units: (k, 0, kz·f_x) and (0, k, kz·f_y)
      const half = 1.3;
      const dx = new THREE.Vector3(map.k, 0, map.kz * s.fx).normalize().multiplyScalar(half);
      const dy = new THREE.Vector3(0, map.k, map.kz * s.fy).normalize().multiplyScalar(half);
      tanX.visible = Number.isFinite(s.fx);
      tanY.visible = Number.isFinite(s.fy);
      if (tanX.visible) setSegment(tanX, [P[0] - dx.x, P[1] - dx.y, P[2] - dx.z], [P[0] + dx.x, P[1] + dx.y, P[2] + dx.z]);
      if (tanY.visible) setSegment(tanY, [P[0] - dy.x, P[1] - dy.y, P[2] - dy.z], [P[0] + dy.x, P[1] + dy.y, P[2] + dy.z]);
    };
  });

  // the contour map, where the point is dragged
  const viewRef = useRef<PlotView | null>(null);
  const { canvasRef: mapRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -L, xMax: L, yMin: -L, yMax: L }, width, height, { equal: true, pad: 4 });
      viewRef.current = view;
      clear(ctx, view);
      drawLandscape(ctx, view, land, image);
      drawAxes(ctx, view, { grid: false, xLabel: 'x', yLabel: 'y' });
      drawSegment(ctx, view, -L, y0, L, y0, { color: FX, width: 2 });
      drawSegment(ctx, view, x0, -L, x0, L, { color: FY, width: 2 });
      drawPoint(ctx, view, x0, y0, { color: INK.white, r: 6 });
      drawScreenText(ctx, `y = ${fmt(y0)}`, 8, 8, { color: FX });
      drawScreenText(ctx, `x = ${fmt(x0)}`, 8, 24, { color: FY });
      drawScreenText(ctx, 'drag to move the point', 8, height - 20, { color: INK.muted, font: '11px ui-sans-serif, system-ui' });
    },
    [land, image, x0, y0, L]
  );

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px, py] = pointerPos(e);
    setPt([clamp(view.wx(px), -L, L), clamp(view.wy(py), -L, L)]);
  };

  // the two slices as ordinary graphs
  const span = land.hi - land.lo;
  const zBox = { yMin: land.lo - 0.15 * span, yMax: land.hi + 0.15 * span };
  const { canvasRef: sliceXRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -L, xMax: L, ...zBox }, width, height);
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'z' });
      drawFunction(ctx, view, (x) => calc.f(x, y0), { color: INK.f });
      if (Number.isFinite(fx)) drawLine(ctx, view, x0, z0, fx, { color: FX, width: 2 });
      drawPoint(ctx, view, x0, z0, { color: INK.white });
      drawScreenText(ctx, `z = f(x, ${fmt(y0)})`, 8, 8, { color: INK.f });
      drawScreenText(ctx, `slope f_x = ${fmt(fx, 3)}`, 8, 24, { color: FX });
    },
    [calc, land, x0, y0, fx, L]
  );
  const { canvasRef: sliceYRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -L, xMax: L, ...zBox }, width, height);
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'y', yLabel: 'z' });
      drawFunction(ctx, view, (y) => calc.f(x0, y), { color: INK.f });
      if (Number.isFinite(fy)) drawLine(ctx, view, y0, z0, fy, { color: FY, width: 2 });
      drawPoint(ctx, view, y0, z0, { color: INK.white });
      drawScreenText(ctx, `z = f(${fmt(x0)}, y)`, 8, 8, { color: INK.f });
      drawScreenText(ctx, `slope f_y = ${fmt(fy, 3)}`, 8, 24, { color: FY });
    },
    [calc, land, x0, y0, fy, L]
  );

  const fxx = calc.fxx(x0, y0);
  const fyy = calc.fyy(x0, y0);
  const fxy = calc.fxy(x0, y0);
  const fyx = calc.fyx(x0, y0);
  const describe = (v: number, dir: string) =>
    Math.abs(v) < 0.02 ? `level in the ${dir}-direction` : v > 0 ? `rising in the +${dir}-direction` : `falling in the +${dir}-direction`;

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-5">
        <div
          ref={containerRef}
          className="w-full touch-none md:col-span-3"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="The surface z = f(x, y) cut by two vertical planes through the chosen point, with the two slice curves and their tangent lines."
        />
        <canvas
          ref={mapRef}
          className="block w-full cursor-crosshair touch-none border-t border-white/5 md:col-span-2 md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="Contour map of f with the lines x = x₀ and y = y₀. Drag to move the point."
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            move(e);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
          }}
        />
      </div>
      <div className="grid border-t border-white/5 sm:grid-cols-2">
        <canvas
          ref={sliceXRef}
          className="block w-full"
          style={{ height: SLICE_HEIGHT }}
          role="img"
          aria-label="The slice y = y₀ as a graph of x, with its tangent line of slope f_x."
        />
        <canvas
          ref={sliceYRef}
          className="block w-full border-t border-white/5 sm:border-l sm:border-t-0"
          style={{ height: SLICE_HEIGHT }}
          role="img"
          aria-label="The slice x = x₀ as a graph of y, with its tangent line of slope f_y."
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
              setPt(([a, b]) => [clamp(a, -preset.L, preset.L), clamp(b, -preset.L, preset.L)]);
            }
          }}
        />
        <div className="grid gap-1 rounded-lg border bg-muted/30 p-3 font-mono text-xs">
          <div>
            <span style={{ color: FX }}>∂f/∂x</span> = <MathText>{calc.text.fx}</MathText>
          </div>
          <div>
            <span style={{ color: FY }}>∂f/∂y</span> = <MathText>{calc.text.fy}</MathText>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(z0, 3)} label={`f(${fmt(x0)}, ${fmt(y0)})`} tone="cyan" />
          <DemoStat value={fmt(fx, 3)} label={<MathText>{'f_x: slope of the y = y₀ slice'}</MathText>} tone="rose" />
          <DemoStat value={fmt(fy, 3)} label={<MathText>{'f_y: slope of the x = x₀ slice'}</MathText>} tone="emerald" />
        </div>
        <DemoCallout>
          At ({fmt(x0)}, {fmt(y0)}) the surface is {describe(fx, 'x')} (f<sub>x</sub> = {fmt(fx, 3)}) and {describe(fy, 'y')} (f<sub>y</sub> ={' '}
          {fmt(fy, 3)}). To get f<sub>x</sub>, freeze y at {fmt(y0)} and differentiate the one-variable function x ↦ f(x, {fmt(y0)})
          in the lower-left panel; f<sub>y</sub> freezes x instead.
        </DemoCallout>
        {second && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={fmt(fxx, 3)} label={<MathText>{'f_xx: how f_x changes with x'}</MathText>} tone="rose" />
              <DemoStat value={fmt(fyy, 3)} label={<MathText>{'f_yy: how f_y changes with y'}</MathText>} tone="emerald" />
              <DemoStat value={fmt(fxy, 3)} label={<MathText>{'f_xy = (f_x)_y'}</MathText>} tone="amber" />
              <DemoStat value={fmt(fyx, 3)} label={<MathText>{'f_yx = (f_y)_x'}</MathText>} tone="amber" />
            </div>
            <div className="grid gap-1 rounded-lg border bg-muted/30 p-3 font-mono text-xs">
              <div>f<sub>xx</sub> = <MathText>{calc.text.fxx}</MathText></div>
              <div>f<sub>yy</sub> = <MathText>{calc.text.fyy}</MathText></div>
              <div>f<sub>xy</sub> = <MathText>{calc.text.fxy}</MathText></div>
              <div>f<sub>yx</sub> = <MathText>{calc.text.fyx}</MathText></div>
            </div>
            <DemoNote>
              The mixed partials f<sub>xy</sub> and f<sub>yx</sub> are computed separately (differentiate in x then y, or in y then x) and
              agree, as Clairaut’s theorem promises whenever they are continuous.
            </DemoNote>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="x₀"
            tone="emerald"
            value={x0}
            displayValue={fmt(x0)}
            min={-L}
            max={L}
            step={L / 200}
            onValueChange={(v) => setPt([v, y0])}
          />
          <LabeledSlider
            label="y₀"
            tone="rose"
            value={y0}
            displayValue={fmt(y0)}
            min={-L}
            max={L}
            step={L / 200}
            onValueChange={(v) => setPt([x0, v])}
          />
        </div>
        <LabeledSlider
          label="Domain: −L ≤ x, y ≤ L"
          value={L}
          displayValue={`L = ${L.toFixed(1)}`}
          min={0.5}
          max={5}
          step={0.1}
          onValueChange={(v) => {
            setL(v);
            setPt(([a, b]) => [clamp(a, -v, v), clamp(b, -v, v)]);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={planes} onPressedChange={setPlanes}>
            Cutting planes
          </ToggleButton>
          <ToggleButton pressed={second} onPressedChange={setSecond}>
            Second partials
          </ToggleButton>
        </div>
        <DemoNote>
          Drag the surface to turn it. The pink plane is y = y₀ and the green plane is x = x₀; the lines on the map
          are where they meet the floor. The 3D height is rescaled to fit the scene, so slopes look steeper or
          shallower than they are; the slice graphs below use true heights, and every readout is exact
          (differentiated symbolically).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
