'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { axesGroup, clearGroup, lineFromPoints, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import {
  INK,
  clamp,
  clear,
  drawArrow,
  drawAxes,
  drawFunction,
  drawLabel,
  drawSegment,
  makeView,
  pointerPos,
  shadeArea,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { regionYRange, washerRadii, washerSum, washerVolume } from '@/lib/calculus/volumes';
import { REGION_PRESETS, piMultiple, regionPreset } from './regions';
import { boxProfile, latheAboutX } from './revolve';

/**
 * Disks and washers. A region between two curves is spun about a horizontal
 * line y = k. The revolve slider sweeps it round so the solid forms in front
 * of you, and N thin washers, each the region’s vertical strip spun about
 * the axis, fill it. Their volumes π(R² − r²)Δx add up to a Riemann sum that
 * converges to π∫(R² − r²) dx. The flat inset shows the region, the axis and
 * the slice that is highlighted in 3D; drag along it to choose the slice.
 */

const HEIGHT = 420;
const PROFILE_SAMPLES = 160;
const SOLID = 0x38bdf8;
const SLAB = 0x818cf8;
const PICK = 0xfbbf24;
const FACE = 0x6366f1;

/** The solid’s profile [x, d] (d = distance from the axis), anticlockwise in the (d, x) plane. */
function solidProfile(region: ReturnType<typeof regionPreset>, k: number): [number, number][] {
  const outer: [number, number][] = [];
  const inner: [number, number][] = [];
  for (let i = 0; i <= PROFILE_SAMPLES; i++) {
    const x = region.a + ((region.b - region.a) * i) / PROFILE_SAMPLES;
    const [R, r] = washerRadii(region, x, k);
    outer.push([x, R]);
    inner.push([x, r]);
  }
  return [...outer, ...inner.reverse(), outer[0]];
}

export function DiskWasher() {
  const [regionId, setRegionId] = useState('sqrt');
  const region = regionPreset(regionId);
  const [k, setK] = useState(0);
  const [n, setN] = useState(8);
  const [theta, setTheta] = useState(1.5 * Math.PI);
  const [playing, setPlaying] = useState(false);
  const [showSolid, setShowSolid] = useState(true);
  const [showSlabs, setShowSlabs] = useState(true);
  const [slice, setSlice] = useState(0.55);

  const [yLo, yHi] = useMemo(() => regionYRange(region), [region]);
  const kMax = Math.ceil(yHi + 1);
  const exact = useMemo(() => washerVolume(region, k), [region, k]);
  const approx = useMemo(() => washerSum(region, k, n), [region, k, n]);
  const dx = (region.b - region.a) / n;
  const index = Math.min(n - 1, Math.max(0, Math.floor(slice * n)));
  const xs = region.a + (index + 0.5) * dx;
  const [R, r] = washerRadii(region, xs, k);
  const straddles = useMemo(() => {
    for (let i = 0; i <= 200; i++) {
      const x = region.a + ((region.b - region.a) * i) / 200;
      if ((region.top(x) - k) * (region.bottom(x) - k) < -1e-12) return true;
    }
    return false;
  }, [region, k]);

  const stateRef = useRef({ theta });
  stateRef.current = { theta };
  const buildRef = useRef<((resetCamera: boolean) => void) | null>(null);
  const paramsRef = useRef({ region, k, n, index, showSolid, showSlabs, yLo, yHi });
  paramsRef.current = { region, k, n, index, showSolid, showSlabs, yLo, yHi };

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [3.4, -7.5, 3.4], target: [2, 0, 0.5], maxDistance: 60 },
    ({ scene, camera, controls }) => {
      const root = new THREE.Group();
      scene.add(root);
      const planeA = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const planeB = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      let clipped: THREE.Material[] = [];
      let union = false;
      let cap: THREE.Object3D | null = null;
      let sign = 1;
      let axisHeight = 0;

      const clipMaterial = <M extends THREE.Material>(m: M): M => {
        m.clippingPlanes = [planeA, planeB];
        m.clipIntersection = union;
        clipped.push(m);
        return m;
      };

      const build = (resetCamera: boolean) => {
        const p = paramsRef.current;
        const reg = p.region;
        clearGroup(root);
        clipped = [];
        // keep the swept side of the solid on the far side of the region
        const mid = (reg.a + reg.b) / 2;
        sign = (reg.top(mid) + reg.bottom(mid)) / 2 >= p.k ? 1 : -1;
        axisHeight = p.k;
        const maxR = Math.max(Math.abs(p.yHi - p.k), Math.abs(p.yLo - p.k));

        // axes: the region lives in the xz-plane, the solid spins into ±y
        const axes = axesGroup({
          size: [reg.b + 0.8, maxR + 0.4, Math.max(p.yHi, p.k) + 0.8],
          grid: false,
          labels: ['x', 'z', 'y'],
        });
        root.add(axes);

        const revolver = new THREE.Group();
        revolver.position.set(0, 0, p.k);
        revolver.rotation.x = sign < 0 ? Math.PI : 0;
        root.add(revolver);

        const profile = solidProfile(reg, p.k);
        if (p.showSolid) {
          revolver.add(
            new THREE.Mesh(
              latheAboutX(profile, 120),
              clipMaterial(
                new THREE.MeshPhongMaterial({
                  color: SOLID, transparent: true, opacity: p.showSlabs ? 0.16 : 0.42, side: THREE.DoubleSide,
                  depthWrite: false, shininess: 80,
                })
              )
            )
          );
        }

        // the region itself, as the face at θ = 0 and the moving face at θ = Θ
        const shape = new THREE.Shape(profile.map(([x, d]) => new THREE.Vector2(x, d)));
        const faceGeometry = new THREE.ShapeGeometry(shape);
        faceGeometry.rotateX(Math.PI / 2);
        const faceMaterial = new THREE.MeshPhongMaterial({
          color: FACE, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false,
        });
        revolver.add(new THREE.Mesh(faceGeometry, faceMaterial));
        cap = new THREE.Mesh(faceGeometry.clone(), faceMaterial.clone());
        revolver.add(cap);
        const outline = lineFromPoints(profile.map(([x, d]) => [x, 0, d]), 0xe0e7ff, 0.9);
        revolver.add(outline);

        // the washers
        const dxs = (reg.b - reg.a) / p.n;
        const slabMaterial = clipMaterial(new THREE.MeshPhongMaterial({ color: SLAB, flatShading: true, shininess: 30 }));
        const pickMaterial = clipMaterial(
          new THREE.MeshPhongMaterial({ color: PICK, flatShading: true, shininess: 50, emissive: 0x3b2a05 })
        );
        for (let i = 0; i < p.n; i++) {
          if (!p.showSlabs && i !== p.index) continue;
          const x = reg.a + (i + 0.5) * dxs;
          const [Ro, ri] = washerRadii(reg, x, p.k);
          if (Ro <= 1e-9) continue;
          const half = (dxs / 2) * (p.n > 1 ? 0.92 : 1);
          revolver.add(
            new THREE.Mesh(
              latheAboutX(boxProfile(x - half, x + half, ri, Ro), 64),
              i === p.index ? pickMaterial : slabMaterial
            )
          );
        }

        // the axis of revolution
        root.add(lineFromPoints([[reg.a - 0.6, 0, p.k], [reg.b + 0.6, 0, p.k]], 0xf8fafc, 0.85));
        const label = textSprite(p.k === 0 ? 'axis: y = 0' : `axis: y = ${p.k.toFixed(2)}`, { size: 0.26, color: '#f8fafc' });
        label.position.set(reg.b + 0.9, 0, p.k + 0.18);
        root.add(label);

        if (resetCamera) {
          const span = Math.max(reg.b - reg.a, 2 * maxR, 1.2);
          const target = new THREE.Vector3((reg.a + reg.b) / 2, 0, p.k);
          controls.target.copy(target);
          camera.position.copy(target).add(new THREE.Vector3(0.6 * span, -2.3 * span, 1.1 * span));
          controls.update();
        }
      };
      buildRef.current = build;
      build(true);

      return () => {
        const T = stateRef.current.theta;
        const closed = T >= 2 * Math.PI - 1e-6;
        if (closed) {
          // the finished solid: both planes let everything through
          planeA.set(new THREE.Vector3(0, 0, 0), 1);
          planeB.set(new THREE.Vector3(0, 0, 0), 1);
        } else {
          // keep 0 ≤ θ ≤ Θ: sin θ ≥ 0 and sin(Θ − θ) ≥ 0, intersected for Θ ≤ π and united beyond
          planeA.normal.set(0, sign, 0);
          planeA.constant = 0;
          planeB.normal.set(0, -sign * Math.cos(T), sign * Math.sin(T));
          planeB.constant = -planeB.normal.z * axisHeight;
        }
        const u = !closed && T > Math.PI;
        if (u !== union) {
          union = u;
          for (const m of clipped) {
            m.clipIntersection = u;
            m.needsUpdate = true;
          }
        }
        if (cap) {
          cap.rotation.x = -T;
          cap.visible = T > 0.01 && T < 2 * Math.PI - 0.01;
        }
      };
    }
  );

  useEffect(() => {
    buildRef.current?.(false);
  }, [k, n, index, showSolid, showSlabs]);
  useEffect(() => {
    buildRef.current?.(true);
  }, [region]);

  useAnimationFrame((dt) => {
    setTheta((t) => {
      const next = Math.min(2 * Math.PI, t + (dt * 2 * Math.PI) / 4);
      if (next >= 2 * Math.PI) setPlaying(false);
      return next;
    });
  }, playing);

  // ------------------------------------------------------------ the inset
  const viewRef = useRef<PlotView | null>(null);
  const dragging = useRef(false);
  const maxR = Math.max(Math.abs(yHi - k), Math.abs(yLo - k));
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const w = region.b - region.a;
      const ys = [yLo, yHi, k, 2 * k - yHi, 2 * k - yLo];
      const view = makeView(
        {
          xMin: Math.min(0, region.a) - 0.15 * w,
          xMax: region.b + 0.15 * w,
          yMin: Math.min(...ys) - 0.15 * maxR - 0.1,
          yMax: Math.max(...ys) + 0.15 * maxR + 0.1,
        },
        width,
        height,
        { equal: true }
      );
      viewRef.current = view;
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y', piTicks: region.id === 'sine' });
      const mirror = (f: (x: number) => number) => (x: number) => 2 * k - f(x);
      // the mirror image: the other half of every washer
      shadeArea(ctx, view, mirror(region.bottom), region.a, region.b, {
        base: mirror(region.top), positive: 'rgba(129, 140, 248, 0.10)', negative: 'rgba(129, 140, 248, 0.10)',
      });
      drawFunction(ctx, view, mirror(region.top), { from: region.a, to: region.b, color: 'rgba(56, 189, 248, 0.35)', width: 1.25, dash: [4, 4] });
      drawFunction(ctx, view, mirror(region.bottom), { from: region.a, to: region.b, color: 'rgba(167, 139, 250, 0.35)', width: 1.25, dash: [4, 4] });
      // the region
      shadeArea(ctx, view, region.top, region.a, region.b, { base: region.bottom });
      // the thin slabs
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.5)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= n; i++) {
        const x = region.a + i * dx;
        drawSegment(ctx, view, x, region.bottom(x), x, region.top(x), { color: 'rgba(165, 180, 252, 0.45)', width: 1 });
      }
      drawFunction(ctx, view, region.top, { from: region.a, to: region.b });
      drawFunction(ctx, view, region.bottom, { from: region.a, to: region.b, color: INK.violet });
      // the axis of revolution
      drawSegment(ctx, view, view.xMin, k, view.xMax, k, { color: 'rgba(248, 250, 252, 0.8)', width: 1.5, dash: [7, 5] });
      drawLabel(ctx, view, `axis y = ${k.toFixed(2).replace(/\.00$/, '')}`, view.xMax, k, { align: 'right', dx: -4, dy: -4, color: INK.white });
      // the highlighted strip and its radii
      ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
      const top = region.top(xs);
      const bot = region.bottom(xs);
      ctx.fillRect(view.sx(xs - dx / 2), view.sy(top), dx * view.scaleX, (top - bot) * view.scaleY);
      const p = top - k;
      const q = bot - k;
      const farY = Math.abs(p) >= Math.abs(q) ? top : bot;
      const nearY = Math.abs(p) >= Math.abs(q) ? bot : top;
      const off = 7 / view.scaleX;
      drawArrow(ctx, view, xs - off, k, xs - off, farY, { color: INK.highlight, width: 2, head: 7 });
      drawLabel(ctx, view, 'R', xs - off, (k + farY) / 2, { align: 'right', dx: -5, dy: 0, baseline: 'middle', color: INK.highlight, font: 'italic 13px ui-serif, Georgia, serif' });
      if (p * q > 0) {
        drawArrow(ctx, view, xs + off, k, xs + off, nearY, { color: INK.df, width: 2, head: 7 });
        drawLabel(ctx, view, 'r', xs + off, (k + nearY) / 2, { dx: 5, dy: 0, baseline: 'middle', color: INK.df, font: 'italic 13px ui-serif, Georgia, serif' });
      }
      drawLabel(ctx, view, region.topLabel, region.b, region.top(region.b), { color: INK.f, align: 'right', dx: -4, dy: -8 });
    },
    [region, k, n, xs, yLo, yHi, maxR]
  );

  const pickSlice = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px] = pointerPos(e);
    setSlice(clamp((view.wx(px) - region.a) / (region.b - region.a), 0, 0.9999));
  };

  const error = approx - exact;
  const exactText = k === 0 ? region.aboutX : null;

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div
          ref={containerRef}
          role="img"
          aria-label={`${region.label} revolved ${Math.round((theta * 180) / Math.PI)} degrees about y = ${k.toFixed(2)}, cut into ${n} washers`}
          className="w-full"
          style={{ height: HEIGHT }}
        />
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="The flat region, the axis of revolution and the highlighted slice; drag to move the slice"
          className="block h-60 w-full touch-none border-t md:h-[420px] md:border-l md:border-t-0"
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            pickSlice(e);
          }}
          onPointerMove={(e) => dragging.current && pickSlice(e)}
          onPointerUp={() => {
            dragging.current = false;
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Region"
          value={regionId}
          onValueChange={(id) => {
            setRegionId(id);
            setK(0);
          }}
          options={REGION_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n} label={n === 1 ? 'washer' : 'washers'} />
          <DemoStat value={approx.toFixed(5)} label="sum of π(R² − r²)Δx" />
          <DemoStat value={exact.toFixed(5)} label={`exact π∫(R² − r²)dx${exactText ? ` = ${exactText}` : ''}`} />
          <DemoStat
            value={Math.abs(error) < 1e-9 * Math.max(1, exact) ? '0' : `${error >= 0 ? '+' : '−'}${Math.abs(error).toExponential(2)}`}
            label="sum − exact"
          />
        </div>
        <DemoCallout>
          The highlighted slice at x = {xs.toFixed(3)} is {r > 1e-9 ? 'a washer' : 'a solid disk'} with outer radius R ={' '}
          {R.toFixed(3)}
          {r > 1e-9 ? ` and inner radius r = ${r.toFixed(3)}` : ''}, so its face has area π(R² − r²) ={' '}
          {(Math.PI * (R * R - r * r)).toFixed(3)} and the slice holds {(Math.PI * (R * R - r * r) * dx).toFixed(4)}.{' '}
          {n} slices give {approx.toFixed(4)}; the exact volume is {exact.toFixed(4)} = {piMultiple(exact)}.
          {Math.abs(error) < 1e-9 * Math.max(1, exact) &&
            ' Here the midpoint sum is exact for every N, because R² − r² is a straight line in x (or its errors cancel in pairs). Try the region between x and x² to watch the error shrink like 1/N².'}
          {straddles && ' The axis cuts through the region here, so each slice is a full disk out to the farther edge: the region and its mirror image overlap.'}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Number of washers N" value={n} min={1} max={60} onValueChange={setN} />
          <LabeledSlider
            label="Axis of revolution y = k"
            value={k}
            min={-1.5}
            max={kMax}
            step={0.05}
            onValueChange={setK}
            displayValue={k.toFixed(2)}
          />
          <LabeledSlider
            label="Revolve"
            value={theta}
            min={0}
            max={2 * Math.PI}
            step={0.01}
            onValueChange={(v) => {
              setPlaying(false);
              setTheta(v);
            }}
            displayValue={`${Math.round((theta * 180) / Math.PI)}°`}
          />
          <LabeledSlider
            label="Highlighted slice"
            value={index + 1}
            min={1}
            max={n}
            onValueChange={(v) => setSlice((v - 0.5) / n)}
            displayValue={`${index + 1} of ${n}`}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && theta >= 2 * Math.PI - 1e-6) setTheta(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : 'Revolve'}
          </ActionButton>
          <ActionButton onClick={() => setN((v) => Math.min(60, v * 2))} disabled={n >= 60}>
            Double N
          </ActionButton>
          <ToggleButton pressed={showSolid} onPressedChange={setShowSolid}>
            Solid
          </ToggleButton>
          <ToggleButton pressed={showSlabs} onPressedChange={setShowSlabs}>
            All washers
          </ToggleButton>
        </div>
        <DemoNote>
          Drag the 3D view to orbit; drag across the flat plot to move the highlighted slice. Each washer is sampled at
          the middle of its slice (a midpoint sum), so doubling N cuts the error by about four. The washers are drawn
          slightly thinner than Δx so you can see between them; the sum uses the full Δx. The dashed outline in the flat
          plot is the region’s mirror image across the axis, the other half of every cross-section.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
