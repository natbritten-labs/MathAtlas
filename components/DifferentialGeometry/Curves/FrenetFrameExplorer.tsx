'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeObject3D } from '@/components/shared/disposeThree';
import {
  FAMOUS_CURVES,
  computeFrenetFrame,
  sampleCurve,
} from '@/lib/differential-geometry/curves';
import { SpaceCurve } from '@/lib/differential-geometry/types';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface FrenetFrameExplorerProps {
  className?: string;
}

const CURVE_OPTIONS = [
  { key: 'helix', label: 'Helix', description: 'Constant κ and τ' },
  { key: 'trefoil', label: 'Trefoil Knot', description: 'The simplest knot' },
  { key: 'viviani', label: 'Viviani Curve', description: 'Sphere-cylinder intersection' },
  { key: 'figureEight', label: 'Figure Eight', description: '3D lemniscate' },
  { key: 'torusKnot23', label: 'Torus Knot (2,3)', description: 'Wraps around torus' },
  { key: 'lissajous', label: 'Lissajous', description: '3D harmonic motion' },
];

export function FrenetFrameExplorer({ className = '' }: FrenetFrameExplorerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    curveMesh: THREE.Mesh | null;
    frameMeshes: {
      point: THREE.Mesh;
      T: THREE.Group;
      N: THREE.Group;
      B: THREE.Group;
    } | null;
    animationId: number;
  } | null>(null);

  const [selectedCurve, setSelectedCurve] = useState('helix');
  const selectedCurveRef = useRef(selectedCurve);
  useEffect(() => { selectedCurveRef.current = selectedCurve; }, [selectedCurve]);
  const [parameter, setParameter] = useState(0.5);
  const [isPlaying, setIsPlaying] = useState(true);
  const [frameData, setFrameData] = useState({ kappa: 0, tau: 0 });

  const parameterRef = useRef(parameter);
  const isPlayingRef = useRef(isPlaying);

  useEffect(() => {
    parameterRef.current = parameter;
  }, [parameter]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Create an arrow (cone + cylinder)
  const createArrow = useCallback((color: number, length: number = 1): THREE.Group => {
    const group = new THREE.Group();

    // Shaft
    const shaftGeometry = new THREE.CylinderGeometry(0.02, 0.02, length * 0.85, 8);
    const shaftMaterial = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.3,
      roughness: 0.4,
    });
    const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);
    shaft.position.y = length * 0.425;
    group.add(shaft);

    // Head
    const headGeometry = new THREE.ConeGeometry(0.06, length * 0.15, 12);
    const headMaterial = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.3,
      roughness: 0.4,
    });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = length * 0.925;
    group.add(head);

    return group;
  }, []);

  // Create curve tube mesh
  const createCurveMesh = useCallback((curve: SpaceCurve): THREE.Mesh => {
    const samples = sampleCurve(curve, 200);
    const points = samples.map((s) => new THREE.Vector3(s.position.x, s.position.y, s.position.z));

    // Create a smooth curve
    const path = new THREE.CatmullRomCurve3(points, curve.closed);
    const geometry = new THREE.TubeGeometry(path, 200, 0.03, 12, curve.closed);

    const material = new THREE.MeshStandardMaterial({
      color: 0x6366f1,
      metalness: 0.6,
      roughness: 0.3,
    });

    return new THREE.Mesh(geometry, material);
  }, []);

  // Update frame position and orientation
  const updateFrame = useCallback((curve: SpaceCurve, t: number) => {
    if (!sceneRef.current?.frameMeshes) return;

    const [tMin, tMax] = curve.domain;
    const actualT = tMin + t * (tMax - tMin);
    const frame = computeFrenetFrame(curve, actualT);

    const { point, T, N, B } = sceneRef.current.frameMeshes;

    // Update point position
    point.position.set(frame.position.x, frame.position.y, frame.position.z);

    // Helper to orient arrow along direction
    const orientArrow = (arrow: THREE.Group, dir: THREE.Vector3) => {
      arrow.position.copy(point.position);
      const up = new THREE.Vector3(0, 1, 0);
      const quaternion = new THREE.Quaternion();
      quaternion.setFromUnitVectors(up, dir.clone().normalize());
      arrow.setRotationFromQuaternion(quaternion);
    };

    orientArrow(T, new THREE.Vector3(frame.T.x, frame.T.y, frame.T.z));
    orientArrow(N, new THREE.Vector3(frame.N.x, frame.N.y, frame.N.z));
    orientArrow(B, new THREE.Vector3(frame.B.x, frame.B.y, frame.B.z));

    setFrameData({
      kappa: frame.kappa,
      tau: frame.tau,
    });
  }, []);

  // Initialize scene
  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 450;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    // Camera
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(4, 3, 4);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 2;
    controls.maxDistance = 15;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight1.position.set(5, 10, 5);
    directionalLight1.castShadow = true;
    scene.add(directionalLight1);

    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.3);
    directionalLight2.position.set(-5, 5, -5);
    scene.add(directionalLight2);

    // Point light for dramatic effect
    const pointLight = new THREE.PointLight(0x60a5fa, 0.5, 10);
    pointLight.position.set(0, 2, 0);
    scene.add(pointLight);

    // Create frame meshes
    const pointGeometry = new THREE.SphereGeometry(0.08, 16, 16);
    const pointMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.5,
      metalness: 0.2,
      roughness: 0.3,
    });
    const pointMesh = new THREE.Mesh(pointGeometry, pointMaterial);
    scene.add(pointMesh);

    // Glow effect for point
    const glowGeometry = new THREE.SphereGeometry(0.12, 16, 16);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.3,
    });
    const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
    pointMesh.add(glowMesh);

    const TArrow = createArrow(0xef4444, 0.8); // Red - Tangent
    const NArrow = createArrow(0x22c55e, 0.6); // Green - Normal
    const BArrow = createArrow(0x3b82f6, 0.6); // Blue - Binormal
    scene.add(TArrow);
    scene.add(NArrow);
    scene.add(BArrow);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      curveMesh: null,
      frameMeshes: {
        point: pointMesh,
        T: TArrow,
        N: NArrow,
        B: BArrow,
      },
      animationId: 0,
    };

    // Animation loop
    let lastTime = 0;
    const animate = (time: number) => {
      if (!sceneRef.current) return;

      const delta = (time - lastTime) / 1000;
      lastTime = time;

      controls.update();

      // Animate parameter if playing
      if (isPlayingRef.current) {
        const speed = 0.15;
        let newParam = parameterRef.current + delta * speed;
        if (newParam > 1) newParam = 0;
        parameterRef.current = newParam;
        setParameter(newParam);

        const curve = FAMOUS_CURVES[selectedCurveRef.current];
        if (curve) {
          updateFrame(curve, newParam);
        }
      }

      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };

    animate(0);

    // Handle resize
    const handleResize = () => {
      if (!sceneRef.current || !containerRef.current) return;
      const newWidth = containerRef.current.clientWidth;
      camera.aspect = newWidth / height;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, height);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        sceneRef.current = null;
      }
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, [createArrow, updateFrame]);

  // Update curve mesh when selection changes
  useEffect(() => {
    if (!sceneRef.current) return;

    const { scene, curveMesh: oldMesh } = sceneRef.current;

    // Remove old curve
    if (oldMesh) {
      scene.remove(oldMesh);
      disposeObject3D(oldMesh);
    }

    // Create new curve
    const curve = FAMOUS_CURVES[selectedCurve];
    if (curve) {
      const newMesh = createCurveMesh(curve);
      scene.add(newMesh);
      sceneRef.current.curveMesh = newMesh;

      // Update frame
      updateFrame(curve, parameterRef.current);
    }
  }, [selectedCurve, createCurveMesh, updateFrame]);

  // Update frame when parameter changes manually
  useEffect(() => {
    if (!isPlaying) {
      const curve = FAMOUS_CURVES[selectedCurve];
      if (curve) {
        updateFrame(curve, parameter);
      }
    }
  }, [parameter, selectedCurve, isPlaying, updateFrame]);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Curve
          </label>
          <select
            value={selectedCurve}
            onChange={(e) => setSelectedCurve(e.target.value)}
            className="w-full px-3 py-2 bg-card border border-border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            {CURVE_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Position: {(parameter * 100).toFixed(0)}%
          </label>
          <RangeInput
            min={0}
            max={1}
            step={0.001}
            value={parameter}
            onChange={(e) => {
              setParameter(Number(e.target.value));
              setIsPlaying(false);
            }}
            className="w-full"
          />
        </div>

        <ToggleButton
          pressed={isPlaying}
          onPressedChange={() => setIsPlaying(!isPlaying)}
          size="default"
        >
          {isPlaying ? 'Pause' : 'Play'}
        </ToggleButton>
      </div>

      {/* 3D Viewer */}
      <div
        ref={containerRef}
        className="w-full h-[450px] rounded-lg overflow-hidden border border-border"
      />

      {/* Legend and Data */}
      <div className="flex flex-wrap gap-6">
        {/* Frame vectors legend */}
        <div className="flex-1 min-w-[180px]">
          <div className="text-sm font-medium text-foreground/80 mb-2">
            Frenet-Serret Frame
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-red-500" />
              <span className="text-sm text-muted-foreground">
                <strong>T</strong> - Tangent (velocity direction)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-green-500" />
              <span className="text-sm text-muted-foreground">
                <strong>N</strong> - Normal (turning direction)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-blue-500" />
              <span className="text-sm text-muted-foreground">
                <strong>B</strong> - Binormal (T × N)
              </span>
            </div>
          </div>
        </div>

        {/* Curvature data */}
        <div className="flex-1 min-w-[180px]">
          <div className="text-sm font-medium text-foreground/80 mb-2">
            At Current Point
          </div>
          <div className="bg-muted/50 rounded-md p-3 font-mono text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Curvature κ:</span>
              <span className="text-module">
                {frameData.kappa.toFixed(4)}
              </span>
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-gray-500">Torsion τ:</span>
              <span className="text-cyan-600 dark:text-cyan-400">
                {frameData.tau.toFixed(4)}
              </span>
            </div>
          </div>
        </div>

        {/* Curve info */}
        <div className="flex-1 min-w-[180px]">
          <div className="text-sm font-medium text-foreground/80 mb-2">
            {CURVE_OPTIONS.find((c) => c.key === selectedCurve)?.label}
          </div>
          <p className="text-sm text-muted-foreground">
            {CURVE_OPTIONS.find((c) => c.key === selectedCurve)?.description}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
            {FAMOUS_CURVES[selectedCurve]?.description}
          </p>
        </div>
      </div>
    </div>
  );
}
