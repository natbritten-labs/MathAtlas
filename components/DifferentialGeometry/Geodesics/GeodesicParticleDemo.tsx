'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FAMOUS_SURFACES } from '@/lib/differential-geometry/surfaces';
import { integrateGeodesic } from '@/lib/differential-geometry/geodesics';
import { vec2 } from '@/lib/differential-geometry/types';
import type { ParametricSurface, Vec2 } from '@/lib/differential-geometry/types';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { disposeObject3D } from '@/components/shared/disposeThree';

/** Upper bound of the trail-length slider; sizes the trail buffer once. */
const MAX_TRAIL_LENGTH = 500;

interface SurfaceOption {
  name: string;
  surface: ParametricSurface;
  defaultState: { position: Vec2; velocity: Vec2 };
}

const SURFACES: SurfaceOption[] = [
  {
    name: 'Sphere',
    surface: FAMOUS_SURFACES.sphere,
    defaultState: {
      position: vec2.create(0.5, Math.PI / 2),
      velocity: vec2.create(1, 0.3),
    },
  },
  {
    name: 'Torus',
    surface: FAMOUS_SURFACES.torus,
    defaultState: {
      position: vec2.create(0, 0.5),
      velocity: vec2.create(1, 0.4),
    },
  },
  {
    name: 'Paraboloid',
    surface: FAMOUS_SURFACES.paraboloid,
    defaultState: {
      position: vec2.create(0.3, 0.3),
      velocity: vec2.create(0.5, 0.8),
    },
  },
  {
    name: 'Saddle',
    surface: FAMOUS_SURFACES.saddle,
    defaultState: {
      position: vec2.create(0, 0),
      velocity: vec2.create(0.8, 0.6),
    },
  },
];

export function GeodesicParticleDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const frameRef = useRef<number>(0);
  const particleRef = useRef<THREE.Mesh | null>(null);
  const trailRef = useRef<THREE.Line | null>(null);
  const glowRef = useRef<THREE.Sprite | null>(null);

  const [surfaceIndex, setSurfaceIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [trailLength, setTrailLength] = useState(200);
  const [showTrail, setShowTrail] = useState(true);

  const currentSurface = SURFACES[surfaceIndex];
  const geodesicPathRef = useRef<THREE.Vector3[]>([]);
  const currentIndexRef = useRef(0);
  const timeRef = useRef(0);
  const surfaceMeshRef = useRef<THREE.Mesh | null>(null);

  // Latest UI state, read by the animation loop so the scene is built once
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const trailLengthRef = useRef(trailLength);
  const showTrailRef = useRef(showTrail);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { trailLengthRef.current = trailLength; }, [trailLength]);
  useEffect(() => { showTrailRef.current = showTrail; }, [showTrail]);

  // Pre-compute geodesic path
  const computeGeodesicPath = useCallback(() => {
    const { surface, defaultState } = currentSurface;
    const result = integrateGeodesic(
      surface,
      defaultState.position,
      defaultState.velocity,
      1.0,
      0.005,
      2000
    );

    geodesicPathRef.current = result.path3D.map((pos) => {
      return new THREE.Vector3(pos.x, pos.y, pos.z);
    });
    currentIndexRef.current = 0;
  }, [currentSurface]);

  // Setup Three.js scene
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
    camera.position.set(3, 2, 3);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controlsRef.current = controls;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);

    const backLight = new THREE.DirectionalLight(0x4488ff, 0.3);
    backLight.position.set(-5, -3, -5);
    scene.add(backLight);

    // The surface mesh is built by the effect below

    // Create glowing particle
    const particleGeom = new THREE.SphereGeometry(0.04, 16, 16);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0x00ffff });
    const particle = new THREE.Mesh(particleGeom, particleMat);
    scene.add(particle);
    particleRef.current = particle;

    // Create glow sprite
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 64;
    glowCanvas.height = 64;
    const glowCtx = glowCanvas.getContext('2d')!;
    const gradient = glowCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(0, 255, 255, 1)');
    gradient.addColorStop(0.3, 'rgba(0, 255, 255, 0.5)');
    gradient.addColorStop(1, 'rgba(0, 255, 255, 0)');
    glowCtx.fillStyle = gradient;
    glowCtx.fillRect(0, 0, 64, 64);

    const glowTexture = new THREE.CanvasTexture(glowCanvas);
    const glowMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
    });
    const glow = new THREE.Sprite(glowMaterial);
    glow.scale.set(0.3, 0.3, 1);
    scene.add(glow);
    glowRef.current = glow;

    // Create trail line
    const trailGeom = new THREE.BufferGeometry();
    const trailPositions = new Float32Array(MAX_TRAIL_LENGTH * 3);
    trailGeom.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    trailGeom.setDrawRange(0, 0);

    const trailMat = new THREE.LineBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0.6,
    });
    const trail = new THREE.Line(trailGeom, trailMat);
    scene.add(trail);
    trailRef.current = trail;

    // Animation loop
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      controls.update();

      const speed = speedRef.current;
      const trailLength = trailLengthRef.current;
      const showTrail = showTrailRef.current;
      trail.visible = showTrail;

      if (isPlayingRef.current && geodesicPathRef.current.length > 0) {
        timeRef.current += 0.016 * speed;

        // Move particle along path
        const pathLen = geodesicPathRef.current.length;
        currentIndexRef.current = (currentIndexRef.current + speed * 2) % pathLen;
        const idx = Math.floor(currentIndexRef.current);
        const pos = geodesicPathRef.current[idx];

        if (particle && pos) {
          particle.position.copy(pos);
        }
        if (glow && pos) {
          glow.position.copy(pos);
        }

        // Update trail
        if (trail && showTrail) {
          const trailPositions = trail.geometry.attributes.position.array as Float32Array;
          const trailLen = Math.min(trailLength, idx + 1);

          for (let i = 0; i < trailLen; i++) {
            const trailIdx = (idx - trailLen + 1 + i + pathLen) % pathLen;
            const trailPos = geodesicPathRef.current[trailIdx];
            if (trailPos) {
              trailPositions[i * 3] = trailPos.x;
              trailPositions[i * 3 + 1] = trailPos.y;
              trailPositions[i * 3 + 2] = trailPos.z;
            }
          }

          trail.geometry.attributes.position.needsUpdate = true;
          trail.geometry.setDrawRange(0, trailLen);
        }
      }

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
      sceneRef.current = null;
      surfaceMeshRef.current = null;
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    return setupScene(container);
  }, [setupScene]);

  // Reset when surface changes
  useEffect(() => {
    computeGeodesicPath();
    currentIndexRef.current = 0;
    trailRef.current?.geometry.setDrawRange(0, 0);
  }, [computeGeodesicPath]);

  // Rebuild only the surface mesh when the surface changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (surfaceMeshRef.current) {
      scene.remove(surfaceMeshRef.current);
      disposeObject3D(surfaceMeshRef.current);
    }

    // Create surface mesh
    const { surface } = currentSurface;
    const { uDomain, vDomain } = surface;
    const resolution = 60;

    const positions: number[] = [];
    const indices: number[] = [];
    const colors: number[] = [];

    const uStep = (uDomain[1] - uDomain[0]) / resolution;
    const vStep = (vDomain[1] - vDomain[0]) / resolution;

    for (let i = 0; i <= resolution; i++) {
      for (let j = 0; j <= resolution; j++) {
        const u = uDomain[0] + i * uStep;
        const v = vDomain[0] + j * vStep;
        const pos = surface.position(u, v);
        positions.push(pos.x, pos.y, pos.z);
        // Subtle gradient coloring
        const t = (i + j) / (2 * resolution);
        colors.push(0.15 + 0.1 * t, 0.2 + 0.1 * t, 0.3 + 0.1 * t);
      }
    }

    for (let i = 0; i < resolution; i++) {
      for (let j = 0; j < resolution; j++) {
        const a = i * (resolution + 1) + j;
        const b = a + 1;
        const c = a + resolution + 1;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    const surfaceGeom = new THREE.BufferGeometry();
    surfaceGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    surfaceGeom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    surfaceGeom.setIndex(indices);
    surfaceGeom.computeVertexNormals();

    const surfaceMaterial = new THREE.MeshPhongMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      shininess: 30,
    });
    const surfaceMesh = new THREE.Mesh(surfaceGeom, surfaceMaterial);
    scene.add(surfaceMesh);

    surfaceMeshRef.current = surfaceMesh;
  }, [currentSurface]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div ref={containerRef} className="w-full" style={{ height: 500 }} />

      <div className="p-4 border-t border-border space-y-4">
        {/* Surface selector */}
        <div className="flex flex-wrap gap-2">
          {SURFACES.map((s, idx) => (
            <ToggleButton
              pressed={idx === surfaceIndex}
              onPressedChange={() => setSurfaceIndex(idx)}
              size="default"
              key={s.name}
            >
              {s.name}
            </ToggleButton>
          ))}
        </div>

        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Speed: {speed.toFixed(1)}x
            </label>
            <RangeInput
              min={0.1}
              max={3}
              step={0.1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Trail Length: {trailLength}
            </label>
            <RangeInput
              min={50}
              max={MAX_TRAIL_LENGTH}
              step={10}
              value={trailLength}
              onChange={(e) => setTrailLength(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex items-center gap-4">
            <ActionButton
              primary
              tone={isPlaying ? 'amber' : 'emerald'}
              size="default"
              onClick={() => setIsPlaying(!isPlaying)}
            >
              {isPlaying ? 'Pause' : 'Play'}
            </ActionButton>
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={showTrail}
                onChange={(e) => setShowTrail(e.target.checked)}
                className="rounded"
              />
              Show Trail
            </label>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Watch the glowing particle trace a <strong>geodesic</strong> — the shortest path between
          points on the surface. On a sphere, geodesics are great circles. On other surfaces, they
          curve to follow the geometry.
        </p>
      </div>
    </div>
  );
}
