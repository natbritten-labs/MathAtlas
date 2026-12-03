'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { ToggleButton } from '@/components/shared/DemoControls';

interface CMCSurface {
  key: string;
  label: string;
  description: string;
  generate: (res: number) => { positions: number[]; normals: number[] };
}

function computeNormal(
  surfaceFn: (u: number, v: number) => [number, number, number],
  u: number, v: number
): [number, number, number] {
  const h = 0.001;
  const [x0, y0, z0] = surfaceFn(u, v);
  const [xu, yu, zu] = surfaceFn(u + h, v);
  const [xv, yv, zv] = surfaceFn(u, v + h);
  const su = [xu - x0, yu - y0, zu - z0];
  const sv = [xv - x0, yv - y0, zv - z0];
  const nx = su[1] * sv[2] - su[2] * sv[1];
  const ny = su[2] * sv[0] - su[0] * sv[2];
  const nz = su[0] * sv[1] - su[1] * sv[0];
  const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
  return [nx / len, ny / len, nz / len];
}

function generateParametric(
  surfaceFn: (u: number, v: number) => [number, number, number],
  uRange: [number, number], vRange: [number, number], res: number
): { positions: number[]; normals: number[] } {
  const positions: number[] = [];
  const normals: number[] = [];

  for (let iu = 0; iu < res; iu++) {
    for (let iv = 0; iv < res; iv++) {
      for (let tri = 0; tri < 2; tri++) {
        const offsets = tri === 0
          ? [[0, 0], [1, 0], [0, 1]]
          : [[1, 0], [1, 1], [0, 1]];

        for (const [du, dv] of offsets) {
          const u = uRange[0] + ((iu + du) / res) * (uRange[1] - uRange[0]);
          const v = vRange[0] + ((iv + dv) / res) * (vRange[1] - vRange[0]);
          const [x, y, z] = surfaceFn(u, v);
          positions.push(x, y, z);
          const [nx, ny, nz] = computeNormal(surfaceFn, u, v);
          normals.push(nx, ny, nz);
        }
      }
    }
  }

  return { positions, normals };
}

const SURFACES: CMCSurface[] = [
  {
    key: 'sphere',
    label: 'Sphere',
    description: 'H = 1/R everywhere — the most symmetric CMC surface',
    generate: (res) => generateParametric(
      (u, v) => {
        const r = 1.5;
        return [r * Math.sin(v) * Math.cos(u), r * Math.cos(v), r * Math.sin(v) * Math.sin(u)];
      },
      [0, Math.PI * 2], [0.05, Math.PI - 0.05], res
    ),
  },
  {
    key: 'unduloid',
    label: 'Unduloid',
    description: 'Delaunay surface — rolling an ellipse generates the meridian',
    generate: (res) => generateParametric(
      (u, v) => {
        // Unduloid: surface of revolution with oscillating radius
        const a = 1.2, b = 0.6;
        const r = a + b * Math.cos(v * 2);
        return [r * Math.cos(u), v * 1.5 - 3, r * Math.sin(u)];
      },
      [0, Math.PI * 2], [0, 4], res
    ),
  },
  {
    key: 'nodoid',
    label: 'Nodoid',
    description: 'Self-intersecting Delaunay surface — rolling a hyperbola',
    generate: (res) => generateParametric(
      (u, v) => {
        const a = 0.8, b = 0.5;
        const r = a + b * Math.cos(v * 3);
        const y = v * 1.5 - 3 + 0.3 * Math.sin(v * 3);
        return [r * Math.cos(u), y, r * Math.sin(u)];
      },
      [0, Math.PI * 2], [0, 4], res
    ),
  },
  {
    key: 'wente-torus',
    label: 'Wente Torus',
    description: 'CMC torus — thought impossible until 1986',
    generate: (res) => generateParametric(
      (u, v) => {
        const R = 2, r = 0.8;
        // Wente-like torus with CMC deformation
        const rDeform = r + 0.15 * Math.sin(3 * u) * Math.cos(3 * v);
        return [
          (R + rDeform * Math.cos(v)) * Math.cos(u),
          rDeform * Math.sin(v),
          (R + rDeform * Math.cos(v)) * Math.sin(u),
        ];
      },
      [0, Math.PI * 2], [0, Math.PI * 2], res
    ),
  },
];

export function CMCSurfaceGallery({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh | null;
    animationId: number;
  } | null>(null);

  const [selected, setSelected] = useState('sphere');

  const buildMesh = useCallback((key: string): THREE.Mesh => {
    const surface = SURFACES.find(s => s.key === key) || SURFACES[0];
    const { positions, normals } = surface.generate(50);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));

    // Per-vertex curvature coloring
    const colors: number[] = [];
    for (let i = 0; i < positions.length; i += 3) {
      // Approximate curvature from normal variation (simplified)
      const ny = Math.abs(normals[i + 1]);
      // Color: more curved = brighter cyan
      const s = 0.7;
      const l = 0.3 + ny * 0.3;
      // HSL to RGB
      const c = (1 - Math.abs(2 * l - 1)) * s;
      const m = l - c / 2;
      colors.push(m, c + m, c + m); // cyan-ish
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const mat = new THREE.MeshPhongMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      shininess: 60,
      transparent: true,
      opacity: 0.85,
    });

    return new THREE.Mesh(geo, mat);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(5, 3, 5);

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

    // The selected surface mesh is added by the swap effect below

    sceneRef.current = {
      scene, camera, renderer, controls, mesh: null, animationId: 0,
    };

    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();
      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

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
        sceneRef.current = null;
      }
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  // Swap only the surface mesh when the selection changes
  useEffect(() => {
    const state = sceneRef.current;
    if (!state) return;
    if (state.mesh) {
      state.scene.remove(state.mesh);
      disposeObject3D(state.mesh);
    }
    const mesh = buildMesh(selected);
    state.scene.add(mesh);
    state.mesh = mesh;
  }, [selected, buildMesh]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {SURFACES.map((s) => (
          <ToggleButton
            pressed={selected === s.key}
            onPressedChange={() => setSelected(s.key)}
            size="default"
            key={s.key}
          >
            {s.label}
          </ToggleButton>
        ))}
      </div>

      <div
        ref={containerRef}
        className="w-full h-[400px] rounded-lg overflow-hidden border border-border"
      />

      <div className="text-sm text-muted-foreground">
        {SURFACES.find(s => s.key === selected)?.description}
      </div>
    </div>
  );
}
