'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createRenderer, removeFallback } from '@/components/shared/webglRenderer';

export interface ThreeContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
}

interface Options {
  height: number;
  cameraPosition: [number, number, number];
  target?: [number, number, number];
  minDistance?: number;
  maxDistance?: number;
  autoRotate?: boolean;
}

/**
 * The module's Three.js boilerplate: dark scene, perspective camera, damped
 * orbit controls, ambient + key + accent lights, resize handling, and full
 * disposal on unmount. `setup` builds the scene once and may return a
 * per-frame callback. Without WebGL, `setup` is never called and the
 * container shows a short message instead.
 */
export function useThreeScene(
  options: Options,
  setup: (ctx: ThreeContext) => ((time: number) => void) | void
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const setupRef = useRef(setup);
  setupRef.current = setup;
  const { height, cameraPosition, target, minDistance, maxDistance, autoRotate } = options;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const width = container.clientWidth;

    const renderer = createRenderer(container, height);
    if (!renderer) return () => removeFallback(container);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 200);
    camera.position.set(...cameraPosition);

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    if (target) controls.target.set(...target);
    if (minDistance) controls.minDistance = minDistance;
    if (maxDistance) controls.maxDistance = maxDistance;
    controls.autoRotate = !!autoRotate;
    controls.autoRotateSpeed = 0.8;

    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 0.9);
    key.position.set(4, 6, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xfb923c, 0.5);
    rim.position.set(-5, -2, -4);
    scene.add(rim);

    const onFrame = setupRef.current({ scene, camera, renderer, controls });

    let frame = 0;
    const animate = (time: number) => {
      frame = requestAnimationFrame(animate);
      onFrame?.(time);
      controls.update();
      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(animate);

    const handleResize = () => {
      const w = container.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((m) => m.dispose());
        else material?.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
    // The scene is built once; demos push state changes in through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return containerRef;
}
