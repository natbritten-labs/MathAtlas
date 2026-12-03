'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

export interface ThreeStage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  /** Present when `labels` is set: renders CSS2DObjects over the canvas. */
  labelRenderer: CSS2DRenderer | null;
  /** Called every frame before rendering, with seconds since the last frame. */
  onFrame: Set<(dt: number) => void>;
}

/**
 * A dark Three.js stage in a container: renderer, camera, OrbitControls,
 * resize handling, a pause when scrolled offscreen, and full disposal on
 * unmount. Scene contents are owned (and disposed) by the caller.
 */
export function useThreeStage(
  containerRef: RefObject<HTMLDivElement | null>,
  { cameraDistance = 9, autoRotate = true, labels = false } = {},
): ThreeStage | null {
  const [stage, setStage] = useState<ThreeStage | null>(null);
  const optionsRef = useRef({ cameraDistance, autoRotate, labels });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const { cameraDistance: dist, autoRotate: spin, labels: wantLabels } = optionsRef.current;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 420;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    camera.position.set(0, dist * 0.25, dist);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    let labelRenderer: CSS2DRenderer | null = null;
    if (wantLabels) {
      labelRenderer = new CSS2DRenderer();
      labelRenderer.setSize(width, height);
      const el = labelRenderer.domElement;
      el.style.position = 'absolute';
      el.style.inset = '0';
      el.style.pointerEvents = 'none';
      container.appendChild(el);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = spin;
    controls.autoRotateSpeed = 0.6;
    controls.enablePan = false;
    controls.minDistance = dist * 0.35;
    controls.maxDistance = dist * 4;
    const stopSpin = () => (controls.autoRotate = false);
    controls.addEventListener('start', stopSpin);

    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(5, 8, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x8899ff, 0.4);
    rim.position.set(-6, -3, -5);
    scene.add(rim);

    const onFrame = new Set<(dt: number) => void>();
    let visible = true;
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    io.observe(container);

    // Narrow (portrait) stages need the camera further back to fit the same scene.
    const fitDistance = (aspect: number) => dist * Math.max(1, 1.3 / aspect);
    camera.position.setLength(fitDistance(width / height));
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      if (Math.abs(fitDistance(w / h) - fitDistance(camera.aspect)) > 1e-3) {
        camera.position.setLength(fitDistance(w / h));
      }
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      labelRenderer?.setSize(w, h);
    });
    ro.observe(container);

    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!visible) return;
      onFrame.forEach((f) => f(dt));
      controls.update();
      renderer.render(scene, camera);
      labelRenderer?.render(scene, camera);
    };
    frame = requestAnimationFrame(loop);

    const value: ThreeStage = { scene, camera, renderer, controls, labelRenderer, onFrame };
    setStage(value);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      controls.removeEventListener('start', stopSpin);
      controls.dispose();
      onFrame.clear();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose?.();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose?.();
      });
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
      if (labelRenderer?.domElement.parentNode === container) container.removeChild(labelRenderer.domElement);
      setStage(null);
    };
  }, [containerRef]);

  return stage;
}
