'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { createRenderer, removeFallback } from '@/components/shared/webglRenderer';
import { INK } from './palette';

/**
 * A 3D view with the third axis up. The renderer is built once; `build` makes the content, again
 * only when `contentKey` changes; `onFrame` moves things in place. One finger scrolls the page: the
 * scene turns with the mouse, with two fingers, or with the buttons.
 */
export function Scene3D({
  build,
  contentKey,
  onFrame,
  height = 380,
  distance = 7,
  label,
}: {
  build: () => THREE.Object3D;
  contentKey: string;
  onFrame?: (root: THREE.Object3D) => void;
  height?: number;
  distance?: number;
  label: string;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const latest = useRef({ build, onFrame });
  latest.current = { build, onFrame };
  const scene = useRef<{ scene: THREE.Scene; content: THREE.Object3D | null; turn: (across: number, up: number) => void } | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const renderer = createRenderer(mount, height);
    if (!renderer) return () => removeFallback(mount);
    const dom = renderer.domElement;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, height);
    dom.style.display = 'block';
    dom.setAttribute('role', 'img');
    dom.setAttribute('aria-label', label);
    const world = new THREE.Scene();
    world.background = new THREE.Color(INK.background);
    const camera = new THREE.PerspectiveCamera(38, mount.clientWidth / height, 0.05, 200);
    camera.up.set(0, 0, 1);
    camera.position.set(0.55 * distance, -0.7 * distance, 0.46 * distance);
    // a narrow screen needs more distance to fit the same width
    const fit = () => (camera.zoom = Math.min(1, mount.clientWidth / height / 1.05));
    fit();
    camera.updateProjectionMatrix();
    const controls = new OrbitControls(camera, dom);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
    dom.style.touchAction = 'pan-y';
    world.add(new THREE.AmbientLight(0xffffff, 1.4));
    const key = new THREE.DirectionalLight(0xffffff, 1.8);
    key.position.set(4, -3, 8);
    world.add(key);
    const state = {
      scene: world,
      content: null as THREE.Object3D | null,
      turn: (across: number, up: number) => {
        const s = new THREE.Spherical().setFromVector3(new THREE.Vector3(camera.position.x, camera.position.z, -camera.position.y));
        s.theta += across;
        s.phi = Math.max(0.05, Math.min(Math.PI - 0.05, s.phi + up));
        const p = new THREE.Vector3().setFromSpherical(s);
        camera.position.set(p.x, -p.z, p.y);
      },
    };
    scene.current = state;
    const hasObserver = typeof IntersectionObserver !== 'undefined';
    let visible = !hasObserver;
    const io = hasObserver ? new IntersectionObserver((es) => es.forEach((e) => (visible = e.isIntersecting)), { rootMargin: '150px 0px' }) : null;
    io?.observe(mount);
    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (!visible) return;
      if (!state.content) {
        state.content = latest.current.build();
        world.add(state.content);
      }
      latest.current.onFrame?.(state.content);
      controls.update();
      renderer.render(world, camera);
    };
    tick();
    const ro = new ResizeObserver(() => {
      if (!mount.clientWidth) return;
      renderer.setSize(mount.clientWidth, height);
      camera.aspect = mount.clientWidth / height;
      fit();
      camera.updateProjectionMatrix();
    });
    ro.observe(mount);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io?.disconnect();
      controls.dispose();
      disposeObject3D(world);
      renderer.dispose();
      dom.remove();
      scene.current = null;
    };
    // built once; content arrives through `build` and the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const s = scene.current;
    if (!s?.content) return;
    s.scene.remove(s.content);
    disposeObject3D(s.content);
    s.content = null;
  }, [contentKey]);

  const button = 'flex h-10 w-10 items-center justify-center rounded-md border border-white/20 bg-[#0a0a1a]/75 text-white hover:bg-[#0a0a1a] focus-visible:outline-2 focus-visible:outline-white';
  return (
    <div className="relative overflow-hidden rounded-lg" style={{ background: INK.background }}>
      <div ref={mountRef} className="w-full" style={{ minHeight: height }} />
      <div className="absolute bottom-2 right-2 flex gap-1.5">
        <button type="button" className={button} aria-label="Turn the scene left" onClick={() => scene.current?.turn(-0.35, 0)}>←</button>
        <button type="button" className={button} aria-label="Turn the scene right" onClick={() => scene.current?.turn(0.35, 0)}>→</button>
        <button type="button" className={button} aria-label="Look from higher up" onClick={() => scene.current?.turn(0, -0.25)}>↑</button>
        <button type="button" className={button} aria-label="Look from lower down" onClick={() => scene.current?.turn(0, 0.25)}>↓</button>
      </div>
    </div>
  );
}
