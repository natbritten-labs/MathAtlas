'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput } from '@/components/shared/DemoControls';

const MAX_BRANES = 4;
const MAX_STRINGS = 24;
const STRING_SEGMENTS = 32;
const PLANE_HALF_Y = 1.6;
const PLANE_HALF_Z = 2.0;

interface SectorString {
  line: THREE.Line;
  geo: THREE.BufferGeometry;
  positions: Float32Array;
  mat: THREE.LineBasicMaterial;
  i: number;
  j: number;
  ya: number;
  za: number;
  yb: number;
  zb: number;
  mode: number;
  omega: number;
  phase: number;
  arcAmp: number;
  age: number;
  life: number;
  active: boolean;
}

function braneX(index: number, n: number, sep: number): number {
  return (index - (n - 1) / 2) * (0.55 + sep * 3.0);
}

export function GaugeMatrixDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);
  const cellRefs = useRef<Array<HTMLDivElement | null>>(
    new Array(MAX_BRANES * MAX_BRANES).fill(null)
  );

  const [braneCount, setBraneCount] = useState(2);
  const [separation, setSeparation] = useState(0);

  const braneCountRef = useRef(braneCount);
  const separationRef = useRef(separation);
  useEffect(() => { braneCountRef.current = braneCount; }, [braneCount]);
  useEffect(() => { separationRef.current = separation; }, [separation]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const width = container.clientWidth || 700;
    const height = 400;

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
    camera.position.set(6, 3.5, 8);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4;
    controls.maxDistance = 25;

    scene.add(new THREE.AmbientLight(0x404060, 0.7));
    const dirLight = new THREE.DirectionalLight(0xc7d2fe, 0.5);
    dirLight.position.set(6, 8, 4);
    scene.add(dirLight);

    const disposables: Array<{ dispose: () => void }> = [];

    // ---- Branes ----
    const braneGroups: THREE.Group[] = [];
    for (let b = 0; b < MAX_BRANES; b++) {
      const group = new THREE.Group();
      const fillGeo = new THREE.PlaneGeometry(PLANE_HALF_Z * 2, PLANE_HALF_Y * 2);
      fillGeo.rotateY(Math.PI / 2);
      const fillMat = new THREE.MeshPhongMaterial({
        color: 0x6366f1,
        emissive: 0x4338ca,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      group.add(new THREE.Mesh(fillGeo, fillMat));

      const borderGeo = new THREE.BufferGeometry();
      borderGeo.setAttribute(
        'position',
        new THREE.BufferAttribute(
          new Float32Array([
            0, -PLANE_HALF_Y, -PLANE_HALF_Z,
            0, -PLANE_HALF_Y, PLANE_HALF_Z,
            0, PLANE_HALF_Y, PLANE_HALF_Z,
            0, PLANE_HALF_Y, -PLANE_HALF_Z,
            0, -PLANE_HALF_Y, -PLANE_HALF_Z,
          ]),
          3
        )
      );
      const borderMat = new THREE.LineBasicMaterial({
        color: 0xa5b4fc,
        transparent: true,
        opacity: 0.8,
      });
      group.add(new THREE.Line(borderGeo, borderMat));
      disposables.push(fillGeo, fillMat, borderGeo, borderMat);
      scene.add(group);
      braneGroups.push(group);
    }

    // ---- String pool ----
    const strings: SectorString[] = [];
    for (let s = 0; s < MAX_STRINGS; s++) {
      const positions = new Float32Array(STRING_SEGMENTS * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0x818cf8,
        transparent: true,
        opacity: 0,
      });
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      line.frustumCulled = false;
      scene.add(line);
      disposables.push(geo, mat);
      strings.push({
        line, geo, positions, mat,
        i: 0, j: 0,
        ya: 0, za: 0, yb: 0, zb: 0,
        mode: 1, omega: 4, phase: 0, arcAmp: 0.6,
        age: 0, life: 3, active: false,
      });
    }

    const diagColor = new THREE.Color(0x818cf8);
    const offColor = new THREE.Color(0x22d3ee);
    const massiveColor = new THREE.Color(0xf59e0b);
    const tmpColor = new THREE.Color();

    function spawnString() {
      const s = strings.find((os) => !os.active);
      if (!s) return;
      const n = braneCountRef.current;
      s.i = Math.floor(Math.random() * n);
      s.j = Math.floor(Math.random() * n);
      s.ya = (Math.random() - 0.5) * PLANE_HALF_Y * 1.5;
      s.za = (Math.random() - 0.5) * PLANE_HALF_Z * 1.5;
      s.yb = (Math.random() - 0.5) * PLANE_HALF_Y * 1.5;
      s.zb = (Math.random() - 0.5) * PLANE_HALF_Z * 1.5;
      s.mode = 1 + Math.floor(Math.random() * 2);
      s.omega = 4 + Math.random() * 4;
      s.phase = Math.random() * Math.PI * 2;
      s.arcAmp = (0.4 + Math.random() * 0.6) * (Math.random() < 0.5 ? 1 : -1);
      s.age = 0;
      s.life = 2.5 + Math.random() * 2.5;
      s.active = true;
      s.line.visible = true;
    }

    // ---- Animation ----
    const clock = new THREE.Clock();
    let t = 0;
    let spawnCooldown = 0;
    const activity = new Float32Array(MAX_BRANES * MAX_BRANES);

    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      t += dt;
      const n = braneCountRef.current;
      const sep = separationRef.current;

      // Layout branes
      for (let b = 0; b < MAX_BRANES; b++) {
        const visible = b < n;
        braneGroups[b].visible = visible;
        if (visible) braneGroups[b].position.setX(braneX(b, n, sep));
      }

      // Maintain string population
      const target = Math.min(MAX_STRINGS, 4 + n * 3);
      const activeCount = strings.reduce((acc, s) => acc + (s.active ? 1 : 0), 0);
      spawnCooldown -= dt;
      if (activeCount < target && spawnCooldown <= 0) {
        spawnString();
        spawnCooldown = 0.15;
      }

      // Decay sector activity
      for (let k = 0; k < activity.length; k++) {
        activity[k] = Math.max(0, activity[k] - dt * 2.2);
      }

      for (const s of strings) {
        if (!s.active) continue;
        s.age += dt;
        if (s.i >= n || s.j >= n) s.life = Math.min(s.life, s.age + 0.3);
        if (s.age >= s.life) {
          s.active = false;
          s.line.visible = false;
          continue;
        }
        const env = Math.max(0, Math.min(s.age / 0.4, 1, (s.life - s.age) / 0.6));
        const idx = s.i * MAX_BRANES + s.j;
        activity[idx] = Math.min(1.4, activity[idx] + env * dt * 8);

        const xa = braneX(s.i, n, sep);
        const xb = braneX(s.j, n, sep);
        const sameBrane = s.i === s.j;
        const osc = Math.cos(s.omega * t + s.phase);

        for (let k = 0; k < STRING_SEGMENTS; k++) {
          const u = k / (STRING_SEGMENTS - 1);
          const bulge = Math.sin(Math.PI * u);
          const wob = 0.16 * env * Math.sin(s.mode * Math.PI * u) * osc;
          let px = xa + (xb - xa) * u;
          if (sameBrane) px += s.arcAmp * bulge * env;
          s.positions[k * 3] = px;
          s.positions[k * 3 + 1] = s.ya + (s.yb - s.ya) * u + wob;
          s.positions[k * 3 + 2] = s.za + (s.zb - s.za) * u + wob * 0.6;
        }
        s.geo.attributes.position.needsUpdate = true;

        // Color: diagonal = gauge boson (massless); off-diagonal shifts to
        // amber as branes separate and the stretched string gains mass
        if (sameBrane) {
          s.mat.color.copy(diagColor);
        } else {
          const massFactor = Math.min(1, sep * Math.abs(s.i - s.j) * 1.2);
          tmpColor.copy(offColor).lerp(massiveColor, massFactor);
          s.mat.color.copy(tmpColor);
        }
        s.mat.opacity = 0.9 * env;
      }

      // Push sector activity into the HTML grid
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const el = cellRefs.current[i * MAX_BRANES + j];
          if (!el) continue;
          const a = Math.min(1, activity[i * MAX_BRANES + j]);
          const massFactor =
            i === j ? 0 : Math.min(1, sep * Math.abs(i - j) * 1.2);
          const r = Math.round(99 + massFactor * (245 - 99));
          const g = Math.round(102 + massFactor * (158 - 102));
          const b = Math.round(241 + massFactor * (11 - 241));
          el.style.backgroundColor = `rgba(${r}, ${g}, ${b}, ${0.12 + a * 0.75})`;
          el.style.boxShadow =
            a > 0.25 ? `0 0 ${Math.round(a * 14)}px rgba(${r}, ${g}, ${b}, 0.6)` : 'none';
        }
      }

      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);

    const handleResize = () => {
      const w = container.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const isSeparated = separation > 0.05;
  const gaugeLabel = isSeparated
    ? Array.from({ length: braneCount }, () => 'U(1)').join(' × ')
    : `U(${braneCount})`;

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">
          Coincident Branes → U(N) Gauge Symmetry
        </span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-indigo-100">
          {gaugeLabel}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 400 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Number of branes N: {braneCount}
              </label>
              <RangeInput
                min={1}
                max={4}
                step={1}
                value={braneCount}
                onChange={(e) => setBraneCount(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Separate branes: {separation.toFixed(2)}
              </label>
              <RangeInput
                min={0}
                max={1}
                step={0.01}
                value={separation}
                onChange={(e) => setSeparation(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <p className="text-sm font-mono text-gray-400">
              Gauge group:{' '}
              <span className="text-indigo-400">{gaugeLabel}</span>
              {isSeparated && braneCount > 1 && (
                <span className="block text-amber-500 mt-1">
                  Off-diagonal strings stretched → massive (W-boson analogy)
                </span>
              )}
            </p>
          </div>

          <div>
            <span className="block text-sm font-medium text-gray-300 mb-2">
              String sectors (i → j): the N×N gauge field matrix
            </span>
            <div
              className="grid gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${braneCount}, minmax(0, 1fr))`,
                maxWidth: `${braneCount * 64}px`,
              }}
            >
              {Array.from({ length: braneCount * braneCount }, (_, idx) => {
                const i = Math.floor(idx / braneCount);
                const j = idx % braneCount;
                return (
                  <div
                    key={`${i}-${j}`}
                    ref={(el) => {
                      cellRefs.current[i * MAX_BRANES + j] = el;
                    }}
                    className="aspect-square rounded flex items-center justify-center text-[10px] font-mono text-gray-200 border border-gray-800 transition-none"
                  >
                    {i + 1}→{j + 1}
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Cells flash as strings run between brane i and brane j.
              N² sectors = the components of a U({braneCount}) gauge field.
            </p>
          </div>
        </div>

        <p className="text-sm text-gray-500">
          With the branes stacked, all N² string sectors are massless and combine
          into a single <strong className="text-gray-400">U(N)</strong> gauge field.
          Drag the separation slider: diagonal strings (i → i) stay massless, but
          strings stretching between different branes must span the gap — their
          minimum length gives them mass, exactly like W bosons in the Higgs mechanism.
        </p>
      </div>
    </div>
  );
}
