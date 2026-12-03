'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { disposeObject3D } from '@/components/shared/disposeThree';

interface AssociateFamily {
  key: string;
  label: string;
  surface: (u: number, v: number, theta: number) => [number, number, number];
  uRange: [number, number];
  vRange: [number, number];
  at0: string;
  atPiOver2: string;
}

const FAMILIES: AssociateFamily[] = [
  {
    key: 'catenoid-helicoid',
    label: 'Catenoid ↔ Helicoid',
    at0: 'Catenoid',
    atPiOver2: 'Helicoid',
    surface: (u, v, theta) => [
      Math.cos(theta) * Math.cosh(v) * Math.cos(u) + Math.sin(theta) * Math.sinh(v) * Math.sin(u),
      Math.cos(theta) * v + Math.sin(theta) * u,
      Math.cos(theta) * Math.cosh(v) * Math.sin(u) - Math.sin(theta) * Math.sinh(v) * Math.cos(u),
    ],
    uRange: [0, Math.PI * 2],
    vRange: [-1.2, 1.2],
  },
  {
    key: 'enneper',
    label: 'Enneper Associate Family',
    at0: 'Enneper',
    atPiOver2: 'Rotated Enneper',
    surface: (u, v, theta) => {
      const ct = Math.cos(theta);
      const st = Math.sin(theta);
      const x1 = u - u * u * u / 3 + u * v * v;
      const y1 = u * u - v * v;
      const z1 = v - v * v * v / 3 + v * u * u;
      const x2 = -v + u * u * v - v * v * v / 3;
      const y2 = -2 * u * v;
      const z2 = u + u * u * u / 3 - u * v * v;
      const s = 0.4;
      return [
        (ct * x1 + st * x2) * s,
        (ct * y1 + st * y2) * s,
        (ct * z1 + st * z2) * s,
      ];
    },
    uRange: [-1.5, 1.5],
    vRange: [-1.5, 1.5],
  },
];

export function AssociateFamilyGeneralized({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh | null;
    animationId: number;
  } | null>(null);

  const [selectedFamily, setSelectedFamily] = useState('catenoid-helicoid');
  const [theta, setTheta] = useState(0);
  const [isAnimating, setIsAnimating] = useState(true);

  const thetaRef = useRef(theta);
  const isAnimatingRef = useRef(isAnimating);
  const selectedFamilyRef = useRef(selectedFamily);

  useEffect(() => { thetaRef.current = theta; }, [theta]);
  useEffect(() => { isAnimatingRef.current = isAnimating; }, [isAnimating]);
  useEffect(() => { selectedFamilyRef.current = selectedFamily; }, [selectedFamily]);

  const buildMesh = useCallback((familyKey: string, t: number): THREE.BufferGeometry => {
    const family = FAMILIES.find(f => f.key === familyKey) || FAMILIES[0];
    const res = 60;
    const positions: number[] = [];
    const normals: number[] = [];

    for (let iu = 0; iu < res; iu++) {
      for (let iv = 0; iv < res; iv++) {
        for (let tri = 0; tri < 2; tri++) {
          const offsets = tri === 0 ? [[0,0],[1,0],[0,1]] : [[1,0],[1,1],[0,1]];
          for (const [du, dv] of offsets) {
            const u = family.uRange[0] + ((iu + du) / res) * (family.uRange[1] - family.uRange[0]);
            const v = family.vRange[0] + ((iv + dv) / res) * (family.vRange[1] - family.vRange[0]);
            const [x, y, z] = family.surface(u, v, t);
            positions.push(x, y, z);

            const h = 0.001;
            const [xu, yu, zu] = family.surface(u + h, v, t);
            const [xv, yv, zv] = family.surface(u, v + h, t);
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

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    return geo;
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 450;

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
    controls.autoRotateSpeed = 0.8;

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const light = new THREE.DirectionalLight(0xffffff, 0.7);
    light.position.set(5, 8, 5);
    scene.add(light);

    const geo = buildMesh(selectedFamilyRef.current, thetaRef.current);
    const mat = new THREE.MeshPhongMaterial({
      color: 0x22d3ee,
      side: THREE.DoubleSide,
      shininess: 60,
      transparent: true,
      opacity: 0.8,
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    sceneRef.current = {
      scene, camera, renderer, controls, mesh, animationId: 0,
    };

    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();

      if (isAnimatingRef.current) {
        const newTheta = thetaRef.current + 0.008;
        thetaRef.current = newTheta;
        setTheta(newTheta);

        const oldGeo = mesh.geometry;
        mesh.geometry = buildMesh(selectedFamilyRef.current, newTheta);
        oldGeo.dispose();
      }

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
  }, [buildMesh]);

  // Manual theta update
  useEffect(() => {
    if (isAnimating || !sceneRef.current?.mesh) return;
    const mesh = sceneRef.current.mesh;
    const oldGeo = mesh.geometry;
    mesh.geometry = buildMesh(selectedFamily, theta);
    oldGeo.dispose();
  }, [theta, selectedFamily, isAnimating, buildMesh]);

  const family = FAMILIES.find(f => f.key === selectedFamily) || FAMILIES[0];
  const normalizedTheta = ((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const surfaceLabel = normalizedTheta < 0.2 ? family.at0
    : normalizedTheta > Math.PI / 2 - 0.2 && normalizedTheta < Math.PI / 2 + 0.2 ? family.atPiOver2
    : `θ = ${normalizedTheta.toFixed(2)}`;

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex gap-2">
          {FAMILIES.map((f) => (
            <ToggleButton
              pressed={selectedFamily === f.key}
              onPressedChange={() => { setSelectedFamily(f.key); setTheta(0); }}
              size="default"
              key={f.key}
            >
              {f.label}
            </ToggleButton>
          ))}
        </div>

        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            θ = {normalizedTheta.toFixed(2)} — {surfaceLabel}
          </label>
          <RangeInput
            min={0}
            max={Math.PI * 2}
            step={0.01}
            value={normalizedTheta}
            onChange={(e) => { setTheta(Number(e.target.value)); setIsAnimating(false); }}
            className="w-full"
          />
        </div>

        <ToggleButton
          pressed={isAnimating}
          onPressedChange={() => setIsAnimating(!isAnimating)}
          size="default"
        >
          {isAnimating ? 'Pause' : 'Animate'}
        </ToggleButton>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[450px] rounded-lg overflow-hidden border border-border"
      />
    </div>
  );
}
