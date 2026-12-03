'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton } from '@/components/shared/DemoControls';
import { disposeObject3D } from '@/components/shared/disposeThree';

// ---------------------------------------------------------------------------
// Landscape Explorer
// ---------------------------------------------------------------------------
// The string landscape: each way of compactifying the extra dimensions is a
// valley in a vast potential landscape — a metastable vacuum with its own
// cosmological constant, gauge groups, and particle content. Estimates run
// to ~10^500 vacua. This terrain shows a tiny schematic patch: fly over it,
// click a glowing valley marker, and read off that vacuum's (schematic)
// physics. One valley is tagged "our universe?".
// ---------------------------------------------------------------------------

interface VacuumInfo {
  id: number;
  name: string;
  lambda: string;
  gauge: string;
  generations: number;
  susy: string;
  ours: boolean;
}

const GAUGE_GROUPS = [
  'SU(4) × SU(2) × SU(2)',
  'E₈ × E₈ (broken)',
  'SO(32) (broken)',
  'SU(5) GUT',
  'SO(10) GUT',
  'E₆ × U(1)²',
  'SU(3) × SU(3) × SU(3)',
  'U(1)⁶ (no non-abelian factors)',
];

const SUSY_STATES = [
  'broken near the compactification scale',
  'broken at high scale',
  'unbroken N = 1',
  'badly broken (no light superpartners)',
];

// Deterministic PRNG (mulberry32)
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface NoiseOctave {
  amp: number;
  fx: number;
  fz: number;
  px: number;
  pz: number;
}

function makeOctaves(rand: () => number): NoiseOctave[] {
  const octaves: NoiseOctave[] = [];
  let amp = 2.4;
  let freq = 0.07;
  for (let i = 0; i < 5; i++) {
    octaves.push({
      amp,
      fx: freq * (0.8 + 0.5 * rand()),
      fz: freq * (0.8 + 0.5 * rand()),
      px: rand() * Math.PI * 2,
      pz: rand() * Math.PI * 2,
    });
    amp *= 0.55;
    freq *= 1.9;
  }
  return octaves;
}

function terrainHeight(x: number, z: number, octaves: NoiseOctave[]): number {
  let hgt = 0;
  for (const o of octaves) {
    hgt += o.amp * Math.sin(x * o.fx + o.px) * Math.cos(z * o.fz + o.pz);
  }
  return hgt;
}

const TERRAIN_SIZE = 80;
const TERRAIN_SEGS = 120;

export function LandscapeExplorer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const worldRef = useRef<{
    markerMeshes: THREE.Mesh[];
    markerMats: THREE.MeshPhongMaterial[];
    vacua: VacuumInfo[];
  } | null>(null);

  const [seed, setSeed] = useState(7);
  const [autoRotate, setAutoRotate] = useState(true);
  const [selected, setSelected] = useState<VacuumInfo | null>(null);
  const [valleyCount, setValleyCount] = useState(0);

  const autoRotateRef = useRef(autoRotate);
  useEffect(() => { autoRotateRef.current = autoRotate; }, [autoRotate]);

  // Build renderer, camera, controls and lights once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ---- Scene setup ----
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    scene.fog = new THREE.Fog(0x0a0a1a, 60, 140);

    const width = container.clientWidth || 700;
    const height = 500;

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 300);
    camera.position.set(38, 30, 38);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0, 0);
    controls.minDistance = 12;
    controls.maxDistance = 110;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotateSpeed = 0.6;

    // ---- Lighting ----
    scene.add(new THREE.AmbientLight(0x404060, 0.9));
    const dirLight = new THREE.DirectionalLight(0xc4b5fd, 0.9);
    dirLight.position.set(30, 40, 20);
    scene.add(dirLight);
    const fillLight = new THREE.DirectionalLight(0x6366f1, 0.35);
    fillLight.position.set(-25, 20, -30);
    scene.add(fillLight);

    sceneRef.current = scene;

    // ---- Click-to-select (with drag rejection) ----
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      raycaster.params.Points = { threshold: 1 };
      const current = worldRef.current;
      if (!current) return;
      const { markerMeshes, markerMats, vacua } = current;
      const hits = raycaster.intersectObjects(markerMeshes, false);
      if (hits.length > 0) {
        const idx = markerMeshes.indexOf(hits[0].object as THREE.Mesh);
        if (idx >= 0) {
          setSelected(vacua[idx]);
          for (let i = 0; i < markerMeshes.length; i++) {
            markerMeshes[i].scale.setScalar(i === idx ? 1.6 : 1.0);
            markerMats[i].emissiveIntensity = i === idx ? 1.2 : 0.7;
          }
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ---- Animation loop ----
    let t = 0;
    const animate = () => {
      t += 1 / 60;
      controls.autoRotate = autoRotateRef.current;
      // Gentle marker pulse
      const pulse = 0.7 + 0.25 * Math.sin(t * 2.2);
      const { markerMeshes = [], markerMats = [] } = worldRef.current ?? {};
      for (let i = 0; i < markerMats.length; i++) {
        if (markerMeshes[i].scale.x < 1.3) {
          markerMats[i].emissiveIntensity = pulse;
        }
      }
      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);

    // ---- Resize handler ----
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
      sceneRef.current = null;
      worldRef.current = null;
    };
  }, []);

  // Regenerate only the terrain, valley markers and label for each seed
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    setSelected(null);
    const world = new THREE.Group();

    // ---- Terrain ----
    const rand = mulberry32(seed * 1013904223 + 12345);
    const octaves = makeOctaves(rand);

    const terrainGeo = new THREE.PlaneGeometry(
      TERRAIN_SIZE, TERRAIN_SIZE, TERRAIN_SEGS, TERRAIN_SEGS
    );
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position;
    let hMin = Infinity;
    let hMax = -Infinity;
    for (let i = 0; i < tPos.count; i++) {
      const hgt = terrainHeight(tPos.getX(i), tPos.getZ(i), octaves);
      tPos.setY(i, hgt);
      if (hgt < hMin) hMin = hgt;
      if (hgt > hMax) hMax = hgt;
    }
    tPos.needsUpdate = true;
    terrainGeo.computeVertexNormals();

    // Height-based vertex colors: deep indigo valleys -> violet peaks
    const tColors = new Float32Array(tPos.count * 3);
    const lowC = new THREE.Color(0x1e1b4b);
    const midC = new THREE.Color(0x4338ca);
    const highC = new THREE.Color(0xc084fc);
    const tmp = new THREE.Color();
    for (let i = 0; i < tPos.count; i++) {
      const t = (tPos.getY(i) - hMin) / (hMax - hMin || 1);
      if (t < 0.5) tmp.lerpColors(lowC, midC, t * 2);
      else tmp.lerpColors(midC, highC, (t - 0.5) * 2);
      tColors[i * 3] = tmp.r;
      tColors[i * 3 + 1] = tmp.g;
      tColors[i * 3 + 2] = tmp.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));

    const terrainMat = new THREE.MeshPhongMaterial({
      vertexColors: true,
      flatShading: true,
      shininess: 8,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    world.add(terrainMesh);

    // ---- Find valleys (local minima on a coarse grid) ----
    const candidates: Array<{ x: number; z: number; h: number }> = [];
    const step = 2;
    const half = TERRAIN_SIZE / 2 - 6;
    for (let x = -half; x <= half; x += step) {
      for (let z = -half; z <= half; z += step) {
        const h0 = terrainHeight(x, z, octaves);
        let isMin = true;
        for (let dx = -step; dx <= step && isMin; dx += step) {
          for (let dz = -step; dz <= step; dz += step) {
            if (dx === 0 && dz === 0) continue;
            if (terrainHeight(x + dx, z + dz, octaves) < h0) {
              isMin = false;
              break;
            }
          }
        }
        if (isMin) candidates.push({ x, z, h: h0 });
      }
    }
    candidates.sort((a, b) => a.h - b.h);
    const valleys: Array<{ x: number; z: number; h: number }> = [];
    for (const cand of candidates) {
      if (valleys.length >= 18) break;
      if (valleys.every((v) => Math.hypot(v.x - cand.x, v.z - cand.z) > 9)) {
        valleys.push(cand);
      }
    }
    setValleyCount(valleys.length);

    // ---- Vacuum data + markers ----
    const oursIndex = Math.floor(rand() * valleys.length);
    const vacua: VacuumInfo[] = valleys.map((v, i) => {
      const ours = i === oursIndex;
      const lamVal = v.h * 0.8;
      return {
        id: i,
        name: ours ? 'Vacuum #' + (i + 1) + ' — our universe?' : 'Vacuum #' + (i + 1),
        lambda: ours
          ? '+0.7 × 10⁻¹²² (tiny and positive)'
          : `${lamVal >= 0 ? '+' : '−'}${Math.abs(lamVal).toFixed(2)} × 10⁻¹²²`,
        gauge: ours
          ? 'SU(3) × SU(2) × U(1) — the Standard Model'
          : GAUGE_GROUPS[Math.floor(rand() * GAUGE_GROUPS.length)],
        generations: ours ? 3 : Math.floor(rand() * 5),
        susy: ours
          ? 'broken (no superpartners seen so far)'
          : SUSY_STATES[Math.floor(rand() * SUSY_STATES.length)],
        ours,
      };
    });

    const markerGroup = new THREE.Group();
    const markerMeshes: THREE.Mesh[] = [];
    const markerGeo = new THREE.SphereGeometry(0.7, 20, 20);
    const markerMats: THREE.MeshPhongMaterial[] = [];
    for (let i = 0; i < valleys.length; i++) {
      const v = valleys[i];
      const mat = new THREE.MeshPhongMaterial({
        color: vacua[i].ours ? 0x34d399 : 0xf472b6,
        emissive: vacua[i].ours ? 0x34d399 : 0xf472b6,
        emissiveIntensity: 0.7,
      });
      markerMats.push(mat);
      const mesh = new THREE.Mesh(markerGeo, mat);
      mesh.position.set(v.x, v.h + 0.9, v.z);
      markerGroup.add(mesh);
      markerMeshes.push(mesh);
    }
    world.add(markerGroup);

    // "our universe?" sprite label
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 256;
    labelCanvas.height = 64;
    const labelCtx = labelCanvas.getContext('2d');
    if (labelCtx) {
      labelCtx.fillStyle = 'rgba(10, 10, 26, 0.75)';
      labelCtx.fillRect(0, 0, 256, 64);
      labelCtx.fillStyle = '#34d399';
      labelCtx.font = 'bold 30px sans-serif';
      labelCtx.textAlign = 'center';
      labelCtx.textBaseline = 'middle';
      labelCtx.fillText('our universe?', 128, 32);
      const labelTexture = new THREE.CanvasTexture(labelCanvas);
      const labelMat = new THREE.SpriteMaterial({ map: labelTexture, transparent: true });
      const labelSprite = new THREE.Sprite(labelMat);
      const ours = valleys[oursIndex];
      labelSprite.position.set(ours.x, ours.h + 4.2, ours.z);
      labelSprite.scale.set(9, 2.25, 1);
      world.add(labelSprite);
    }

    scene.add(world);
    worldRef.current = { markerMeshes, markerMats, vacua };

    return () => {
      scene.remove(world);
      disposeObject3D(world);
      worldRef.current = null;
    };
  }, [seed]);

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">
          The String Landscape — a schematic patch of ~10&#8309;&#8304;&#8304; vacua
        </span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-indigo-100">
          {valleyCount} vacua shown
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 500 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary size="default" onClick={() => setSeed((s) => s + 1)}>
            Regenerate landscape
          </ActionButton>
          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRotate}
              onChange={(e) => setAutoRotate(e.target.checked)}
              className="rounded accent-primary"
            />
            Auto-orbit
          </label>
        </div>

        {selected ? (
          <div className={`rounded-lg p-4 border ${
            selected.ours
              ? 'border-emerald-500/50 bg-emerald-500/10'
              : 'border-indigo-500/40 bg-indigo-500/10'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className={`text-sm font-bold ${
                selected.ours ? 'text-emerald-400' : 'text-indigo-300'
              }`}>
                {selected.name}
              </span>
              <span className="text-xs text-gray-500 font-mono">schematic properties</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs font-mono">
              <div>
                <span className="text-gray-500 block">Cosmological constant &Lambda;</span>
                <span className="text-gray-200">{selected.lambda}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Gauge group</span>
                <span className="text-gray-200">{selected.gauge}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Fermion generations</span>
                <span className="text-gray-200">{selected.generations}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Supersymmetry</span>
                <span className="text-gray-200">{selected.susy}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg p-4 border border-gray-800 bg-gray-900/60">
            <span className="text-sm text-gray-400">
              Click a glowing valley marker to inspect that vacuum&apos;s physics.
            </span>
          </div>
        )}

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Drag</strong> to fly around,{' '}
          <strong className="text-gray-400">scroll</strong> to zoom,{' '}
          <strong className="text-gray-400">click</strong> a marker to select a vacuum.
          Every valley is a metastable way of curling up string theory&apos;s extra
          dimensions, and each one fixes different &quot;constants of nature.&quot; The
          vacuum properties shown here are illustrative labels, not computed from a real
          compactification — no one can yet derive our universe&apos;s valley from first
          principles.
        </p>
      </div>
    </div>
  );
}
