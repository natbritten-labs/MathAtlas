'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput } from '@/components/shared/DemoControls';
import { disposeObject3D } from '@/components/shared/disposeThree';

export function MengerSponge() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const animationRef = useRef<number>(0);

  const [iterations, setIterations] = useState(2);
  const [isRotating, setIsRotating] = useState(true);
  const [showWireframe, setShowWireframe] = useState(false);

  const width = 600;
  const height = 500;

  const generateMengerCubes = useCallback((
    centerX: number,
    centerY: number,
    centerZ: number,
    size: number,
    depth: number
  ): Array<{ x: number; y: number; z: number; size: number }> => {
    if (depth === 0) {
      return [{ x: centerX, y: centerY, z: centerZ, size }];
    }

    const cubes: Array<{ x: number; y: number; z: number; size: number }> = [];
    const newSize = size / 3;

    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          // Skip center pieces (creates the holes)
          const numCentered = (dx === 0 ? 1 : 0) + (dy === 0 ? 1 : 0) + (dz === 0 ? 1 : 0);
          if (numCentered >= 2) continue;

          const newX = centerX + dx * newSize;
          const newY = centerY + dy * newSize;
          const newZ = centerZ + dz * newSize;

          cubes.push(...generateMengerCubes(newX, newY, newZ, newSize, depth - 1));
        }
      }
    }

    return cubes;
  }, []);

  const materialRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const isRotatingRef = useRef(isRotating);
  useEffect(() => { isRotatingRef.current = isRotating; }, [isRotating]);

  // Build renderer, camera, controls, lights and material once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.set(3, 3, 3);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);

    const directionalLight2 = new THREE.DirectionalLight(0x10b981, 0.5);
    directionalLight2.position.set(-5, -5, 5);
    scene.add(directionalLight2);

    // Shared by every iteration's mesh; wireframe is toggled in place
    materialRef.current = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      metalness: 0.3,
      roughness: 0.7,
    });

    // Animation
    let rotationAngle = 0;

    const animate = () => {
      if (isRotatingRef.current) rotationAngle += 0.005;
      const mesh = meshRef.current;
      if (mesh) {
        mesh.rotation.y = rotationAngle;
        mesh.rotation.x = rotationAngle * 0.3;
      }

      controls.update();
      renderer.render(scene, camera);
      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationRef.current);
      controls.dispose();
      disposeObject3D(scene);
      materialRef.current?.dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
      rendererRef.current = null;
      sceneRef.current = null;
      materialRef.current = null;
      meshRef.current = null;
    };
  }, []);

  // Rebuild only the instanced cubes when the iteration count changes
  useEffect(() => {
    const scene = sceneRef.current;
    const material = materialRef.current;
    if (!scene || !material) return;

    const oldMesh = meshRef.current;
    if (oldMesh) {
      scene.remove(oldMesh);
      oldMesh.geometry.dispose();
      oldMesh.dispose();
    }

    const cubes = generateMengerCubes(0, 0, 0, 2, iterations);
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const mesh = new THREE.InstancedMesh(geometry, material, cubes.length);

    const dummy = new THREE.Object3D();
    cubes.forEach((cube, i) => {
      dummy.position.set(cube.x, cube.y, cube.z);
      dummy.scale.setScalar(cube.size * 0.98); // Slight gap for visibility
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    if (oldMesh) mesh.rotation.copy(oldMesh.rotation);

    scene.add(mesh);
    meshRef.current = mesh;
  }, [iterations, generateMengerCubes]);

  useEffect(() => {
    if (materialRef.current) materialRef.current.wireframe = showWireframe;
  }, [showWireframe]);

  // Calculate statistics
  const numCubes = Math.pow(20, iterations);
  const volumeFraction = Math.pow(20 / 27, iterations);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div
        ref={containerRef}
        style={{ width, height, maxWidth: '100%' }}
        className="cursor-grab active:cursor-grabbing"
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Stats */}
        <div className="flex flex-wrap gap-4 text-sm font-mono text-muted-foreground">
          <span>Iteration: {iterations}</span>
          <span>Cubes: {numCubes.toLocaleString()}</span>
          <span>Volume: {(volumeFraction * 100).toFixed(2)}%</span>
        </div>

        {/* Iteration control */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Iterations: {iterations}
          </label>
          <RangeInput
            min={0}
            max={3}
            value={iterations}
            onChange={(e) => setIterations(Number(e.target.value))}
            className="w-full"
          />
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={isRotating}
              onChange={(e) => setIsRotating(e.target.checked)}
              className="rounded"
            />
            Auto-rotate
          </label>

          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={showWireframe}
              onChange={(e) => setShowWireframe(e.target.checked)}
              className="rounded"
            />
            Wireframe
          </label>
        </div>

        <p className="text-sm text-muted-foreground">
          The <strong>Menger sponge</strong> has infinite surface area but zero
          volume (in the limit). Its fractal dimension is log(20)/log(3) ≈ 2.727.
          <strong> Drag</strong> to rotate, <strong>scroll</strong> to zoom.
        </p>
      </div>
    </div>
  );
}
