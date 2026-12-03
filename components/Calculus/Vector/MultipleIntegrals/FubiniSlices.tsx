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
} from '@/components/shared/DemoControls';
import { FunctionInput } from '../../shared/FunctionInput';
import {
  INK,
  clear,
  drawAxes,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  useAnimationFrame,
  useCanvas,
} from '../../shared/plot';
import { surfaceMaterial, textSprite, useThreeScene } from '../../shared/three';
import { compile2, parse } from '@/lib/calculus/expr';
import { integrate } from '@/lib/calculus/numeric';
import {
  LENS,
  type SliceOrder,
  type SlicedRegion,
  TRIANGLE,
  UNIT_SQUARE,
  iterated,
  sliceArea,
} from '@/lib/calculus/doubleIntegrals';
import { dynamicLine, fmt, polygonMesh, setLine, setPolygon } from '../sceneKit';
import { gridGeometry, writeSurface } from '../landscape';

/**
 * Fubini’s theorem as slicing a loaf. A solid sits under z = f(x, y) over a
 * region R; a plane sweeps across it, in x or in y. Each cut exposes a slice
 * of area A(x) = ∫ f(x, y) dy (or B(y) = ∫ f(x, y) dx), shaded in 3D and
 * plotted below, and the area under that graph is the volume. Slicing the
 * other way changes the limits of integration but not the volume.
 */

const HEIGHT = 400;
const STRIP = 170;
const SURF = 44;
const SLICE = 80;
const B = 60;
/** world → scene: the unit square spans 4 units */
const S = 4;
const SX = (x: number) => (x - 0.5) * S;
const SY = (y: number) => (y - 0.5) * S;

interface Limit {
  lo: React.ReactNode;
  hi: React.ReactNode;
}

interface RegionChoice {
  id: string;
  label: string;
  region: SlicedRegion;
  text: string;
  /** inner limits for each order (the outer ones are always 0 to 1 here) */
  inner: Record<SliceOrder, Limit>;
  innerText: Record<SliceOrder, (t: number) => string>;
}

const REGIONS: RegionChoice[] = [
  {
    id: 'square',
    label: 'Square',
    region: UNIT_SQUARE,
    text: '0 ≤ x ≤ 1, 0 ≤ y ≤ 1',
    inner: { 'dy-dx': { lo: '0', hi: '1' }, 'dx-dy': { lo: '0', hi: '1' } },
    innerText: { 'dy-dx': () => 'y runs from 0 to 1', 'dx-dy': () => 'x runs from 0 to 1' },
  },
  {
    id: 'triangle',
    label: 'Triangle 0 ≤ y ≤ x ≤ 1',
    region: TRIANGLE,
    text: '0 ≤ y ≤ x ≤ 1',
    inner: { 'dy-dx': { lo: '0', hi: 'x' }, 'dx-dy': { lo: 'y', hi: '1' } },
    innerText: {
      'dy-dx': (t) => `y runs from 0 to x = ${fmt(t, 2)}`,
      'dx-dy': (t) => `x runs from y = ${fmt(t, 2)} to 1`,
    },
  },
  {
    id: 'lens',
    label: 'Between y = x² and y = √x',
    region: LENS,
    text: 'x² ≤ y ≤ √x, 0 ≤ x ≤ 1',
    inner: { 'dy-dx': { lo: 'x²', hi: '√x' }, 'dx-dy': { lo: 'y²', hi: '√y' } },
    innerText: {
      'dy-dx': (t) => `y runs from x² = ${fmt(t * t, 3)} to √x = ${fmt(Math.sqrt(t), 3)}`,
      'dx-dy': (t) => `x runs from y² = ${fmt(t * t, 3)} to √y = ${fmt(Math.sqrt(t), 3)}`,
    },
  },
];

const PRESETS = [
  { label: '1 + xy', value: '1 + x y' },
  { label: '2 − x² − y', value: '2 - x^2 - y' },
  { label: 'x + y² + ½', value: 'x + y^2 + 0.5' },
  { label: 'e^(−xy)', value: 'e^(-x y)' },
];

/** An integral sign with limits stacked beside it. */
function Int({ lo, hi }: Limit) {
  return (
    <span className="inline-flex items-center">
      <span className="font-serif text-2xl leading-none">∫</span>
      <span className="-ml-0.5 inline-flex flex-col justify-between self-stretch py-0.5 text-[10px] leading-none">
        <span>{hi}</span>
        <span>{lo}</span>
      </span>
    </span>
  );
}

function IteratedIntegral({ choice, order }: { choice: RegionChoice; order: SliceOrder }) {
  const inner = choice.inner[order];
  return (
    <span className="inline-flex items-center gap-1 font-mono text-sm">
      <Int lo="0" hi="1" />
      <Int lo={inner.lo} hi={inner.hi} />
      <span className="ml-1">f(x, y) {order === 'dy-dx' ? 'dy dx' : 'dx dy'}</span>
    </span>
  );
}

export function FubiniSlices() {
  const [regionId, setRegionId] = useState('triangle');
  const [order, setOrder] = useState<SliceOrder>('dy-dx');
  const [src, setSrc] = useState(PRESETS[0].value);
  const [t, setT] = useState(0.55);
  const [playing, setPlaying] = useState(false);
  const choice = REGIONS.find((r) => r.id === regionId)!;
  const region = choice.region;

  const f = useMemo(() => compile2(parse(src, ['x', 'y'])), [src]);
  const zMax = useMemo(() => {
    let m = 0;
    for (let j = 0; j <= 40; j++)
      for (let i = 0; i <= 40; i++) {
        const v = Math.abs(f(i / 40, j / 40));
        if (Number.isFinite(v)) m = Math.max(m, v);
      }
    return m > 1e-9 ? m : 1;
  }, [f]);
  const volumes = useMemo(
    () => ({ 'dy-dx': iterated(f, region, 'dy-dx'), 'dx-dy': iterated(f, region, 'dx-dy') }),
    [f, region]
  );
  // A(t) sampled across [0, 1] for the strip
  const areas = useMemo(() => {
    const out = new Float64Array(201);
    for (let i = 0; i <= 200; i++) out[i] = sliceArea(f, region, order, i / 200);
    return out;
  }, [f, region, order]);
  const A = sliceArea(f, region, order, t);
  const swept = useMemo(
    () => (t >= 1 ? volumes[order] : t <= 0 ? 0 : integrate((s) => sliceArea(f, region, order, s, 1e-9), 0, t, 1e-7)),
    [f, region, order, t, volumes]
  );

  useAnimationFrame((dt) => {
    const next = t + dt / 6;
    if (next >= 1) {
      setT(1);
      setPlaying(false);
    } else setT(next);
  }, playing);

  const stateRef = useRef({ f, region, order, t, zMax, version: 0 });
  stateRef.current = { f, region, order, t, zMax, version: stateRef.current.version + 1 };

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [5.6, -7.2, 5.4], target: [0, 0, 0.8] }, ({ scene }) => {
    // floor frame: the unit square with labels
    const sq = [
      [0, 0], [1, 0], [1, 0], [1, 1], [1, 1], [0, 1], [0, 1], [0, 0],
    ].map(([x, y]) => new THREE.Vector3(SX(x), SY(y), 0));
    scene.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(sq),
        new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.45 })
      )
    );
    const labels: [string, number, number][] = [['x', SX(1) + 0.45, SY(0)], ['y', SX(0), SY(1) + 0.45], ['0', SX(0) - 0.25, SY(0) - 0.25], ['1', SX(1), SY(0) - 0.3], ['1', SX(0) - 0.3, SY(1)]];
    for (const [text, x, y] of labels) {
      const sp = textSprite(text, { size: 0.3 });
      sp.position.set(x, y, 0);
      scene.add(sp);
    }

    const surfGeometry = gridGeometry(SURF);
    const surf = new THREE.Mesh(surfGeometry, surfaceMaterial({ opacity: 0.55 }));
    const floor = polygonMesh(2 * B, INK.areaStrong, 0.25);
    // walls round the boundary, from the floor up to the surface
    const wallGeometry = new THREE.BufferGeometry();
    wallGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((2 * B + 1) * 2 * 3), 3));
    const wallIndex: number[] = [];
    for (let i = 0; i < 2 * B; i++) wallIndex.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
    wallGeometry.setIndex(wallIndex);
    const walls = new THREE.Mesh(
      wallGeometry,
      new THREE.MeshBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false })
    );
    const rim = dynamicLine(2 * B + 1, '#cbd5e1', { opacity: 0.6 });
    // the slice: a strip between the floor and the surface along the cut
    const sliceGeometry = new THREE.BufferGeometry();
    sliceGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SLICE * 2 * 3), 3));
    const sliceIndex: number[] = [];
    for (let i = 0; i < SLICE - 1; i++) sliceIndex.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
    sliceGeometry.setIndex(sliceIndex);
    const slice = new THREE.Mesh(
      sliceGeometry,
      new THREE.MeshBasicMaterial({ color: INK.areaStrong, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
    );
    slice.frustumCulled = false;
    const sliceTop = dynamicLine(SLICE, INK.white);
    const sliceBase = dynamicLine(2, INK.white);
    const cutPlane = polygonMesh(4, INK.areaStrong, 0.07);
    scene.add(surf, floor, walls, rim, slice, sliceTop, sliceBase, cutPlane);

    let seen = -1;
    let builtF: unknown = null;
    let builtRegion: SlicedRegion | null = null;
    let builtZ = 0;
    let kz = 1;
    const boundary: [number, number][] = [];
    const rimPts: [number, number, number][] = [];
    const topPts: [number, number, number][] = Array.from({ length: SLICE }, () => [0, 0, 0]);

    return () => {
      const s = stateRef.current;
      if (s.version === seen) return;
      seen = s.version;
      const r = s.region;
      if (s.f !== builtF || r !== builtRegion || s.zMax !== builtZ) {
        builtF = s.f;
        builtRegion = r;
        builtZ = s.zMax;
        kz = 2.2 / s.zMax;
        const Z = (x: number, y: number) => {
          const z = s.f(x, y);
          return Number.isFinite(z) ? z * kz : 0;
        };
        writeSurface(
          surfGeometry,
          SURF,
          (u, v, out) => {
            const x = r.x[0] + (r.x[1] - r.x[0]) * u;
            const y = r.yLo(x) + (r.yHi(x) - r.yLo(x)) * v;
            out[0] = SX(x);
            out[1] = SY(y);
            out[2] = Z(x, y);
          },
          (_x, _y, z) => 0.5 + z / 4.4
        );
        // boundary: along the bottom curve left to right, back along the top curve
        boundary.length = 0;
        for (let i = 0; i < B; i++) {
          const x = r.x[0] + ((r.x[1] - r.x[0]) * i) / (B - 1);
          boundary.push([x, r.yLo(x)]);
        }
        for (let i = 0; i < B; i++) {
          const x = r.x[1] - ((r.x[1] - r.x[0]) * i) / (B - 1);
          boundary.push([x, r.yHi(x)]);
        }
        setPolygon(floor, boundary.map(([x, y]) => [SX(x), SY(y), 0.002] as const));
        const wp = wallGeometry.getAttribute('position') as THREE.BufferAttribute;
        rimPts.length = 0;
        for (let i = 0; i <= 2 * B; i++) {
          const [x, y] = boundary[i % (2 * B)];
          const z = Z(x, y);
          wp.setXYZ(2 * i, SX(x), SY(y), 0);
          wp.setXYZ(2 * i + 1, SX(x), SY(y), z);
          rimPts.push([SX(x), SY(y), z]);
        }
        wp.needsUpdate = true;
        wallGeometry.computeBoundingSphere();
        setLine(rim, rimPts);
      }
      // the slice at t
      const byX = s.order === 'dy-dx';
      const lo = byX ? r.yLo(s.t) : r.xLo(s.t);
      const hi = byX ? r.yHi(s.t) : r.xHi(s.t);
      const sp = sliceGeometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < SLICE; i++) {
        const w = lo + ((hi - lo) * i) / (SLICE - 1);
        const x = byX ? s.t : w;
        const y = byX ? w : s.t;
        const z = s.f(x, y);
        const Zs = Number.isFinite(z) ? z * kz : 0;
        sp.setXYZ(2 * i, SX(x), SY(y), 0);
        sp.setXYZ(2 * i + 1, SX(x), SY(y), Zs);
        topPts[i][0] = SX(x);
        topPts[i][1] = SY(y);
        topPts[i][2] = Zs + 0.005;
      }
      sp.needsUpdate = true;
      sliceGeometry.computeBoundingSphere();
      setLine(sliceTop, topPts);
      setLine(sliceBase, [
        [SX(byX ? s.t : lo), SY(byX ? lo : s.t), 0.004],
        [SX(byX ? s.t : hi), SY(byX ? hi : s.t), 0.004],
      ]);
      const top = 2.4;
      setPolygon(
        cutPlane,
        byX
          ? [[SX(s.t), SY(0), 0], [SX(s.t), SY(1), 0], [SX(s.t), SY(1), top], [SX(s.t), SY(0), top]]
          : [[SX(0), SY(s.t), 0], [SX(1), SY(s.t), 0], [SX(1), SY(s.t), top], [SX(0), SY(s.t), top]]
      );
    };
  });

  // the region seen from above, with the cut
  const { canvasRef: regionRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -0.12, xMax: 1.12, yMin: -0.12, yMax: 1.12 }, width, height, { equal: true });
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y', xStep: 0.25, yStep: 0.25 });
      ctx.fillStyle = INK.area;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const x = region.x[0] + ((region.x[1] - region.x[0]) * i) / 100;
        const px = view.sx(x);
        const py = view.sy(region.yLo(x));
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      for (let i = 100; i >= 0; i--) {
        const x = region.x[0] + ((region.x[1] - region.x[0]) * i) / 100;
        ctx.lineTo(view.sx(x), view.sy(region.yHi(x)));
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK.areaStrong;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const byX = order === 'dy-dx';
      const lo = byX ? region.yLo(t) : region.xLo(t);
      const hi = byX ? region.yHi(t) : region.xHi(t);
      // the full cutting line, faint, and the part inside R, bright
      if (byX) {
        drawSegment(ctx, view, t, -0.12, t, 1.12, { color: 'rgba(248, 250, 252, 0.3)', dash: [4, 4] });
        drawSegment(ctx, view, t, lo, t, hi, { color: INK.white, width: 3 });
        drawPoint(ctx, view, t, lo, { color: INK.highlight, r: 4 });
        drawPoint(ctx, view, t, hi, { color: INK.highlight, r: 4 });
      } else {
        drawSegment(ctx, view, -0.12, t, 1.12, t, { color: 'rgba(248, 250, 252, 0.3)', dash: [4, 4] });
        drawSegment(ctx, view, lo, t, hi, t, { color: INK.white, width: 3 });
        drawPoint(ctx, view, lo, t, { color: INK.highlight, r: 4 });
        drawPoint(ctx, view, hi, t, { color: INK.highlight, r: 4 });
      }
      drawScreenText(ctx, `${byX ? 'x' : 'y'} = ${fmt(t, 2)}`, 8, 8, { color: INK.white });
      drawScreenText(ctx, choice.innerText[order](t), 8, 24, { color: INK.highlight, font: '11px ui-sans-serif, system-ui' });
    },
    [region, order, t, choice]
  );

  // A(t) and the area under it so far
  const { canvasRef: stripRef } = useCanvas(
    (ctx, width, height) => {
      let top = 0;
      let bottom = 0;
      for (const a of areas) {
        top = Math.max(top, a);
        bottom = Math.min(bottom, a);
      }
      const span = top - bottom || 1;
      const view = makeView({ xMin: -0.04, xMax: 1.04, yMin: bottom - 0.12 * span, yMax: top + 0.2 * span }, width, height);
      clear(ctx, view);
      const v = order === 'dy-dx' ? 'x' : 'y';
      drawAxes(ctx, view, { xLabel: v, yLabel: order === 'dy-dx' ? 'A(x)' : 'B(y)', xStep: 0.1 });
      // shaded area under the graph up to t
      const k = Math.round(t * 200);
      ctx.fillStyle = INK.area;
      ctx.beginPath();
      ctx.moveTo(view.sx(0), view.sy(0));
      for (let i = 0; i <= k; i++) ctx.lineTo(view.sx(i / 200), view.sy(areas[i]));
      ctx.lineTo(view.sx(t), view.sy(A));
      ctx.lineTo(view.sx(t), view.sy(0));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK.areaStrong;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const px = view.sx(i / 200);
        const py = view.sy(areas[i]);
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
      drawPoint(ctx, view, t, A, { color: INK.white, r: 5 });
      drawScreenText(
        ctx,
        `${order === 'dy-dx' ? 'A(x) = ∫ f(x, y) dy' : 'B(y) = ∫ f(x, y) dx'}: area of the slice. Shaded: ∫ ${order === 'dy-dx' ? 'A(x) dx' : 'B(y) dy'} so far = ${fmt(swept, 4)}`,
        8,
        8,
        { color: INK.text }
      );
    },
    [areas, order, t, A, swept]
  );

  const other: SliceOrder = order === 'dy-dx' ? 'dx-dy' : 'dy-dx';

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-5">
        <div
          ref={containerRef}
          className="w-full touch-none md:col-span-3"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="The solid under z = f(x, y) over the region R, cut by a sweeping plane; the slice is shaded."
        />
        <canvas
          ref={regionRef}
          className="block w-full border-t border-white/5 md:col-span-2 md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="The region R seen from above, with the line where the plane cuts it and the limits of the inner integral."
        />
      </div>
      <canvas
        ref={stripRef}
        className="block w-full border-t border-white/5"
        style={{ height: STRIP }}
        role="img"
        aria-label="The area of the slice plotted against the slicing variable; the area under this graph is the volume."
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Region"
            value={regionId}
            options={REGIONS.map((r) => ({ value: r.id, label: r.label }))}
            onValueChange={setRegionId}
          />
          <OptionGroup
            aria-label="Slicing direction"
            value={order}
            options={[
              { value: 'dy-dx', label: 'Slice in x (dy dx)' },
              { value: 'dx-dy', label: 'Slice in y (dx dy)' },
            ]}
            onValueChange={setOrder}
          />
        </div>
        <FunctionInput label="f(x, y) =" value={src} vars={['x', 'y']} presets={PRESETS} onChange={(s) => setSrc(s)} />
        <div className="grid gap-2 rounded-lg border bg-muted/30 p-3 sm:grid-cols-2">
          <div>
            <div className="text-[10px] text-muted-foreground">this order</div>
            <IteratedIntegral choice={choice} order={order} />
            <span className="ml-2 font-mono text-sm">= {fmt(volumes[order], 6)}</span>
          </div>
          <div className="opacity-70">
            <div className="text-[10px] text-muted-foreground">the other order</div>
            <IteratedIntegral choice={choice} order={other} />
            <span className="ml-2 font-mono text-sm">= {fmt(volumes[other], 6)}</span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(t, 3)} label={order === 'dy-dx' ? 'x (slice position)' : 'y (slice position)'} />
          <DemoStat value={fmt(A, 4)} label={order === 'dy-dx' ? 'A(x), slice area' : 'B(y), slice area'} tone="indigo" />
          <DemoStat value={`${fmt(swept, 4)} / ${fmt(volumes[order], 4)}`} label="volume swept / total" tone="purple" />
        </div>
        <DemoCallout>
          R is {choice.text}. Slicing {order === 'dy-dx' ? 'at fixed x' : 'at fixed y'}, {choice.innerText[order](t)}
          {regionId === 'square'
            ? ': on a rectangle the inner limits are constants, so the two orders differ only in name.'
            : ': the inner limits depend on where you cut, and they change completely when you switch the order.'}{' '}
          The volume is {fmt(volumes[order], 4)} either way.
        </DemoCallout>
        <LabeledSlider
          label={order === 'dy-dx' ? 'Cut at x' : 'Cut at y'}
          value={t}
          displayValue={fmt(t, 3)}
          min={0}
          max={1}
          step={0.001}
          onValueChange={(v) => {
            setPlaying(false);
            setT(v);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && t >= 1) setT(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : 'Sweep the plane'}
          </ActionButton>
        </div>
        <DemoNote>
          Slice areas and both iterated integrals are computed by adaptive Simpson quadrature. In 3D the heights are
          scaled so the tallest point of f on the unit square stands 2.2 units high; the indigo floor is R, and the
          grey walls rise from its boundary to the surface.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
