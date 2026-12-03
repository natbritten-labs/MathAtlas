'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BARBERO_IMMIRZI } from '@/lib/loop-quantum-gravity/constants';
import {
  areaGap,
  areaInSquareMetres,
  punctureArea,
  totalArea,
} from '@/lib/loop-quantum-gravity/spectra';
import { formatSpin } from '@/lib/loop-quantum-gravity/spin-network';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const HEIGHT = 420;
const LINK_LENGTH = 4.2;

/** The spins the palette offers. Any positive half-integer is legal. */
const SPIN_PALETTE = [0.5, 1, 1.5, 2, 2.5, 3];

/** Sunflower placement keeps the punctures spread out however many there are. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

interface Puncture {
  id: number;
  j: number;
}

/** Link colour by spin, matching the palette used elsewhere in the module. */
function spinColour(j: number): number {
  const twoJ = Math.round(2 * j);
  if (twoJ <= 1) return 0x34d399;
  if (twoJ === 2) return 0x22d3ee;
  if (twoJ === 3) return 0xa78bfa;
  if (twoJ === 4) return 0xfbbf24;
  if (twoJ === 5) return 0xfb923c;
  return 0xfb7185;
}

function spinColourCss(j: number): string {
  return `#${spinColour(j).toString(16).padStart(6, '0')}`;
}

function formatSquareMetres(x: number): string {
  if (x === 0) return '0 m²';
  const exponent = Math.floor(Math.log10(x));
  const mantissa = x / 10 ** exponent;
  return `${mantissa.toFixed(2)}e${exponent} m²`;
}

/** Where the i-th of n punctures sits on a disc of the given radius. */
function punctureXZ(i: number, n: number, radius: number): [number, number] {
  if (n === 1) return [0, 0];
  const r = radius * 0.74 * Math.sqrt((i + 0.5) / n);
  const theta = i * GOLDEN_ANGLE;
  return [r * Math.cos(theta), r * Math.sin(theta)];
}

/** A small text sprite, the module's standard way of labelling a 3D object. */
function makeLabel(text: string, colorCss: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.font = 'bold 44px ui-monospace, monospace';
    ctx.fillStyle = colorCss;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 80, 38);
  }
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.1, 0.5, 1);
  return sprite;
}

function disposeObject(obj: THREE.Object3D) {
  const mesh = obj as Partial<THREE.Mesh> & Partial<THREE.Sprite>;
  if (mesh.geometry) mesh.geometry.dispose();
  const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
  const materials = Array.isArray(material) ? material : material ? [material] : [];
  for (const m of materials) {
    const map = (m as THREE.SpriteMaterial).map;
    if (map) map.dispose();
    m.dispose();
  }
}

function clearGroup(group: THREE.Group) {
  for (const child of [...group.children]) {
    child.traverse(disposeObject);
    group.remove(child);
  }
}

/**
 * Where the area of a surface actually comes from.
 *
 * Classically the area of a surface is an integral over the surface of the
 * densitised triad. Promote the triad to an operator on the spin network
 * Hilbert space and the integral collapses to a sum over the isolated points
 * where links of the graph puncture the surface: every puncture of spin j adds
 * 8*pi*gamma*sqrt(j(j+1)) Planck areas and the empty patches between punctures
 * add nothing at all. Rovelli and Smolin computed this in 1995; Ashtekar and
 * Lewandowski made the operator rigorous shortly afterwards. Add and remove
 * punctures here and watch the total move in jumps: there is no way to nudge
 * the area by a little, and no way to reach any value between zero and one
 * j = 1/2 puncture.
 */
export function PunctureSurface({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    group: THREE.Group;
    disc: THREE.Mesh;
    rim: THREE.LineLoop;
  } | null>(null);
  const nextIdRef = useRef(3);

  const [punctures, setPunctures] = useState<Puncture[]>([
    { id: 0, j: 0.5 },
    { id: 1, j: 1 },
    { id: 2, j: 0.5 },
  ]);
  const [paletteSpin, setPaletteSpin] = useState(0.5);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const gamma = BARBERO_IMMIRZI;
  const spins = useMemo(() => punctures.map((p) => p.j), [punctures]);
  const area = totalArea(spins, gamma);
  const gap = areaGap(gamma);

  // A disc of this area would have this radius. The theory does not say the
  // surface is a disc; the radius is just a faithful way to show the area.
  const radiusInPlanckLengths = Math.sqrt(area / Math.PI);
  const discRadius = area > 0 ? Math.min(5.4, 1.55 * Math.sqrt(area / gap)) : 0.9;

  // Scene setup, once.
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(42, width / HEIGHT, 0.1, 200);
    camera.position.set(6.4, 5.2, 7.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, HEIGHT);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 26;

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const key = new THREE.DirectionalLight(0xffffff, 0.75);
    key.position.set(3, 6, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x34d399, 0.45);
    fill.position.set(-4, -2, -3);
    scene.add(fill);

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1, 96),
      new THREE.MeshPhongMaterial({
        color: 0x10b981,
        emissive: 0x064e3b,
        emissiveIntensity: 0.5,
        shininess: 40,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.28,
      })
    );
    disc.rotation.x = -Math.PI / 2;
    scene.add(disc);

    const rim = new THREE.LineLoop(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.85 })
    );
    rim.rotation.x = -Math.PI / 2;
    scene.add(rim);

    const group = new THREE.Group();
    scene.add(group);

    sceneRef.current = { scene, group, disc, rim };

    const state = { animationId: 0 };
    const handleResize = () => {
      const w = container.clientWidth;
      camera.aspect = w / HEIGHT;
      camera.updateProjectionMatrix();
      renderer.setSize(w, HEIGHT);
    };
    window.addEventListener('resize', handleResize);

    const animate = () => {
      state.animationId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(state.animationId);
      clearGroup(group);
      scene.traverse(disposeObject);
      controls.dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
      sceneRef.current = null;
    };
  }, []);

  // Rebuild the punctures and resize the surface whenever the state changes.
  useEffect(() => {
    const refs = sceneRef.current;
    if (!refs) return;
    const { group, disc, rim } = refs;

    disc.geometry.dispose();
    disc.geometry = new THREE.CircleGeometry(discRadius, 96);
    (disc.material as THREE.MeshPhongMaterial).opacity = punctures.length === 0 ? 0.1 : 0.28;

    const rimPoints: THREE.Vector3[] = [];
    for (let i = 0; i < 128; i++) {
      const t = (i / 128) * Math.PI * 2;
      rimPoints.push(new THREE.Vector3(discRadius * Math.cos(t), discRadius * Math.sin(t), 0));
    }
    rim.geometry.dispose();
    rim.geometry = new THREE.BufferGeometry().setFromPoints(rimPoints);
    (rim.material as THREE.LineBasicMaterial).opacity = punctures.length === 0 ? 0.3 : 0.85;

    clearGroup(group);

    punctures.forEach((p, i) => {
      const [x, z] = punctureXZ(i, punctures.length, discRadius);
      const selected = p.id === selectedId;
      const colour = selected ? 0xffffff : spinColour(p.j);
      const thickness = 0.035 + 0.035 * p.j;

      const link = new THREE.Mesh(
        new THREE.CylinderGeometry(thickness, thickness, LINK_LENGTH, 10),
        new THREE.MeshPhongMaterial({
          color: colour,
          emissive: colour,
          emissiveIntensity: 0.35,
          shininess: 70,
        })
      );
      link.position.set(x, 0, z);
      group.add(link);

      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.11 + 0.05 * p.j, 18, 18),
        new THREE.MeshBasicMaterial({ color: selected ? 0xffffff : 0xf8fafc })
      );
      bead.position.set(x, 0, z);
      group.add(bead);

      const label = makeLabel(
        `j=${formatSpin(p.j)}`,
        selected ? '#ffffff' : spinColourCss(p.j)
      );
      label.position.set(x, LINK_LENGTH / 2 + 0.34, z);
      group.add(label);
    });
  }, [punctures, discRadius, selectedId]);

  const addPuncture = useCallback(
    (j: number) => {
      const id = nextIdRef.current++;
      setPunctures((prev) => [...prev, { id, j }]);
      setSelectedId(id);
    },
    []
  );

  const removePuncture = useCallback((id: number) => {
    setPunctures((prev) => prev.filter((p) => p.id !== id));
    setSelectedId((sel) => (sel === id ? null : sel));
  }, []);

  const setSpin = useCallback((id: number, j: number) => {
    setPunctures((prev) => prev.map((p) => (p.id === id ? { ...p, j } : p)));
  }, []);

  const smallestNonzero = useCallback(() => {
    const id = nextIdRef.current++;
    setPunctures([{ id, j: 0.5 }]);
    setSelectedId(id);
  }, []);

  const selected = punctures.find((p) => p.id === selectedId) ?? null;

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="text-[11px] font-mono text-gray-500">add a puncture of spin</span>
        {SPIN_PALETTE.map((j) => (
          <ToggleButton
            pressed={paletteSpin === j}
            onPressedChange={() => {
              setPaletteSpin(j);
              addPuncture(j);
            }}
            key={j}
            className="font-mono"
          >
            {formatSpin(j)}
          </ToggleButton>
        ))}
        <ActionButton onClick={smallestNonzero} className="ml-auto">
          smallest possible nonzero area
        </ActionButton>
        <ActionButton
          onClick={() => {
            setPunctures([]);
            setSelectedId(null);
          }}
        >
          clear
        </ActionButton>
      </div>

      <div ref={containerRef} className="w-full rounded-md overflow-hidden" />

      <div className="mt-3 flex flex-wrap gap-1.5 min-h-[2rem]">
        {punctures.length === 0 && (
          <span className="text-xs font-mono text-gray-500">
            no punctures: the surface has exactly zero area, the one value below the gap that
            is allowed
          </span>
        )}
        {punctures.map((p) => (
          <span
            key={p.id}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-mono transition-colors ${
              p.id === selectedId
                ? 'bg-gray-700 border-gray-500 text-white'
                : 'bg-gray-800 border-gray-700 text-gray-300'
            }`}
          >
            <button onClick={() => setSelectedId(p.id)} className="flex items-center gap-1.5">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: spinColourCss(p.j) }}
              />
              j={formatSpin(p.j)}
              <span className="text-gray-500">
                +{punctureArea(p.j, gamma).toFixed(2)}
              </span>
            </button>
            <button
              onClick={() => removePuncture(p.id)}
              aria-label={`remove the spin ${formatSpin(p.j)} puncture`}
              className="text-gray-500 hover:text-red-400 transition-colors"
            >
              ×
            </button>
          </span>
        ))}
      </div>

      {selected && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-mono text-gray-400">
          <span>selected puncture: set its spin to</span>
          {SPIN_PALETTE.map((j) => (
            <ToggleButton
              pressed={selected.j === j}
              onPressedChange={() => setSpin(selected.id, j)}
              key={j}
            >
              {formatSpin(j)}
            </ToggleButton>
          ))}
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">punctures</div>
          <div className="text-gray-200">{punctures.length}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">total area</div>
          <div className="text-emerald-300">{area.toFixed(3)} ℓ<sub>P</sub>²</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">in SI units</div>
          <div className="text-emerald-300">{formatSquareMetres(areaInSquareMetres(area))}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            radius of a disc of that area
          </div>
          <div className="text-gray-200">{radiusInPlanckLengths.toFixed(3)} ℓ<sub>P</sub></div>
        </div>
      </div>

      <div className="mt-2 text-[11px] font-mono text-gray-500">
        γ = {gamma}, so the gap is {gap.toFixed(3)} ℓ<sub>P</sub>² ={' '}
        {formatSquareMetres(areaInSquareMetres(gap))}
        {area > 0 && area < gap - 1e-9 && (
          <span className="text-red-400"> · this area is below the gap and cannot occur</span>
        )}
        <span className="float-right text-gray-600">drag to orbit</span>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Watch the total rather than the picture. Every click moves the area by a fixed amount
        that depends only on the spin you added, never by an amount you chose, and the surface
        grows in visible steps because there is nothing in between. Clearing the surface gives
        exactly zero; one j = 1/2 puncture gives {gap.toFixed(2)} ℓ<sub>P</sub>
        <sup>2</sup>; nothing in that interval is an eigenvalue. The disc is drawn as a disc for
        convenience only. The operator knows nothing about its shape, only about where the graph
        crosses it.
      </p>
    </div>
  );
}
