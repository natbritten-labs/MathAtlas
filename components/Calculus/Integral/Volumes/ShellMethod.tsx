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
} from '@/components/shared/DemoControls';
import { axesGroup, clearGroup, lineFromPoints, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import {
  INK,
  clamp,
  clear,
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
import { horizontalWasherSum, regionYRange, shellSum, shellVolume } from '@/lib/calculus/volumes';
import { REGION_PRESETS, piMultiple, regionPreset } from './regions';
import { latheAboutZ, ringProfile } from './revolve';

/**
 * Cylindrical shells. The region is spun about a vertical line x = h and cut
 * into N nested tin cans: the strip at radius r, of width Δr and height
 * f − g, sweeps out a shell of volume ≈ 2πr·(f − g)·Δr. “Unroll” cuts the
 * highlighted shell down a seam and flattens it into a slab 2πr long, which
 * is where that formula comes from. The same solid can be cut into
 * horizontal washers instead; both sums close in on the same number.
 */

const HEIGHT = 420;
const SOLID = 0x38bdf8;
const SLAB = 0x818cf8;
const PICK = 0xfbbf24;
const NS = 96; // samples around the unrolling shell
/** a quarter of the solid is cut away facing the camera (which looks along +y) */
const CUT_START = -Math.PI / 4;
const CUT_LENGTH = 1.5 * Math.PI;

type Mode = 'shells' | 'washers';

/**
 * Index buffer for the unrolling shell: four strips (outer, inner, top,
 * bottom) of 2 × (NS + 1) vertices each, then two end caps of 4 vertices.
 */
function unrollIndex(): number[] {
  const index: number[] = [];
  for (let s = 0; s < 4; s++) {
    const base = s * 2 * (NS + 1);
    for (let i = 0; i < NS; i++) {
      const a = base + i;
      const b = a + 1;
      const c = a + NS + 1;
      const d = c + 1;
      index.push(a, b, d, a, d, c);
    }
  }
  const capBase = 8 * (NS + 1);
  for (let c = 0; c < 2; c++) {
    const a = capBase + 4 * c;
    index.push(a, a + 1, a + 2, a, a + 2, a + 3);
  }
  return index;
}

/**
 * Positions of a shell of mid-radius r, thickness δ, between heights z0 and
 * z1, around the axis x = h, partly unrolled: at t = 0 it is the cylinder, at
 * t = 1 a flat slab tangent to it at the point nearest the camera, then moved
 * out in front of the solid by `lift`.
 */
function fillUnroll(pos: Float32Array, h: number, r: number, delta: number, z0: number, z1: number, t: number, lift: number) {
  const rho = r / Math.max(1e-4, 1 - t);
  const shift = -t * lift;
  const point = (s: number, w: number, z: number, k: number) => {
    const ang = s / rho;
    pos[k] = h + (rho + w) * Math.sin(ang);
    pos[k + 1] = -r + rho - (rho + w) * Math.cos(ang) + shift;
    pos[k + 2] = z;
  };
  const strips: [number, number][][] = [
    [[delta / 2, z0], [delta / 2, z1]],
    [[-delta / 2, z0], [-delta / 2, z1]],
    [[-delta / 2, z1], [delta / 2, z1]],
    [[-delta / 2, z0], [delta / 2, z0]],
  ];
  let k = 0;
  for (const strip of strips) {
    for (const [w, z] of strip) {
      for (let i = 0; i <= NS; i++) {
        point(-Math.PI * r + (2 * Math.PI * r * i) / NS, w, z, k);
        k += 3;
      }
    }
  }
  for (const s of [-Math.PI * r, Math.PI * r]) {
    point(s, -delta / 2, z0, k);
    point(s, delta / 2, z0, k + 3);
    point(s, delta / 2, z1, k + 6);
    point(s, -delta / 2, z1, k + 9);
    k += 12;
  }
}

export function ShellMethod() {
  const [regionId, setRegionId] = useState('sine');
  const region = regionPreset(regionId);
  const [h, setH] = useState(0);
  const [n, setN] = useState(10);
  const [mode, setMode] = useState<Mode>('shells');
  const [pick, setPick] = useState(0.55);
  const [unroll, setUnroll] = useState(0);
  const [unrolling, setUnrolling] = useState<0 | 1 | -1>(0);

  const [yLo, yHi] = useMemo(() => regionYRange(region), [region]);
  const exact = useMemo(() => shellVolume(region, h), [region, h]);
  const shells = useMemo(() => shellSum(region, h, n), [region, h, n]);
  const washers = useMemo(() => horizontalWasherSum(region, h, n), [region, h, n]);
  const dx = (region.b - region.a) / n;
  const index = Math.min(n - 1, Math.max(0, Math.floor(pick * n)));
  const xs = region.a + (index + 0.5) * dx;
  const rs = xs - h;
  const height = region.top(xs) - region.bottom(xs);

  const paramsRef = useRef({ region, h, n, mode, index, washers, yHi });
  paramsRef.current = { region, h, n, mode, index, washers, yHi };
  const unrollRef = useRef(unroll);
  unrollRef.current = unroll;
  const buildRef = useRef<((resetCamera: boolean) => void) | null>(null);

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [3, -9, 4], target: [1.5, 0, 0.6], maxDistance: 60 },
    ({ scene, camera, controls }) => {
      const root = new THREE.Group();
      scene.add(root);
      const sheetGeometry = new THREE.BufferGeometry();
      const sheetPositions = new Float32Array((8 * (NS + 1) + 8) * 3);
      sheetGeometry.setAttribute('position', new THREE.BufferAttribute(sheetPositions, 3));
      sheetGeometry.setIndex(unrollIndex());
      const sheet = new THREE.Mesh(
        sheetGeometry,
        new THREE.MeshPhongMaterial({ color: PICK, flatShading: true, side: THREE.DoubleSide, emissive: 0x3b2a05, shininess: 50 })
      );
      scene.add(sheet);
      let label: THREE.Sprite | null = null;
      let lastT = -1;
      let sheetParams = { h: 0, r: 1, delta: 0.1, z0: 0, z1: 1, lift: 1 };

      const build = (resetCamera: boolean) => {
        const p = paramsRef.current;
        const reg = p.region;
        clearGroup(root);
        const reach = reg.b - p.h;
        root.add(
          axesGroup({ size: [reg.b + 0.6, reach + 0.4, p.yHi + 0.8], grid: false, labels: ['x', 'z', 'y'] })
        );

        // the axis of revolution x = h
        root.add(lineFromPoints([[p.h, 0, Math.min(0, regionYRange(reg)[0]) - 0.4], [p.h, 0, p.yHi + 0.9]], 0xf8fafc, 0.85));
        const axisLabel = textSprite(p.h === 0 ? 'axis: x = 0' : `axis: x = ${p.h.toFixed(2)}`, { size: 0.26, color: '#f8fafc' });
        axisLabel.position.set(p.h + 0.15, 0, p.yHi + 1.1);
        root.add(axisLabel);

        // the solid, with a quarter cut away; profile [r, z] anticlockwise
        const profile: [number, number][] = [];
        const N = 160;
        for (let i = 0; i <= N; i++) {
          const x = reg.a + ((reg.b - reg.a) * i) / N;
          profile.push([x - p.h, reg.bottom(x)]);
        }
        for (let i = N; i >= 0; i--) {
          const x = reg.a + ((reg.b - reg.a) * i) / N;
          profile.push([x - p.h, reg.top(x)]);
        }
        profile.push(profile[0]);
        const solid = new THREE.Mesh(
          latheAboutZ(profile, 120, CUT_START, CUT_LENGTH),
          new THREE.MeshPhongMaterial({
            color: SOLID, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false, shininess: 80,
          })
        );
        solid.position.x = p.h;
        root.add(solid);
        // the region itself, standing in the plane y = 0
        const face = new THREE.Mesh(
          new THREE.ShapeGeometry(new THREE.Shape(profile.map(([rr, z]) => new THREE.Vector2(rr + p.h, z)))),
          new THREE.MeshBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })
        );
        face.rotation.x = Math.PI / 2;
        root.add(face);
        root.add(lineFromPoints(profile.map(([rr, z]) => [rr + p.h, 0, z]), 0xe0e7ff, 0.9));

        const slab = new THREE.MeshPhongMaterial({ color: SLAB, flatShading: true, shininess: 30, side: THREE.DoubleSide });
        const pickMat = new THREE.MeshPhongMaterial({ color: PICK, flatShading: true, shininess: 50, emissive: 0x3b2a05, side: THREE.DoubleSide });
        const dxs = (reg.b - reg.a) / p.n;
        const gap = p.n > 1 ? 0.88 : 1;
        if (p.mode === 'shells') {
          for (let i = 0; i < p.n; i++) {
            if (i === p.index) continue; // drawn by the unrolling sheet
            const x = reg.a + (i + 0.5) * dxs;
            const r0 = x - p.h - (gap * dxs) / 2;
            const r1 = x - p.h + (gap * dxs) / 2;
            const z0 = reg.bottom(x);
            const z1 = reg.top(x);
            if (z1 - z0 < 1e-9) continue;
            const mesh = new THREE.Mesh(latheAboutZ(ringProfile(Math.max(0, r0), r1, z0, z1), 64, CUT_START, CUT_LENGTH), slab);
            mesh.position.x = p.h;
            root.add(mesh);
          }
        } else {
          const { slices, dy } = p.washers;
          slices.forEach((s, j) => {
            for (const [r0, r1] of s.rings) {
              if (r1 - r0 < 1e-6) continue;
              const mesh = new THREE.Mesh(
                latheAboutZ(ringProfile(r0, r1, s.y - (gap * dy) / 2, s.y + (gap * dy) / 2), 64, CUT_START, CUT_LENGTH),
                j === p.index ? pickMat : slab
              );
              mesh.position.x = p.h;
              root.add(mesh);
            }
          });
        }

        // the highlighted shell, as an unrollable sheet
        const x = reg.a + (p.index + 0.5) * dxs;
        sheetParams = {
          h: p.h,
          r: x - p.h,
          delta: gap * dxs,
          z0: reg.bottom(x),
          z1: reg.top(x),
          lift: reach + 0.7 - (x - p.h),
        };
        sheet.visible = p.mode === 'shells' && sheetParams.z1 - sheetParams.z0 > 1e-9 && sheetParams.r > 1e-6;
        lastT = -1;
        if (label) {
          scene.remove(label);
          label.geometry.dispose();
          (label.material as THREE.SpriteMaterial).map?.dispose();
          label.material.dispose();
        }
        label = textSprite(`2πr = ${(2 * Math.PI * sheetParams.r).toFixed(2)}`, { size: 0.3, color: '#fde68a' });
        label.visible = false;
        scene.add(label);

        if (resetCamera) {
          const span = Math.max(2 * reach, p.yHi, 1.2);
          const target = new THREE.Vector3(p.h, -0.15 * span, p.yHi / 2);
          controls.target.copy(target);
          camera.position.copy(target).add(new THREE.Vector3(0.3 * span, -1.4 * span, 0.7 * span));
          controls.update();
        }
      };
      buildRef.current = build;
      build(true);

      return () => {
        const t = unrollRef.current;
        if (t === lastT) return;
        lastT = t;
        const s = sheetParams;
        fillUnroll(sheetPositions, s.h, s.r, s.delta, s.z0, s.z1, t, s.lift);
        sheetGeometry.attributes.position.needsUpdate = true;
        sheetGeometry.computeBoundingSphere();
        if (label) {
          label.visible = sheet.visible && t > 0.85;
          label.position.set(s.h, -s.r - t * s.lift - 0.2, s.z0 - 0.25);
        }
      };
    }
  );

  useEffect(() => {
    buildRef.current?.(false);
  }, [h, n, mode, index, washers]);
  useEffect(() => {
    buildRef.current?.(true);
  }, [region]);

  useAnimationFrame((dt) => {
    setUnroll((u) => {
      const next = clamp(u + (unrolling * dt) / 2.2, 0, 1);
      if ((unrolling > 0 && next >= 1) || (unrolling < 0 && next <= 0)) setUnrolling(0);
      return next;
    });
  }, unrolling !== 0);

  // ------------------------------------------------------------ the inset
  const viewRef = useRef<PlotView | null>(null);
  const dragging = useRef(false);
  const { canvasRef } = useCanvas(
    (ctx, width, heightPx) => {
      const view = makeView(
        {
          xMin: Math.min(h, region.a) - 0.3,
          xMax: region.b + 0.3,
          yMin: Math.min(0, yLo) - 0.25,
          yMax: yHi + 0.35,
        },
        width,
        heightPx,
        { equal: true }
      );
      viewRef.current = view;
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y', piTicks: region.id === 'sine' });
      shadeArea(ctx, view, region.top, region.a, region.b, { base: region.bottom });
      if (mode === 'shells') {
        for (let i = 0; i <= n; i++) {
          const x = region.a + i * dx;
          drawSegment(ctx, view, x, region.bottom(x), x, region.top(x), { color: 'rgba(165, 180, 252, 0.45)', width: 1 });
        }
        ctx.fillStyle = 'rgba(251, 191, 36, 0.5)';
        const t = region.top(xs);
        const b = region.bottom(xs);
        ctx.fillRect(view.sx(xs - dx / 2), view.sy(t), dx * view.scaleX, (t - b) * view.scaleY);
        // the radius, from the axis to the strip
        const yr = Math.min(t, Math.max(b, (t + b) / 2));
        drawSegment(ctx, view, h, yr, xs, yr, { color: INK.highlight, width: 2 });
        drawLabel(ctx, view, 'r', (h + xs) / 2, yr, { align: 'center', dx: 0, dy: -4, color: INK.highlight, font: 'italic 13px ui-serif, Georgia, serif' });
        drawLabel(ctx, view, 'f − g', xs, t, { align: 'center', dx: 0, dy: -6, color: INK.text });
      } else {
        const { slices, dy } = washers;
        ctx.fillStyle = 'rgba(251, 191, 36, 0.5)';
        slices.forEach((s, j) => {
          for (const [r0, r1] of s.rings) {
            const x0 = h + r0;
            const x1 = h + r1;
            if (j === index) ctx.fillRect(view.sx(x0), view.sy(s.y + dy / 2), (x1 - x0) * view.scaleX, dy * view.scaleY);
            drawSegment(ctx, view, x0, s.y + dy / 2, x1, s.y + dy / 2, { color: 'rgba(165, 180, 252, 0.45)', width: 1 });
          }
        });
      }
      drawFunction(ctx, view, region.top, { from: region.a, to: region.b });
      drawFunction(ctx, view, region.bottom, { from: region.a, to: region.b, color: INK.violet });
      drawSegment(ctx, view, h, view.yMin, h, view.yMax, { color: 'rgba(248, 250, 252, 0.8)', width: 1.5, dash: [7, 5] });
      drawLabel(ctx, view, `x = ${h.toFixed(2).replace(/\.00$/, '')}`, h, view.yMax, { dx: 5, dy: 4, baseline: 'top', color: INK.white });
    },
    [region, h, n, mode, xs, index, washers, yLo, yHi]
  );

  const pickAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px, py] = pointerPos(e);
    if (mode === 'shells') setPick(clamp((view.wx(px) - region.a) / (region.b - region.a), 0, 0.9999));
    else setPick(clamp((view.wy(py) - yLo) / (yHi - yLo), 0, 0.9999));
  };

  const selectRegion = (id: string) => {
    setRegionId(id);
    setH(0);
    setUnroll(0);
  };

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div
          ref={containerRef}
          role="img"
          aria-label={`${region.label} revolved about the vertical line x = ${h.toFixed(2)}, cut into ${n} ${mode}`}
          className="w-full"
          style={{ height: HEIGHT }}
        />
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="The flat region, the vertical axis and the highlighted strip; drag to choose the strip"
          className="block h-60 w-full touch-none border-t md:h-[420px] md:border-l md:border-t-0"
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            pickAt(e);
          }}
          onPointerMove={(e) => dragging.current && pickAt(e)}
          onPointerUp={() => {
            dragging.current = false;
          }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup
            aria-label="Region"
            value={regionId}
            onValueChange={selectRegion}
            options={REGION_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          />
          <OptionGroup<Mode>
            aria-label="How to slice the solid"
            value={mode}
            onValueChange={(m) => {
              setMode(m);
              setUnroll(0);
              setUnrolling(0);
            }}
            options={[
              { value: 'shells', label: 'Shells' },
              { value: 'washers', label: 'Horizontal washers' },
            ]}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={shells.toFixed(5)} label={`${n} shells, ∑ 2πr(f − g)Δr`} />
          <DemoStat value={washers.volume.toFixed(5)} label={`${n} horizontal washers`} />
          <DemoStat value={exact.toFixed(5)} label={`exact 2π∫(x − h)(f − g)dx${h === 0 ? ` = ${region.aboutY}` : ''}`} />
          <DemoStat value={piMultiple(exact)} label="as a multiple of π" />
        </div>
        <DemoCallout>
          {mode === 'shells' ? (
            <>
              Shell {index + 1} sits at radius r = {rs.toFixed(3)} with height f − g = {height.toFixed(3)} and thickness
              Δr = {dx.toFixed(3)}. Unrolled it is a slab 2πr = {(2 * Math.PI * rs).toFixed(3)} long, so its volume is
              about 2πr·(f − g)·Δr = {(2 * Math.PI * rs * height * dx).toFixed(4)}.{' '}
            </>
          ) : (
            <>
              Horizontal washers need the region’s width at each height, which means solving y = f(x) for x: harder
              by hand, easy for a computer.{' '}
            </>
          )}
          Shells give {shells.toFixed(4)} and washers {washers.volume.toFixed(4)}, two different sums closing in on the
          same volume {exact.toFixed(4)}.
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Number of slices N" value={n} min={1} max={40} onValueChange={setN} />
          <LabeledSlider
            label="Axis x = h"
            value={h}
            min={-2}
            max={region.a}
            step={0.05}
            onValueChange={(v) => {
              setH(v);
              setUnroll(0);
            }}
            displayValue={h.toFixed(2)}
          />
          <LabeledSlider
            label={mode === 'shells' ? 'Highlighted shell' : 'Highlighted washer'}
            value={index + 1}
            min={1}
            max={n}
            onValueChange={(v) => setPick((v - 0.5) / n)}
            displayValue={`${index + 1} of ${n}`}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            disabled={mode !== 'shells'}
            onClick={() => setUnrolling(unroll > 0.5 ? -1 : 1)}
          >
            {unroll > 0.5 ? 'Roll it back up' : 'Unroll the shell'}
          </ActionButton>
          <ActionButton onClick={() => setN((v) => Math.min(40, v * 2))} disabled={n >= 40}>
            Double N
          </ActionButton>
        </div>
        <DemoNote>
          A quarter of the solid is cut away so you can see inside; drag to orbit. Drag across the flat plot to choose a
          {mode === 'shells' ? ' shell' : ' washer'}. Each shell takes its height at the middle of its strip, so its volume
          π(r₂² − r₁²)(f − g) is exactly 2π·r·Δr·(f − g) with r the middle radius. Shells and washers are drawn a
          little thinner than they are so the gaps show.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
