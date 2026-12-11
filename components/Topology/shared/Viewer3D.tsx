'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createRenderer, removeFallback } from '@/components/shared/webglRenderer';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { INK_HEX } from './palette';

/**
 * A 3D view for the Topology module. The renderer, scene, camera, lights and controls are built
 * once on mount. The content comes from `build`, called again only when `contentKey` changes; the
 * old content is disposed. Slider-driven changes that keep the same mesh (a deformation being
 * scrubbed, say) belong in `onFrame`, which reads refs and edits the content in place. Rendering
 * waits until the canvas is near the screen and pauses while it is off screen, so a page with
 * several viewers does not compile all their shaders on load.
 */

export interface Viewer3DProps {
  /** Builds the scene content, centred on the origin and roughly unit-sized. */
  build: () => THREE.Object3D;
  /** Change this to rebuild the content. */
  contentKey: string;
  /** Called on every rendered frame with the content root. Read slider values from refs here. */
  onFrame?: (root: THREE.Object3D, seconds: number) => void;
  height?: number;
  autoRotate?: boolean;
  /** Initial camera distance from the origin. */
  distance?: number;
  ariaLabel: string;
}

export function Viewer3D({ build, contentKey, onFrame, height = 360, autoRotate = false, distance = 3.2, ariaLabel }: Viewer3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<{ scene: THREE.Scene; content: THREE.Object3D | null } | null>(null);
  const autoRef = useRef(autoRotate);
  autoRef.current = autoRotate;
  const frameRef = useRef(onFrame);
  frameRef.current = onFrame;
  const buildRef = useRef(build);
  buildRef.current = build;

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
    scene.background = new THREE.Color(INK_HEX.background);
    const camera = new THREE.PerspectiveCamera(40, mount.clientWidth / height, 0.05, 100);
    const d = distance / Math.sqrt(3);
    camera.position.set(d * 1.2, d * 0.9, d * 1.2);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = distance * 0.35;
    controls.maxDistance = distance * 2.5;
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.0);
    key.position.set(3, 4, 2);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xc4b5fd, 0.45);
    fill.position.set(-3, -2, -2);
    scene.add(fill);
    const state = { scene, content: null as THREE.Object3D | null };
    stateRef.current = state;

    const hasObserver = typeof IntersectionObserver !== 'undefined';
    let visible = !hasObserver;
    const io = hasObserver ? new IntersectionObserver((entries) => entries.forEach((e) => (visible = e.isIntersecting)), { rootMargin: '200px 0px' }) : null;
    io?.observe(mount);
    const clock = new THREE.Clock();
    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (!visible) return;
      if (!state.content) {
        state.content = buildRef.current();
        scene.add(state.content);
      }
      frameRef.current?.(state.content, clock.getElapsedTime());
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
      cancelAnimationFrame(frame);
      ro.disconnect();
      io?.disconnect();
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      renderer.domElement.remove();
      stateRef.current = null;
    };
    // Built once; content arrives through `build` and the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const state = stateRef.current;
    if (!state || !state.content) return;
    // Drop the old content; the render loop builds the new one the next time it is visible.
    state.scene.remove(state.content);
    disposeObject3D(state.content);
    state.content = null;
  }, [contentKey]);

  return <div ref={mountRef} className="w-full overflow-hidden rounded" style={{ minHeight: height }} />;
}
