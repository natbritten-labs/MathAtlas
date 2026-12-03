'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { FAMOUS_SURFACES, partialU, partialV } from '@/lib/differential-geometry/surfaces';
import { computeFirstFundamentalForm } from '@/lib/differential-geometry/curvature';
import { ParametricSurface, vec3 } from '@/lib/differential-geometry/types';

interface MetricTensorDemoProps {
  className?: string;
}

const SURFACE_OPTIONS = [
  { key: 'sphere', label: 'Sphere' },
  { key: 'torus', label: 'Torus' },
  { key: 'paraboloid', label: 'Paraboloid' },
  { key: 'saddle', label: 'Saddle' },
  { key: 'cylinder', label: 'Cylinder' },
];

export function MetricTensorDemo({ className = '' }: MetricTensorDemoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    surfaceMesh: THREE.Mesh | null;
    metricEllipse: THREE.Line | null;
    suArrow: THREE.Group | null;
    svArrow: THREE.Group | null;
    contactPoint: THREE.Mesh | null;
    animationId: number;
    raycaster: THREE.Raycaster;
  } | null>(null);

  const [selectedSurface, setSelectedSurface] = useState('sphere');
  const selectedSurfaceRef = useRef(selectedSurface);
  useEffect(() => { selectedSurfaceRef.current = selectedSurface; }, [selectedSurface]);
  const [metricData, setMetricData] = useState<{
    E: number;
    F: number;
    G: number;
    u: number;
    v: number;
    det: number;
  } | null>(null);

  // Create arrow helper
  const createArrow = useCallback((color: number, length: number = 0.5): THREE.Group => {
    const group = new THREE.Group();
    const shaftGeom = new THREE.CylinderGeometry(0.012, 0.012, length * 0.85, 8);
    const shaftMat = new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.4 });
    const shaft = new THREE.Mesh(shaftGeom, shaftMat);
    shaft.position.y = length * 0.425;
    group.add(shaft);

    const headGeom = new THREE.ConeGeometry(0.035, length * 0.15, 12);
    const head = new THREE.Mesh(headGeom, shaftMat);
    head.position.y = length * 0.925;
    group.add(head);
    return group;
  }, []);

  // Create metric ellipse visualization
  const createMetricEllipse = useCallback((E: number, F: number, G: number): THREE.Line => {
    const points: THREE.Vector3[] = [];
    const segments = 64;

    // The metric tensor defines an inner product: |v|² = E*du² + 2F*du*dv + G*dv²
    // We'll draw the "unit circle" in the metric, which becomes an ellipse in parameter space
    // For visualization, we scale this to be visible
    const scale = 0.15;

    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      // Unit vector in direction theta (in parameter space)
      const du = Math.cos(theta);
      const dv = Math.sin(theta);
      // Metric length squared
      const lenSq = E * du * du + 2 * F * du * dv + G * dv * dv;
      // Normalize to unit length in metric, then scale for visibility
      const r = scale / Math.sqrt(Math.max(lenSq, 0.001));
      points.push(new THREE.Vector3(du * r, 0, dv * r));
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ color: 0xfbbf24, linewidth: 2 });
    return new THREE.Line(geometry, material);
  }, []);

  // Create surface mesh
  const createSurfaceMesh = useCallback((surface: ParametricSurface): THREE.Mesh => {
    const [uMin, uMax] = surface.uDomain;
    const [vMin, vMax] = surface.vDomain;
    const resolution = 48;

    const geometry = new THREE.BufferGeometry();
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= resolution; i++) {
      const u = uMin + (i / resolution) * (uMax - uMin);
      for (let j = 0; j <= resolution; j++) {
        const v = vMin + (j / resolution) * (vMax - vMin);
        const pos = surface.position(u, v);
        positions.push(pos.x, pos.y, pos.z);

        const Su = partialU(surface, u, v);
        const Sv = partialV(surface, u, v);
        const n = vec3.normalize(vec3.cross(Su, Sv));
        normals.push(n.x, n.y, n.z);
        uvs.push(i / resolution, j / resolution);
      }
    }

    for (let i = 0; i < resolution; i++) {
      for (let j = 0; j < resolution; j++) {
        const a = i * (resolution + 1) + j;
        const b = a + 1;
        const c = a + (resolution + 1);
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);

    const material = new THREE.MeshStandardMaterial({
      color: 0x6366f1,
      metalness: 0.2,
      roughness: 0.6,
      side: THREE.DoubleSide,
    });

    return new THREE.Mesh(geometry, material);
  }, []);

  // Update metric visualization at a point
  const updateMetricVisualization = useCallback(
    (surface: ParametricSurface, u: number, v: number) => {
      if (!sceneRef.current) return;

      const { scene, metricEllipse: oldEllipse, suArrow, svArrow, contactPoint } = sceneRef.current;

      const pos = surface.position(u, v);
      const Su = partialU(surface, u, v);
      const Sv = partialV(surface, u, v);
      const normal = vec3.normalize(vec3.cross(Su, Sv));
      const ff = computeFirstFundamentalForm(surface, u, v);

      const origin = new THREE.Vector3(pos.x, pos.y, pos.z);

      // Contact point
      if (contactPoint) {
        contactPoint.position.copy(origin);
        contactPoint.visible = true;
      }

      // Remove old ellipse
      if (oldEllipse) {
        scene.remove(oldEllipse);
        disposeObject3D(oldEllipse);
      }

      // Create new metric ellipse
      const newEllipse = createMetricEllipse(ff.E, ff.F, ff.G);
      newEllipse.position.copy(origin);

      // Orient ellipse to lie in tangent plane
      const normalVec = new THREE.Vector3(normal.x, normal.y, normal.z);
      const suVec = new THREE.Vector3(Su.x, Su.y, Su.z).normalize();
      const svVec = new THREE.Vector3(Sv.x, Sv.y, Sv.z).normalize();

      // Create rotation matrix from tangent plane basis
      const matrix = new THREE.Matrix4();
      matrix.makeBasis(suVec, normalVec, svVec);
      newEllipse.setRotationFromMatrix(matrix);

      scene.add(newEllipse);
      sceneRef.current.metricEllipse = newEllipse;

      // Update arrows
      const scale = 0.4;
      const suLen = vec3.length(Su);
      const svLen = vec3.length(Sv);

      if (suArrow) {
        suArrow.position.copy(origin);
        const dir = new THREE.Vector3(Su.x / suLen, Su.y / suLen, Su.z / suLen);
        const up = new THREE.Vector3(0, 1, 0);
        const quat = new THREE.Quaternion().setFromUnitVectors(up, dir);
        suArrow.setRotationFromQuaternion(quat);
        suArrow.scale.setScalar(scale);
        suArrow.visible = true;
      }

      if (svArrow) {
        svArrow.position.copy(origin);
        const dir = new THREE.Vector3(Sv.x / svLen, Sv.y / svLen, Sv.z / svLen);
        const up = new THREE.Vector3(0, 1, 0);
        const quat = new THREE.Quaternion().setFromUnitVectors(up, dir);
        svArrow.setRotationFromQuaternion(quat);
        svArrow.scale.setScalar(scale);
        svArrow.visible = true;
      }

      setMetricData({
        E: ff.E,
        F: ff.F,
        G: ff.G,
        u,
        v,
        det: ff.E * ff.G - ff.F * ff.F,
      });
    },
    [createMetricEllipse]
  );

  // Initialize scene
  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(3, 2, 3);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(5, 10, 5);
    scene.add(dirLight);

    // Contact point
    const pointGeom = new THREE.SphereGeometry(0.05, 16, 16);
    const pointMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const contactPoint = new THREE.Mesh(pointGeom, pointMat);
    contactPoint.visible = false;
    scene.add(contactPoint);

    // Arrows
    const suArrow = createArrow(0x06b6d4);
    const svArrow = createArrow(0xec4899);
    suArrow.visible = false;
    svArrow.visible = false;
    scene.add(suArrow, svArrow);

    const raycaster = new THREE.Raycaster();

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      surfaceMesh: null,
      metricEllipse: null,
      suArrow,
      svArrow,
      contactPoint,
      animationId: 0,
      raycaster,
    };

    // Click handler
    const handleClick = (event: MouseEvent) => {
      if (!sceneRef.current?.surfaceMesh) return;

      const rect = container.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
      );

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObject(sceneRef.current.surfaceMesh);

      if (intersects.length > 0 && intersects[0].uv) {
        const uv = intersects[0].uv;
        const surface = FAMOUS_SURFACES[selectedSurfaceRef.current];
        const [uMin, uMax] = surface.uDomain;
        const [vMin, vMax] = surface.vDomain;
        const u = uMin + uv.x * (uMax - uMin);
        const v = vMin + uv.y * (vMax - vMin);

        updateMetricVisualization(surface, u, v);
      }
    };

    container.addEventListener('click', handleClick);

    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();
      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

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
      container.removeEventListener('click', handleClick);
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        sceneRef.current = null;
      }
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, [createArrow, updateMetricVisualization]);

  // Update surface
  useEffect(() => {
    if (!sceneRef.current) return;
    const { scene, surfaceMesh: oldMesh } = sceneRef.current;

    if (oldMesh) {
      scene.remove(oldMesh);
      disposeObject3D(oldMesh);
    }

    const surface = FAMOUS_SURFACES[selectedSurface];
    if (surface) {
      const mesh = createSurfaceMesh(surface);
      scene.add(mesh);
      sceneRef.current.surfaceMesh = mesh;

      // Hide visualization when surface changes
      if (sceneRef.current.metricEllipse) {
        scene.remove(sceneRef.current.metricEllipse);
        disposeObject3D(sceneRef.current.metricEllipse);
        sceneRef.current.metricEllipse = null;
      }
      if (sceneRef.current.suArrow) sceneRef.current.suArrow.visible = false;
      if (sceneRef.current.svArrow) sceneRef.current.svArrow.visible = false;
      if (sceneRef.current.contactPoint) sceneRef.current.contactPoint.visible = false;
      setMetricData(null);
    }
  }, [selectedSurface, createSurfaceMesh]);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Surface
          </label>
          <select
            value={selectedSurface}
            onChange={(e) => setSelectedSurface(e.target.value)}
            className="w-full px-3 py-2 bg-card border border-border rounded-md"
          >
            {SURFACE_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>{opt.label}</option>
            ))}
          </select>
        </div>
        <div className="text-sm text-muted-foreground">
          Click on the surface to see the metric at that point
        </div>
      </div>

      {/* 3D Viewer */}
      <div className="relative">
        <div
          ref={containerRef}
          className="w-full h-[420px] rounded-lg overflow-hidden border border-border cursor-pointer"
        />

        {/* Metric data overlay */}
        {metricData && (
          <div className="absolute top-4 right-4 bg-black/85 text-white px-4 py-3 rounded-lg font-mono text-sm">
            <div className="text-amber-400 font-semibold mb-2">First Fundamental Form</div>
            <div className="grid grid-cols-3 gap-x-3 gap-y-1">
              <div>E = {metricData.E.toFixed(3)}</div>
              <div>F = {metricData.F.toFixed(3)}</div>
              <div>G = {metricData.G.toFixed(3)}</div>
            </div>
            <div className="mt-2 pt-2 border-t border-gray-600 text-gray-400 text-xs">
              det = EG - F² = {metricData.det.toFixed(4)}
            </div>
            <div className="text-gray-500 text-xs mt-1">
              at (u, v) = ({metricData.u.toFixed(2)}, {metricData.v.toFixed(2)})
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-cyan-500" />
          <span className="text-muted-foreground">S<sub>u</sub> direction</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-pink-500" />
          <span className="text-muted-foreground">S<sub>v</sub> direction</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 rounded bg-amber-400" />
          <span className="text-muted-foreground">Metric ellipse (unit circle in metric)</span>
        </div>
      </div>
    </div>
  );
}
