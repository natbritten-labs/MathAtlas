'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createRenderer, removeFallback } from '@/components/shared/webglRenderer';
import { disposeObject3D } from '@/components/shared/disposeThree';

interface Props {
  /** Builds what is shown, centred on the origin. Called again when `contentKey` changes. */
  build: () => THREE.Object3D;
  contentKey: string;
  /** Called on every frame that is drawn. Read values that change from refs here. */
  onFrame?: (root: THREE.Object3D, dt: number) => void;
  height: number;
  distance: number;
  spin?: boolean;
  label: string;
}
/**
 * A scene the reader can turn by dragging or with the arrow keys. Page scrolling is left alone, so
 * nearness is a matter for a slider (`distance`). Drawing stops while the scene is off screen.
 */
export function View3({ build, contentKey, onFrame, height, distance, spin = false, label }: Props) {
  const mount = useRef<HTMLDivElement>(null);
  const live = useRef({ build, onFrame, distance, spin });
  live.current = { build, onFrame, distance, spin };
  const world = useRef<{ scene: THREE.Scene; content: THREE.Object3D | null } | null>(null);
  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    const renderer = createRenderer(el, height);
    if (!renderer) return () => removeFallback(el);
    const canvas = renderer.domElement;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth, height);
    canvas.style.display = 'block';
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${label}. Turn it with the arrow keys.`);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    const camera = new THREE.PerspectiveCamera(40, el.clientWidth / height, 0.02, 200);
    camera.position.set(0.55, 0.42, 0.72).setLength(live.current.distance);
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.enableZoom = false;
    // Sideways drags turn the scene, up and down still scrolls the page on a touch screen.
    canvas.style.touchAction = 'pan-y';
    const place = new THREE.Spherical();
    const onKey = (e: KeyboardEvent) => {
      const [x, y] = [e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0];
      if (!x && !y) return;
      e.preventDefault();
      place.setFromVector3(camera.position);
      place.theta += 0.12 * x;
      place.phi = Math.min(3, Math.max(0.14, place.phi + 0.12 * y));
      camera.position.setFromSpherical(place);
    };
    canvas.addEventListener('keydown', onKey);
    const state = { scene, content: null as THREE.Object3D | null };
    world.current = state;
    const watches = typeof IntersectionObserver !== 'undefined';
    let visible = !watches;
    const io = watches ? new IntersectionObserver((entries) => entries.forEach((e) => (visible = e.isIntersecting)), { rootMargin: '120px 0px' }) : null;
    io?.observe(el);
    const clock = new THREE.Clock();
    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, clock.getDelta());
      if (!visible) return;
      if (!state.content) {
        state.content = live.current.build();
        scene.add(state.content);
      }
      live.current.onFrame?.(state.content, dt);
      camera.position.setLength(live.current.distance);
      controls.autoRotate = live.current.spin;
      controls.autoRotateSpeed = 0.8;
      controls.update();
      renderer.render(scene, camera);
    };
    tick();
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      if (!w) return;
      renderer.setSize(w, height);
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('keydown', onKey);
      ro.disconnect();
      io?.disconnect();
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      canvas.remove();
      world.current = null;
    };
  }, [height, label]);
  useEffect(() => {
    const s = world.current;
    if (!s?.content) return;
    s.scene.remove(s.content);
    disposeObject3D(s.content);
    s.content = null;
  }, [contentKey]);
  return <div ref={mount} className="w-full overflow-hidden" style={{ minHeight: height }} />;
}
