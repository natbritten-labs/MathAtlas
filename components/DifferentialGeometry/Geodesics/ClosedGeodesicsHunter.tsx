'use client';

import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FAMOUS_SURFACES } from '@/lib/differential-geometry/surfaces';
import { integrateGeodesic } from '@/lib/differential-geometry/geodesics';
import { vec2 } from '@/lib/differential-geometry/types';
import type { ParametricSurface } from '@/lib/differential-geometry/types';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface SurfaceOption {
  name: string;
  surface: ParametricSurface;
  startU: number;
  startV: number;
  hint: string;
}

const SURFACES: SurfaceOption[] = [
  {
    name: 'Sphere',
    surface: FAMOUS_SURFACES.sphere,
    startU: 0,
    startV: Math.PI / 2,
    hint: 'All geodesics on a sphere are great circles (closed!)',
  },
  {
    name: 'Torus',
    surface: FAMOUS_SURFACES.torus,
    startU: 0,
    startV: 0,
    hint: 'Try to find geodesics that wrap around and return to start',
  },
  {
    name: 'Cylinder',
    surface: FAMOUS_SURFACES.cylinder,
    startU: 0,
    startV: 0.5,
    hint: 'Helical geodesics on a cylinder - some close after wrapping',
  },
];

export function ClosedGeodesicsHunter() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const frameRef = useRef<number>(0);

  const [surfaceIndex, setSurfaceIndex] = useState(0);
  const [directionAngle, setDirectionAngle] = useState(0);
  const [pathLength, setPathLength] = useState(500);
  const [showSurface, setShowSurface] = useState(true);

  const currentSurface = SURFACES[surfaceIndex];

  // Compute geodesic and closure metric
  const geodesicData = useMemo(() => {
    const { surface, startU, startV } = currentSurface;

    const vx = Math.cos(directionAngle);
    const vy = Math.sin(directionAngle);

    const position = vec2.create(startU, startV);
    const direction = vec2.create(vx * 0.3, vy * 0.3);

    const result = integrateGeodesic(surface, position, direction, 1.0, 0.008, pathLength);

    const points = result.path3D.map((pos) => {
      return new THREE.Vector3(pos.x, pos.y, pos.z);
    });

    // Compute closure distance (how far end is from start)
    const startPos = points[0];
    const endPos = points[points.length - 1];
    const closureDistance = startPos.distanceTo(endPos);

    // Compute if approximately closed
    const isClosed = closureDistance < 0.15;

    return { points, closureDistance, isClosed, startPos, endPos };
  }, [currentSurface, directionAngle, pathLength]);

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

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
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
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  // Update scene
  const updateScene = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Clear
    const toRemove: THREE.Object3D[] = [];
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        toRemove.push(obj);
      }
    });
    toRemove.forEach((obj) => scene.remove(obj));

    const { surface } = currentSurface;
    const { uDomain, vDomain } = surface;

    // Surface
    if (showSurface) {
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
        color: 0x334455,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.5,
      });
      scene.add(new THREE.Mesh(surfaceGeom, surfaceMat));
    }

    const { points, isClosed, startPos, endPos } = geodesicData;

    // Geodesic path - color based on closure
    if (points.length > 1) {
      const pathColor = isClosed ? 0x00ff88 : 0x00ccff;
      const geodesicGeom = new THREE.BufferGeometry().setFromPoints(points);
      const geodesicMat = new THREE.LineBasicMaterial({ color: pathColor });
      scene.add(new THREE.Line(geodesicGeom, geodesicMat));
    }

    // Start point (green)
    const startGeom = new THREE.SphereGeometry(0.07, 16, 16);
    const startMat = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    const startMesh = new THREE.Mesh(startGeom, startMat);
    startMesh.position.copy(startPos);
    scene.add(startMesh);

    // End point (red or green if closed)
    const endGeom = new THREE.SphereGeometry(0.05, 16, 16);
    const endMat = new THREE.MeshBasicMaterial({
      color: isClosed ? 0x00ff00 : 0xff4444,
    });
    const endMesh = new THREE.Mesh(endGeom, endMat);
    endMesh.position.copy(endPos);
    scene.add(endMesh);

    // Draw closure gap line if not closed
    if (!isClosed && geodesicData.closureDistance > 0.01) {
      const gapGeom = new THREE.BufferGeometry().setFromPoints([endPos, startPos]);
      const gapMat = new THREE.LineDashedMaterial({
        color: 0xff4444,
        dashSize: 0.05,
        gapSize: 0.03,
      });
      const gapLine = new THREE.Line(gapGeom, gapMat);
      gapLine.computeLineDistances();
      scene.add(gapLine);
    }
  }, [currentSurface, geodesicData, showSurface]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    return setupScene(container);
  }, [setupScene]);

  useEffect(() => {
    updateScene();
  }, [updateScene]);

  const { closureDistance, isClosed } = geodesicData;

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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Direction Angle: {((directionAngle * 180) / Math.PI).toFixed(1)}°
            </label>
            <RangeInput
              min={0}
              max={2 * Math.PI}
              step={0.01}
              value={directionAngle}
              onChange={(e) => setDirectionAngle(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Path Length: {pathLength}
            </label>
            <RangeInput
              min={100}
              max={1500}
              step={50}
              value={pathLength}
              onChange={(e) => setPathLength(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* Closure indicator */}
        <div
          className={`rounded-lg p-4 text-center ${
            isClosed
              ? 'bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800'
              : 'bg-muted/50 border border-border'
          }`}
        >
          <div className="flex items-center justify-center gap-3">
            <div>
              <span className="text-sm text-muted-foreground">Closure Gap: </span>
              <span
                className={`font-mono text-lg ${
                  isClosed ? 'text-green-600 dark:text-green-400' : 'text-foreground/80'
                }`}
              >
                {closureDistance.toFixed(4)}
              </span>
            </div>
            {isClosed && (
              <span className="px-2 py-1 bg-green-500 text-white text-sm font-medium rounded">
                CLOSED!
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={showSurface}
              onChange={(e) => setShowSurface(e.target.checked)}
              className="rounded"
            />
            Show Surface
          </label>
        </div>

        <p className="text-sm text-muted-foreground italic">
          {currentSurface.hint}
        </p>
      </div>
    </div>
  );
}
