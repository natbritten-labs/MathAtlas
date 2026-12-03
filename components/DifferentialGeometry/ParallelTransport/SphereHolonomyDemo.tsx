'use client';

import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput } from '@/components/shared/DemoControls';

// Great circle arc between two points on unit sphere
function greatCircleArc(
  start: THREE.Vector3,
  end: THREE.Vector3,
  segments: number
): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  const axis = new THREE.Vector3().crossVectors(start, end).normalize();
  const angle = start.angleTo(end);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const point = start.clone().applyAxisAngle(axis, angle * t);
    points.push(point);
  }

  return points;
}

// Compute spherical excess (area of spherical triangle = sum of angles - π)
function sphericalExcess(
  A: THREE.Vector3,
  B: THREE.Vector3,
  C: THREE.Vector3
): number {
  // Compute angles at each vertex using the tangent plane
  const angleA = A.clone().cross(B).angleTo(A.clone().cross(C));
  const angleB = B.clone().cross(C).angleTo(B.clone().cross(A));
  const angleC = C.clone().cross(A).angleTo(C.clone().cross(B));

  // Spherical excess = sum of angles - π
  return angleA + angleB + angleC - Math.PI;
}

// Parallel transport a vector along a great circle arc
function transportAlongArc(
  start: THREE.Vector3,
  end: THREE.Vector3,
  initialVector: THREE.Vector3
): THREE.Vector3 {
  // For great circles, parallel transport preserves the angle with the tangent
  const axis = new THREE.Vector3().crossVectors(start, end).normalize();
  const angle = start.angleTo(end);

  // Rotate the vector around the same axis
  return initialVector.clone().applyAxisAngle(axis, angle);
}

export function SphereHolonomyDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const frameRef = useRef<number>(0);

  // Triangle vertices in spherical coordinates (theta, phi)
  const [vertexA, setVertexA] = useState({ theta: 0, phi: Math.PI / 4 });
  const [vertexB, setVertexB] = useState({ theta: (2 * Math.PI) / 3, phi: Math.PI / 4 });
  const [vertexC, setVertexC] = useState({ theta: (4 * Math.PI) / 3, phi: Math.PI / 4 });

  // Convert spherical to Cartesian
  const toCartesian = (theta: number, phi: number): THREE.Vector3 => {
    return new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    );
  };

  // Compute triangle data
  const triangleData = useMemo(() => {
    const A = toCartesian(vertexA.theta, vertexA.phi);
    const B = toCartesian(vertexB.theta, vertexB.phi);
    const C = toCartesian(vertexC.theta, vertexC.phi);

    const arcAB = greatCircleArc(A, B, 30);
    const arcBC = greatCircleArc(B, C, 30);
    const arcCA = greatCircleArc(C, A, 30);

    const excess = sphericalExcess(A, B, C);

    // Parallel transport around the triangle
    // Start with a tangent vector at A
    const tangentA = new THREE.Vector3().crossVectors(A, new THREE.Vector3(0, 1, 0)).normalize();
    if (tangentA.length() < 0.1) {
      tangentA.set(1, 0, 0);
    }

    // Transport A -> B -> C -> A
    const vecAtB = transportAlongArc(A, B, tangentA);
    const vecAtC = transportAlongArc(B, C, vecAtB);
    const vecBack = transportAlongArc(C, A, vecAtC);

    // Compute the rotation angle (holonomy). angleTo is clamped to [0, π],
    // but the holonomy equals the spherical excess, which can exceed π for
    // large triangles — recover the full angle from the rotation's sign
    // about A and the traversal orientation
    const clampedAngle = tangentA.angleTo(vecBack);
    const rotationSign =
      new THREE.Vector3().crossVectors(tangentA, vecBack).dot(A) >= 0 ? 1 : -1;
    const orientation = A.dot(new THREE.Vector3().crossVectors(B, C)) >= 0 ? 1 : -1;
    let holonomyAngle = rotationSign * orientation * clampedAngle;
    if (holonomyAngle < 0) holonomyAngle += 2 * Math.PI;

    return {
      A,
      B,
      C,
      arcAB,
      arcBC,
      arcCA,
      excess,
      holonomyAngle,
      initialVector: tangentA,
      finalVector: vecBack,
    };
  }, [vertexA, vertexB, vertexC]);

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
    camera.position.set(2, 1.5, 2);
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

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
    directionalLight.position.set(3, 3, 3);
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

    // Clear existing
    const toRemove: THREE.Object3D[] = [];
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.ArrowHelper) {
        toRemove.push(obj);
      }
    });
    toRemove.forEach((obj) => scene.remove(obj));

    // Sphere (wireframe for reference)
    const sphereGeom = new THREE.SphereGeometry(1, 32, 32);
    const sphereMat = new THREE.MeshPhongMaterial({
      color: 0x2a3a4a,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
    });
    scene.add(new THREE.Mesh(sphereGeom, sphereMat));

    // Wireframe overlay
    const wireGeom = new THREE.SphereGeometry(1.001, 16, 16);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x4a5a6a,
      wireframe: true,
      transparent: true,
      opacity: 0.2,
    });
    scene.add(new THREE.Mesh(wireGeom, wireMat));

    const { A, B, C, arcAB, arcBC, arcCA, initialVector, finalVector } = triangleData;

    // Draw triangle edges
    const drawArc = (points: THREE.Vector3[], color: number) => {
      const geom = new THREE.BufferGeometry().setFromPoints(points);
      const mat = new THREE.LineBasicMaterial({ color, linewidth: 2 });
      scene.add(new THREE.Line(geom, mat));
    };

    drawArc(arcAB, 0xff4444);
    drawArc(arcBC, 0x44ff44);
    drawArc(arcCA, 0x4444ff);

    // Draw vertices
    const drawVertex = (pos: THREE.Vector3, color: number, _label: string) => {
      const geom = new THREE.SphereGeometry(0.05, 12, 12);
      const mat = new THREE.MeshBasicMaterial({ color });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.copy(pos);
      scene.add(mesh);
    };

    drawVertex(A, 0xff6666, 'A');
    drawVertex(B, 0x66ff66, 'B');
    drawVertex(C, 0x6666ff, 'C');

    // Draw initial vector at A (orange)
    const arrowInit = new THREE.ArrowHelper(
      initialVector,
      A.clone().multiplyScalar(1.02),
      0.4,
      0xff8800,
      0.1,
      0.06
    );
    scene.add(arrowInit);

    // Draw final vector at A (purple, after transport)
    const arrowFinal = new THREE.ArrowHelper(
      finalVector,
      A.clone().multiplyScalar(1.02),
      0.4,
      0xaa44ff,
      0.1,
      0.06
    );
    scene.add(arrowFinal);

    // Draw the filled triangle region (semi-transparent)
    const triangleGeom = new THREE.BufferGeometry();
    const triangleVerts = new Float32Array([
      A.x, A.y, A.z,
      B.x, B.y, B.z,
      C.x, C.y, C.z,
    ]);
    triangleGeom.setAttribute('position', new THREE.BufferAttribute(triangleVerts, 3));
    const triangleMat = new THREE.MeshBasicMaterial({
      color: 0xffff00,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
    });
    scene.add(new THREE.Mesh(triangleGeom, triangleMat));
  }, [triangleData]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    return setupScene(container);
  }, [setupScene]);

  useEffect(() => {
    updateScene();
  }, [updateScene]);

  const { excess, holonomyAngle } = triangleData;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div ref={containerRef} className="w-full" style={{ height: 450 }} />

      <div className="p-4 border-t border-border space-y-4">
        {/* Vertex controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-red-600 dark:text-red-400 mb-1">
              Vertex A (φ): {((vertexA.phi * 180) / Math.PI).toFixed(0)}°
            </label>
            <RangeInput
              min={0.1}
              max={Math.PI - 0.1}
              step={0.05}
              value={vertexA.phi}
              onChange={(e) => setVertexA({ ...vertexA, phi: Number(e.target.value) })}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-green-600 dark:text-green-400 mb-1">
              Vertex B (φ): {((vertexB.phi * 180) / Math.PI).toFixed(0)}°
            </label>
            <RangeInput
              min={0.1}
              max={Math.PI - 0.1}
              step={0.05}
              value={vertexB.phi}
              onChange={(e) => setVertexB({ ...vertexB, phi: Number(e.target.value) })}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-blue-600 dark:text-blue-400 mb-1">
              Vertex C (φ): {((vertexC.phi * 180) / Math.PI).toFixed(0)}°
            </label>
            <RangeInput
              min={0.1}
              max={Math.PI - 0.1}
              step={0.05}
              value={vertexC.phi}
              onChange={(e) => setVertexC({ ...vertexC, phi: Number(e.target.value) })}
              className="w-full"
            />
          </div>
        </div>

        {/* Results */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-yellow-50 dark:bg-yellow-900/30 rounded-lg p-4 text-center">
            <div className="text-sm text-yellow-600 dark:text-yellow-400">Spherical Excess (Area)</div>
            <div className="font-mono text-2xl text-yellow-700 dark:text-yellow-300">
              {((excess * 180) / Math.PI).toFixed(1)}°
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              = {excess.toFixed(4)} rad
            </div>
          </div>

          <div className="bg-purple-50 dark:bg-purple-900/30 rounded-lg p-4 text-center">
            <div className="text-sm text-purple-600 dark:text-purple-400">Holonomy Angle</div>
            <div className="font-mono text-2xl text-purple-700 dark:text-purple-300">
              {((holonomyAngle * 180) / Math.PI).toFixed(1)}°
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              = {holonomyAngle.toFixed(4)} rad
            </div>
          </div>
        </div>

        {/* Legend and explanation */}
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-1 bg-orange-500" />
            <span className="text-muted-foreground">Initial vector</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-1 bg-purple-500" />
            <span className="text-muted-foreground">After transport</span>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          <strong>Gauss-Bonnet:</strong> When you parallel transport a vector around a closed loop,
          it rotates by an angle equal to the enclosed <strong>Gaussian curvature × area</strong>.
          On a unit sphere (K = 1), this equals the spherical excess!
        </p>
      </div>
    </div>
  );
}
