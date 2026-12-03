'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeObject3D } from '@/components/shared/disposeThree';

interface MinimalSurfaceEntry {
  key: string;
  label: string;
  genus: number;
  ends: string;
  numEnds: number;
  year: number;
  description: string;
  generate: (res: number) => { positions: number[]; normals: number[] };
}

function parametricMesh(
  fn: (u: number, v: number) => [number, number, number],
  uRange: [number, number], vRange: [number, number], res: number
) {
  const positions: number[] = [];
  const normals: number[] = [];
  for (let iu = 0; iu < res; iu++) {
    for (let iv = 0; iv < res; iv++) {
      for (let tri = 0; tri < 2; tri++) {
        const offsets = tri === 0 ? [[0,0],[1,0],[0,1]] : [[1,0],[1,1],[0,1]];
        for (const [du, dv] of offsets) {
          const u = uRange[0] + ((iu + du) / res) * (uRange[1] - uRange[0]);
          const v = vRange[0] + ((iv + dv) / res) * (vRange[1] - vRange[0]);
          const [x, y, z] = fn(u, v);
          positions.push(x, y, z);
          const h = 0.001;
          const [xu, yu, zu] = fn(u + h, v);
          const [xv, yv, zv] = fn(u, v + h);
          const su = [xu - x, yu - y, zu - z];
          const sv = [xv - x, yv - y, zv - z];
          const nx = su[1] * sv[2] - su[2] * sv[1];
          const ny = su[2] * sv[0] - su[0] * sv[2];
          const nz = su[0] * sv[1] - su[1] * sv[0];
          const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          normals.push(nx / len, ny / len, nz / len);
        }
      }
    }
  }
  return { positions, normals };
}

const SURFACES: MinimalSurfaceEntry[] = [
  {
    key: 'catenoid',
    label: 'Catenoid',
    genus: 0,
    ends: '2 catenoidal',
    numEnds: 2,
    year: 1744,
    description: 'The first non-trivial minimal surface, discovered by Euler',
    generate: (res) => parametricMesh(
      (u, v) => [Math.cosh(v) * Math.cos(u), v * 1.5, Math.cosh(v) * Math.sin(u)],
      [0, Math.PI * 2], [-1.5, 1.5], res
    ),
  },
  {
    key: 'helicoid',
    label: 'Helicoid',
    genus: 0,
    ends: '1 (simply connected)',
    numEnds: 1,
    year: 1776,
    description: 'Meusnier\'s ruled minimal surface — the only ruled minimal surface besides the plane',
    generate: (res) => parametricMesh(
      (u, v) => [Math.sinh(v) * Math.cos(u), u * 0.8, Math.sinh(v) * Math.sin(u)],
      [-Math.PI, Math.PI], [-1.2, 1.2], res
    ),
  },
  {
    key: 'enneper',
    label: 'Enneper',
    genus: 0,
    ends: '1 (self-intersecting)',
    numEnds: 1,
    year: 1864,
    description: 'Simplest Weierstrass example — g(z) = z, η = dz',
    generate: (res) => parametricMesh(
      (u, v) => {
        const s = 0.35;
        return [
          (u - u * u * u / 3 + u * v * v) * s,
          (u * u - v * v) * s,
          (v - v * v * v / 3 + v * u * u) * s,
        ];
      },
      [-1.8, 1.8], [-1.8, 1.8], res
    ),
  },
  {
    key: 'scherk',
    label: 'Scherk',
    genus: 0,
    ends: '4 planar',
    numEnds: 4,
    year: 1835,
    description: 'First doubly periodic minimal surface — z = ln(cos y / cos x)',
    generate: (res) => parametricMesh(
      (u, v) => [u, Math.log(Math.abs(Math.cos(v) / Math.cos(u)) + 0.001) * 0.5, v],
      [-1.3, 1.3], [-1.3, 1.3], res
    ),
  },
  {
    key: 'costa',
    label: 'Costa',
    genus: 1,
    ends: '3 (2 catenoidal + 1 planar)',
    numEnds: 3,
    year: 1984,
    description: 'First new complete embedded example since the 19th century — genus 1 with 3 ends',
    generate: (res) => {
      // Costa approximation using Weierstrass-like parametrization
      return parametricMesh(
        (u, v) => {
          const r = 0.3 + 1.5 * Math.abs(v);
          const twist = v * 0.5;
          const x = r * Math.cos(u + twist);
          const z = r * Math.sin(u + twist);
          const y = v * 2 + 0.3 * Math.sin(u * 2) * Math.exp(-v * v);
          // Add the handle (genus 1 feature)
          const handleR = 0.4 * Math.exp(-v * v * 3);
          const hx = x + handleR * Math.cos(u * 2 + Math.PI / 4);
          const hz = z + handleR * Math.sin(u * 2 + Math.PI / 4);
          return [hx, y, hz];
        },
        [0, Math.PI * 2], [-1.5, 1.5], res
      );
    },
  },
];

export function GenusGallery({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh | null;
    animationId: number;
  } | null>(null);

  const [selected, setSelected] = useState('catenoid');

  const buildMesh = useCallback((key: string): THREE.Mesh => {
    const entry = SURFACES.find(s => s.key === key) || SURFACES[0];
    const { positions, normals } = entry.generate(50);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    const mat = new THREE.MeshPhongMaterial({
      color: entry.genus === 0 ? 0x22d3ee : 0xa78bfa,
      side: THREE.DoubleSide,
      shininess: 60,
      transparent: true,
      opacity: 0.8,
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
    camera.position.set(4, 3, 4);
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

    sceneRef.current = { scene, camera, renderer, controls, mesh: null, animationId: 0 };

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

  const entry = SURFACES.find(s => s.key === selected) || SURFACES[0];

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {SURFACES.map((s) => (
          <button
            key={s.key}
            onClick={() => setSelected(s.key)}
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              selected === s.key
                ? s.genus === 0 ? 'bg-primary text-primary-foreground' : 'bg-violet-600 text-white'
                : 'bg-muted text-foreground/80 hover:bg-gray-300 dark:hover:bg-gray-600'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div
        ref={containerRef}
        className="w-full h-[400px] rounded-lg overflow-hidden border border-border"
      />

      <div className="bg-muted/50 rounded-md p-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-mono text-xs">
          <div>
            <span className="text-gray-500">Genus:</span>{' '}
            <span className={entry.genus === 0 ? 'text-module' : 'text-violet-600 dark:text-violet-400'}>
              {entry.genus}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Ends:</span>{' '}
            <span className="text-foreground/80">{entry.ends}</span>
          </div>
          <div>
            <span className="text-gray-500">Year:</span>{' '}
            <span className="text-foreground/80">{entry.year}</span>
          </div>
          <div>
            <span className="text-gray-500">χ:</span>{' '}
            <span className="text-foreground/80">{2 - 2 * entry.genus - entry.numEnds}</span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-2">{entry.description}</p>
      </div>
    </div>
  );
}
