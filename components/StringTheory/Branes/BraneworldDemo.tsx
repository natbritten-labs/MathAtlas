'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ToggleButton } from '@/components/shared/DemoControls';

const OPEN_STRINGS = 14;
const STRING_SEGMENTS = 32;
const GRAVITONS = 12;
const LOOP_POINTS = 40;
const PLANE_HALF_Y = 2.6;
const PLANE_HALF_Z = 3.4;
const PARTICLE_COLORS = [0x818cf8, 0x22d3ee, 0xf472b6, 0xfbbf24];

interface StuckString {
  line: THREE.Line;
  geo: THREE.BufferGeometry;
  positions: Float32Array;
  mat: THREE.LineBasicMaterial;
  y0: number;
  z0: number;
  fy: number;
  fz: number;
  py: number;
  pz: number;
  mode: number;
  omega: number;
  phase: number;
  arcAmp: number;
  span: number;
}

interface Graviton {
  loop: THREE.LineLoop;
  geo: THREE.BufferGeometry;
  positions: Float32Array;
  mat: THREE.LineBasicMaterial;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  u: THREE.Vector3;
  v: THREE.Vector3;
  radius: number;
  wobFreq: number;
  phase: number;
  age: number;
  life: number;
}

export function BraneworldDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [gravitonView, setGravitonView] = useState(false);
  const gravitonViewRef = useRef(gravitonView);
  useEffect(() => { gravitonViewRef.current = gravitonView; }, [gravitonView]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);
    scene.fog = new THREE.Fog(0x030712, 16, 36);

    const width = container.clientWidth || 700;
    const height = 460;

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
    camera.position.set(9, 3.5, 8.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4;
    controls.maxDistance = 28;

    scene.add(new THREE.AmbientLight(0x404060, 0.7));
    const braneLight = new THREE.PointLight(0x818cf8, 1.5, 24);
    braneLight.position.set(0.5, 1, 2);
    scene.add(braneLight);

    const disposables: Array<{ dispose: () => void }> = [];

    // ---- Our 3-brane: one bright plane ----
    const braneGroup = new THREE.Group();
    const fillGeo = new THREE.PlaneGeometry(PLANE_HALF_Z * 2, PLANE_HALF_Y * 2);
    fillGeo.rotateY(Math.PI / 2);
    const fillMat = new THREE.MeshPhongMaterial({
      color: 0x6366f1,
      emissive: 0x4f46e5,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    braneGroup.add(new THREE.Mesh(fillGeo, fillMat));

    const gridGeo = new THREE.PlaneGeometry(PLANE_HALF_Z * 2, PLANE_HALF_Y * 2, 12, 9);
    gridGeo.rotateY(Math.PI / 2);
    const gridMat = new THREE.MeshBasicMaterial({
      color: 0xa5b4fc,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    braneGroup.add(new THREE.Mesh(gridGeo, gridMat));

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
      color: 0xc7d2fe,
      transparent: true,
      opacity: 0.9,
    });
    braneGroup.add(new THREE.Line(borderGeo, borderMat));
    disposables.push(fillGeo, fillMat, gridGeo, gridMat, borderGeo, borderMat);
    scene.add(braneGroup);

    // ---- Bulk dust (faint particles marking the extra dimension) ----
    const dustCount = 260;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 24;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 12;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0x6366f1,
      size: 0.05,
      transparent: true,
      opacity: 0.35,
    });
    scene.add(new THREE.Points(dustGeo, dustMat));
    disposables.push(dustGeo, dustMat);

    // ---- Standard-model particles: open strings stuck on the brane ----
    const stuckStrings: StuckString[] = [];
    for (let s = 0; s < OPEN_STRINGS; s++) {
      const positions = new Float32Array(STRING_SEGMENTS * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: PARTICLE_COLORS[s % PARTICLE_COLORS.length],
        transparent: true,
        opacity: 0.95,
      });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      scene.add(line);
      disposables.push(geo, mat);
      stuckStrings.push({
        line, geo, positions, mat,
        y0: (Math.random() - 0.5) * PLANE_HALF_Y * 1.6,
        z0: (Math.random() - 0.5) * PLANE_HALF_Z * 1.6,
        fy: 0.3 + Math.random() * 0.5,
        fz: 0.3 + Math.random() * 0.5,
        py: Math.random() * Math.PI * 2,
        pz: Math.random() * Math.PI * 2,
        mode: 1 + Math.floor(Math.random() * 3),
        omega: 4 + Math.random() * 5,
        phase: Math.random() * Math.PI * 2,
        arcAmp: (0.35 + Math.random() * 0.5) * (Math.random() < 0.5 ? 1 : -1),
        span: 0.7 + Math.random() * 1.0,
      });
    }

    // ---- Gravitons: closed loops escaping into the bulk ----
    const gravitons: Graviton[] = [];

    function resetGraviton(g: Graviton, randomAge: boolean) {
      g.pos.set(
        (Math.random() - 0.5) * 0.2,
        (Math.random() - 0.5) * PLANE_HALF_Y * 1.6,
        (Math.random() - 0.5) * PLANE_HALF_Z * 1.6
      );
      const side = Math.random() < 0.5 ? 1 : -1;
      g.vel.set(
        side * (1.2 + Math.random() * 1.4),
        (Math.random() - 0.5) * 0.8,
        (Math.random() - 0.5) * 0.8
      );
      g.age = randomAge ? Math.random() * 5 : 0;
      g.life = 5 + Math.random() * 3;
      g.pos.addScaledVector(g.vel, g.age);
    }

    for (let i = 0; i < GRAVITONS; i++) {
      const positions = new Float32Array(LOOP_POINTS * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.8,
      });
      const loop = new THREE.LineLoop(geo, mat);
      loop.frustumCulled = false;
      scene.add(loop);
      disposables.push(geo, mat);

      const normal = new THREE.Vector3(
        Math.random() - 0.5,
        Math.random() - 0.5,
        Math.random() - 0.5
      ).normalize();
      const u = new THREE.Vector3(0, 1, 0).cross(normal);
      if (u.lengthSq() < 0.01) u.set(1, 0, 0).cross(normal);
      u.normalize();
      const v = new THREE.Vector3().crossVectors(normal, u).normalize();

      const g: Graviton = {
        loop, geo, positions, mat,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        u, v,
        radius: 0.16 + Math.random() * 0.14,
        wobFreq: 4 + Math.random() * 4,
        phase: Math.random() * Math.PI * 2,
        age: 0,
        life: 6,
      };
      resetGraviton(g, true);
      gravitons.push(g);
    }

    // ---- Gravity-dilution shells (visible in graviton view) ----
    const shells: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      offset: number;
    }> = [];
    const shellGeo = new THREE.SphereGeometry(1, 20, 14);
    disposables.push(shellGeo);
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xc084fc,
        wireframe: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(shellGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      disposables.push(mat);
      shells.push({ mesh, mat, offset: i / 3 });
    }

    // ---- Animation ----
    const clock = new THREE.Clock();
    let t = 0;

    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      t += dt;
      const gView = gravitonViewRef.current;

      // Dim the brane world in graviton view so the escaping loops pop
      const braneDim = gView ? 0.3 : 1.0;
      fillMat.opacity = 0.22 * braneDim;
      gridMat.opacity = 0.14 * braneDim;
      borderMat.opacity = 0.9 * braneDim;
      fillMat.emissiveIntensity = (0.6 + 0.15 * Math.sin(t * 1.4)) * braneDim;

      // Open strings glued to the brane
      for (const s of stuckStrings) {
        const yA = THREE.MathUtils.clamp(
          s.y0 + 0.5 * Math.sin(t * s.fy + s.py),
          -PLANE_HALF_Y, PLANE_HALF_Y
        );
        const zA = THREE.MathUtils.clamp(
          s.z0 + 0.6 * Math.sin(t * s.fz + s.pz),
          -PLANE_HALF_Z, PLANE_HALF_Z
        );
        const yB = THREE.MathUtils.clamp(yA + s.span * 0.4, -PLANE_HALF_Y, PLANE_HALF_Y);
        const zB = THREE.MathUtils.clamp(
          zA + s.span * Math.cos(t * 0.5 + s.phase),
          -PLANE_HALF_Z, PLANE_HALF_Z
        );
        const osc = Math.cos(s.omega * t + s.phase);
        for (let k = 0; k < STRING_SEGMENTS; k++) {
          const u = k / (STRING_SEGMENTS - 1);
          const bulge = Math.sin(Math.PI * u);
          const wob = 0.14 * Math.sin(s.mode * Math.PI * u) * osc;
          s.positions[k * 3] = s.arcAmp * bulge;
          s.positions[k * 3 + 1] = yA + (yB - yA) * u + wob;
          s.positions[k * 3 + 2] = zA + (zB - zA) * u + wob * 0.5;
        }
        s.geo.attributes.position.needsUpdate = true;
        s.mat.opacity = gView ? 0.25 : 0.95;
      }

      // Gravitons escaping into the bulk
      for (const g of gravitons) {
        g.age += dt;
        if (g.age >= g.life) resetGraviton(g, false);
        g.pos.addScaledVector(g.vel, dt);

        for (let k = 0; k < LOOP_POINTS; k++) {
          const theta = (k / LOOP_POINTS) * Math.PI * 2;
          const r =
            g.radius *
            (1 + 0.3 * Math.sin(3 * theta + g.wobFreq * t + g.phase));
          const cu = Math.cos(theta) * r;
          const cv = Math.sin(theta) * r;
          g.positions[k * 3] = g.pos.x + g.u.x * cu + g.v.x * cv;
          g.positions[k * 3 + 1] = g.pos.y + g.u.y * cu + g.v.y * cv;
          g.positions[k * 3 + 2] = g.pos.z + g.u.z * cu + g.v.z * cv;
        }
        g.geo.attributes.position.needsUpdate = true;

        // Fade with distance from the brane — gravity diluting into the bulk
        const dist = Math.abs(g.pos.x);
        const fade = Math.max(0.08, 1 - dist / 11);
        g.mat.opacity = (gView ? 1.0 : 0.65) * fade;
      }

      // Expanding dilution shells
      for (const shell of shells) {
        shell.mesh.visible = gView;
        if (gView) {
          const cycle = (t * 0.22 + shell.offset) % 1;
          const radius = 0.5 + cycle * 10;
          shell.mesh.scale.setScalar(radius);
          shell.mat.opacity = 0.16 * (1 - cycle);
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

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">
          Braneworld — Our Universe as a 3-Brane
        </span>
        <span
          className={`px-3 py-0.5 rounded-full text-xs font-bold ${
            gravitonView
              ? 'bg-purple-600 text-purple-100'
              : 'bg-indigo-600 text-indigo-100'
          }`}
        >
          {gravitonView ? 'Graviton view' : 'Full view'}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 460 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={gravitonView}
            onPressedChange={() => setGravitonView(!gravitonView)}
            tone="purple"
            size="default"
          >
            {gravitonView ? 'Show full view' : 'Graviton view'}
          </ToggleButton>
          <div className="flex flex-wrap gap-4 text-xs font-mono text-gray-500">
            <span>
              <span className="text-indigo-400">—</span> open strings = matter &amp;
              light (stuck on the brane)
            </span>
            <span>
              <span className="text-purple-400">○</span> closed strings = gravitons
              (escape into the bulk)
            </span>
          </div>
        </div>

        <p className="text-sm text-gray-500">
          Every standard-model particle is an open string whose endpoints must stay
          on our 3-brane — that is why matter and light can never leave. Gravitons
          are closed loops with no endpoints to pin down, so they leak into the
          extra-dimensional bulk. Toggle{' '}
          <strong className="text-gray-400">graviton view</strong> to watch gravity
          dilute into the extra dimensions — one proposed reason gravity feels so
          much weaker than the other forces.
        </p>
      </div>
    </div>
  );
}
