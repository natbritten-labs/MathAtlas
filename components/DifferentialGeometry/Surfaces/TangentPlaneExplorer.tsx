'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { FAMOUS_SURFACES, partialU, partialV, surfaceNormal } from '@/lib/differential-geometry/surfaces';
import { ParametricSurface, vec3 } from '@/lib/differential-geometry/types';

interface TangentPlaneExplorerProps {
  className?: string;
}

const SURFACE_OPTIONS = [
  { key: 'sphere', label: 'Sphere' },
  { key: 'torus', label: 'Torus' },
  { key: 'paraboloid', label: 'Paraboloid' },
  { key: 'saddle', label: 'Saddle' },
  { key: 'enneper', label: 'Enneper' },
];

export function TangentPlaneExplorer({ className = '' }: TangentPlaneExplorerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    surfaceMesh: THREE.Mesh | null;
    tangentPlane: THREE.Mesh | null;
    suArrow: THREE.Group | null;
    svArrow: THREE.Group | null;
    normalArrow: THREE.Group | null;
    contactPoint: THREE.Mesh | null;
    animationId: number;
    raycaster: THREE.Raycaster;
  } | null>(null);

  const [selectedSurface, setSelectedSurface] = useState('sphere');
  const selectedSurfaceRef = useRef(selectedSurface);
  useEffect(() => { selectedSurfaceRef.current = selectedSurface; }, [selectedSurface]);
  const [tangentData, setTangentData] = useState<{
    u: number;
    v: number;
    position: { x: number; y: number; z: number };
  } | null>(null);

  // Create arrow
  const createArrow = useCallback((color: number, length: number = 0.8): THREE.Group => {
    const group = new THREE.Group();

    const shaftGeometry = new THREE.CylinderGeometry(0.015, 0.015, length * 0.85, 8);
    const shaftMaterial = new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.4 });
    const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);
    shaft.position.y = length * 0.425;
    group.add(shaft);

    const headGeometry = new THREE.ConeGeometry(0.04, length * 0.15, 12);
    const headMaterial = new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.4 });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = length * 0.925;
    group.add(head);

    return group;
  }, []);

  // Orient arrow along direction
  const orientArrow = (arrow: THREE.Group, origin: THREE.Vector3, direction: THREE.Vector3) => {
    arrow.position.copy(origin);
    const up = new THREE.Vector3(0, 1, 0);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, direction.clone().normalize());
    arrow.setRotationFromQuaternion(quaternion);
  };

  // Create surface mesh
  const createSurfaceMesh = useCallback((surface: ParametricSurface, resolution: number) => {
    const [uMin, uMax] = surface.uDomain;
    const [vMin, vMax] = surface.vDomain;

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

        const n = surfaceNormal(surface, u, v);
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

  // Update tangent plane visualization
  const updateTangentPlane = useCallback(
    (surface: ParametricSurface, u: number, v: number) => {
      if (!sceneRef.current) return;

      const { scene: _scene, tangentPlane, suArrow, svArrow, normalArrow, contactPoint } = sceneRef.current;

      const pos = surface.position(u, v);
      const Su = partialU(surface, u, v);
      const Sv = partialV(surface, u, v);
      const N = surfaceNormal(surface, u, v);

      const origin = new THREE.Vector3(pos.x, pos.y, pos.z);

      // Update contact point
      if (contactPoint) {
        contactPoint.position.copy(origin);
        contactPoint.visible = true;
      }

      // Update tangent plane
      if (tangentPlane) {
        tangentPlane.position.copy(origin);

        // Orient plane to be perpendicular to normal
        const up = new THREE.Vector3(0, 0, 1);
        const normalVec = new THREE.Vector3(N.x, N.y, N.z);
        const quaternion = new THREE.Quaternion();
        quaternion.setFromUnitVectors(up, normalVec);
        tangentPlane.setRotationFromQuaternion(quaternion);
        tangentPlane.visible = true;
      }

      // Normalize and scale tangent vectors for visualization
      const suLen = vec3.length(Su);
      const svLen = vec3.length(Sv);
      const scale = 0.6;

      const suDir = new THREE.Vector3(Su.x / suLen, Su.y / suLen, Su.z / suLen);
      const svDir = new THREE.Vector3(Sv.x / svLen, Sv.y / svLen, Sv.z / svLen);
      const nDir = new THREE.Vector3(N.x, N.y, N.z);

      // Update arrows
      if (suArrow) {
        orientArrow(suArrow, origin, suDir);
        suArrow.scale.setScalar(scale);
        suArrow.visible = true;
      }
      if (svArrow) {
        orientArrow(svArrow, origin, svDir);
        svArrow.scale.setScalar(scale);
        svArrow.visible = true;
      }
      if (normalArrow) {
        orientArrow(normalArrow, origin, nDir);
        normalArrow.scale.setScalar(scale * 0.8);
        normalArrow.visible = true;
      }

      setTangentData({ u, v, position: pos });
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
    controls.dampingFactor = 0.05;

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(5, 10, 5);
    scene.add(dirLight);
    scene.add(new THREE.DirectionalLight(0xffffff, 0.3).translateX(-5));

    // Tangent plane (semi-transparent)
    const planeGeometry = new THREE.PlaneGeometry(1.2, 1.2);
    const planeMaterial = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
    });
    const tangentPlane = new THREE.Mesh(planeGeometry, planeMaterial);
    tangentPlane.visible = false;
    scene.add(tangentPlane);

    // Plane border
    const borderGeometry = new THREE.EdgesGeometry(planeGeometry);
    const borderMaterial = new THREE.LineBasicMaterial({ color: 0x22d3ee, linewidth: 2 });
    const border = new THREE.LineSegments(borderGeometry, borderMaterial);
    tangentPlane.add(border);

    // Contact point
    const pointGeometry = new THREE.SphereGeometry(0.05, 16, 16);
    const pointMaterial = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const contactPoint = new THREE.Mesh(pointGeometry, pointMaterial);
    contactPoint.visible = false;
    scene.add(contactPoint);

    // Glow
    const glowGeometry = new THREE.SphereGeometry(0.08, 16, 16);
    const glowMaterial = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.4 });
    contactPoint.add(new THREE.Mesh(glowGeometry, glowMaterial));

    // Arrows
    const suArrow = createArrow(0x06b6d4); // Cyan - Su
    const svArrow = createArrow(0xec4899); // Pink - Sv
    const normalArrow = createArrow(0x22c55e); // Green - Normal
    suArrow.visible = false;
    svArrow.visible = false;
    normalArrow.visible = false;
    scene.add(suArrow, svArrow, normalArrow);

    const raycaster = new THREE.Raycaster();

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      surfaceMesh: null,
      tangentPlane,
      suArrow,
      svArrow,
      normalArrow,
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

        updateTangentPlane(surface, u, v);
      }
    };

    container.addEventListener('click', handleClick);

    // Animation
    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();
      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

    // Resize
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
  }, [createArrow, updateTangentPlane]);

  // Update surface mesh
  useEffect(() => {
    if (!sceneRef.current) return;
    const { scene, surfaceMesh: oldMesh } = sceneRef.current;

    if (oldMesh) {
      scene.remove(oldMesh);
      disposeObject3D(oldMesh);
    }

    const surface = FAMOUS_SURFACES[selectedSurface];
    if (surface) {
      const mesh = createSurfaceMesh(surface, 48);
      scene.add(mesh);
      sceneRef.current.surfaceMesh = mesh;

      // Hide tangent plane when surface changes
      if (sceneRef.current.tangentPlane) sceneRef.current.tangentPlane.visible = false;
      if (sceneRef.current.suArrow) sceneRef.current.suArrow.visible = false;
      if (sceneRef.current.svArrow) sceneRef.current.svArrow.visible = false;
      if (sceneRef.current.normalArrow) sceneRef.current.normalArrow.visible = false;
      if (sceneRef.current.contactPoint) sceneRef.current.contactPoint.visible = false;
      setTangentData(null);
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
          Click anywhere on the surface to see the tangent plane
        </div>
      </div>

      {/* 3D Viewer */}
      <div className="relative">
        <div
          ref={containerRef}
          className="w-full h-[420px] rounded-lg overflow-hidden border border-border cursor-pointer"
        />

        {/* Info overlay */}
        {tangentData && (
          <div className="absolute top-4 right-4 bg-black/80 text-white px-4 py-3 rounded-lg text-sm">
            <div className="text-gray-400 text-xs mb-1">Click Point</div>
            <div className="font-mono">
              u = {tangentData.u.toFixed(3)}, v = {tangentData.v.toFixed(3)}
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-cyan-500" />
          <span className="text-sm text-muted-foreground">
            <strong>S<sub>u</sub></strong> — Tangent in u-direction
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-pink-500" />
          <span className="text-sm text-muted-foreground">
            <strong>S<sub>v</sub></strong> — Tangent in v-direction
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-green-500" />
          <span className="text-sm text-muted-foreground">
            <strong>N</strong> — Surface normal
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-cyan-400/50" />
          <span className="text-sm text-muted-foreground">
            Tangent plane
          </span>
        </div>
      </div>
    </div>
  );
}
