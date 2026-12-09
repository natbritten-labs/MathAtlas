'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createRenderer, removeFallback } from '@/components/shared/webglRenderer';
import { disposeObject3D } from '@/components/shared/disposeThree';
import type { SeifertSurface, Vec3 } from '@/lib/knots/seifert';
import { observeVisibility, writeTube } from '../shared/tube';
import { COLOURS, STRAND_HEX } from '../shared/palette';

/**
 * A Seifert surface in 3D: the stacked discs and twisted bands from lib/knots/seifert, with the knot
 * as a tube along its boundary. Each side of the surface can have its own colour, which shows that
 * the surface has two sides. The scene is built once; new surfaces and settings arrive through refs.
 */

export interface SurfaceViewerProps {
  surface: SeifertSurface | null;
  /** Colour the discs like their Seifert circles, or colour the two sides of the surface. */
  colourBy: 'circles' | 'sides';
  showKnot?: boolean;
  showSurface?: boolean;
  /** Extra closed curves drawn on the surface (loops of the homology basis), with their colours. */
  loops?: { curve: Vec3[]; colour: string }[];
  autoRotate?: boolean;
  height?: number;
  ariaLabel: string;
}

export const SIDE_COLOURS = { positive: '#38bdf8', negative: '#f472b6' } as const;
const BAND = '#cbd5e1';
const SCALE = 2.3;

/** Drawing coordinates (x, y in the plane, z up) to the scene's (x right, y up, z towards the viewer). */
const toScene = (p: Vec3, zMid: number): [number, number, number] => [p[0] * SCALE, (p[2] - zMid) * SCALE, -p[1] * SCALE];

function darker(hex: string, f = 0.55): THREE.Color {
  return new THREE.Color(hex).multiplyScalar(f);
}

function surfaceMaterial(colour: THREE.Color, side: THREE.Side) {
  return new THREE.MeshPhysicalMaterial({ color: colour, side, roughness: 0.45, metalness: 0.05, clearcoat: 0.3, transparent: true, opacity: 0.82, depthWrite: true });
}

function buildContent(props: SurfaceViewerProps): THREE.Group {
  const group = new THREE.Group();
  const surf = props.surface;
  if (!surf) return group;
  let zMax = 0;
  for (const d of surf.discs) zMax = Math.max(zMax, d.z);
  const zMid = zMax / 2;
  if (props.showSurface !== false) {
    // Discs.
    surf.discs.forEach((disc) => {
      const contour = disc.polygon.map(([x, y]) => new THREE.Vector2(x, y));
      if (contour.length < 3) return;
      let tris: number[][];
      try {
        tris = THREE.ShapeUtils.triangulateShape(contour, []);
      } catch {
        return;
      }
      const pos: number[] = [];
      for (const t of tris) {
        const a = disc.polygon[t[0]];
        let b = disc.polygon[t[1]];
        let c = disc.polygon[t[2]];
        const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        // Front faces are the positive side: counterclockwise from above when the positive side is up.
        if (cr > 0 !== disc.up) [b, c] = [c, b];
        for (const p of [a, b, c]) pos.push(...toScene([p[0], p[1], disc.z], zMid));
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      const front = props.colourBy === 'sides' ? new THREE.Color(SIDE_COLOURS.positive) : new THREE.Color(COLOURS[disc.circle % COLOURS.length]);
      const back = props.colourBy === 'sides' ? new THREE.Color(SIDE_COLOURS.negative) : darker(COLOURS[disc.circle % COLOURS.length]);
      group.add(new THREE.Mesh(g, surfaceMaterial(front, THREE.FrontSide)));
      group.add(new THREE.Mesh(g.clone(), surfaceMaterial(back, THREE.BackSide)));
    });
    // Bands.
    surf.bands.forEach((band) => {
      const G = band.grid;
      const rows = G.length, cols = G[0].length;
      const pos: number[] = [];
      for (const row of G) for (const p of row) pos.push(...toScene(p, zMid));
      const idx: number[] = [];
      for (let i = 0; i + 1 < rows; i++) {
        for (let j = 0; j + 1 < cols; j++) {
          const a = i * cols + j, b = (i + 1) * cols + j, c = (i + 1) * cols + j + 1, d = i * cols + j + 1;
          // ∂u × ∂t faces the viewer for the order a, b, c (u first, then t) — swap if that side is negative.
          if (band.positive) idx.push(a, b, c, a, c, d);
          else idx.push(a, c, b, a, d, c);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const front = props.colourBy === 'sides' ? new THREE.Color(SIDE_COLOURS.positive) : new THREE.Color(BAND);
      const back = props.colourBy === 'sides' ? new THREE.Color(SIDE_COLOURS.negative) : darker(BAND);
      group.add(new THREE.Mesh(g, surfaceMaterial(front, THREE.FrontSide)));
      group.add(new THREE.Mesh(g.clone(), surfaceMaterial(back, THREE.BackSide)));
    });
  }
  const tube = (curve: Vec3[], colour: THREE.ColorRepresentation, radius: number) => {
    if (curve.length < 3) return;
    const flat = new Float32Array(curve.length * 3);
    curve.forEach((p, i) => flat.set(toScene(p, zMid), 3 * i));
    const g = writeTube(null, flat, curve.length, true, radius, 10);
    const m = new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.3, metalness: 0.1, clearcoat: 0.8 });
    group.add(new THREE.Mesh(g, m));
  };
  if (props.showKnot !== false) tube(surf.boundary, STRAND_HEX[0], 0.035);
  for (const l of props.loops ?? []) tube(l.curve, l.colour, 0.028);
  return group;
}

export function SurfaceViewer3D(props: SurfaceViewerProps) {
  const { height = 380, ariaLabel } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const api = useRef<{ rebuild: () => void } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const width = container.clientWidth || 360;
    const renderer = createRenderer(container, height, { antialias: true });
    if (!renderer) return () => removeFallback(container);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', ariaLabel);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 200);
    camera.position.set(0, 3.6, 8.2);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 3.5;
    controls.maxDistance = 18;
    controls.autoRotateSpeed = 0.8;

    scene.add(new THREE.HemisphereLight(0xdff4ff, 0x1a1033, 1.0));
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(4, 8, 6);
    scene.add(key);
    const under = new THREE.DirectionalLight(0xc4b5fd, 0.8);
    under.position.set(-5, -6, -4);
    scene.add(under);

    let content: THREE.Group | null = null;
    const rebuild = () => {
      if (content) {
        scene.remove(content);
        disposeObject3D(content);
      }
      content = buildContent(propsRef.current);
      scene.add(content);
      const box = new THREE.Box3().setFromObject(content);
      const r = box.isEmpty() ? 1 : box.getBoundingSphere(new THREE.Sphere()).radius;
      // Keep the whole surface in view on narrow screens too.
      const fit = Math.max(1, 1 / Math.max(camera.aspect, 0.55));
      const dist = Math.max(3.8, (r / Math.sin((camera.fov * Math.PI) / 360)) * 0.8 * Math.min(fit, 1.6));
      camera.position.setLength(dist);
      controls.update();
    };
    api.current = { rebuild };
    rebuild();

    let visible = true;
    const stop = observeVisibility(container, (v) => (visible = v));
    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      if (!visible) return;
      controls.autoRotate = !!propsRef.current.autoRotate;
      controls.update();
      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(animate);

    const onResize = () => {
      const w = container.clientWidth || width;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(frame);
      stop();
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
      api.current = null;
    };
    // Built once; content is rebuilt by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { surface, colourBy, showKnot, showSurface, loops } = props;
  useEffect(() => {
    api.current?.rebuild();
  }, [surface, colourBy, showKnot, showSurface, loops]);

  return <div ref={containerRef} className="w-full overflow-hidden" style={{ height, cursor: 'grab' }} />;
}
