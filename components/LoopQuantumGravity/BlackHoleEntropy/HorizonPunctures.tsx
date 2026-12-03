'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  BARBERO_IMMIRZI,
  C_LIGHT,
  G_NEWTON,
  H_BAR,
} from '@/lib/loop-quantum-gravity/constants';
import {
  areaInSquareMetres,
  punctureArea,
  totalArea,
} from '@/lib/loop-quantum-gravity/spectra';
import {
  bekensteinHawking,
  gammaFromSpinHalfCount,
  spinHalfEntropy,
} from '@/lib/loop-quantum-gravity/black-hole';
import { formatSpin } from '@/lib/loop-quantum-gravity/spin-network';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const HEIGHT = 430;
const SPIN_PALETTE = [0.5, 1, 1.5, 2, 2.5, 3];
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const MAX_PUNCTURES = 90;
/** Above this many punctures the spin labels stop being readable, so they are dropped. */
const LABEL_LIMIT = 26;

/**
 * The Planck mass in kilograms, sqrt(hbar c / G). The library carries hbar, c and
 * G but not this combination, so it is derived here rather than typed in.
 */
const PLANCK_MASS_KG = Math.sqrt((H_BAR * C_LIGHT) / G_NEWTON);

interface Puncture {
  id: number;
  j: number;
}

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

function exponential(x: number, digits = 2): string {
  if (!Number.isFinite(x) || x === 0) return '0';
  const exponent = Math.floor(Math.log10(Math.abs(x)));
  return `${(x / 10 ** exponent).toFixed(digits)}e${exponent}`;
}

/** Fibonacci placement, so the punctures stay evenly spread however many there are. */
function spherePoint(i: number, n: number): THREE.Vector3 {
  if (n === 1) return new THREE.Vector3(0, 1, 0);
  const y = 1 - (2 * (i + 0.5)) / n;
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = i * GOLDEN_ANGLE;
  return new THREE.Vector3(r * Math.cos(theta), y, r * Math.sin(theta));
}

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
  sprite.scale.set(1.0, 0.45, 1);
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
 * A horizon is a surface, and in this theory a surface gets its area from the
 * links that pierce it.
 *
 * Ashtekar, Baez, Corichi and Krasnov treated a black hole in 1998 not through
 * the global causal structure but as an isolated horizon: an inner boundary of
 * space, defined quasi-locally, so that you never have to know the whole future
 * to say where it is. The bulk spin network ends on that boundary at punctures.
 * Each puncture of spin j adds 8*pi*gamma*sqrt(j(j+1)) Planck areas to the
 * horizon, and contributes its orientation degrees of freedom to the state count
 * carried by the Chern-Simons theory living on the boundary. Build a horizon out
 * of punctures here and two numbers appear side by side: the Bekenstein-Hawking
 * entropy A/4, which is the target, and the count of horizon microstates, which
 * is what the theory delivers. They are proportional for every configuration.
 * They are equal only at one value of gamma, and snapping to that value is
 * fixing a parameter, not predicting a number.
 */
export function HorizonPunctures({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    group: THREE.Group;
    horizon: THREE.Mesh;
    glow: THREE.Mesh;
  } | null>(null);
  const nextIdRef = useRef(12);

  const [punctures, setPunctures] = useState<Puncture[]>(() =>
    Array.from({ length: 12 }, (_, i) => ({ id: i, j: 0.5 }))
  );
  const [paletteSpin, setPaletteSpin] = useState(0.5);
  const [gamma, setGamma] = useState(BARBERO_IMMIRZI);

  const gammaHalf = gammaFromSpinHalfCount();
  const spins = useMemo(() => punctures.map((p) => p.j), [punctures]);

  const area = totalArea(spins, gamma);
  const areaSI = areaInSquareMetres(area);
  const radius = Math.sqrt(area / (4 * Math.PI));
  const mass = radius / 2;
  const sBH = bekensteinHawking(area);
  /** Sum of ln(2j+1): the orientation count of the punctures, with no projection constraint. */
  const counted = useMemo(
    () => punctures.reduce((s, p) => s + Math.log(2 * p.j + 1), 0),
    [punctures]
  );
  const allHalf = punctures.length > 0 && punctures.every((p) => p.j === 0.5);
  const ratio = sBH > 0 ? counted / sBH : 0;
  const matched = punctures.length > 0 && Math.abs(ratio - 1) < 0.005;

  const sceneRadius = punctures.length === 0 ? 0.8 : Math.min(4.6, 0.9 + 0.42 * Math.sqrt(punctures.length));

  // Scene setup, once.
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);

    const camera = new THREE.PerspectiveCamera(42, width / HEIGHT, 0.1, 200);
    camera.position.set(7.4, 4.4, 8.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, HEIGHT);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 30;

    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const key = new THREE.DirectionalLight(0xffffff, 0.6);
    key.position.set(4, 6, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x34d399, 0.5);
    fill.position.set(-5, -3, -4);
    scene.add(fill);

    // The horizon itself: black, because it is a horizon.
    const horizon = new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 48),
      new THREE.MeshPhongMaterial({ color: 0x000000, shininess: 8, specular: 0x111122 })
    );
    scene.add(horizon);

    // A faint emerald shell just outside it, so the sphere reads as a boundary.
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        wireframe: true,
        transparent: true,
        opacity: 0.16,
      })
    );
    scene.add(glow);

    const group = new THREE.Group();
    scene.add(group);

    sceneRef.current = { scene, group, horizon, glow };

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

  // Rebuild the punctures whenever the configuration or gamma changes.
  useEffect(() => {
    const refs = sceneRef.current;
    if (!refs) return;
    const { group, horizon, glow } = refs;

    horizon.scale.setScalar(sceneRadius);
    glow.scale.setScalar(sceneRadius * 1.015);

    clearGroup(group);

    const up = new THREE.Vector3(0, 1, 0);
    const n = punctures.length;

    punctures.forEach((p, i) => {
      const dir = spherePoint(i, n);
      const colour = spinColour(p.j);
      const thickness = 0.026 + 0.028 * p.j;
      const inner = sceneRadius * 0.55;
      const outer = sceneRadius + 1.5 + 0.25 * p.j;
      const length = outer - inner;

      // The link: it comes out of the bulk and stops dead on the horizon.
      const link = new THREE.Mesh(
        new THREE.CylinderGeometry(thickness, thickness, length, 8),
        new THREE.MeshPhongMaterial({
          color: colour,
          emissive: colour,
          emissiveIntensity: 0.4,
          shininess: 60,
        })
      );
      link.quaternion.setFromUnitVectors(up, dir);
      link.position.copy(dir).multiplyScalar((inner + outer) / 2);
      group.add(link);

      // The puncture: where the link meets the boundary, and the only place the
      // horizon has any area at all.
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.075 + 0.05 * p.j, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      bead.position.copy(dir).multiplyScalar(sceneRadius);
      group.add(bead);

      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.16 + 0.08 * p.j, 14, 14),
        new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.34 })
      );
      halo.position.copy(dir).multiplyScalar(sceneRadius);
      group.add(halo);

      if (n <= LABEL_LIMIT) {
        const label = makeLabel(formatSpin(p.j), spinColourCss(p.j));
        label.position.copy(dir).multiplyScalar(outer + 0.32);
        group.add(label);
      }
    });
  }, [punctures, sceneRadius]);

  const addPuncture = useCallback((j: number) => {
    setPunctures((prev) =>
      prev.length >= MAX_PUNCTURES ? prev : [...prev, { id: nextIdRef.current++, j }]
    );
  }, []);

  const removeLast = useCallback(() => {
    setPunctures((prev) => prev.slice(0, -1));
  }, []);

  /** The area slider: fill the horizon with punctures of the palette spin. */
  const fillToArea = useCallback(
    (target: number) => {
      const each = punctureArea(paletteSpin, gamma);
      const n = Math.min(MAX_PUNCTURES, Math.max(0, Math.floor(target / each)));
      setPunctures(
        Array.from({ length: n }, () => ({ id: nextIdRef.current++, j: paletteSpin }))
      );
    },
    [paletteSpin, gamma]
  );

  const requestedArea = area;

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="text-[11px] font-mono text-gray-500">puncture the horizon with spin</span>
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
        <ActionButton onClick={removeLast}>
          remove one
        </ActionButton>
        <ActionButton
          onClick={() =>
            setPunctures(
              Array.from({ length: 24 }, () => ({ id: nextIdRef.current++, j: 0.5 }))
            )
          }
          className="ml-auto"
        >
          24 punctures, all spin 1/2
        </ActionButton>
      </div>

      <div ref={containerRef} className="w-full rounded-md overflow-hidden" />

      <label className="mt-3 flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-32">fill to an area of</span>
        <RangeInput
          min={0}
          max={90}
          step={1}
          value={Math.min(90, punctures.length)}
          onChange={(e) =>
            fillToArea(parseInt(e.target.value, 10) * punctureArea(paletteSpin, gamma))
          }
          className="flex-1"
        />
        <span className="font-mono w-32 text-right text-emerald-300">
          {requestedArea.toFixed(1)} ℓ<sub>P</sub>²
        </span>
      </label>

      <label className="mt-2 flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-32">Barbero-Immirzi γ</span>
        <RangeInput
          min={0.05}
          max={0.6}
          step={0.0005}
          value={gamma}
          onChange={(e) => setGamma(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="font-mono w-32 text-right text-emerald-300">
          γ = {gamma.toFixed(4)}
        </span>
      </label>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <ActionButton onClick={() => setGamma(gammaHalf)}>
          snap γ to ln2 / (π√3) = {gammaHalf.toFixed(4)}
        </ActionButton>
        <ActionButton onClick={() => setGamma(BARBERO_IMMIRZI)}>
          back to γ = {BARBERO_IMMIRZI}
        </ActionButton>
        <span className="text-[11px] font-mono text-gray-500">
          this is an input being tuned, not an output being predicted
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">punctures</div>
          <div className="text-gray-200">{punctures.length}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">horizon area</div>
          <div className="text-emerald-300">{area.toFixed(2)} ℓ<sub>P</sub>²</div>
          <div className="text-gray-500 text-[10px]">{exponential(areaSI)} m²</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">radius / mass</div>
          <div className="text-gray-200">{radius.toFixed(3)} ℓ<sub>P</sub></div>
          <div className="text-gray-500 text-[10px]">
            {mass.toFixed(3)} m<sub>P</sub> = {exponential(mass * PLANCK_MASS_KG)} kg
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            counted / Bekenstein-Hawking
          </div>
          <div className={matched ? 'text-emerald-300' : 'text-amber-300'}>
            {punctures.length === 0 ? '—' : ratio.toFixed(4)}
          </div>
          <div className="text-gray-500 text-[10px]">
            {matched ? 'the two agree' : 'proportional, not equal'}
          </div>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            S = A/4, the target
          </div>
          <div className="text-gray-200">{sBH.toFixed(3)}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            counted, Σ ln(2j+1)
          </div>
          <div className="text-emerald-300">{counted.toFixed(3)}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            all spin 1/2: N ln 2
          </div>
          <div className="text-gray-200">
            {allHalf ? spinHalfEntropy(area, gamma).toFixed(3) : 'mixed spins'}
          </div>
        </div>
      </div>

      <div className="mt-2 text-[11px] font-mono text-gray-500">
        {allHalf
          ? matched
            ? 'every puncture is spin 1/2 and γ = ln2/(π√3), so N ln 2 = A/4 exactly'
            : 'all spin 1/2: the two entropies differ by the factor √3πγ / ln2'
          : 'mixed spins: the orientation count is Σ ln(2j+1), and no single γ makes it A/4 for every configuration'}
        <span className="float-right text-gray-600">drag to orbit</span>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Watch the ratio in the last box. Whatever you do to the punctures, the counted entropy
        stays proportional to the area, and that proportionality is the real result: a horizon
        made of graph endpoints has an entropy that scales with its surface rather than its
        volume. Now drag γ. The ratio slides, and at γ = {gammaHalf.toFixed(4)} it lands on 1 for
        any all-spin-half horizon, because √3πγ = ln 2 there. Nothing was predicted at that
        moment. A free parameter of the classical theory was tuned so that a count would match a
        result Bekenstein and Hawking obtained by other means, and that tuned value then has to
        be carried into every area and volume spectrum elsewhere in the theory.
      </p>
    </div>
  );
}
