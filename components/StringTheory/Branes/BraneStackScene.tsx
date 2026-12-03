'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const MAX_BRANES = 4;
const MAX_STRINGS = 36;
const STRING_SEGMENTS = 40;
const CLOSED_LOOPS = 9;
const LOOP_POINTS = 48;
const BRANE_SPACING = 3.2;
const PLANE_HALF_Y = 2.4;
const PLANE_HALF_Z = 3.2;

interface OpenStringState {
  line: THREE.Line;
  geo: THREE.BufferGeometry;
  positions: Float32Array;
  mat: THREE.LineBasicMaterial;
  endA: THREE.Mesh;
  endB: THREE.Mesh;
  endAMat: THREE.MeshBasicMaterial;
  endBMat: THREE.MeshBasicMaterial;
  braneA: number;
  braneB: number;
  ya: number;
  za: number;
  yb: number;
  zb: number;
  fa1: number;
  fa2: number;
  fb1: number;
  fb2: number;
  pa1: number;
  pa2: number;
  pb1: number;
  pb2: number;
  mode: number;
  omega: number;
  phase: number;
  wobble: THREE.Vector3;
  arcAmp: number;
  age: number;
  life: number;
  active: boolean;
}

interface ClosedLoopState {
  loop: THREE.LineLoop;
  geo: THREE.BufferGeometry;
  positions: Float32Array;
  mat: THREE.LineBasicMaterial;
  center: THREE.Vector3;
  vel: THREE.Vector3;
  u: THREE.Vector3;
  v: THREE.Vector3;
  radius: number;
  wobFreq: number;
  phase: number;
}

export function BraneStackScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [braneCount, setBraneCount] = useState(3);
  const [spawnRate, setSpawnRate] = useState(3.0);
  const [isPlaying, setIsPlaying] = useState(true);

  const braneCountRef = useRef(braneCount);
  const spawnRateRef = useRef(spawnRate);
  const isPlayingRef = useRef(isPlaying);

  useEffect(() => { braneCountRef.current = braneCount; }, [braneCount]);
  useEffect(() => { spawnRateRef.current = spawnRate; }, [spawnRate]);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ---- Scene setup ----
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);
    scene.fog = new THREE.Fog(0x030712, 18, 40);

    const width = container.clientWidth || 700;
    const height = 500;

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 200);
    camera.position.set(9, 5, 12);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0, 0);
    controls.minDistance = 5;
    controls.maxDistance = 35;

    // ---- Lighting ----
    scene.add(new THREE.AmbientLight(0x404060, 0.6));
    const dirLight = new THREE.DirectionalLight(0xc7d2fe, 0.5);
    dirLight.position.set(8, 12, 6);
    scene.add(dirLight);
    const pointLight = new THREE.PointLight(0x6366f1, 1.2, 30);
    pointLight.position.set(0, 3, 4);
    scene.add(pointLight);

    // ---- Starfield ----
    const starCount = 320;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 70;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 50;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 70;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x818cf8,
      size: 0.06,
      transparent: true,
      opacity: 0.55,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // ---- Branes (translucent glowing planes, normal along x) ----
    const disposables: Array<{ dispose: () => void }> = [starGeo, starMat];
    const braneGroups: THREE.Group[] = [];
    const braneFillMats: THREE.MeshPhongMaterial[] = [];
    const braneXs: number[] = new Array(MAX_BRANES).fill(0);

    for (let b = 0; b < MAX_BRANES; b++) {
      const group = new THREE.Group();

      const fillGeo = new THREE.PlaneGeometry(PLANE_HALF_Z * 2, PLANE_HALF_Y * 2);
      fillGeo.rotateY(Math.PI / 2);
      const fillMat = new THREE.MeshPhongMaterial({
        color: 0x6366f1,
        emissive: 0x4338ca,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      group.add(new THREE.Mesh(fillGeo, fillMat));
      braneFillMats.push(fillMat);

      const gridGeo = new THREE.PlaneGeometry(PLANE_HALF_Z * 2, PLANE_HALF_Y * 2, 10, 8);
      gridGeo.rotateY(Math.PI / 2);
      const gridMat = new THREE.MeshBasicMaterial({
        color: 0x818cf8,
        wireframe: true,
        transparent: true,
        opacity: 0.10,
        depthWrite: false,
      });
      group.add(new THREE.Mesh(gridGeo, gridMat));

      const borderGeo = new THREE.BufferGeometry();
      const bz = PLANE_HALF_Z;
      const by = PLANE_HALF_Y;
      borderGeo.setAttribute(
        'position',
        new THREE.BufferAttribute(
          new Float32Array([
            0, -by, -bz, 0, -by, bz, 0, by, bz, 0, by, -bz, 0, -by, -bz,
          ]),
          3
        )
      );
      const borderMat = new THREE.LineBasicMaterial({
        color: 0xa5b4fc,
        transparent: true,
        opacity: 0.85,
      });
      group.add(new THREE.Line(borderGeo, borderMat));

      disposables.push(fillGeo, fillMat, gridGeo, gridMat, borderGeo, borderMat);
      scene.add(group);
      braneGroups.push(group);
    }

    function layoutBranes(n: number) {
      for (let b = 0; b < MAX_BRANES; b++) {
        const visible = b < n;
        braneGroups[b].visible = visible;
        if (visible) {
          braneXs[b] = (b - (n - 1) / 2) * BRANE_SPACING;
          braneGroups[b].position.set(braneXs[b], 0, 0);
        }
      }
    }
    layoutBranes(braneCountRef.current);
    let lastBraneCount = braneCountRef.current;

    // ---- Open string pool ----
    const endSphereGeo = new THREE.SphereGeometry(0.09, 12, 12);
    disposables.push(endSphereGeo);
    const openStrings: OpenStringState[] = [];

    for (let i = 0; i < MAX_STRINGS; i++) {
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

      const endAMat = new THREE.MeshBasicMaterial({
        color: 0xe0e7ff,
        transparent: true,
        opacity: 0,
      });
      const endBMat = new THREE.MeshBasicMaterial({
        color: 0xe0e7ff,
        transparent: true,
        opacity: 0,
      });
      const endA = new THREE.Mesh(endSphereGeo, endAMat);
      const endB = new THREE.Mesh(endSphereGeo, endBMat);
      endA.visible = false;
      endB.visible = false;
      scene.add(endA);
      scene.add(endB);
      disposables.push(geo, mat, endAMat, endBMat);

      openStrings.push({
        line, geo, positions, mat, endA, endB, endAMat, endBMat,
        braneA: 0, braneB: 0,
        ya: 0, za: 0, yb: 0, zb: 0,
        fa1: 1, fa2: 1, fb1: 1, fb2: 1,
        pa1: 0, pa2: 0, pb1: 0, pb2: 0,
        mode: 1, omega: 4, phase: 0,
        wobble: new THREE.Vector3(0, 1, 0),
        arcAmp: 1, age: 0, life: 6, active: false,
      });
    }

    function spawnString() {
      const s = openStrings.find((os) => !os.active);
      if (!s) return;
      const n = braneCountRef.current;
      s.braneA = Math.floor(Math.random() * n);
      s.braneB =
        n > 1 && Math.random() < 0.45
          ? (s.braneA + 1 + Math.floor(Math.random() * (n - 1))) % n
          : s.braneA;
      s.ya = (Math.random() - 0.5) * PLANE_HALF_Y * 1.4;
      s.za = (Math.random() - 0.5) * PLANE_HALF_Z * 1.4;
      s.yb = (Math.random() - 0.5) * PLANE_HALF_Y * 1.4;
      s.zb = (Math.random() - 0.5) * PLANE_HALF_Z * 1.4;
      s.fa1 = 0.4 + Math.random() * 0.6;
      s.fa2 = 0.4 + Math.random() * 0.6;
      s.fb1 = 0.4 + Math.random() * 0.6;
      s.fb2 = 0.4 + Math.random() * 0.6;
      s.pa1 = Math.random() * Math.PI * 2;
      s.pa2 = Math.random() * Math.PI * 2;
      s.pb1 = Math.random() * Math.PI * 2;
      s.pb2 = Math.random() * Math.PI * 2;
      s.mode = 1 + Math.floor(Math.random() * 3);
      s.omega = 3 + Math.random() * 5;
      s.phase = Math.random() * Math.PI * 2;
      s.wobble
        .set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
        .normalize();
      s.arcAmp = (0.5 + Math.random() * 1.0) * (Math.random() < 0.5 ? 1 : -1);
      s.age = 0;
      s.life = 4 + Math.random() * 5;
      s.active = true;
      s.mat.color.setHex(s.braneA === s.braneB ? 0x818cf8 : 0x22d3ee);
      s.line.visible = true;
      s.endA.visible = true;
      s.endB.visible = true;
    }

    // ---- Closed string loops in the bulk ----
    const closedLoops: ClosedLoopState[] = [];
    for (let i = 0; i < CLOSED_LOOPS; i++) {
      const positions = new Float32Array(LOOP_POINTS * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.75,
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

      closedLoops.push({
        loop, geo, positions, mat,
        center: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 8,
          (Math.random() - 0.5) * 10
        ),
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 1.2,
          (Math.random() - 0.5) * 0.7,
          (Math.random() - 0.5) * 1.0
        ),
        u, v,
        radius: 0.28 + Math.random() * 0.22,
        wobFreq: 3 + Math.random() * 4,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // ---- Animation loop ----
    const clock = new THREE.Clock();
    let simTime = 0;
    let spawnAccumulator = 1.5; // spawn a few immediately

    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();

    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.05);

      if (braneCountRef.current !== lastBraneCount) {
        lastBraneCount = braneCountRef.current;
        layoutBranes(lastBraneCount);
      }

      if (isPlayingRef.current) {
        simTime += dt;
        spawnAccumulator += dt * spawnRateRef.current;
        while (spawnAccumulator >= 1) {
          spawnAccumulator -= 1;
          spawnString();
        }

        // Brane shimmer
        for (let b = 0; b < MAX_BRANES; b++) {
          braneFillMats[b].emissiveIntensity =
            0.5 + 0.15 * Math.sin(simTime * 1.3 + b * 1.7);
        }

        const n = braneCountRef.current;

        // Open strings
        for (const s of openStrings) {
          if (!s.active) continue;
          s.age += dt;
          if (s.braneA >= n || s.braneB >= n) {
            s.life = Math.min(s.life, s.age + 0.4);
          }
          if (s.age >= s.life) {
            s.active = false;
            s.line.visible = false;
            s.endA.visible = false;
            s.endB.visible = false;
            continue;
          }
          const env = Math.max(
            0,
            Math.min(s.age / 0.6, 1, (s.life - s.age) / 0.8)
          );

          const xa = braneXs[s.braneA];
          const xb = braneXs[s.braneB];
          const ya = THREE.MathUtils.clamp(
            s.ya + 0.6 * Math.sin(simTime * s.fa1 + s.pa1),
            -PLANE_HALF_Y, PLANE_HALF_Y
          );
          const za = THREE.MathUtils.clamp(
            s.za + 0.8 * Math.sin(simTime * s.fa2 + s.pa2),
            -PLANE_HALF_Z, PLANE_HALF_Z
          );
          const yb = THREE.MathUtils.clamp(
            s.yb + 0.6 * Math.sin(simTime * s.fb1 + s.pb1),
            -PLANE_HALF_Y, PLANE_HALF_Y
          );
          const zb = THREE.MathUtils.clamp(
            s.zb + 0.8 * Math.sin(simTime * s.fb2 + s.pb2),
            -PLANE_HALF_Z, PLANE_HALF_Z
          );

          tmpA.set(xa, ya, za);
          tmpB.set(xb, yb, zb);
          const sameBrane = s.braneA === s.braneB;
          const standingAmp = 0.22 * env;
          const standingOsc = Math.cos(s.omega * simTime + s.phase);

          for (let k = 0; k < STRING_SEGMENTS; k++) {
            const tS = k / (STRING_SEGMENTS - 1);
            const bulge = Math.sin(Math.PI * tS);
            const wobbleAmt =
              standingAmp * Math.sin(s.mode * Math.PI * tS) * standingOsc;
            let px = tmpA.x + (tmpB.x - tmpA.x) * tS + s.wobble.x * wobbleAmt;
            const py = tmpA.y + (tmpB.y - tmpA.y) * tS + s.wobble.y * wobbleAmt;
            const pz = tmpA.z + (tmpB.z - tmpA.z) * tS + s.wobble.z * wobbleAmt;
            if (sameBrane) {
              // Arc off the brane and return: endpoints stay pinned to the plane
              px += s.arcAmp * bulge * env;
            }
            s.positions[k * 3] = px;
            s.positions[k * 3 + 1] = py;
            s.positions[k * 3 + 2] = pz;
          }
          // Lock endpoints exactly onto the brane surfaces
          s.positions[0] = xa;
          s.positions[1] = ya;
          s.positions[2] = za;
          s.positions[(STRING_SEGMENTS - 1) * 3] = xb;
          s.positions[(STRING_SEGMENTS - 1) * 3 + 1] = yb;
          s.positions[(STRING_SEGMENTS - 1) * 3 + 2] = zb;
          s.geo.attributes.position.needsUpdate = true;

          s.mat.opacity = 0.9 * env;
          s.endAMat.opacity = env;
          s.endBMat.opacity = env;
          s.endA.position.set(xa, ya, za);
          s.endB.position.set(xb, yb, zb);
          const pulse = 0.8 + 0.35 * Math.sin(simTime * 5 + s.phase);
          s.endA.scale.setScalar(env * pulse);
          s.endB.scale.setScalar(env * pulse);
        }

        // Closed loops drifting through the bulk
        for (const c of closedLoops) {
          c.center.addScaledVector(c.vel, dt);
          if (Math.abs(c.center.x) > 9) c.vel.x *= -1;
          if (Math.abs(c.center.y) > 5) c.vel.y *= -1;
          if (Math.abs(c.center.z) > 7) c.vel.z *= -1;

          for (let k = 0; k < LOOP_POINTS; k++) {
            const theta = (k / LOOP_POINTS) * Math.PI * 2;
            const r =
              c.radius *
              (1 +
                0.25 * Math.sin(3 * theta + c.wobFreq * simTime + c.phase) +
                0.12 * Math.sin(5 * theta - c.wobFreq * 0.7 * simTime));
            const cu = Math.cos(theta) * r;
            const cv = Math.sin(theta) * r;
            c.positions[k * 3] = c.center.x + c.u.x * cu + c.v.x * cv;
            c.positions[k * 3 + 1] = c.center.y + c.u.y * cu + c.v.y * cv;
            c.positions[k * 3 + 2] = c.center.z + c.u.z * cu + c.v.z * cv;
          }
          c.geo.attributes.position.needsUpdate = true;
          c.mat.opacity = 0.5 + 0.3 * Math.sin(simTime * 2 + c.phase);
        }

        stars.rotation.y += dt * 0.01;
      }

      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);

    // ---- Resize handler ----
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
          D-Brane Stack — Open Strings End on Branes
        </span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-indigo-100">
          {braneCount} {braneCount === 1 ? 'brane' : 'branes'}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 500 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Number of branes: {braneCount}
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
              String spawn rate: {spawnRate.toFixed(1)}/s
            </label>
            <RangeInput
              min={0.5}
              max={8}
              step={0.5}
              value={spawnRate}
              onChange={(e) => setSpawnRate(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={isPlaying}
            onPressedChange={() => setIsPlaying(!isPlaying)}
            size="default"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </ToggleButton>
          <div className="flex flex-wrap gap-4 text-xs font-mono text-gray-500">
            <span><span className="text-indigo-400">—</span> open string (same brane)</span>
            <span><span className="text-cyan-400">—</span> stretched (between branes)</span>
            <span><span className="text-purple-400">○</span> closed string (bulk)</span>
          </div>
        </div>

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Drag</strong> to orbit,{' '}
          <strong className="text-gray-400">scroll</strong> to zoom. Open-string
          endpoints are pinned to the brane surfaces — they slide freely along
          each brane but can never leave it. Closed-string loops obey no such
          condition and drift anywhere in the bulk.
        </p>
      </div>
    </div>
  );
}
