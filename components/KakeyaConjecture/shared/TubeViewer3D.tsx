'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createRenderer, removeFallback } from '@/components/shared/webglRenderer';
import { disposeObject3D } from '@/components/shared/disposeThree';
import type { Tube3 } from '@/lib/kakeya/tubes3d';

/**
 * Tubes in ℝ³, drawn as translucent cylinders that the reader can orbit. The renderer, scene, camera
 * and controls are built once on mount; a new tube list (by identity) replaces only the tube group,
 * whose geometry is disposed. Rendering waits until the canvas is near the screen (so a page with
 * several viewers does not compile all their shaders on load) and pauses while it is off screen.
 */

export interface TubeViewerProps {
  tubes: readonly Tube3[];
  /** Tube radius in world units (the tubes are unit segments). */
  radius: number;
  /** One colour per tube (hex numbers), or a single colour for all. */
  colours?: readonly number[] | number;
  /** Opacity of the tubes; overlaps look brighter. */
  opacity?: number;
  height?: number;
  autoRotate?: boolean;
  ariaLabel: string;
}

const BACKGROUND = 0x0a0a1a;

export function TubeViewer3D({ tubes, radius, colours = 0xfbbf24, opacity = 0.35, height = 360, autoRotate = false, ariaLabel }: TubeViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    group: THREE.Group | null;
    visible: boolean;
    frame: number;
  } | null>(null);
  const autoRef = useRef(autoRotate);
  autoRef.current = autoRotate;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const renderer = createRenderer(mount, height);
    if (!renderer) return () => removeFallback(mount);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', ariaLabel);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BACKGROUND);
    const camera = new THREE.PerspectiveCamera(40, mount.clientWidth / height, 0.05, 50);
    camera.position.set(1.9, 1.4, 1.9);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 1;
    controls.maxDistance = 6;
    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const light = new THREE.DirectionalLight(0xffffff, 0.9);
    light.position.set(2, 3, 2);
    scene.add(light);
    // A faint unit box for scale.
    const box = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
      new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.4 })
    );
    scene.add(box);
    const hasObserver = typeof IntersectionObserver !== 'undefined';
    const state = { renderer, scene, camera, controls, group: null as THREE.Group | null, visible: !hasObserver, frame: 0 };
    stateRef.current = state;

    const io = hasObserver
      ? new IntersectionObserver((entries) => entries.forEach((e) => (state.visible = e.isIntersecting)), { rootMargin: '200px 0px' })
      : null;
    io?.observe(mount);
    const tick = () => {
      state.frame = requestAnimationFrame(tick);
      if (!state.visible) return;
      controls.autoRotate = autoRef.current;
      controls.autoRotateSpeed = 1.2;
      controls.update();
      renderer.render(scene, camera);
    };
    tick();
    const onResize = () => {
      const w = mount.clientWidth;
      if (!w) return;
      renderer.setSize(w, height);
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);
    return () => {
      cancelAnimationFrame(state.frame);
      ro.disconnect();
      io?.disconnect();
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      renderer.domElement.remove();
      stateRef.current = null;
    };
    // Built once; tubes arrive through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const state = stateRef.current;
    if (!state) return;
    if (state.group) {
      state.scene.remove(state.group);
      disposeObject3D(state.group);
    }
    const group = new THREE.Group();
    const geometry = new THREE.CylinderGeometry(1, 1, 1, 10, 1, false);
    const up = new THREE.Vector3(0, 1, 0);
    const byColour = new Map<number, Tube3[]>();
    tubes.forEach((t, i) => {
      const c = typeof colours === 'number' ? colours : (colours[i] ?? 0xfbbf24);
      const list = byColour.get(c) ?? [];
      list.push(t);
      byColour.set(c, list);
    });
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    const d = new THREE.Vector3();
    byColour.forEach((list, colour) => {
      const material = new THREE.MeshLambertMaterial({ color: colour, transparent: true, opacity, depthWrite: false });
      const mesh = new THREE.InstancedMesh(geometry.clone(), material, list.length);
      list.forEach((t, i) => {
        d.set(t.b[0] - t.a[0], t.b[1] - t.a[1], t.b[2] - t.a[2]);
        const len = d.length() || 1;
        q.setFromUnitVectors(up, d.clone().normalize());
        p.set((t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2, (t.a[2] + t.b[2]) / 2);
        s.set(radius, len, radius);
        m.compose(p, q, s);
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
      group.add(mesh);
    });
    geometry.dispose();
    state.scene.add(group);
    state.group = group;
  }, [tubes, radius, colours, opacity]);

  return <div ref={mountRef} className="w-full overflow-hidden rounded" style={{ minHeight: height }} />;
}
