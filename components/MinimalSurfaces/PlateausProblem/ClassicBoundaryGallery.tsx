'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  triangulateBoundary,
  relaxMesh,
  computeNormals,
  meshArea,
  circleBoundary,
  squareBoundary,
  wavyLoopBoundary,
  twoCirclesBoundary,
  type Vec3,
  type PlateauMesh,
} from '@/lib/minimal-surfaces/soap-physics';
import { ToggleButton } from '@/components/shared/DemoControls';

interface BoundaryPreset {
  key: string;
  label: string;
  description: string;
  boundary: () => Vec3[];
  subdivisions: number;
}

const PRESETS: BoundaryPreset[] = [
  {
    key: 'circle',
    label: 'Circle → Flat Disk',
    description: 'A flat disk is the minimal surface spanning a circle',
    boundary: () => circleBoundary(32, 2),
    subdivisions: 4,
  },
  {
    key: 'square',
    label: 'Square → Saddle',
    description: 'A square boundary produces a saddle-shaped minimal surface',
    boundary: () => squareBoundary(32, 2),
    subdivisions: 4,
  },
  {
    key: 'wavy-loop',
    label: 'Wavy Loop → Rippled Disk',
    description: 'A three-lobed wavy loop produces a rippled disk with threefold symmetry',
    boundary: () => wavyLoopBoundary(48, 2),
    subdivisions: 4,
  },
  {
    key: 'two-circles',
    label: 'Two Circles → Catenoid',
    description: 'Two parallel circles are spanned by a catenoid',
    boundary: () => twoCirclesBoundary(24, 1.5, 2.5),
    subdivisions: 3,
  },
];

export function ClassicBoundaryGallery({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    surfaceGroup: THREE.Group;
    wireGroup: THREE.Group;
    animationId: number;
  } | null>(null);

  const [selectedPreset, setSelectedPreset] = useState('circle');
  const [area, setArea] = useState(0);
  const [isRelaxing, setIsRelaxing] = useState(false);
  const meshRef = useRef<PlateauMesh | null>(null);

  const clearGroups = useCallback(() => {
    if (!sceneRef.current) return;
    for (const group of [sceneRef.current.surfaceGroup, sceneRef.current.wireGroup]) {
      while (group.children.length > 0) {
        const child = group.children[0];
        if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material.dispose();
          }
        }
        group.remove(child);
      }
    }
  }, []);

  const renderSurface = useCallback((mesh: PlateauMesh) => {
    if (!sceneRef.current) return;
    const { surfaceGroup } = sceneRef.current;

    // Clear previous surface
    while (surfaceGroup.children.length > 0) {
      const child = surfaceGroup.children[0];
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }
      surfaceGroup.remove(child);
    }

    const normals = computeNormals(mesh);
    const positions: number[] = [];
    const norms: number[] = [];

    for (const [a, b, c] of mesh.faces) {
      for (const idx of [a, b, c]) {
        positions.push(mesh.vertices[idx].x, mesh.vertices[idx].y, mesh.vertices[idx].z);
        norms.push(normals[idx].x, normals[idx].y, normals[idx].z);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));

    const mat = new THREE.MeshPhongMaterial({
      color: 0x22d3ee,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
      shininess: 80,
    });

    surfaceGroup.add(new THREE.Mesh(geo, mat));
    setArea(meshArea(mesh));
  }, []);

  const renderBoundary = useCallback((boundary: Vec3[]) => {
    if (!sceneRef.current) return;
    const { wireGroup } = sceneRef.current;

    const pts = boundary.map(v => new THREE.Vector3(v.x, v.y, v.z));
    pts.push(pts[0].clone()); // close the loop

    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: 0xf97316, linewidth: 2 });
    wireGroup.add(new THREE.Line(geo, mat));

    // Vertex spheres
    for (const v of boundary) {
      const sphereGeo = new THREE.SphereGeometry(0.06, 6, 6);
      const sphereMat = new THREE.MeshBasicMaterial({ color: 0xfb923c });
      const sphere = new THREE.Mesh(sphereGeo, sphereMat);
      sphere.position.set(v.x, v.y, v.z);
      wireGroup.add(sphere);
    }
  }, []);

  const loadPreset = useCallback((key: string) => {
    const preset = PRESETS.find(p => p.key === key);
    if (!preset) return;

    clearGroups();
    const boundary = preset.boundary();
    renderBoundary(boundary);

    const mesh = triangulateBoundary(boundary, preset.subdivisions);
    meshRef.current = mesh;
    renderSurface(mesh);
    setIsRelaxing(true);
  }, [clearGroups, renderBoundary, renderSurface]);

  // Relaxation animation
  useEffect(() => {
    if (!isRelaxing || !meshRef.current) return;
    let steps = 0;

    const interval = setInterval(() => {
      if (!meshRef.current) return;
      meshRef.current = relaxMesh(meshRef.current, 5, 0.4);
      renderSurface(meshRef.current);
      steps += 5;
      if (steps >= 100) {
        setIsRelaxing(false);
      }
    }, 30);

    return () => clearInterval(interval);
  }, [isRelaxing, renderSurface]);

  // Initialize scene
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 450;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(5, 4, 5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.5;

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const light = new THREE.DirectionalLight(0xffffff, 0.7);
    light.position.set(5, 8, 5);
    scene.add(light);
    const light2 = new THREE.DirectionalLight(0x8ecae6, 0.3);
    light2.position.set(-5, 2, -5);
    scene.add(light2);

    const surfaceGroup = new THREE.Group();
    const wireGroup = new THREE.Group();
    scene.add(surfaceGroup);
    scene.add(wireGroup);

    sceneRef.current = {
      scene, camera, renderer, controls, surfaceGroup, wireGroup, animationId: 0,
    };

    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();
      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

    loadPreset('circle');

    const handleResize = () => {
      if (!containerRef.current || !sceneRef.current) return;
      const w = containerRef.current.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        renderer.dispose();
        container.removeChild(renderer.domElement);
        sceneRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <ToggleButton
            pressed={selectedPreset === preset.key}
            onPressedChange={() => {
              setSelectedPreset(preset.key);
              loadPreset(preset.key);
            }}
            size="default"
            key={preset.key}
          >
            {preset.label}
          </ToggleButton>
        ))}
      </div>

      <div
        ref={containerRef}
        className="w-full h-[450px] rounded-lg overflow-hidden border border-border"
      />

      <div className="flex flex-wrap gap-6">
        <div className="text-sm text-muted-foreground">
          Area: <span className="font-mono text-module">{area.toFixed(3)}</span>
        </div>
        <div className="text-sm text-muted-foreground">
          {PRESETS.find(p => p.key === selectedPreset)?.description}
        </div>
      </div>
    </div>
  );
}
