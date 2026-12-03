'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FAMOUS_SURFACES } from '@/lib/differential-geometry/surfaces';
import { integrateGeodesic } from '@/lib/differential-geometry/geodesics';
import { transportAlongPath } from '@/lib/differential-geometry/parallel-transport';
import { vec2, vec3 } from '@/lib/differential-geometry/types';
import type { ParametricSurface, Vec2 } from '@/lib/differential-geometry/types';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { disposeObject3D } from '@/components/shared/disposeThree';

interface SurfaceOption {
  name: string;
  surface: ParametricSurface;
  startPos: Vec2;
  startDir: Vec2;
  initialVector: Vec2;
}

const SURFACES: SurfaceOption[] = [
  {
    name: 'Sphere',
    surface: FAMOUS_SURFACES.sphere,
    startPos: vec2.create(0, Math.PI / 2),
    startDir: vec2.create(1, 0),
    initialVector: vec2.create(0, 1),
  },
  {
    name: 'Torus',
    surface: FAMOUS_SURFACES.torus,
    startPos: vec2.create(0, 0),
    startDir: vec2.create(1, 0.3),
    initialVector: vec2.create(0, 1),
  },
  {
    name: 'Paraboloid',
    surface: FAMOUS_SURFACES.paraboloid,
    startPos: vec2.create(0.3, 0.3),
    startDir: vec2.create(0.5, 0.5),
    initialVector: vec2.create(-0.5, 0.5),
  },
  {
    name: 'Saddle',
    surface: FAMOUS_SURFACES.saddle,
    startPos: vec2.create(0, 0),
    startDir: vec2.create(0.7, 0.7),
    initialVector: vec2.create(-0.5, 0.5),
  },
];

export function ParallelTransportDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const frameRef = useRef<number>(0);

  const [surfaceIndex, setSurfaceIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [ghostCount, setGhostCount] = useState(12);
  const [showPath, setShowPath] = useState(true);

  const currentSurface = SURFACES[surfaceIndex];
  const transportDataRef = useRef<{
    path: THREE.Vector3[];
    vectors: THREE.Vector3[];
    pathParams: Vec2[];
  }>({ path: [], vectors: [], pathParams: [] });
  const currentIndexRef = useRef(0);
  const surfaceMeshRef = useRef<THREE.Mesh | null>(null);

  // Latest UI state, read by the animation loop so the scene is built once
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const ghostCountRef = useRef(ghostCount);
  const showPathRef = useRef(showPath);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { ghostCountRef.current = ghostCount; }, [ghostCount]);
  useEffect(() => { showPathRef.current = showPath; }, [showPath]);

  // Compute transport data
  const computeTransportData = useCallback(() => {
    const { surface, startPos, startDir, initialVector } = currentSurface;

    // Generate geodesic path
    const geodesicResult = integrateGeodesic(
      surface,
      startPos,
      startDir,
      1.0,
      0.01,
      600
    );

    // Transport vector along the path
    const transportResult = transportAlongPath(
      surface,
      geodesicResult.pathParams,
      initialVector
    );

    // Convert to 3D positions and vectors
    const path3D = geodesicResult.path3D.map(
      (p) => new THREE.Vector3(p.x, p.y, p.z)
    );

    // Convert transported vectors to world space
    const vectors3D = transportResult.map((state, i) => {
      const v = state.vector;
      const param = geodesicResult.pathParams[i];
      if (!param) return new THREE.Vector3(0, 0, 1);

      // Get tangent basis at this point
      const h = 0.001;
      const Su = vec3.normalize(
        vec3.scale(
          vec3.sub(
            surface.position(param.u + h, param.v),
            surface.position(param.u - h, param.v)
          ),
          0.5 / h
        )
      );
      const Sv = vec3.normalize(
        vec3.scale(
          vec3.sub(
            surface.position(param.u, param.v + h),
            surface.position(param.u, param.v - h)
          ),
          0.5 / h
        )
      );

      // Transform vector from parameter space to world space
      const worldVec = vec3.add(
        vec3.scale(Su, v.u),
        vec3.scale(Sv, v.v)
      );
      const normalized = vec3.normalize(worldVec);
      return new THREE.Vector3(normalized.x, normalized.y, normalized.z);
    });

    transportDataRef.current = {
      path: path3D,
      vectors: vectors3D,
      pathParams: geodesicResult.pathParams,
    };
    currentIndexRef.current = 0;
  }, [currentSurface]);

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
    camera.position.set(3, 2, 3);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controlsRef.current = controls;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.7);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);

    // The surface mesh is built by the effect below

    // Animation objects
    const arrowGroup = new THREE.Group();
    scene.add(arrowGroup);

    const pathLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x00cccc, transparent: true, opacity: 0.5 })
    );
    scene.add(pathLine);

    // Animation loop
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      controls.update();

      const data = transportDataRef.current;
      if (data.path.length === 0) {
        renderer.render(scene, camera);
        return;
      }

      // Update animation
      if (isPlayingRef.current) {
        currentIndexRef.current = (currentIndexRef.current + speedRef.current * 1.5) % data.path.length;
      }
      const showPath = showPathRef.current;
      const ghostCount = ghostCountRef.current;

      const idx = Math.floor(currentIndexRef.current);

      // Clear arrow group
      disposeObject3D(arrowGroup);
      arrowGroup.clear();

      // Draw path
      pathLine.visible = showPath;
      if (showPath) {
        const pathPoints = data.path.slice(0, idx + 1);
        if (pathPoints.length > 1) {
          pathLine.geometry.dispose();
          pathLine.geometry = new THREE.BufferGeometry().setFromPoints(pathPoints);
        }
      }

      // Draw current vector (bright)
      const currentPos = data.path[idx];
      const currentVec = data.vectors[idx];
      if (currentPos && currentVec) {
        const arrow = new THREE.ArrowHelper(
          currentVec,
          currentPos,
          0.4,
          0xff6600,
          0.1,
          0.06
        );
        arrowGroup.add(arrow);

        // Add point marker
        const pointGeom = new THREE.SphereGeometry(0.03, 12, 12);
        const pointMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
        const point = new THREE.Mesh(pointGeom, pointMat);
        point.position.copy(currentPos);
        arrowGroup.add(point);
      }

      // Draw ghost vectors (fading history)
      const step = Math.max(1, Math.floor(idx / ghostCount));
      for (let g = 0; g < ghostCount; g++) {
        const ghostIdx = g * step;
        if (ghostIdx >= idx || ghostIdx >= data.path.length) continue;

        const ghostPos = data.path[ghostIdx];
        const ghostVec = data.vectors[ghostIdx];
        if (!ghostPos || !ghostVec) continue;

        const opacity = 0.15 + 0.3 * (g / ghostCount);
        const color = new THREE.Color().setHSL(0.08, 0.8, 0.3 + 0.2 * (g / ghostCount));

        const ghostArrow = new THREE.ArrowHelper(
          ghostVec,
          ghostPos,
          0.3,
          color,
          0.08,
          0.04
        );
        // Make ghost arrows semi-transparent
        if (ghostArrow.line) {
          (ghostArrow.line.material as THREE.Material).transparent = true;
          (ghostArrow.line.material as THREE.Material).opacity = opacity;
        }
        if (ghostArrow.cone) {
          (ghostArrow.cone.material as THREE.Material).transparent = true;
          (ghostArrow.cone.material as THREE.Material).opacity = opacity;
        }
        arrowGroup.add(ghostArrow);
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

  useEffect(() => {
    computeTransportData();
    currentIndexRef.current = 0;
  }, [computeTransportData]);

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
    const resolution = 50;

    const positions: number[] = [];
    const indices: number[] = [];

    const uStep = (uDomain[1] - uDomain[0]) / resolution;
    const vStep = (vDomain[1] - vDomain[0]) / resolution;

    for (let i = 0; i <= resolution; i++) {
      for (let j = 0; j <= resolution; j++) {
        const u = uDomain[0] + i * uStep;
        const v = vDomain[0] + j * vStep;
        const pos = surface.position(u, v);
        positions.push(pos.x, pos.y, pos.z);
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
    surfaceGeom.setIndex(indices);
    surfaceGeom.computeVertexNormals();

    const surfaceMat = new THREE.MeshPhongMaterial({
      color: 0x2a3a4a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
    });
    const surfaceMesh = new THREE.Mesh(surfaceGeom, surfaceMat);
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
              min={0.2}
              max={3}
              step={0.1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Ghost Vectors: {ghostCount}
            </label>
            <RangeInput
              min={4}
              max={24}
              step={1}
              value={ghostCount}
              onChange={(e) => setGhostCount(Number(e.target.value))}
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
                checked={showPath}
                onChange={(e) => setShowPath(e.target.checked)}
                className="rounded"
              />
              Show Path
            </label>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Watch the orange vector being <strong>parallel transported</strong> along the curve.
          The ghost vectors show its history — notice how it rotates even though it&apos;s being
          kept &ldquo;as parallel as possible&rdquo; at each step!
        </p>
      </div>
    </div>
  );
}
