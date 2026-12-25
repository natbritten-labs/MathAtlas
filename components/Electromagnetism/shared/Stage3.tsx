'use client';

import React, { useEffect, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { createRenderer, removeFallback } from '@/components/shared/webglRenderer';
import { Turntable, type View } from '@/components/QuantumMechanics/shared/Turntable';
import type { V3 } from '@/lib/electromagnetism/vec';
import { INK, useLatest, useSimLoop } from './kit';

export interface Scene3 {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Where a point of the scene falls on the box, in CSS pixels. */
  project(p: V3): [number, number];
  /** The point under a pixel on the plane through `through` facing `normal` (the camera when left out). */
  pick(x: number, y: number, through: V3, normal?: V3): V3 | null;
  size: [number, number];
}

/**
 * A lit three-dimensional scene, z up, that turns as it is dragged. `make` runs once and returns what
 * to do on every frame; it should read changing values through refs. The picture is redrawn while
 * `running`, and whenever `redraw` or the view changes.
 */
export function Stage3({ make, running, redraw = '', view: first, distance, target = [0, 0, 0], label, className = 'h-[380px] sm:h-[460px]', stage, onView, children }: {
  make: (s: Scene3) => (dt: number) => void;
  running: boolean;
  redraw?: string | number;
  view: View;
  distance: number;
  target?: V3;
  label: string;
  className?: string;
  /** Filled with the scene, for grips laid over it. */
  stage?: RefObject<Scene3 | null>;
  /** Called after the view or the size changes, so that overlaid grips can move. */
  onView?: () => void;
  children?: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(first);
  const live = useLatest({ make, view, distance, target, onView });
  const inner = useRef<{ s: Scene3; frame: (dt: number) => void; draw: () => void } | null>(null);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    const renderer = createRenderer(el, 380, { antialias: true, powerPreference: 'low-power' });
    if (!renderer) return () => removeFallback(el);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(INK.background);
    scene.add(new THREE.HemisphereLight(0xdbe4ff, 0x241a3a, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    sun.position.set(3, -4, 6);
    scene.add(sun);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 400);
    camera.up.set(0, 0, 1);
    const place = () => {
      const { view: v, distance: d, target: t } = live.current;
      // A narrow box needs the camera further back to keep the sides in view.
      const far = d * Math.max(1, 1.15 / Math.max(0.3, camera.aspect));
      const c = Math.cos(Math.min(1.5, Math.max(-1.5, v.tilt)));
      camera.position.set(t[0] + far * c * Math.sin(v.turn), t[1] - far * c * Math.cos(v.turn), t[2] + far * Math.sin(Math.min(1.5, Math.max(-1.5, v.tilt))));
      camera.lookAt(t[0], t[1], t[2]);
      camera.updateMatrixWorld();
    };
    const s: Scene3 = {
      scene,
      camera,
      size: [1, 1],
      project(p) {
        const v = new THREE.Vector3(...p).project(camera);
        return [((v.x + 1) / 2) * s.size[0], ((1 - v.y) / 2) * s.size[1]];
      },
      pick(x, y, through, normal) {
        const ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2((2 * x) / s.size[0] - 1, 1 - (2 * y) / s.size[1]), camera);
        const n = normal ? new THREE.Vector3(...normal) : camera.getWorldDirection(new THREE.Vector3());
        const hit = ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, new THREE.Vector3(...through)), new THREE.Vector3());
        return hit ? [hit.x, hit.y, hit.z] : null;
      },
    };
    const resize = () => {
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      s.size = [w, h];
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      place();
    };
    resize();
    const frame = live.current.make(s);
    const draw = () => {
      place();
      renderer.render(scene, camera);
    };
    frame(0);
    draw();
    inner.current = { s, frame, draw };
    if (stage) stage.current = s;
    live.current.onView?.();
    const ro = new ResizeObserver(() => {
      resize();
      draw();
      live.current.onView?.();
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      inner.current = null;
      if (stage) stage.current = null;
      disposeObject3D(scene);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [live, stage]);

  useEffect(() => {
    inner.current?.frame(0);
    inner.current?.draw();
    live.current.onView?.();
  }, [view, redraw, live]);

  useSimLoop(
    (dt) => {
      inner.current?.frame(dt);
      inner.current?.draw();
    },
    running,
    box,
  );

  return (
    <div ref={box} className={`relative w-full overflow-hidden ${className}`} style={{ background: INK.background }}>
      <Turntable view={view} onChange={setView} label={label} className="absolute inset-0">
        <div ref={mount} className="h-full w-full" />
      </Turntable>
      {children}
    </div>
  );
}

/** A line of any length whose points can be replaced, a thread two pixels wide or as asked. */
export function makeThread(max: number, colour: string, opacity = 1, width = 2): { line: LineSegments2; set: (pts: readonly V3[]) => void } {
  // Each piece is stored with both of its ends.
  const ends = new THREE.InstancedInterleavedBuffer(new Float32Array(6 * Math.max(1, max - 1)), 6, 1);
  ends.setUsage(THREE.DynamicDrawUsage);
  const g = new LineSegmentsGeometry();
  g.setAttribute('instanceStart', new THREE.InterleavedBufferAttribute(ends, 3, 0));
  g.setAttribute('instanceEnd', new THREE.InterleavedBufferAttribute(ends, 3, 3));
  g.instanceCount = 0;
  const line = new LineSegments2(g, new LineMaterial({ color: colour, linewidth: width, transparent: opacity < 1, opacity }));
  line.frustumCulled = false;
  line.visible = false;
  return {
    line,
    set(pts) {
      const n = Math.min(max, pts.length) - 1;
      const a = ends.array as Float32Array;
      for (let i = 0; i < n; i++) {
        a.set(pts[i], 6 * i);
        a.set(pts[i + 1], 6 * i + 3);
      }
      ends.needsUpdate = true;
      g.instanceCount = Math.max(0, n);
      line.visible = n > 0;
    },
  };
}

/** An arrow that can be pointed anywhere, thick enough to see: shaft, head, one colour. */
export function makeArrow3(colour: string, radius: number): { group: THREE.Group; set: (from: V3, vector: V3) => void } {
  const group = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.35, roughness: 0.5 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 12), m);
  const head = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.6, radius * 6.5, 16), m);
  group.add(shaft, head);
  const up = new THREE.Vector3(0, 1, 0);
  return {
    group,
    set(from, v) {
      const l = Math.hypot(...v);
      group.visible = l > radius * 2;
      if (!group.visible) return;
      const h = Math.min(radius * 6.5, l * 0.6);
      head.scale.setScalar(h / (radius * 6.5));
      shaft.scale.set(1, l - h, 1);
      shaft.position.set(0, (l - h) / 2, 0);
      head.position.set(0, l - h / 2, 0);
      group.position.set(...from);
      group.quaternion.setFromUnitVectors(up, new THREE.Vector3(v[0] / l, v[1] / l, v[2] / l));
    },
  };
}
