'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Dimension Counter
// ---------------------------------------------------------------------------
// Spacetime = large dimensions × a tiny compact space at every point. A 2D
// grid stands in for the large dimensions; at each grid point sits a small
// circle or torus representing the curled-up directions. Grow or shrink the
// compact space with a slider.
// ---------------------------------------------------------------------------

const GRID_N = 5; // GRID_N × GRID_N compact spaces
const SPACING = 2.2;

type CompactShape = 'circle' | 'torus';

export function DimensionCounter() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [compactSize, setCompactSize] = useState(0.32);
  const [shape, setShape] = useState<CompactShape>('circle');
  const [spinning, setSpinning] = useState(true);

  const compactSizeRef = useRef(compactSize);
  const shapeRef = useRef<CompactShape>(shape);
  const spinningRef = useRef(spinning);
  useEffect(() => { compactSizeRef.current = compactSize; }, [compactSize]);
  useEffect(() => { shapeRef.current = shape; }, [shape]);
  useEffect(() => { spinningRef.current = spinning; }, [spinning]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);

    const width = container.clientWidth || 700;
    const height = 440;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
    camera.position.set(7, 6.5, 9);
    camera.lookAt(0, 0.4, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.4, 0);
    controls.minDistance = 4;
    controls.maxDistance = 35;

    const ambient = new THREE.AmbientLight(0x404040, 0.9);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
    dirLight.position.set(8, 12, 8);
    scene.add(dirLight);
    const fill = new THREE.PointLight(0x818cf8, 0.7, 50);
    fill.position.set(-6, 4, -6);
    scene.add(fill);

    // ---- Large dimensions: a grid plane ----
    const extent = (GRID_N - 1) * SPACING + 2;
    const grid = new THREE.GridHelper(extent, GRID_N + 1, 0x4338ca, 0x1f2937);
    scene.add(grid);

    const planeGeo = new THREE.PlaneGeometry(extent, extent);
    planeGeo.rotateX(-Math.PI / 2);
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0x111827,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const plane = new THREE.Mesh(planeGeo, planeMat);
    plane.position.y = -0.01;
    scene.add(plane);

    // ---- Compact spaces: instanced circles and tori ----
    const count = GRID_N * GRID_N;
    const circleGeo = new THREE.TorusGeometry(1, 0.05, 8, 40);
    const torusGeo = new THREE.TorusGeometry(1, 0.38, 14, 36);
    const compactMat = new THREE.MeshPhongMaterial({
      color: 0x818cf8,
      emissive: 0x6366f1,
      emissiveIntensity: 0.5,
      shininess: 60,
    });
    const circles = new THREE.InstancedMesh(circleGeo, compactMat, count);
    const tori = new THREE.InstancedMesh(torusGeo, compactMat, count);
    scene.add(circles);
    scene.add(tori);

    const basePositions: THREE.Vector3[] = [];
    for (let i = 0; i < GRID_N; i++) {
      for (let j = 0; j < GRID_N; j++) {
        basePositions.push(new THREE.Vector3(
          (i - (GRID_N - 1) / 2) * SPACING,
          0.45,
          (j - (GRID_N - 1) / 2) * SPACING,
        ));
      }
    }

    const dummy = new THREE.Object3D();
    let spinAngle = 0;

    const updateInstances = () => {
      const s = Math.max(0.02, compactSizeRef.current);
      const useTorus = shapeRef.current === 'torus';
      circles.visible = !useTorus;
      tori.visible = useTorus;
      const active = useTorus ? tori : circles;
      for (let k = 0; k < count; k++) {
        dummy.position.copy(basePositions[k]);
        dummy.position.y = 0.35 + s;
        dummy.rotation.set(spinAngle * 0.7 + k * 0.3, spinAngle + k * 0.5, 0);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        active.setMatrixAt(k, dummy.matrix);
      }
      active.instanceMatrix.needsUpdate = true;
    };

    const animate = () => {
      if (spinningRef.current) {
        spinAngle += 0.008;
      }
      updateInstances();

      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      planeGeo.dispose();
      planeMat.dispose();
      circleGeo.dispose();
      torusGeo.dispose();
      compactMat.dispose();
      circles.dispose();
      tori.dispose();
      grid.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const hidden = compactSize < 0.1;

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">4 Large + 6 Curled = 10</span>
        <span
          className={`px-3 py-0.5 rounded-full text-xs font-bold ${
            hidden ? 'bg-gray-700 text-gray-200' : 'bg-indigo-600 text-indigo-100'
          }`}
        >
          {hidden ? 'compact space hidden' : 'compact space visible'}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 440 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className="text-gray-400">Large: 3 space + 1 time</span>
          <span className="text-indigo-400">Curled: 6 (drawn as {shape === 'circle' ? '1' : '2'})</span>
          <span className="text-white">Total: 10</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Compact size: {compactSize.toFixed(2)}
            </label>
            <RangeInput
              min={0.02}
              max={0.6}
              step={0.005}
              value={compactSize}
              onChange={(e) => setCompactSize(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div className="flex items-end gap-2">
            <ToggleButton
              pressed={shape === 'circle'}
              onPressedChange={() => setShape('circle')}
              size="default"
            >
              Circle (1 extra dim)
            </ToggleButton>
            <ToggleButton
              pressed={shape === 'torus'}
              onPressedChange={() => setShape('torus')}
              size="default"
            >
              Torus (2 extra dims)
            </ToggleButton>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={spinning}
              onChange={(e) => setSpinning(e.target.checked)}
              className="rounded accent-primary"
            />
            Spin compact spaces
          </label>
        </div>

        <p className="text-sm text-gray-500">
          The grid stands for the large dimensions we move through; at{' '}
          <strong className="text-gray-400">every point</strong> of it sits an entire
          compact space — here a circle or torus, in the superstring a six-dimensional
          Calabi&ndash;Yau shape. Slide the compact size down toward zero: the grid looks
          identical, yet the hidden dimensions are still there at every point. Total for
          the superstring: 4 large + 6 curled = 10.
        </p>
      </div>
    </div>
  );
}
