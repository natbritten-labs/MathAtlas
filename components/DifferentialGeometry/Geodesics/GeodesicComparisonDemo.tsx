'use client';

import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FAMOUS_SURFACES } from '@/lib/differential-geometry/surfaces';
import { integrateGeodesic } from '@/lib/differential-geometry/geodesics';
import { vec2 } from '@/lib/differential-geometry/types';
import type { ParametricSurface } from '@/lib/differential-geometry/types';
import { ToggleButton } from '@/components/shared/DemoControls';

interface SurfaceOption {
  name: string;
  surface: ParametricSurface;
  start: [number, number];
  end: [number, number];
}

const SURFACES: SurfaceOption[] = [
  {
    name: 'Sphere',
    surface: FAMOUS_SURFACES.sphere,
    start: [0.5, Math.PI / 3],
    end: [2.5, Math.PI / 2],
  },
  {
    name: 'Torus',
    surface: FAMOUS_SURFACES.torus,
    start: [0, 0.3],
    end: [Math.PI, 0.8],
  },
  {
    name: 'Paraboloid',
    surface: FAMOUS_SURFACES.paraboloid,
    start: [-0.5, -0.5],
    end: [0.8, 0.6],
  },
];

// Compute arc length of a path
function arcLength(points: THREE.Vector3[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += points[i].distanceTo(points[i - 1]);
  }
  return len;
}

export function GeodesicComparisonDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const frameRef = useRef<number>(0);

  const [surfaceIndex, setSurfaceIndex] = useState(0);
  const [showSurface, setShowSurface] = useState(true);

  const currentSurface = SURFACES[surfaceIndex];

  // Compute geodesic and comparison data
  const comparisonData = useMemo(() => {
    const { surface, start, end } = currentSurface;

    // Start and end positions in 3D
    const startPos3D = surface.position(start[0], start[1]);
    const endPos3D = surface.position(end[0], end[1]);

    // Compute direction in parameter space (approximation)
    const du = end[0] - start[0];
    const dv = end[1] - start[1];
    const len = Math.sqrt(du * du + dv * dv);

    const position = vec2.create(start[0], start[1]);
    const direction = vec2.create(du / len * 0.3, dv / len * 0.3);

    // Integrate geodesic
    const result = integrateGeodesic(surface, position, direction, 1.0, 0.005, 1000);

    // Find the point closest to end position
    let minDist = Infinity;
    let endIdx = result.path3D.length - 1;
    result.path3D.forEach((pos, i) => {
      const dx = pos.x - endPos3D.x;
      const dy = pos.y - endPos3D.y;
      const dz = pos.z - endPos3D.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist < minDist) {
        minDist = dist;
        endIdx = i;
      }
    });

    const geodesicPoints = result.path3D.slice(0, endIdx + 1).map((pos) => {
      return new THREE.Vector3(pos.x, pos.y, pos.z);
    });

    // Straight line in 3D
    const straightStart = new THREE.Vector3(startPos3D.x, startPos3D.y, startPos3D.z);
    const straightEnd = new THREE.Vector3(endPos3D.x, endPos3D.y, endPos3D.z);

    const geodesicLength = arcLength(geodesicPoints);
    const straightLength = straightStart.distanceTo(straightEnd);

    return {
      geodesicPoints,
      straightStart,
      straightEnd,
      geodesicLength,
      straightLength,
      startPos: straightStart,
      endPos: straightEnd,
    };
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
    const height = 450;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(2.5, 2, 2.5);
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

    const { geodesicPoints, straightStart, straightEnd, startPos, endPos } = comparisonData;

    // Start point (green)
    const startGeom = new THREE.SphereGeometry(0.06, 16, 16);
    const startMat = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    const startMesh = new THREE.Mesh(startGeom, startMat);
    startMesh.position.copy(startPos);
    scene.add(startMesh);

    // End point (red)
    const endGeom = new THREE.SphereGeometry(0.06, 16, 16);
    const endMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const endMesh = new THREE.Mesh(endGeom, endMat);
    endMesh.position.copy(endPos);
    scene.add(endMesh);

    // Geodesic path (cyan)
    if (geodesicPoints.length > 1) {
      const geodesicGeom = new THREE.BufferGeometry().setFromPoints(geodesicPoints);
      const geodesicMat = new THREE.LineBasicMaterial({ color: 0x00ffff, linewidth: 2 });
      scene.add(new THREE.Line(geodesicGeom, geodesicMat));
    }

    // Straight line in 3D (yellow dashed)
    const straightGeom = new THREE.BufferGeometry().setFromPoints([straightStart, straightEnd]);
    const straightMat = new THREE.LineDashedMaterial({
      color: 0xffff00,
      dashSize: 0.1,
      gapSize: 0.05,
    });
    const straightLine = new THREE.Line(straightGeom, straightMat);
    straightLine.computeLineDistances();
    scene.add(straightLine);
  }, [currentSurface, comparisonData, showSurface]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    return setupScene(container);
  }, [setupScene]);

  useEffect(() => {
    updateScene();
  }, [updateScene]);

  const { geodesicLength, straightLength } = comparisonData;
  const ratio = geodesicLength / straightLength;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div ref={containerRef} className="w-full" style={{ height: 450 }} />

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

        {/* Length comparison */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-cyan-50 dark:bg-cyan-900/30 rounded-lg p-3 text-center">
            <div className="text-sm text-cyan-600 dark:text-cyan-400">Geodesic Length</div>
            <div className="font-mono text-lg text-cyan-700 dark:text-cyan-300">
              {geodesicLength.toFixed(3)}
            </div>
          </div>
          <div className="bg-yellow-50 dark:bg-yellow-900/30 rounded-lg p-3 text-center">
            <div className="text-sm text-yellow-600 dark:text-yellow-400">Straight Line (3D)</div>
            <div className="font-mono text-lg text-yellow-700 dark:text-yellow-300">
              {straightLength.toFixed(3)}
            </div>
          </div>
          <div className="bg-muted/50 rounded-lg p-3 text-center">
            <div className="text-sm text-muted-foreground">Ratio</div>
            <div className="font-mono text-lg text-foreground/80">
              {ratio.toFixed(3)}x
            </div>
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

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-1 bg-cyan-400" />
            <span className="text-muted-foreground">Geodesic (on surface)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-1 bg-yellow-400" style={{ borderStyle: 'dashed' }} />
            <span className="text-muted-foreground">Straight line (through space)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <span className="text-muted-foreground">Start</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500" />
            <span className="text-muted-foreground">End</span>
          </div>
        </div>
      </div>
    </div>
  );
}
