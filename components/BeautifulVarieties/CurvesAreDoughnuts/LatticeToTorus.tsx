'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const SEG_U = 72;
const SEG_V = 44;

const FLAT_SCALE = 1.9;
const TUBE = (FLAT_SCALE * 1) / (2 * Math.PI); // circumference matches the u-period

function smoothstep(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

/**
 * Rolling a fundamental parallelogram into a torus.
 *
 * Stage 1 (m in [0,1]) glues the u = 0 and u = 1 edges into a tube;
 * stage 2 (m in [1,2]) bends the tube round until its ends meet.
 *
 * An honest caveat, which the caption repeats: a flat torus cannot be
 * smoothly embedded isometrically in 3-space (only infinitely crinkled
 * Nash–Kuiper C¹ embeddings exist), so the finished doughnut cannot carry
 * the true flat metric. tau genuinely controls the flat tile and the
 * doughnut's proportions; the roundness is an artefact of living in R³.
 */
function torusPoint(
  u: number,
  v: number,
  m: number,
  reTau: number,
  imTau: number,
  target: THREE.Vector3
): void {
  const H = imTau;
  // Flat parallelogram, centred
  const px = u + v * reTau;
  const py = v * H;
  const fx = (px - 0.5 - reTau / 2) * FLAT_SCALE;
  const fy = (py - H / 2) * FLAT_SCALE;

  // Tube: the u-direction rolled into a circle of circumference FLAT_SCALE
  const alpha = 2 * Math.PI * u;
  const cx = TUBE * Math.sin(alpha);
  const cz = TUBE * (Math.cos(alpha) - 1);
  const cy = fy;

  // Doughnut: the v-direction rolled up too. bigR is the v-period's radius,
  // floored so the tube never passes through itself.
  const bigR = Math.max(TUBE * 1.85, (H * FLAT_SCALE) / (2 * Math.PI));
  const psi = 2 * Math.PI * v;
  const ring = bigR + TUBE * Math.cos(alpha);
  const tx = ring * Math.cos(psi);
  const ty = ring * Math.sin(psi);
  const tz = TUBE * Math.sin(alpha);

  if (m <= 1) {
    const t = smoothstep(m);
    target.set(fx + (cx - fx) * t, cy, 0 + (cz - 0) * t);
  } else {
    const t = smoothstep(m - 1);
    target.set(cx + (tx - cx) * t, cy + (ty - cy) * t, cz + (tz - cz) * t);
  }
}

export function LatticeToTorus({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh;
    edgeA: THREE.Line;
    edgeB: THREE.Line;
    animationId: number;
  } | null>(null);

  const [morph, setMorph] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reTau, setReTau] = useState(0.25);
  const [imTau, setImTau] = useState(0.85);

  const paramsRef = useRef({ morph, reTau, imTau });
  paramsRef.current = { morph, reTau, imTau };

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.6, 3.1);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 0.85);
    key.position.set(2, 3, 2);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xd946ef, 0.5);
    fill.position.set(-2, -1, -2);
    scene.add(fill);

    const geometry = new THREE.PlaneGeometry(1, 1, SEG_U, SEG_V);
    const material = new THREE.MeshPhongMaterial({
      color: 0xc026d3,
      emissive: 0x2a0a2e,
      shininess: 55,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.94,
      wireframe: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const grid = new THREE.Mesh(
      geometry.clone(),
      new THREE.MeshBasicMaterial({ color: 0xf0abfc, wireframe: true, transparent: true, opacity: 0.14 })
    );
    mesh.add(grid);

    const edgeA = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xfef08a, linewidth: 2 })
    );
    const edgeB = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x67e8f9, linewidth: 2 })
    );
    scene.add(edgeA);
    scene.add(edgeB);

    stateRef.current = {
      scene,
      camera,
      renderer,
      controls,
      mesh,
      edgeA,
      edgeB,
      animationId: 0,
    };

    const p = new THREE.Vector3();

    const updateGeometry = () => {
      const { morph: m, reTau: rt, imTau: it } = paramsRef.current;
      const pos = geometry.attributes.position;
      for (let j = 0; j <= SEG_V; j++) {
        for (let i = 0; i <= SEG_U; i++) {
          const idx = j * (SEG_U + 1) + i;
          torusPoint(i / SEG_U, j / SEG_V, m, rt, it, p);
          pos.setXYZ(idx, p.x, p.y, p.z);
        }
      }
      pos.needsUpdate = true;
      geometry.computeVertexNormals();
      (grid.geometry as THREE.BufferGeometry).copy(geometry);

      // the two glued edge pairs
      const ptsA: THREE.Vector3[] = [];
      const ptsB: THREE.Vector3[] = [];
      for (let k = 0; k <= SEG_U; k++) {
        const q = new THREE.Vector3();
        torusPoint(k / SEG_U, 0, m, rt, it, q);
        ptsA.push(q);
      }
      for (let k = 0; k <= SEG_V; k++) {
        const q = new THREE.Vector3();
        torusPoint(0, k / SEG_V, m, rt, it, q);
        ptsB.push(q);
      }
      edgeA.geometry.dispose();
      edgeA.geometry = new THREE.BufferGeometry().setFromPoints(ptsA);
      edgeB.geometry.dispose();
      edgeB.geometry = new THREE.BufferGeometry().setFromPoints(ptsB);
    };

    updateGeometry();

    let last = 0;
    const animate = (time: number) => {
      if (!stateRef.current) return;
      controls.update();
      if (time - last > 33) {
        updateGeometry();
        last = time;
      }
      renderer.render(scene, camera);
      stateRef.current.animationId = requestAnimationFrame(animate);
    };
    animate(0);

    const handleResize = () => {
      if (!containerRef.current || !stateRef.current) return;
      const w = containerRef.current.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (stateRef.current) {
        cancelAnimationFrame(stateRef.current.animationId);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        container.removeChild(renderer.domElement);
        stateRef.current = null;
      }
    };
  }, []);

  // autoplay
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setMorph((m) => {
        const next = m + 0.012;
        return next >= 2 ? 2 : next;
      });
    }, 30);
    return () => window.clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    if (morph >= 2 && playing) setPlaying(false);
  }, [morph, playing]);

  const stageLabel =
    morph < 0.02
      ? 'A flat parallelogram — one tile of the lattice'
      : morph < 1
        ? 'Gluing the left and right edges…'
        : morph < 1.98
          ? 'Now bending the tube round to glue top to bottom…'
          : 'A torus. The parallelogram has become a doughnut.';

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Gluing: {(morph / 2 * 100).toFixed(0)}%
          </label>
          <RangeInput
            min={0}
            max={2}
            step={0.01}
            value={morph}
            onChange={(e) => {
              setPlaying(false);
              setMorph(Number(e.target.value));
            }}
            className="w-full"
          />
        </div>
        <ActionButton
          primary
          size="default"
          onClick={() => {
            if (morph >= 2) setMorph(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? 'Pause' : morph >= 2 ? 'Replay' : 'Play'}
        </ActionButton>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="flex-1 min-w-[160px]">
          <label className="block text-xs text-muted-foreground mb-1">
            Re τ = {reTau.toFixed(2)} (how much the tile leans)
          </label>
          <RangeInput
            min={-0.5}
            max={0.5}
            step={0.01}
            value={reTau}
            onChange={(e) => setReTau(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="flex-1 min-w-[160px]">
          <label className="block text-xs text-muted-foreground mb-1">
            Im τ = {imTau.toFixed(2)} (how tall it is)
          </label>
          <RangeInput
            min={0.35}
            max={1.8}
            step={0.01}
            value={imTau}
            onChange={(e) => setImTau(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[480px] rounded-lg overflow-hidden border border-border"
      />

      <div className="bg-muted/50 rounded-md p-4">
        <div className="text-sm font-semibold text-module mb-1">
          {stageLabel}
        </div>
        <p className="text-sm text-foreground/80">
          Take the complex plane and a lattice — all the points m + n&tau; for whole numbers m and
          n. Declare two complex numbers to be the same if they differ by a lattice vector, and the
          entire plane collapses onto a single tile with its opposite edges glued. The{' '}
          <span className="text-yellow-500 font-medium">yellow</span> and{' '}
          <span className="text-cyan-400 font-medium">cyan</span> curves are those two glued edge
          pairs; on the finished doughnut they are the two loops you cannot shrink away.
        </p>
        <p className="text-xs text-muted-foreground mt-2">
          One honest caveat: a flat torus cannot be bent smoothly into 3-space without
          stretching (only an infinitely crinkled embedding avoids it), so the round doughnut
          cannot carry the true flat metric. &tau; genuinely controls the tile and
          the doughnut&rsquo;s proportions — the roundness is the price of drawing it here.
        </p>
      </div>
    </div>
  );
}
