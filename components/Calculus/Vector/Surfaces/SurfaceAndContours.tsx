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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { FunctionInput } from '../../shared/FunctionInput';
import { INK, type PlotView, clamp, clear, drawAxes, drawPoint, drawScreenText, makeView, pointerPos, ramp, useCanvas } from '../../shared/plot';
import {
  axesGroup,
  clearGroup,
  contourSegments,
  surfaceGeometry,
  surfaceMaterial,
  useThreeScene,
} from '../../shared/three';
import { compile2, parse } from '@/lib/calculus/expr';
import { dotMesh, dynamicLine, fmt, polygonMesh, setLine, setPolygon } from '../sceneKit';

/**
 * A landscape z = f(x, y) and its contour map side by side. The same levels
 * are drawn as lines on the surface and as coloured bands on the map; a
 * horizontal plane z = c slices the surface along one of them. Hover or drag
 * on the map to put a marker on the landscape.
 */

const HEIGHT = 420;
const HALF = 3; // the domain [−L, L]² is drawn as [−3, 3]² in the scene
const ZHALF = 1.5; // the sampled height range is drawn as [−1.5, 1.5]
const FLOOR = -2.3;
const LEVELS = 14;
const MAP_RES = 200;
const HIGHLIGHT = '#fde68a';

const PRESETS = [
  { label: 'x² + y²', value: 'x^2 + y^2', L: 2 },
  { label: 'x² − y²', value: 'x^2 - y^2', L: 2 },
  { label: 'sin x cos y', value: 'sin(x)cos(y)', L: 3.2 },
  { label: 'e^(−x²−y²)', value: 'e^(-(x^2+y^2))', L: 2.2 },
  { label: 'x e^(−x²−y²)', value: 'x e^(-x^2-y^2)', L: 2.2 },
  { label: 'monkey saddle', value: 'x^3 - 3x y^2', L: 1.5 },
  {
    label: 'mountains',
    value: '2e^(-((x-1)^2+(y-0.5)^2)) + 1.5e^(-((x+1.2)^2+(y+0.8)^2)/0.6) + e^(-((x+0.5)^2+(y-1.5)^2)/0.4)',
    L: 3,
  },
  { label: 'ring', value: '(x^2+y^2-1)^2', L: 1.6 },
];

interface Landscape {
  f: (x: number, y: number) => number;
  L: number;
  lo: number;
  hi: number;
  levels: number[];
  /** level curves in world coordinates */
  contours: { level: number; segments: [number, number, number, number][] }[];
  /** samples for the map image, row-major from the top-left */
  map: Float64Array;
}

function buildLandscape(src: string, L: number): Landscape {
  const f = compile2(parse(src, ['x', 'y']));
  // robust height range: ignore the extreme 1% at either end (poles)
  const vals: number[] = [];
  for (let j = 0; j <= 80; j++)
    for (let i = 0; i <= 80; i++) {
      const z = f(-L + (2 * L * i) / 80, -L + (2 * L * j) / 80);
      if (Number.isFinite(z)) vals.push(z);
    }
  vals.sort((a, b) => a - b);
  let lo = vals.length ? vals[Math.floor(0.01 * (vals.length - 1))] : -1;
  let hi = vals.length ? vals[Math.ceil(0.99 * (vals.length - 1))] : 1;
  if (!(hi - lo > 1e-9)) {
    lo -= 0.5;
    hi += 0.5;
  }
  const levels = Array.from({ length: LEVELS }, (_, i) => lo + ((hi - lo) * (i + 0.5)) / LEVELS);
  const contours = contourSegments(f, [-L, L], [-L, L], levels, 140);
  const map = new Float64Array(MAP_RES * MAP_RES);
  for (let j = 0; j < MAP_RES; j++)
    for (let i = 0; i < MAP_RES; i++) {
      map[j * MAP_RES + i] = f(-L + (2 * L * (i + 0.5)) / MAP_RES, L - (2 * L * (j + 0.5)) / MAP_RES);
    }
  return { f, L, lo, hi, levels, contours, map };
}

export function SurfaceAndContours() {
  const [src, setSrc] = useState(PRESETS[6].value);
  const [L, setL] = useState(3);
  const land = useMemo(() => buildLandscape(src, L), [src, L]);
  const [c, setC] = useState(() => (land.lo + land.hi) / 2);
  const [wire, setWire] = useState(false);
  const [plane, setPlane] = useState(true);
  const [marker, setMarker] = useState<[number, number]>([0.6, 0.3]);

  // keep the cutting level inside the range when the landscape changes
  useEffect(() => {
    setC((prev) => (prev >= land.lo && prev <= land.hi ? prev : (land.lo + land.hi) / 2));
  }, [land]);

  const cut = useMemo(() => contourSegments(land.f, [-land.L, land.L], [-land.L, land.L], [c], 160)[0].segments, [land, c]);
  const stateRef = useRef({ land, c, cut, wire, plane, marker, version: 0 });
  stateRef.current = { land, c, cut, wire, plane, marker, version: stateRef.current.version + 1 };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [7.2, -8.4, 6.2], target: [0, 0, -0.4] }, ({ scene }) => {
    scene.add(axesGroup({ size: [3.4, 3.4, 2.2], grid: false }));
    const surfaceGroup = new THREE.Group();
    const cutLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: HIGHLIGHT })
    );
    const cutFloor = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: HIGHLIGHT, transparent: true, opacity: 0.8 })
    );
    const slab = polygonMesh(4, HIGHLIGHT, 0.13);
    const floor = polygonMesh(4, '#0f0f24', 0.85);
    setPolygon(floor, [
      [-HALF, -HALF, FLOOR - 0.01],
      [HALF, -HALF, FLOOR - 0.01],
      [HALF, HALF, FLOOR - 0.01],
      [-HALF, HALF, FLOOR - 0.01],
    ]);
    const mark = dotMesh('#f8fafc', 0.08);
    const markFloor = dotMesh('#f8fafc', 0.05);
    const drop = dynamicLine(2, '#f8fafc', { dashed: true, dash: 0.08, opacity: 0.6 });
    scene.add(floor, surfaceGroup, cutLines, cutFloor, slab, mark, markFloor, drop);

    let builtLand: Landscape | null = null;
    let builtCut: unknown = null;
    let seen = -1;
    let wireMesh: THREE.Mesh | null = null;
    let kz = 1;
    let mid = 0;
    let k = 1;
    const Z = (z: number) => clamp((z - mid) * kz, -ZHALF - 0.7, ZHALF + 0.7);

    const segmentsGeometry = (segs: [number, number, number, number][], z: number) => {
      const arr = new Float32Array(segs.length * 6);
      segs.forEach(([x0, y0, x1, y1], i) => arr.set([x0 * k, y0 * k, z, x1 * k, y1 * k, z], 6 * i));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      return g;
    };

    return () => {
      const s = stateRef.current;
      if (s.version === seen) return;
      seen = s.version;
      const ld = s.land;
      if (ld !== builtLand) {
        builtLand = ld;
        k = HALF / ld.L;
        mid = (ld.lo + ld.hi) / 2;
        kz = (2 * ZHALF) / (ld.hi - ld.lo);
        clearGroup(surfaceGroup);
        const geometry = surfaceGeometry((X, Y) => (ld.f(X / k, Y / k) - mid) * kz, [-HALF, HALF], [-HALF, HALF], {
          n: 110,
          zRange: [-ZHALF, ZHALF],
          clip: [-ZHALF - 0.7, ZHALF + 0.7],
        });
        surfaceGroup.add(new THREE.Mesh(geometry, surfaceMaterial({ opacity: 0.96 })));
        wireMesh = new THREE.Mesh(
          geometry.clone(),
          new THREE.MeshBasicMaterial({ color: '#0a0a1a', wireframe: true, transparent: true, opacity: 0.35 })
        );
        surfaceGroup.add(wireMesh);
        // the contour lines, on the surface and projected onto the floor
        const onSurface: number[] = [];
        const onFloor: number[] = [];
        for (const { level, segments } of ld.contours) {
          const zz = Z(level) + 0.012;
          for (const [x0, y0, x1, y1] of segments) {
            onSurface.push(x0 * k, y0 * k, zz, x1 * k, y1 * k, zz);
            onFloor.push(x0 * k, y0 * k, FLOOR, x1 * k, y1 * k, FLOOR);
          }
        }
        const lines = (arr: number[], color: string, opacity: number) => {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(arr), 3));
          return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
        };
        surfaceGroup.add(lines(onSurface, '#0a0a1a', 0.55), lines(onFloor, '#94a3b8', 0.45));
      }
      if (wireMesh) wireMesh.visible = s.wire;
      if (s.cut !== builtCut) {
        builtCut = s.cut;
        const zc = Z(s.c);
        cutLines.geometry.dispose();
        cutLines.geometry = segmentsGeometry(s.cut, zc + 0.02);
        cutFloor.geometry.dispose();
        cutFloor.geometry = segmentsGeometry(s.cut, FLOOR + 0.005);
        setPolygon(slab, [
          [-HALF, -HALF, zc],
          [HALF, -HALF, zc],
          [HALF, HALF, zc],
          [-HALF, HALF, zc],
        ]);
      }
      slab.visible = s.plane;
      cutLines.visible = s.plane;
      cutFloor.visible = s.plane;
      const [mx, my] = s.marker;
      const mz = Z(ld.f(mx, my));
      mark.position.set(mx * k, my * k, Number.isFinite(mz) ? mz : 0);
      markFloor.position.set(mx * k, my * k, FLOOR);
      setLine(drop, [
        [mx * k, my * k, Number.isFinite(mz) ? mz : 0],
        [mx * k, my * k, FLOOR],
      ]);
    };
  });

  // the contour map
  const viewRef = useRef<PlotView | null>(null);
  const image = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = MAP_RES;
    canvas.height = MAP_RES;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const img = ctx.createImageData(MAP_RES, MAP_RES);
    for (let p = 0; p < MAP_RES * MAP_RES; p++) {
      const z = land.map[p];
      const t = Number.isFinite(z) ? clamp((z - land.lo) / (land.hi - land.lo), 0, 0.9999) : 0.5;
      const band = (Math.floor(t * LEVELS) + 0.5) / LEVELS;
      const [r, g, b] = ramp(band);
      img.data[4 * p] = r * 0.8;
      img.data[4 * p + 1] = g * 0.8;
      img.data[4 * p + 2] = b * 0.8;
      img.data[4 * p + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }, [land]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -land.L, xMax: land.L, yMin: -land.L, yMax: land.L }, width, height, { equal: true, pad: 4 });
      viewRef.current = view;
      clear(ctx, view);
      if (image) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(image, view.sx(-land.L), view.sy(land.L), 2 * land.L * view.scaleX, 2 * land.L * view.scaleY);
      }
      drawAxes(ctx, view, { grid: false, xLabel: 'x', yLabel: 'y' });
      ctx.strokeStyle = 'rgba(10, 10, 26, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const { segments } of land.contours)
        for (const [x0, y0, x1, y1] of segments) {
          ctx.moveTo(view.sx(x0), view.sy(y0));
          ctx.lineTo(view.sx(x1), view.sy(y1));
        }
      ctx.stroke();
      if (plane) {
        ctx.strokeStyle = HIGHLIGHT;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of cut) {
          ctx.moveTo(view.sx(x0), view.sy(y0));
          ctx.lineTo(view.sx(x1), view.sy(y1));
        }
        ctx.stroke();
      }
      drawPoint(ctx, view, marker[0], marker[1], { color: '#f8fafc', r: 5 });
      drawScreenText(ctx, 'contour map', 8, height - 20, { color: INK.muted, font: '11px ui-sans-serif, system-ui' });
    },
    [land, image, cut, plane, marker]
  );

  const moveMarker = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px, py] = pointerPos(e);
    setMarker([clamp(view.wx(px), -land.L, land.L), clamp(view.wy(py), -land.L, land.L)]);
  };

  const fm = land.f(marker[0], marker[1]);
  const above = fm > c;

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <div
          ref={containerRef}
          className="w-full touch-none"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="The graph of f(x, y) as a coloured surface, with contour lines and a horizontal cutting plane."
        />
        <canvas
          ref={canvasRef}
          className="block w-full cursor-crosshair touch-none border-t border-white/5 md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="The contour map of f: coloured bands between level curves. Move the pointer over it to place a marker on the surface."
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            moveMarker(e);
          }}
          onPointerMove={(e) => {
            if (e.pointerType === 'mouse' || e.currentTarget.hasPointerCapture(e.pointerId)) moveMarker(e);
          }}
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
            if (preset) setL(preset.L);
          }}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`(${fmt(marker[0])}, ${fmt(marker[1])})`} label="marker (x, y)" />
          <DemoStat value={fmt(fm, 3)} label="height f(x, y) at the marker" tone="cyan" />
          <DemoStat value={fmt(c, 3)} label="cutting level c" tone="amber" />
        </div>
        <DemoCallout tone="amber">
          {plane
            ? `The plane z = ${fmt(c, 2)} meets the surface along the yellow curve; seen from above, that curve is the level curve f(x, y) = ${fmt(c, 2)} on the map. The marker is ${above ? 'above' : 'below'} the plane. Where contour lines crowd together the ground is steep; where they spread out it is nearly flat.`
            : 'Each contour line joins points at one height. Where they crowd together the ground is steep; where they spread out it is nearly flat. Closed rings around a point mark a peak or a pit; lines that cross in an X mark a saddle.'}
        </DemoCallout>
        <LabeledSlider
          label="Cutting plane z = c"
          tone="amber"
          value={clamp(c, land.lo, land.hi)}
          displayValue={fmt(c, 3)}
          min={land.lo}
          max={land.hi}
          step={(land.hi - land.lo) / 400}
          onValueChange={setC}
        />
        <LabeledSlider
          label="Domain: −L ≤ x, y ≤ L"
          value={L}
          displayValue={`L = ${L.toFixed(1)}`}
          min={0.5}
          max={5}
          step={0.1}
          onValueChange={setL}
        />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={plane} onPressedChange={setPlane} tone="amber">
            Cutting plane
          </ToggleButton>
          <ToggleButton pressed={wire} onPressedChange={setWire}>
            Wireframe
          </ToggleButton>
        </div>
        <DemoNote>
          Drag the surface to turn it. Both pictures use the same {LEVELS} equally spaced levels and the same
          colours, from deep indigo (low) to cream (high). The vertical scale of the surface is stretched to
          fit the scene, and the extreme 1% of heights is clipped so that poles do not swamp the picture;
          the readouts are true values.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
