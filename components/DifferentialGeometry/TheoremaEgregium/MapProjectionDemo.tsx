'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Projection {
  name: string;
  project: (theta: number, phi: number) => { x: number; y: number };
  inverse?: (x: number, y: number) => { theta: number; phi: number };
  description: string;
}

const PROJECTIONS: Projection[] = [
  {
    name: 'Equirectangular',
    project: (theta, phi) => ({
      x: theta,
      y: phi - Math.PI / 2,
    }),
    description: 'Simple latitude-longitude grid. Severe distortion near poles.',
  },
  {
    name: 'Mercator',
    project: (theta, phi) => ({
      // phi is colatitude, so latitude = π/2 − phi and the Mercator
      // ordinate ln tan(latitude/2 + π/4) reduces to −ln tan(phi/2)
      x: theta,
      y: -Math.log(Math.tan(phi / 2)),
    }),
    description: 'Preserves angles (conformal) but grossly distorts areas near poles.',
  },
  {
    name: 'Stereographic',
    project: (theta, phi) => {
      const r = 2 * Math.tan(phi / 2);
      return {
        x: r * Math.cos(theta),
        y: r * Math.sin(theta),
      };
    },
    description: 'Projects from south pole. Conformal but distorts area.',
  },
];

// Draw Tissot indicatrix (small circles on sphere, shown on projection)
function computeTissotEllipse(
  projection: Projection,
  theta: number,
  phi: number,
  radius: number = 0.1
): THREE.Vector2[] {
  const points: THREE.Vector2[] = [];
  const numPoints = 32;

  for (let i = 0; i <= numPoints; i++) {
    const angle = (i / numPoints) * 2 * Math.PI;
    // Small circle on sphere
    const dTheta = radius * Math.cos(angle) / Math.sin(phi);
    const dPhi = radius * Math.sin(angle);

    const newTheta = theta + dTheta;
    const newPhi = Math.max(0.1, Math.min(Math.PI - 0.1, phi + dPhi));

    const projected = projection.project(newTheta, newPhi);
    points.push(new THREE.Vector2(projected.x, projected.y));
  }

  return points;
}

export function MapProjectionDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.OrthographicCamera | null>(null);
  const frameRef = useRef<number>(0);

  const [projectionIndex, setProjectionIndex] = useState(0);
  const [showGrid, setShowGrid] = useState(true);
  const [showTissot, setShowTissot] = useState(true);

  const currentProjection = PROJECTIONS[projectionIndex];

  // Setup scene
  const setupScene = useCallback((container: HTMLDivElement) => {
    if (rendererRef.current) {
      rendererRef.current.dispose();
    }
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
    }

    const width = container.clientWidth;
    const height = 400;
    const aspect = width / height;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    sceneRef.current = scene;

    const frustumSize = 8;
    const camera = new THREE.OrthographicCamera(
      -frustumSize * aspect / 2,
      frustumSize * aspect / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      100
    );
    camera.position.set(0, 0, 10);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const newWidth = container.clientWidth;
      const newAspect = newWidth / height;
      camera.left = -frustumSize * newAspect / 2;
      camera.right = frustumSize * newAspect / 2;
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

  // Update scene content
  const updateScene = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Clear
    while (scene.children.length > 0) {
      scene.remove(scene.children[0]);
    }

    const projection = currentProjection;

    // Draw grid lines (latitude and longitude)
    if (showGrid) {
      // Longitude lines
      for (let theta = -Math.PI; theta <= Math.PI; theta += Math.PI / 6) {
        const points: THREE.Vector2[] = [];
        for (let phi = 0.1; phi <= Math.PI - 0.1; phi += 0.05) {
          const p = projection.project(theta, phi);
          if (isFinite(p.x) && isFinite(p.y) && Math.abs(p.y) < 10) {
            points.push(new THREE.Vector2(p.x, p.y));
          }
        }
        if (points.length > 1) {
          const path = new THREE.Path(points);
          const geometry = new THREE.BufferGeometry().setFromPoints(path.getPoints(50));
          const material = new THREE.LineBasicMaterial({ color: 0x334455 });
          scene.add(new THREE.Line(geometry, material));
        }
      }

      // Latitude lines
      for (let phi = Math.PI / 6; phi < Math.PI; phi += Math.PI / 6) {
        const points: THREE.Vector2[] = [];
        for (let theta = -Math.PI; theta <= Math.PI; theta += 0.05) {
          const p = projection.project(theta, phi);
          if (isFinite(p.x) && isFinite(p.y) && Math.abs(p.y) < 10) {
            points.push(new THREE.Vector2(p.x, p.y));
          }
        }
        if (points.length > 1) {
          const path = new THREE.Path(points);
          const geometry = new THREE.BufferGeometry().setFromPoints(path.getPoints(50));
          const material = new THREE.LineBasicMaterial({ color: 0x334455 });
          scene.add(new THREE.Line(geometry, material));
        }
      }
    }

    // Draw Tissot indicatrices
    if (showTissot) {
      const tissotRadius = 0.15;

      for (let theta = -Math.PI + Math.PI / 4; theta < Math.PI; theta += Math.PI / 2) {
        for (let phi = Math.PI / 4; phi < Math.PI; phi += Math.PI / 4) {
          const ellipsePoints = computeTissotEllipse(projection, theta, phi, tissotRadius);

          // Check if points are valid
          const validPoints = ellipsePoints.filter(
            (p) => isFinite(p.x) && isFinite(p.y) && Math.abs(p.y) < 10
          );

          if (validPoints.length > 3) {
            // Draw filled ellipse
            const shape = new THREE.Shape(validPoints);
            const shapeGeom = new THREE.ShapeGeometry(shape);
            const shapeMat = new THREE.MeshBasicMaterial({
              color: 0xff6600,
              transparent: true,
              opacity: 0.4,
            });
            scene.add(new THREE.Mesh(shapeGeom, shapeMat));

            // Draw outline
            const outlineGeom = new THREE.BufferGeometry().setFromPoints(validPoints);
            const outlineMat = new THREE.LineBasicMaterial({ color: 0xff8800 });
            scene.add(new THREE.Line(outlineGeom, outlineMat));
          }
        }
      }
    }

    // Draw equator
    const equatorPoints: THREE.Vector2[] = [];
    for (let theta = -Math.PI; theta <= Math.PI; theta += 0.02) {
      const p = projection.project(theta, Math.PI / 2);
      if (isFinite(p.x) && isFinite(p.y)) {
        equatorPoints.push(new THREE.Vector2(p.x, p.y));
      }
    }
    if (equatorPoints.length > 1) {
      const equatorGeom = new THREE.BufferGeometry().setFromPoints(equatorPoints);
      const equatorMat = new THREE.LineBasicMaterial({ color: 0x00aaaa, linewidth: 2 });
      scene.add(new THREE.Line(equatorGeom, equatorMat));
    }
  }, [currentProjection, showGrid, showTissot]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    return setupScene(container);
  }, [setupScene]);

  useEffect(() => {
    updateScene();
  }, [updateScene]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div ref={containerRef} className="w-full" style={{ height: 400 }} />

      <div className="p-4 border-t border-border space-y-4">
        {/* Projection selector */}
        <div className="flex flex-wrap gap-2">
          {PROJECTIONS.map((p, idx) => (
            <ToggleButton
              pressed={idx === projectionIndex}
              onPressedChange={() => setProjectionIndex(idx)}
              size="default"
              key={p.name}
            >
              {p.name}
            </ToggleButton>
          ))}
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground italic">
          {currentProjection.description}
        </p>

        {/* Controls */}
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={showGrid}
              onChange={(e) => setShowGrid(e.target.checked)}
              className="rounded"
            />
            Show Grid
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input
              type="checkbox"
              checked={showTissot}
              onChange={(e) => setShowTissot(e.target.checked)}
              className="rounded"
            />
            Tissot Indicatrix
          </label>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-orange-500 opacity-50" />
            <span className="text-muted-foreground">
              Tissot ellipse (circles on sphere)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-1 bg-cyan-500" />
            <span className="text-muted-foreground">Equator</span>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          The <strong>Tissot indicatrix</strong> shows how the map distorts small circles on the
          sphere. No flat map can preserve both shape (K changes!) and area everywhere.
        </p>
      </div>
    </div>
  );
}
