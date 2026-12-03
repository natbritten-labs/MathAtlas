'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FAMOUS_SURFACES, partialU, partialV, surfaceNormal } from '@/lib/differential-geometry/surfaces';
import { computeFundamentalForms, normalCurvature, principalCurvatures } from '@/lib/differential-geometry/curvature';
import { ParametricSurface } from '@/lib/differential-geometry/types';
import { RangeInput } from '@/components/shared/DemoControls';
import { disposeObject3D } from '@/components/shared/disposeThree';

interface NormalCurvatureDemoProps {
  className?: string;
}

const SURFACE_OPTIONS = [
  { key: 'sphere', label: 'Sphere' },
  { key: 'torus', label: 'Torus' },
  { key: 'paraboloid', label: 'Paraboloid' },
  { key: 'saddle', label: 'Saddle' },
  { key: 'cylinder', label: 'Cylinder' },
];

export function NormalCurvatureDemo({ className = '' }: NormalCurvatureDemoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    surfaceMesh: THREE.Mesh | null;
    directionArrow: THREE.Group | null;
    normalPlane: THREE.Mesh | null;
    contactPoint: THREE.Mesh | null;
    curvatureArc: THREE.Line | null;
    animationId: number;
    raycaster: THREE.Raycaster;
    currentU: number;
    currentV: number;
  } | null>(null);

  const [selectedSurface, setSelectedSurface] = useState('torus');
  const [directionAngle, setDirectionAngle] = useState(0);
  const [curvatureData, setCurvatureData] = useState<{
    kn: number;
    k1: number;
    k2: number;
    L: number;
    M: number;
    N: number;
  } | null>(null);
  const [hasPoint, setHasPoint] = useState(false);
  const selectedSurfaceRef = useRef(selectedSurface);
  const directionAngleRef = useRef(directionAngle);
  useEffect(() => { selectedSurfaceRef.current = selectedSurface; }, [selectedSurface]);
  useEffect(() => { directionAngleRef.current = directionAngle; }, [directionAngle]);

  // Create arrow
  const createArrow = useCallback((color: number, length: number = 0.6): THREE.Group => {
    const group = new THREE.Group();
    const shaftGeom = new THREE.CylinderGeometry(0.015, 0.015, length * 0.85, 8);
    const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.4 });
    const shaft = new THREE.Mesh(shaftGeom, mat);
    shaft.position.y = length * 0.425;
    group.add(shaft);

    const headGeom = new THREE.ConeGeometry(0.04, length * 0.15, 12);
    const head = new THREE.Mesh(headGeom, mat);
    head.position.y = length * 0.925;
    group.add(head);
    return group;
  }, []);

  // Create surface mesh
  const createSurfaceMesh = useCallback((surface: ParametricSurface): THREE.Mesh => {
    const [uMin, uMax] = surface.uDomain;
    const [vMin, vMax] = surface.vDomain;
    const res = 48;

    const geometry = new THREE.BufferGeometry();
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= res; i++) {
      const u = uMin + (i / res) * (uMax - uMin);
      for (let j = 0; j <= res; j++) {
        const v = vMin + (j / res) * (vMax - vMin);
        const pos = surface.position(u, v);
        positions.push(pos.x, pos.y, pos.z);

        const n = surfaceNormal(surface, u, v);
        normals.push(n.x, n.y, n.z);
        uvs.push(i / res, j / res);
      }
    }

    for (let i = 0; i < res; i++) {
      for (let j = 0; j < res; j++) {
        const a = i * (res + 1) + j;
        indices.push(a, a + 1, a + res + 1, a + 1, a + res + 2, a + res + 1);
      }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);

    return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color: 0x6366f1,
      metalness: 0.2,
      roughness: 0.6,
      side: THREE.DoubleSide,
    }));
  }, []);

  // Update direction visualization
  const updateDirectionVisualization = useCallback(
    (surface: ParametricSurface, u: number, v: number, angle: number) => {
      if (!sceneRef.current) return;

      const { scene, directionArrow, normalPlane, contactPoint, curvatureArc: oldArc } = sceneRef.current;

      const pos = surface.position(u, v);
      const Su = partialU(surface, u, v);
      const Sv = partialV(surface, u, v);
      const N = surfaceNormal(surface, u, v);
      const forms = computeFundamentalForms(surface, u, v);
      const [k1, k2] = principalCurvatures(forms);

      const origin = new THREE.Vector3(pos.x, pos.y, pos.z);
      const normalVec = new THREE.Vector3(N.x, N.y, N.z);

      // Direction in parameter space
      const du = Math.cos(angle);
      const dv = Math.sin(angle);

      // Direction in 3D (tangent vector)
      const dirVec = new THREE.Vector3(
        Su.x * du + Sv.x * dv,
        Su.y * du + Sv.y * dv,
        Su.z * du + Sv.z * dv
      ).normalize();

      // Normal curvature in this direction
      const kn = normalCurvature(forms, { u: du, v: dv });

      // Update contact point
      if (contactPoint) {
        contactPoint.position.copy(origin);
        contactPoint.visible = true;
      }

      // Update direction arrow
      if (directionArrow) {
        directionArrow.position.copy(origin);
        const up = new THREE.Vector3(0, 1, 0);
        const quat = new THREE.Quaternion().setFromUnitVectors(up, dirVec);
        directionArrow.setRotationFromQuaternion(quat);
        directionArrow.scale.setScalar(0.5);
        directionArrow.visible = true;
      }

      // Update normal plane (perpendicular to surface, containing direction)
      if (normalPlane) {
        normalPlane.position.copy(origin);

        // The normal section plane contains the surface normal and the direction
        // Its normal is perpendicular to both
        const planeNormal = new THREE.Vector3().crossVectors(dirVec, normalVec).normalize();
        const up = new THREE.Vector3(0, 0, 1);
        const quat = new THREE.Quaternion().setFromUnitVectors(up, planeNormal);
        normalPlane.setRotationFromQuaternion(quat);
        normalPlane.visible = true;
      }

      // Create curvature arc to visualize the normal curvature
      if (oldArc) {
        scene.remove(oldArc);
        disposeObject3D(oldArc);
        sceneRef.current.curvatureArc = null;
      }

      if (Math.abs(kn) > 0.001) {
        const radius = Math.min(Math.abs(1 / kn), 5);
        const arcPoints: THREE.Vector3[] = [];
        const arcSegments = 32;
        const arcAngle = Math.min(Math.PI / 2, 0.5);

        // Create arc in the normal section plane
        for (let i = 0; i <= arcSegments; i++) {
          const t = (i / arcSegments - 0.5) * arcAngle * 2;
          const arcPoint = new THREE.Vector3()
            .copy(dirVec)
            .multiplyScalar(Math.sin(t) * radius)
            .add(normalVec.clone().multiplyScalar((kn > 0 ? -1 : 1) * (1 - Math.cos(t)) * radius))
            .add(origin);
          arcPoints.push(arcPoint);
        }

        const arcGeom = new THREE.BufferGeometry().setFromPoints(arcPoints);
        const arcMat = new THREE.LineBasicMaterial({
          color: kn > 0 ? 0xef4444 : 0x3b82f6,
          linewidth: 2,
        });
        const arc = new THREE.Line(arcGeom, arcMat);
        scene.add(arc);
        sceneRef.current.curvatureArc = arc;
      }

      setCurvatureData({
        kn,
        k1,
        k2,
        L: forms.second.L,
        M: forms.second.M,
        N: forms.second.N,
      });
    },
    []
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
    const contactPoint = new THREE.Mesh(pointGeom, new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
    contactPoint.visible = false;
    scene.add(contactPoint);

    // Direction arrow
    const directionArrow = createArrow(0x22c55e);
    directionArrow.visible = false;
    scene.add(directionArrow);

    // Normal section plane
    const planeGeom = new THREE.PlaneGeometry(1.5, 1.5);
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
    });
    const normalPlane = new THREE.Mesh(planeGeom, planeMat);
    normalPlane.visible = false;
    scene.add(normalPlane);

    const raycaster = new THREE.Raycaster();

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      surfaceMesh: null,
      directionArrow,
      normalPlane,
      contactPoint,
      curvatureArc: null,
      animationId: 0,
      raycaster,
      currentU: 0,
      currentV: 0,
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

        sceneRef.current.currentU = u;
        sceneRef.current.currentV = v;
        setHasPoint(true);

        updateDirectionVisualization(surface, u, v, directionAngleRef.current);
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
  }, [createArrow, updateDirectionVisualization]);

  // Update surface
  useEffect(() => {
    if (!sceneRef.current) return;
    const { scene, surfaceMesh: oldMesh, curvatureArc, directionArrow, normalPlane, contactPoint } = sceneRef.current;

    if (oldMesh) {
      scene.remove(oldMesh);
      disposeObject3D(oldMesh);
    }

    // Clear the previous surface's point selection
    if (curvatureArc) {
      scene.remove(curvatureArc);
      disposeObject3D(curvatureArc);
      sceneRef.current.curvatureArc = null;
    }
    if (directionArrow) directionArrow.visible = false;
    if (normalPlane) normalPlane.visible = false;
    if (contactPoint) contactPoint.visible = false;

    const surface = FAMOUS_SURFACES[selectedSurface];
    if (surface) {
      const mesh = createSurfaceMesh(surface);
      scene.add(mesh);
      sceneRef.current.surfaceMesh = mesh;
      setHasPoint(false);
      setCurvatureData(null);
    }
  }, [selectedSurface, createSurfaceMesh]);

  // Update direction when angle changes
  useEffect(() => {
    if (!sceneRef.current || !hasPoint) return;
    const surface = FAMOUS_SURFACES[selectedSurface];
    if (surface) {
      updateDirectionVisualization(
        surface,
        sceneRef.current.currentU,
        sceneRef.current.currentV,
        directionAngle
      );
    }
  }, [directionAngle, hasPoint, selectedSurface, updateDirectionVisualization]);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[180px]">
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

        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Direction: {(directionAngle * 180 / Math.PI).toFixed(0)}°
          </label>
          <RangeInput
            min={0}
            max={Math.PI * 2}
            step={0.05}
            value={directionAngle}
            onChange={(e) => setDirectionAngle(Number(e.target.value))}
            className="w-full"
            disabled={!hasPoint}
          />
        </div>
      </div>

      {/* 3D Viewer */}
      <div className="relative">
        <div
          ref={containerRef}
          className="w-full h-[420px] rounded-lg overflow-hidden border border-border cursor-pointer"
        />

        {/* Info overlay */}
        {curvatureData && (
          <div className="absolute top-4 right-4 bg-black/85 text-white px-4 py-3 rounded-lg font-mono text-sm">
            <div className="text-cyan-400 font-semibold mb-2">Second Fundamental Form</div>
            <div className="grid grid-cols-3 gap-x-3 gap-y-1 text-xs">
              <div>L = {curvatureData.L.toFixed(3)}</div>
              <div>M = {curvatureData.M.toFixed(3)}</div>
              <div>N = {curvatureData.N.toFixed(3)}</div>
            </div>
            <div className="mt-3 pt-2 border-t border-gray-600">
              <div className={curvatureData.kn >= 0 ? 'text-red-400' : 'text-blue-400'}>
                κ<sub>n</sub> = {curvatureData.kn.toFixed(4)}
              </div>
              <div className="text-gray-400 text-xs mt-1">
                Principal: k₁={curvatureData.k1.toFixed(3)}, k₂={curvatureData.k2.toFixed(3)}
              </div>
            </div>
          </div>
        )}

        {!hasPoint && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-black/60 text-white px-4 py-2 rounded-lg text-sm">
              Click on the surface to select a point
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-green-500" />
          <span className="text-muted-foreground">Direction (rotate with slider)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 rounded bg-red-500" />
          <span className="text-muted-foreground">κ<sub>n</sub> &gt; 0 (bends toward normal)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 rounded bg-blue-500" />
          <span className="text-muted-foreground">κ<sub>n</sub> &lt; 0 (bends away)</span>
        </div>
      </div>
    </div>
  );
}
