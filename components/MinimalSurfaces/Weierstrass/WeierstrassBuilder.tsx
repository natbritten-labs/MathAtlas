'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { ToggleButton } from '@/components/shared/DemoControls';

interface WeierstrassPreset {
  key: string;
  label: string;
  description: string;
  gLabel: string;
  etaLabel: string;
  /** Returns [x, y, z] for parameter (u, v) */
  surface: (u: number, v: number) => [number, number, number];
  uRange: [number, number];
  vRange: [number, number];
}

const PRESETS: WeierstrassPreset[] = [
  {
    key: 'catenoid',
    label: 'Catenoid',
    description: 'g(z) = eᶻ, η = e⁻ᶻdz',
    gLabel: 'g(z) = eᶻ',
    etaLabel: 'η = e⁻ᶻ dz',
    surface: (u, v) => [
      Math.cosh(v) * Math.cos(u),
      v,
      Math.cosh(v) * Math.sin(u),
    ],
    uRange: [0, Math.PI * 2],
    vRange: [-1.5, 1.5],
  },
  {
    key: 'helicoid',
    label: 'Helicoid',
    description: 'g(z) = eᶻ, η = ie⁻ᶻdz (associate of catenoid)',
    gLabel: 'g(z) = eᶻ',
    etaLabel: 'η = ie⁻ᶻ dz',
    surface: (u, v) => [
      Math.sinh(v) * Math.cos(u),
      u,
      Math.sinh(v) * Math.sin(u),
    ],
    uRange: [0, Math.PI * 2],
    vRange: [-1.5, 1.5],
  },
  {
    key: 'enneper',
    label: 'Enneper',
    description: 'g(z) = z, η = dz — simplest non-trivial example',
    gLabel: 'g(z) = z',
    etaLabel: 'η = dz',
    surface: (u, v) => {
      const x = u - u * u * u / 3 + u * v * v;
      const y = v - v * v * v / 3 + v * u * u;
      const z = u * u - v * v;
      const s = 0.4;
      return [x * s, z * s, y * s];
    },
    uRange: [-2, 2],
    vRange: [-2, 2],
  },
  {
    key: 'scherk',
    label: 'Scherk',
    description: 'g(z) = z, η = 4dz/(1-z⁴) — doubly periodic',
    gLabel: 'g(z) = z',
    etaLabel: 'η = 4/(1−z⁴) dz',
    surface: (u, v) => {
      const x = u;
      const z = v;
      const y = Math.log(Math.abs(Math.cos(v) / Math.cos(u)) + 0.001);
      return [x, Math.max(-3, Math.min(3, y)), z];
    },
    uRange: [-1.4, 1.4],
    vRange: [-1.4, 1.4],
  },
];

export function WeierstrassBuilder({ className = '' }: { className?: string }) {
  const threeRef = useRef<HTMLDivElement>(null);
  const domainRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh | null;
    animationId: number;
  } | null>(null);

  const [selected, setSelected] = useState('catenoid');

  const buildMesh = useCallback((preset: WeierstrassPreset): THREE.Mesh => {
    const res = 60;
    const positions: number[] = [];
    const normals: number[] = [];

    const { surface, uRange, vRange } = preset;

    for (let iu = 0; iu < res; iu++) {
      for (let iv = 0; iv < res; iv++) {
        for (let tri = 0; tri < 2; tri++) {
          const offsets = tri === 0
            ? [[0, 0], [1, 0], [0, 1]]
            : [[1, 0], [1, 1], [0, 1]];

          for (const [du, dv] of offsets) {
            const u = uRange[0] + ((iu + du) / res) * (uRange[1] - uRange[0]);
            const v = vRange[0] + ((iv + dv) / res) * (vRange[1] - vRange[0]);
            const [x, y, z] = surface(u, v);
            positions.push(x, y, z);

            // Numerical normal
            const h = 0.001;
            const [xu, yu, zu] = surface(u + h, v);
            const [xv, yv, zv] = surface(u, v + h);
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

    const mat = new THREE.MeshPhongMaterial({
      color: 0x22d3ee,
      side: THREE.DoubleSide,
      shininess: 60,
      transparent: true,
      opacity: 0.85,
    });

    return new THREE.Mesh(geo, mat);
  }, []);

  // Draw domain coloring of g(z) on the 2D canvas
  const drawDomainColoring = useCallback((presetKey: string) => {
    const canvas = domainRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const imageData = ctx.createImageData(w, h);

    const range = 3;
    for (let px = 0; px < w; px++) {
      for (let py = 0; py < h; py++) {
        const x = (px / w) * 2 * range - range;
        const y = -(((py / h) * 2 * range) - range);

        // Compute g(z) for this preset
        let gRe: number, gIm: number;
        if (presetKey === 'catenoid' || presetKey === 'helicoid') {
          // g(z) = e^z
          const ex = Math.exp(x);
          gRe = ex * Math.cos(y);
          gIm = ex * Math.sin(y);
        } else {
          // g(z) = z
          gRe = x;
          gIm = y;
        }

        // Domain coloring: hue = arg(g), brightness = |g|
        const arg = Math.atan2(gIm, gRe);
        const hue = (arg / (Math.PI * 2) + 1) % 1;
        const mod = Math.sqrt(gRe * gRe + gIm * gIm);
        const brightness = 1 - 1 / (1 + mod * 0.3);

        // HSL to RGB
        const s = 0.8;
        const l = 0.2 + brightness * 0.4;
        const c = (1 - Math.abs(2 * l - 1)) * s;
        const hPrime = hue * 6;
        const xc = c * (1 - Math.abs(hPrime % 2 - 1));
        const m = l - c / 2;

        let r = m, g2 = m, b = m;
        if (hPrime < 1) { r += c; g2 += xc; }
        else if (hPrime < 2) { r += xc; g2 += c; }
        else if (hPrime < 3) { g2 += c; b += xc; }
        else if (hPrime < 4) { g2 += xc; b += c; }
        else if (hPrime < 5) { r += xc; b += c; }
        else { r += c; b += xc; }

        const idx = (py * w + px) * 4;
        imageData.data[idx] = Math.round(r * 255);
        imageData.data[idx + 1] = Math.round(g2 * 255);
        imageData.data[idx + 2] = Math.round(b * 255);
        imageData.data[idx + 3] = 255;
      }
    }

    ctx.putImageData(imageData, 0, 0);

    // Label
    ctx.fillStyle = 'white';
    ctx.font = '12px monospace';
    const preset = PRESETS.find(p => p.key === presetKey);
    if (preset) {
      ctx.fillText(preset.gLabel, 8, 20);
    }
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Domain coloring of g(z)', 8, h - 8);
  }, []);

  useEffect(() => {
    if (!threeRef.current) return;
    const container = threeRef.current;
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
    controls.autoRotateSpeed = 1.0;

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
      if (!threeRef.current || !sceneRef.current) return;
      const w = threeRef.current.clientWidth;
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
    const preset = PRESETS.find(p => p.key === selected) || PRESETS[0];
    const mesh = buildMesh(preset);
    state.scene.add(mesh);
    state.mesh = mesh;

    drawDomainColoring(selected);
  }, [selected, buildMesh, drawDomainColoring]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <ToggleButton
            pressed={selected === p.key}
            onPressedChange={() => setSelected(p.key)}
            size="default"
            key={p.key}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="text-xs text-muted-foreground mb-1 font-mono">
            Minimal Surface ({PRESETS.find(p => p.key === selected)?.label})
          </div>
          <div
            ref={threeRef}
            className="w-full h-[400px] rounded-lg overflow-hidden border border-border"
          />
        </div>
        <div>
          <div className="text-xs text-muted-foreground mb-1 font-mono">
            Gauss Map: {PRESETS.find(p => p.key === selected)?.gLabel}
          </div>
          <canvas
            ref={domainRef}
            width={400}
            height={400}
            className="w-full h-[400px] rounded-lg border border-border"
          />
        </div>
      </div>

      <div className="bg-muted/50 rounded-md p-3 font-mono text-sm">
        <div className="flex gap-6">
          <span className="text-gray-500">g(z):</span>
          <span className="text-module">
            {PRESETS.find(p => p.key === selected)?.gLabel}
          </span>
          <span className="text-gray-500">η:</span>
          <span className="text-module">
            {PRESETS.find(p => p.key === selected)?.etaLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
