'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Planck Zoom Journey
// ---------------------------------------------------------------------------
// A continuous zoom through 25 orders of magnitude: atom -> nucleus ->
// quarks -> the "desert" -> a Planck-scale string. The slider controls the
// exponent x in 10^-x meters; each stage fades and scales as you pass it.
// ---------------------------------------------------------------------------

interface Stage {
  center: number; // exponent at which this stage fills the view
  label: string;
  sublabel: string;
}

const STAGES: Stage[] = [
  { center: 10, label: 'Atom', sublabel: 'Electron cloud around a nucleus (~10⁻¹⁰ m)' },
  { center: 14, label: 'Nucleus', sublabel: 'Protons and neutrons bound together (~10⁻¹⁴ m)' },
  { center: 16.5, label: 'Quarks', sublabel: 'Three quarks inside a proton (~10⁻¹⁶ m)' },
  { center: 25, label: 'The Desert', sublabel: 'Nineteen orders of magnitude with no known structure' },
  { center: 34, label: 'Planck-Scale String', sublabel: 'A vibrating loop at ~10⁻³⁵ m — the proposed end of the road' },
];

const EXP_MIN = 10;
const EXP_MAX = 35;
const STAGE_WIDTH = 2.8;

function stageVisibility(exp: number, center: number): number {
  const d = Math.abs(exp - center) / STAGE_WIDTH;
  if (d >= 1) return 0;
  // Smoothstep falloff
  const t = 1 - d;
  return t * t * (3 - 2 * t);
}

function currentStage(exp: number): Stage {
  let best = STAGES[0];
  let bestDist = Infinity;
  for (const s of STAGES) {
    const d = Math.abs(exp - s.center);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

export function PlanckZoomJourney() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [exponent, setExponent] = useState(10);
  const [isPlaying, setIsPlaying] = useState(false);
  const [zoomSpeed, setZoomSpeed] = useState(1.0);

  const exponentRef = useRef(exponent);
  const isPlayingRef = useRef(isPlaying);
  const zoomSpeedRef = useRef(zoomSpeed);

  useEffect(() => { exponentRef.current = exponent; }, [exponent]);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { zoomSpeedRef.current = zoomSpeed; }, [zoomSpeed]);

  // Loop -> React sync (throttled by value change)
  const setExponentFromLoop = useRef<(v: number) => void>(() => {});
  useEffect(() => {
    setExponentFromLoop.current = (v: number) => setExponent(v);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);

    const width = container.clientWidth || 700;
    const height = 480;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.01, 500);
    camera.position.set(0, 4, 14);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0, 0);
    controls.minDistance = 6;
    controls.maxDistance = 40;

    const ambient = new THREE.AmbientLight(0x404040, 0.8);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(8, 12, 8);
    scene.add(dirLight);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    function track<G extends THREE.BufferGeometry>(g: G): G {
      geometries.push(g);
      return g;
    }
    function trackM<M extends THREE.Material>(m: M): M {
      materials.push(m);
      return m;
    }

    // Per-stage groups, each with a list of fadeable materials
    interface StageGroup {
      group: THREE.Group;
      fadeMats: { mat: THREE.Material & { opacity: number }; baseOpacity: number }[];
    }

    function makeStageGroup(): StageGroup {
      const group = new THREE.Group();
      scene.add(group);
      return { group, fadeMats: [] };
    }

    function addFade(sg: StageGroup, mat: THREE.Material & { opacity: number }, baseOpacity: number) {
      mat.transparent = true;
      mat.opacity = 0;
      sg.fadeMats.push({ mat, baseOpacity });
    }

    // ---- Stage 0: Atom ----
    const atom = makeStageGroup();
    const atomNucleusMat = trackM(new THREE.MeshPhongMaterial({ color: 0x818cf8, emissive: 0x6366f1, emissiveIntensity: 0.7 }));
    addFade(atom, atomNucleusMat, 1);
    const atomNucleus = new THREE.Mesh(track(new THREE.SphereGeometry(0.4, 24, 24)), atomNucleusMat);
    atom.group.add(atomNucleus);

    const ringGroups: THREE.Group[] = [];
    const ringTilts: [number, number][] = [
      [0.4, 0.0],
      [1.2, 1.0],
      [2.0, 2.2],
    ];
    const ringGeo = track(new THREE.TorusGeometry(4, 0.02, 8, 96));
    const electronGeo = track(new THREE.SphereGeometry(0.22, 16, 16));
    for (const [rx, rz] of ringTilts) {
      const holder = new THREE.Group();
      holder.rotation.x = rx;
      holder.rotation.z = rz;
      const ringMat = trackM(new THREE.MeshBasicMaterial({ color: 0x4f46e5 }));
      addFade(atom, ringMat, 0.35);
      holder.add(new THREE.Mesh(ringGeo, ringMat));

      const spinner = new THREE.Group();
      const eMat = trackM(new THREE.MeshPhongMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 0.8 }));
      addFade(atom, eMat, 1);
      const electron = new THREE.Mesh(electronGeo, eMat);
      electron.position.set(4, 0, 0);
      spinner.add(electron);
      holder.add(spinner);
      ringGroups.push(spinner);
      atom.group.add(holder);
    }

    // ---- Stage 1: Nucleus ----
    const nucleus = makeStageGroup();
    const nucleonGeo = track(new THREE.SphereGeometry(0.85, 20, 20));
    const nucleonPositions: THREE.Vector3[] = [];
    // Deterministic pseudo-random cluster
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed % 1000) / 1000;
    };
    for (let i = 0; i < 13; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = Math.cbrt(rand()) * 1.9;
      nucleonPositions.push(new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      ));
    }
    nucleonPositions.forEach((p, i) => {
      const isProton = i % 2 === 0;
      const mat = trackM(new THREE.MeshPhongMaterial({
        color: isProton ? 0xf43f5e : 0x60a5fa,
        emissive: isProton ? 0xf43f5e : 0x60a5fa,
        emissiveIntensity: 0.25,
      }));
      addFade(nucleus, mat, 1);
      const m = new THREE.Mesh(nucleonGeo, mat);
      m.position.copy(p);
      nucleus.group.add(m);
    });

    // ---- Stage 2: Quarks in a proton ----
    const proton = makeStageGroup();
    const shellMat = trackM(new THREE.MeshBasicMaterial({ color: 0x6366f1, wireframe: true }));
    addFade(proton, shellMat, 0.25);
    proton.group.add(new THREE.Mesh(track(new THREE.SphereGeometry(3.2, 20, 20)), shellMat));

    const quarkColors = [0xa78bfa, 0x34d399, 0xf59e0b];
    const quarkGeo = track(new THREE.SphereGeometry(0.5, 20, 20));
    const quarks: THREE.Mesh[] = [];
    const quarkBase: THREE.Vector3[] = [
      new THREE.Vector3(1.6, 0.9, 0),
      new THREE.Vector3(-1.6, 0.9, 0.4),
      new THREE.Vector3(0, -1.6, -0.4),
    ];
    quarkColors.forEach((c, i) => {
      const mat = trackM(new THREE.MeshPhongMaterial({ color: c, emissive: c, emissiveIntensity: 0.7 }));
      addFade(proton, mat, 1);
      const q = new THREE.Mesh(quarkGeo, mat);
      q.position.copy(quarkBase[i]);
      quarks.push(q);
      proton.group.add(q);
    });

    const gluonMat = trackM(new THREE.LineBasicMaterial({ color: 0xc4b5fd }));
    addFade(proton, gluonMat, 0.6);
    const gluonPositions = new Float32Array(6 * 3); // 3 segments x 2 points
    const gluonGeo = track(new THREE.BufferGeometry());
    gluonGeo.setAttribute('position', new THREE.BufferAttribute(gluonPositions, 3));
    proton.group.add(new THREE.LineSegments(gluonGeo, gluonMat));

    // ---- Stage 3: The desert (sparse drifting points) ----
    const desert = makeStageGroup();
    const desertCount = 240;
    const desertPositions = new Float32Array(desertCount * 3);
    for (let i = 0; i < desertCount; i++) {
      desertPositions[i * 3] = (rand() - 0.5) * 24;
      desertPositions[i * 3 + 1] = (rand() - 0.5) * 16;
      desertPositions[i * 3 + 2] = (rand() - 0.5) * 24;
    }
    const desertGeo = track(new THREE.BufferGeometry());
    desertGeo.setAttribute('position', new THREE.BufferAttribute(desertPositions, 3));
    const desertMat = trackM(new THREE.PointsMaterial({ color: 0x64748b, size: 0.06, sizeAttenuation: true }));
    addFade(desert, desertMat, 0.7);
    const desertPoints = new THREE.Points(desertGeo, desertMat);
    desert.group.add(desertPoints);

    // ---- Stage 4: Planck-scale string (vibrating loop) ----
    const stringStage = makeStageGroup();
    const stringSegments = 200;
    const stringPositions = new Float32Array((stringSegments + 1) * 3);
    const stringGeo = track(new THREE.BufferGeometry());
    stringGeo.setAttribute('position', new THREE.BufferAttribute(stringPositions, 3));
    const stringMat = trackM(new THREE.LineBasicMaterial({ color: 0x818cf8 }));
    addFade(stringStage, stringMat, 1);
    stringStage.group.add(new THREE.Line(stringGeo, stringMat));

    const glowMat = trackM(new THREE.PointsMaterial({
      color: 0xa5b4fc,
      size: 0.22,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    addFade(stringStage, glowMat, 0.5);
    stringStage.group.add(new THREE.Points(stringGeo, glowMat));

    const allStages: StageGroup[] = [atom, nucleus, proton, desert, stringStage];

    // ---- Animation loop ----
    let simTime = 0;
    let lastReported = -1;
    const dt = 1 / 60;

    const animate = () => {
      simTime += dt;

      if (isPlayingRef.current) {
        let e = exponentRef.current + dt * zoomSpeedRef.current * 1.6;
        if (e >= EXP_MAX) e = EXP_MIN; // loop the journey
        exponentRef.current = e;
        const rounded = Math.round(e * 20) / 20;
        if (rounded !== lastReported) {
          lastReported = rounded;
          setExponentFromLoop.current(rounded);
        }
      }

      const exp = exponentRef.current;

      // Fade + scale each stage: it grows as you zoom "through" it
      allStages.forEach((sg, i) => {
        const center = STAGES[i].center;
        const vis = stageVisibility(exp, center);
        sg.group.visible = vis > 0.005;
        const scale = Math.pow(10, (exp - center) * 0.35);
        sg.group.scale.setScalar(Math.min(Math.max(scale, 0.001), 60));
        for (const { mat, baseOpacity } of sg.fadeMats) {
          mat.opacity = baseOpacity * vis;
        }
      });

      // Atom electrons orbit
      ringGroups.forEach((spinner, i) => {
        spinner.rotation.y = simTime * (1.2 + i * 0.5) + i * 2.1;
      });

      // Nucleons jiggle
      nucleus.group.children.forEach((child, i) => {
        const p = nucleonPositions[i];
        if (!p) return;
        child.position.set(
          p.x + 0.08 * Math.sin(simTime * 3 + i * 1.7),
          p.y + 0.08 * Math.cos(simTime * 2.6 + i * 2.3),
          p.z + 0.08 * Math.sin(simTime * 2.2 + i),
        );
      });

      // Quarks jiggle + gluon lines follow
      quarks.forEach((q, i) => {
        const b = quarkBase[i];
        q.position.set(
          b.x + 0.35 * Math.sin(simTime * 4 + i * 2.1),
          b.y + 0.35 * Math.cos(simTime * 3.4 + i * 1.3),
          b.z + 0.35 * Math.sin(simTime * 2.9 + i * 0.7),
        );
      });
      for (let s = 0; s < 3; s++) {
        const a = quarks[s].position;
        const b = quarks[(s + 1) % 3].position;
        gluonPositions[s * 6] = a.x;
        gluonPositions[s * 6 + 1] = a.y;
        gluonPositions[s * 6 + 2] = a.z;
        gluonPositions[s * 6 + 3] = b.x;
        gluonPositions[s * 6 + 4] = b.y;
        gluonPositions[s * 6 + 5] = b.z;
      }
      gluonGeo.attributes.position.needsUpdate = true;

      // Desert drift
      desertPoints.rotation.y = simTime * 0.03;

      // Vibrating string loop
      if (stringStage.group.visible) {
        for (let i = 0; i <= stringSegments; i++) {
          const theta = (i / stringSegments) * Math.PI * 2;
          const r = 3.4
            + 0.55 * Math.sin(3 * theta + simTime * 4.5)
            + 0.3 * Math.sin(5 * theta - simTime * 3.2);
          stringPositions[i * 3] = r * Math.cos(theta);
          stringPositions[i * 3 + 1] = 0.7 * Math.sin(2 * theta + simTime * 3.8);
          stringPositions[i * 3 + 2] = r * Math.sin(theta);
        }
        stringGeo.attributes.position.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const stage = currentStage(exponent);

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">Journey to the Planck Scale</span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-indigo-100">
          {stage.label}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 480 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className="text-indigo-400">Scale: 10⁻{exponent.toFixed(1)} m</span>
          <span className="text-gray-400">{stage.sublabel}</span>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Zoom level (orders of magnitude below one meter)
          </label>
          <RangeInput
            min={EXP_MIN}
            max={EXP_MAX}
            step={0.05}
            value={exponent}
            onChange={(e) => setExponent(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500 font-mono mt-1">
            <span>10⁻¹⁰ m (atom)</span>
            <span>10⁻³⁵ m (Planck)</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Auto-zoom speed: {zoomSpeed.toFixed(1)}x
            </label>
            <RangeInput
              min={0.3}
              max={3.0}
              step={0.1}
              value={zoomSpeed}
              onChange={(e) => setZoomSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div className="flex items-center gap-3">
            <ToggleButton
              pressed={isPlaying}
              onPressedChange={() => setIsPlaying(!isPlaying)}
              size="default"
            >
              {isPlaying ? 'Pause Zoom' : 'Auto-Zoom'}
            </ToggleButton>
            <ActionButton
              onClick={() => { setIsPlaying(false); setExponent(EXP_MIN); }}
              size="default"
            >
              Reset
            </ActionButton>
          </div>
        </div>

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Drag</strong> to orbit,{' '}
          <strong className="text-gray-400">scroll</strong> to zoom the camera.
          The slider dives through 25 orders of magnitude — from the atom, past the
          nucleus and its quarks, across the vast unexplored &quot;desert,&quot; down to the
          Planck length where string theory proposes a vibrating loop of energy.
        </p>
      </div>
    </div>
  );
}
