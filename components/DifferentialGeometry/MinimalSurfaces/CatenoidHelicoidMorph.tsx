'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { catenoidHelicoidFamily } from '@/lib/differential-geometry/minimal-surfaces';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { disposeObject3D } from '@/components/shared/disposeThree';

export function CatenoidHelicoidMorph() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const frameRef = useRef<number>(0);

  const [theta, setTheta] = useState(0);
  const [isAnimating, setIsAnimating] = useState(true);
  const [animationSpeed, setAnimationSpeed] = useState(0.5);
  const [resolution] = useState(60);

  const thetaRef = useRef(theta);
  thetaRef.current = theta;
  const isAnimatingRef = useRef(isAnimating);
  const animationSpeedRef = useRef(animationSpeed);
  useEffect(() => { isAnimatingRef.current = isAnimating; }, [isAnimating]);
  useEffect(() => { animationSpeedRef.current = animationSpeed; }, [animationSpeed]);

  // Generate mesh for current theta
  const generateMesh = useCallback((currentTheta: number, res: number): THREE.BufferGeometry => {
    const surface = catenoidHelicoidFamily(currentTheta);
    const { uDomain, vDomain } = surface;

    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const uStep = (uDomain[1] - uDomain[0]) / res;
    const vStep = (vDomain[1] - vDomain[0]) / res;
    const h = 0.001;

    for (let i = 0; i <= res; i++) {
      for (let j = 0; j <= res; j++) {
        const u = uDomain[0] + i * uStep;
        const v = vDomain[0] + j * vStep;

        const pos = surface.position(u, v);
        positions.push(pos.x, pos.y, pos.z);

        // Compute normal
        const pu = surface.position(u + h, v);
        const mu = surface.position(u - h, v);
        const pv = surface.position(u, v + h);
        const mv = surface.position(u, v - h);

        const Su = { x: (pu.x - mu.x) / (2 * h), y: (pu.y - mu.y) / (2 * h), z: (pu.z - mu.z) / (2 * h) };
        const Sv = { x: (pv.x - mv.x) / (2 * h), y: (pv.y - mv.y) / (2 * h), z: (pv.z - mv.z) / (2 * h) };

        const normal = {
          x: Su.y * Sv.z - Su.z * Sv.y,
          y: Su.z * Sv.x - Su.x * Sv.z,
          z: Su.x * Sv.y - Su.y * Sv.x,
        };
        const len = Math.sqrt(normal.x ** 2 + normal.y ** 2 + normal.z ** 2) || 1;
        normals.push(normal.x / len, normal.y / len, normal.z / len);

        uvs.push(i / res, j / res);
      }
    }

    for (let i = 0; i < res; i++) {
      for (let j = 0; j < res; j++) {
        const a = i * (res + 1) + j;
        const b = a + 1;
        const c = a + res + 1;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);

    return geometry;
  }, []);

  // Setup scene
  const setupScene = useCallback((container: HTMLDivElement) => {
    if (rendererRef.current) {
      rendererRef.current.dispose();
    }
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
    }

    const width = container.clientWidth;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(4, 3, 4);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controlsRef.current = controls;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const light1 = new THREE.DirectionalLight(0xffffff, 0.6);
    light1.position.set(5, 5, 5);
    scene.add(light1);

    const light2 = new THREE.DirectionalLight(0x8888ff, 0.3);
    light2.position.set(-5, 3, -5);
    scene.add(light2);

    // Create initial mesh
    const geometry = generateMesh(thetaRef.current, resolution);
    const material = new THREE.MeshPhongMaterial({
      color: 0x00cccc,
      specular: 0x444444,
      shininess: 30,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    meshRef.current = mesh;

    // Animation loop
    let animTime = 0;
    let wasAnimating = false;
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);

      if (isAnimatingRef.current) {
        if (!wasAnimating) {
          // Resume the oscillation from the current θ instead of jumping
          const s = (thetaRef.current / (Math.PI / 2)) * 2 - 1;
          animTime = Math.asin(Math.max(-1, Math.min(1, s)));
        }
        animTime += 0.016 * animationSpeedRef.current;
        const newTheta = (Math.sin(animTime) * 0.5 + 0.5) * Math.PI / 2;
        setTheta(newTheta);
      }
      wasAnimating = isAnimatingRef.current;

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const newWidth = container.clientWidth;
      camera.aspect = newWidth / height;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameRef.current);
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
      rendererRef.current = null;
      meshRef.current = null;
    };
  }, [resolution, generateMesh]);

  // Update mesh when theta changes
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const newGeometry = generateMesh(theta, resolution);
    mesh.geometry.dispose();
    mesh.geometry = newGeometry;

    // Update color based on theta
    const material = mesh.material as THREE.MeshPhongMaterial;
    const hue = theta / (Math.PI / 2) * 0.3; // Teal to purple
    material.color.setHSL(0.5 - hue, 0.7, 0.5);
  }, [theta, resolution, generateMesh]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    return setupScene(container);
  }, [setupScene]);

  // Surface type label
  const surfaceLabel = theta < 0.01 ? 'Catenoid' : theta > Math.PI / 2 - 0.01 ? 'Helicoid' : 'Intermediate';

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div ref={containerRef} className="w-full" style={{ height: 500 }} />

      <div className="p-4 border-t border-border space-y-4">
        {/* Surface type indicator */}
        <div className="flex items-center justify-between">
          <span className="text-lg font-medium text-foreground/80">
            {surfaceLabel}
          </span>
          <span className="font-mono text-sm text-muted-foreground">
            θ = {((theta * 180) / Math.PI).toFixed(1)}°
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-teal-500 to-purple-500 transition-all duration-100"
            style={{ width: `${(theta / (Math.PI / 2)) * 100}%` }}
          />
        </div>

        {/* Theta slider */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Transformation Parameter θ
          </label>
          <RangeInput
            min={0}
            max={Math.PI / 2}
            step={0.01}
            value={theta}
            onChange={(e) => {
              setIsAnimating(false);
              setTheta(Number(e.target.value));
            }}
            className="w-full"
          />
        </div>

        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Animation Speed: {animationSpeed.toFixed(1)}x
            </label>
            <RangeInput
              min={0.1}
              max={2}
              step={0.1}
              value={animationSpeed}
              onChange={(e) => setAnimationSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex items-center gap-4">
            <ActionButton
              primary
              tone={isAnimating ? 'amber' : 'emerald'}
              size="default"
              onClick={() => setIsAnimating(!isAnimating)}
            >
              {isAnimating ? 'Pause' : 'Animate'}
            </ActionButton>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          The <strong>catenoid</strong> and <strong>helicoid</strong> are related by the
          <strong> associate family</strong> — a continuous 1-parameter deformation through
          minimal surfaces. They share the same Gauss map!
        </p>
      </div>
    </div>
  );
}
