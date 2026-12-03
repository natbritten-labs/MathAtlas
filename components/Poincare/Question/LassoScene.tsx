'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { clearGroup, useThreeScene } from '@/components/Calculus/shared/three';
import { embed, projectToSurface, type SurfaceLoop, type SurfaceSpec } from '@/lib/poincare/loops';
import { INK } from '../shared/canvas';

/**
 * The 3D view for "Lasso it": a sphere or a torus to turn with the mouse or a finger, the loop as a
 * tube, and drawing on the surface by raycasting. Everything the demo changes is pushed in through refs
 * and a version number; the scene rebuilds the loop only when the version moves on.
 */

export type LoopTone = 'loop' | 'good' | 'bad';

interface LassoSceneProps {
  surface: SurfaceSpec;
  /** The loop to draw (null for none). */
  loop: SurfaceLoop | null;
  /** Bumped whenever `loop` changes. */
  version: number;
  tone: LoopTone;
  /** Draw a single dot instead of the loop (it has shrunk to a point). */
  shrunk: boolean;
  /** Corner points tapped so far, as surface parameters. */
  corners: number[][];
  drawing: boolean;
  /** A finished freehand stroke, as surface parameters in order. */
  onStroke: (points: number[][]) => void;
  /** A tap on the surface while drawing. */
  onTap: (point: number[]) => void;
  height: number;
}

const TONE: Record<LoopTone, string> = { loop: INK.loop, good: INK.good, bad: INK.bad };

/** A closed tube through points in space. */
function closedTube(points: number[][], colour: string, radius: number): THREE.Mesh | null {
  if (points.length < 3) return null;
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    true,
    'centripetal',
  );
  return new THREE.Mesh(
    new THREE.TubeGeometry(curve, Math.max(48, points.length * 3), radius, 8, true),
    new THREE.MeshPhongMaterial({ color: colour, shininess: 60, emissive: colour, emissiveIntensity: 0.25 }),
  );
}

function ball(at: number[], colour: string, radius: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 14), new THREE.MeshPhongMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.3 }));
  mesh.position.set(at[0], at[1], at[2]);
  return mesh;
}

/** The surface as a soft translucent body with faint grid lines on it. */
function buildSurface(group: THREE.Group, surface: SurfaceSpec): THREE.Mesh {
  const geometry =
    surface.kind === 'sphere'
      ? new THREE.SphereGeometry(surface.radius, 64, 40)
      : new THREE.TorusGeometry(surface.R, surface.r, 48, 96);
  const body = new THREE.Mesh(
    geometry,
    new THREE.MeshPhongMaterial({ color: INK.surface, transparent: true, opacity: 0.42, shininess: 30, side: THREE.DoubleSide, depthWrite: false }),
  );
  if (surface.kind === 'sphere') body.rotation.x = Math.PI / 2; // poles on the z-axis
  group.add(body);
  // Grid lines, slightly outside the surface so they are not hidden by it.
  const lines: THREE.Vector3[] = [];
  const push = (f: (t: number) => number[], n = 96) => {
    for (let i = 0; i < n; i++) {
      const a = f(i / n);
      const b = f((i + 1) / n);
      lines.push(new THREE.Vector3(a[0], a[1], a[2]), new THREE.Vector3(b[0], b[1], b[2]));
    }
  };
  const TAU = 2 * Math.PI;
  if (surface.kind === 'sphere') {
    const s = surface.radius * 1.002;
    for (let k = 1; k < 6; k++) {
      const th = (k * Math.PI) / 6;
      push((t) => [s * Math.sin(th) * Math.cos(TAU * t), s * Math.sin(th) * Math.sin(TAU * t), s * Math.cos(th)]);
    }
    for (let k = 0; k < 6; k++) {
      const ph = (k * Math.PI) / 6;
      push((t) => [s * Math.sin(TAU * t) * Math.cos(ph), s * Math.sin(TAU * t) * Math.sin(ph), s * Math.cos(TAU * t)]);
    }
  } else {
    const fat: SurfaceSpec = { kind: 'torus', R: surface.R, r: surface.r * 1.01 };
    for (let k = 0; k < 16; k++) push((t) => embed(fat, [(k * TAU) / 16, TAU * t]), 48);
    for (let k = 0; k < 8; k++) push((t) => embed(fat, [TAU * t, (k * TAU) / 8]));
  }
  group.add(
    new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(lines),
      new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.22 }),
    ),
  );
  return body;
}

export function LassoScene(props: LassoSceneProps) {
  const propsRef = useRef(props);
  propsRef.current = props;
  const surfaceDirty = useRef(true);
  const loopDirty = useRef(true);

  useEffect(() => {
    surfaceDirty.current = true;
  }, [props.surface]);
  useEffect(() => {
    loopDirty.current = true;
  }, [props.version, props.tone, props.shrunk, props.corners, props.surface]);

  const ref = useThreeScene({ height: props.height, cameraPosition: [3.6, -4.6, 3.4], minDistance: 3, maxDistance: 14 }, ({ scene, camera, renderer, controls }) => {
    const surfaceGroup = new THREE.Group();
    const loopGroup = new THREE.Group();
    const strokeGroup = new THREE.Group();
    scene.add(surfaceGroup, loopGroup, strokeGroup);
    let body: THREE.Mesh | null = null;

    // Drawing: raycast pointer positions onto the surface body.
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let stroke: number[][] = [];
    let strokeXYZ: THREE.Vector3[] = [];
    let pointerId: number | null = null;
    let moved = false;

    const hit = (event: PointerEvent): { param: number[]; xyz: THREE.Vector3 } | null => {
      if (!body) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const found = raycaster.intersectObject(body, false)[0];
      if (!found) return null;
      const { surface } = propsRef.current;
      const p = found.point;
      const scaled = surface.kind === 'sphere' ? [p.x / surface.radius, p.y / surface.radius, p.z / surface.radius] : [p.x, p.y, p.z];
      const param = projectToSurface(surface, scaled, stroke[stroke.length - 1]);
      return param ? { param, xyz: p.clone() } : null;
    };

    const redrawStroke = () => {
      clearGroup(strokeGroup);
      if (strokeXYZ.length >= 2) {
        strokeGroup.add(
          new THREE.Line(new THREE.BufferGeometry().setFromPoints(strokeXYZ), new THREE.LineBasicMaterial({ color: INK.loop })),
        );
      }
    };

    const onDown = (event: PointerEvent) => {
      if (!propsRef.current.drawing || pointerId !== null) return;
      const h = hit(event);
      if (!h) return;
      pointerId = event.pointerId;
      moved = false;
      stroke = [h.param];
      strokeXYZ = [h.xyz];
      renderer.domElement.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      const h = hit(event);
      if (!h) return;
      const last = strokeXYZ[strokeXYZ.length - 1];
      if (last.distanceTo(h.xyz) < 0.05) return;
      moved = true;
      stroke.push(h.param);
      strokeXYZ.push(h.xyz);
      redrawStroke();
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      pointerId = null;
      const finished = stroke;
      stroke = [];
      strokeXYZ = [];
      clearGroup(strokeGroup);
      if (moved && finished.length >= 4) propsRef.current.onStroke(finished);
      else if (finished.length >= 1) propsRef.current.onTap(finished[0]);
    };
    const onCancel = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      pointerId = null;
      stroke = [];
      strokeXYZ = [];
      clearGroup(strokeGroup);
    };
    const el = renderer.domElement;
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onCancel);

    return () => {
      const p = propsRef.current;
      controls.enabled = !p.drawing;
      el.style.cursor = p.drawing ? 'crosshair' : '';
      if (surfaceDirty.current) {
        surfaceDirty.current = false;
        clearGroup(surfaceGroup);
        body = buildSurface(surfaceGroup, p.surface);
      }
      if (loopDirty.current) {
        loopDirty.current = false;
        clearGroup(loopGroup);
        const s = p.surface;
        const thickness = 0.04;
        if (p.loop && p.loop.surface.kind === s.kind) {
          const xyz = p.loop.points.map((q) => embed(s, q));
          if (p.shrunk) {
            const c = xyz.reduce((acc, q) => acc.map((v, i) => v + q[i] / xyz.length), [0, 0, 0]);
            const back = projectToSurface(s, s.kind === 'sphere' ? c.map((v) => v / s.radius) : c, p.loop.points[0]);
            loopGroup.add(ball(back ? embed(s, back) : xyz[0], TONE.good, 0.08));
          } else {
            const tube = closedTube(xyz, TONE[p.tone], thickness);
            if (tube) loopGroup.add(tube);
          }
        }
        for (const c of p.corners) loopGroup.add(ball(embed(s, c), INK.handle, 0.06));
        if (p.corners.length >= 2) {
          loopGroup.add(
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints(p.corners.map((c) => new THREE.Vector3(...(embed(s, c) as [number, number, number])))),
              new THREE.LineBasicMaterial({ color: INK.handle, transparent: true, opacity: 0.7 }),
            ),
          );
        }
      }
    };
  });

  return <div ref={ref} className="w-full" style={{ height: props.height }} />;
}
