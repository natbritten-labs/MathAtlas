'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  BODY_CENTRED_CUBIC_DENSITY,
  KEPLER_DENSITY,
  SIMPLE_CUBIC_DENSITY,
} from '@/lib/sphere-packing/constants';
import { ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Lattice Gallery 3D
// ---------------------------------------------------------------------------
// The four named packings of three-dimensional space, drawn with every sphere
// at the same radius so the only thing that changes between them is how much
// room the cell needs. FCC and HCP are shown twice: once as a cell, once as a
// stack of close-packed layers, because the difference between them is nothing
// but the order in which those layers repeat.
// ---------------------------------------------------------------------------

type LatticeId = 'sc' | 'bcc' | 'fcc' | 'hcp';
type ViewMode = 'cell' | 'stack';

interface LatticeInfo {
  id: LatticeId;
  name: string;
  short: string;
  density: number;
  formula: string;
  kissing: number;
  perCell: number;
  stacking: string;
  note: string;
}

const LATTICES: Record<LatticeId, LatticeInfo> = {
  sc: {
    id: 'sc',
    name: 'Simple cubic',
    short: 'SC',
    density: SIMPLE_CUBIC_DENSITY,
    formula: 'π/6',
    kissing: 6,
    perCell: 1,
    stacking: '—',
    note: 'Spheres on the integer grid, touching along the axes only. Nature almost never chooses it: polonium is the lone element that crystallises this way.',
  },
  bcc: {
    id: 'bcc',
    name: 'Body-centred cubic',
    short: 'BCC',
    density: BODY_CENTRED_CUBIC_DENSITY,
    formula: 'π√3/8',
    kissing: 8,
    perCell: 2,
    stacking: '—',
    note: 'One extra sphere in the middle of every cube, touching all eight corners along the body diagonals. Iron at room temperature, and every alkali metal.',
  },
  fcc: {
    id: 'fcc',
    name: 'Face-centred cubic',
    short: 'FCC',
    density: KEPLER_DENSITY,
    formula: 'π/√18',
    kissing: 12,
    perCell: 4,
    stacking: 'A B C A B C …',
    note: 'The grocer’s orange stack. Close-packed layers repeating every third layer — copper, silver, gold, aluminium.',
  },
  hcp: {
    id: 'hcp',
    name: 'Hexagonal close-packed',
    short: 'HCP',
    density: KEPLER_DENSITY,
    formula: 'π/√18',
    kissing: 12,
    perCell: 6,
    stacking: 'A B A B …',
    note: 'The same close-packed layers, dropped back into the first set of hollows instead of the second — magnesium, zinc, titanium.',
  },
};

const ORDER: LatticeId[] = ['sc', 'bcc', 'fcc', 'hcp'];

/** Every sphere in every packing has this radius, so cells are comparable. */
const SPHERE_RADIUS = 0.5;
/** Vertical rise between close-packed layers: √(2/3). */
const LAYER_RISE = Math.sqrt(2 / 3);

const LAYER_COLORS = [0xa78bfa, 0x22d3ee, 0xf472b6];

interface SphereSpec {
  x: number;
  y: number;
  z: number;
  layer: number;
}

/** Corner, face-centre and body-centre positions for the cubic cells. */
function cubicCell(id: 'sc' | 'bcc' | 'fcc'): { spheres: SphereSpec[]; a: number } {
  const a = id === 'sc' ? 1 : id === 'bcc' ? 2 / Math.sqrt(3) : Math.SQRT2;
  const half = a / 2;
  const spheres: SphereSpec[] = [];
  const push = (x: number, y: number, z: number, layer: number) =>
    spheres.push({ x: x - half, y: y - half, z: z - half, layer });

  for (const x of [0, a]) {
    for (const y of [0, a]) {
      for (const z of [0, a]) push(x, y, z, 0);
    }
  }
  if (id === 'bcc') push(half, half, half, 1);
  if (id === 'fcc') {
    const faces: Array<[number, number, number]> = [
      [half, half, 0],
      [half, half, a],
      [half, 0, half],
      [half, a, half],
      [0, half, half],
      [a, half, half],
    ];
    for (const [x, y, z] of faces) push(x, y, z, 1);
  }
  return { spheres, a };
}

/** The conventional hexagonal cell: two hexagonal caps with three spheres between. */
function hexagonalCell(): { spheres: SphereSpec[]; radius: number; height: number } {
  const height = 2 * LAYER_RISE;
  const half = height / 2;
  const spheres: SphereSpec[] = [];
  for (const z of [0, height]) {
    spheres.push({ x: 0, y: 0, z: z - half, layer: 0 });
    for (let k = 0; k < 6; k++) {
      const t = (k * Math.PI) / 3;
      spheres.push({ x: Math.cos(t), y: Math.sin(t), z: z - half, layer: 0 });
    }
  }
  for (let k = 0; k < 3; k++) {
    const t = Math.PI / 6 + (k * 2 * Math.PI) / 3;
    spheres.push({
      x: Math.cos(t) / Math.sqrt(3),
      y: Math.sin(t) / Math.sqrt(3),
      z: 0,
      layer: 1,
    });
  }
  return { spheres, radius: 1, height };
}

/** Four close-packed layers stacked in the given order. */
function layerStack(order: number[]): SphereSpec[] {
  const offsets: Array<[number, number]> = [
    [0, 0],
    [0.5, Math.sqrt(3) / 6],
    [1, Math.sqrt(3) / 3],
  ];
  const spheres: SphereSpec[] = [];
  const totalRise = (order.length - 1) * LAYER_RISE;
  order.forEach((which, index) => {
    const [ox, oy] = offsets[which];
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        if (Math.abs(i + j) > 2) continue;
        spheres.push({
          x: i + 0.5 * j + ox - 0.5,
          y: (j * Math.sqrt(3)) / 2 + oy - 0.3,
          z: index * LAYER_RISE - totalRise / 2,
          layer: which,
        });
      }
    }
  });
  return spheres;
}

export function LatticeGallery3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const dynamicRef = useRef<Array<{ dispose: () => void }>>([]);

  const [lattice, setLattice] = useState<LatticeId>('fcc');
  const [view, setView] = useState<ViewMode>('cell');

  const info = LATTICES[lattice];
  const stackable = lattice === 'fcc' || lattice === 'hcp';
  const mode: ViewMode = stackable ? view : 'cell';

  // ---- one-time scene setup ----------------------------------------------

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a16);
    sceneRef.current = scene;

    const width = container.clientWidth || 640;
    const height = 460;

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(3.4, 2.6, 4.4);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.4;
    controls.maxDistance = 18;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.7;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    scene.add(new THREE.AmbientLight(0x556080, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(5, 8, 6);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xa78bfa, 0.45);
    fill.position.set(-6, -3, -5);
    scene.add(fill);

    const group = new THREE.Group();
    scene.add(group);
    groupRef.current = group;

    const animate = () => {
      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);

    const handleResize = () => {
      const w = container.clientWidth || width;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      for (const d of dynamicRef.current) d.dispose();
      dynamicRef.current = [];
      scene.clear();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
      groupRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, []);

  // ---- rebuild the model whenever the selection changes -------------------

  useEffect(() => {
    const group = groupRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!group || !camera || !controls) return;

    group.clear();
    for (const d of dynamicRef.current) d.dispose();
    dynamicRef.current = [];

    const sphereGeo = new THREE.SphereGeometry(SPHERE_RADIUS, 40, 28);
    dynamicRef.current.push(sphereGeo);

    const materials = LAYER_COLORS.map((color) => {
      const mat = new THREE.MeshPhongMaterial({
        color,
        shininess: 70,
        specular: 0x333344,
      });
      dynamicRef.current.push(mat);
      return mat;
    });

    const wireMat = new THREE.LineBasicMaterial({
      color: 0x8b5cf6,
      transparent: true,
      opacity: 0.55,
    });
    dynamicRef.current.push(wireMat);

    let spheres: SphereSpec[] = [];

    if (mode === 'stack') {
      spheres = layerStack(lattice === 'fcc' ? [0, 1, 2, 0] : [0, 1, 0, 1]);
      camera.position.set(4.6, 3.4, 5.8);
    } else if (lattice === 'hcp') {
      const cell = hexagonalCell();
      spheres = cell.spheres;
      // Hexagonal prism outline.
      const pts: number[] = [];
      const zTop = cell.height / 2;
      const zBottom = -cell.height / 2;
      for (let k = 0; k < 6; k++) {
        const t0 = (k * Math.PI) / 3;
        const t1 = ((k + 1) * Math.PI) / 3;
        for (const z of [zBottom, zTop]) {
          pts.push(Math.cos(t0), Math.sin(t0), z, Math.cos(t1), Math.sin(t1), z);
        }
        pts.push(
          Math.cos(t0), Math.sin(t0), zBottom,
          Math.cos(t0), Math.sin(t0), zTop,
        );
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      dynamicRef.current.push(geo);
      const lines = new THREE.LineSegments(geo, wireMat);
      lines.rotation.x = -Math.PI / 2;
      group.add(lines);
      camera.position.set(3.4, 2.6, 4.4);
    } else {
      const cell = cubicCell(lattice);
      spheres = cell.spheres;
      const box = new THREE.BoxGeometry(cell.a, cell.a, cell.a);
      const edges = new THREE.EdgesGeometry(box);
      dynamicRef.current.push(box, edges);
      group.add(new THREE.LineSegments(edges, wireMat));
      camera.position.set(3.4, 2.6, 4.4);
    }

    for (const s of spheres) {
      const mesh = new THREE.Mesh(sphereGeo, materials[s.layer % materials.length]);
      // Cells are built with z up; the scene looks better with y up.
      mesh.position.set(s.x, s.z, -s.y);
      group.add(mesh);
    }

    controls.target.set(0, 0, 0);
    camera.lookAt(0, 0, 0);
  }, [lattice, mode]);

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">
          {info.name} — {mode === 'stack' ? 'close-packed layers' : 'unit cell'}
        </span>
        <span
          className={`px-3 py-0.5 rounded-full text-xs font-bold ${
            info.density === KEPLER_DENSITY
              ? 'bg-emerald-600 text-emerald-50'
              : 'bg-violet-600 text-violet-50'
          }`}
        >
          {(info.density * 100).toFixed(2)}%
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 460 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="flex flex-wrap gap-2">
          {ORDER.map((id) => (
            <ToggleButton
              pressed={lattice === id}
              onPressedChange={() => setLattice(id)}
              size="default"
              key={id}
            >
              {LATTICES[id].short}
            </ToggleButton>
          ))}
          <span className="w-px self-stretch bg-gray-800 mx-1" />
          <ToggleButton
            pressed={mode === 'cell'}
            onPressedChange={() => setView('cell')}
            size="default"
          >
            Unit cell
          </ToggleButton>
          <ToggleButton
            pressed={mode === 'stack'}
            onPressedChange={() => setView('stack')}
            size="default"
            disabled={!stackable}
          >
            Stacking layers
          </ToggleButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-xs text-gray-500">Density</div>
            <div className="font-mono text-lg font-semibold text-violet-400">
              {(info.density * 100).toFixed(2)}%
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-500">Closed form</div>
            <div className="font-mono text-lg text-gray-200">{info.formula}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500">Kissing number</div>
            <div className="font-mono text-lg text-cyan-400">{info.kissing}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500">Spheres per cell</div>
            <div className="font-mono text-lg text-gray-200">{info.perCell}</div>
          </div>
        </div>

        <p className="text-sm text-gray-400">{info.note}</p>

        {mode === 'stack' && (
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-gray-500">
            <span>
              stacking <span className="text-gray-300">{info.stacking}</span>
            </span>
            <span>
              <span className="text-violet-400">●</span> layer A
            </span>
            <span>
              <span className="text-cyan-400">●</span> layer B
            </span>
            {lattice === 'fcc' && (
              <span>
                <span className="text-pink-400">●</span> layer C
              </span>
            )}
          </div>
        )}

        <div className="rounded-md bg-emerald-950/40 border border-emerald-900/60 p-3">
          <p className="text-sm text-gray-300">
            <strong className="text-emerald-400">The tie:</strong> FCC and HCP both reach
            π/√18 ≈ 74.05% and both give every sphere twelve neighbours. They are built
            from identical close-packed layers and differ only in where the third layer
            goes — over the unused hollows (A B C, giving FCC) or back above the first
            layer (A B A, giving HCP). Every one of the uncountably many stacking
            sequences in between is equally dense, so &quot;the&quot; densest packing of
            space is not one packing at all.
          </p>
        </div>

        <p className="text-xs text-gray-500">
          <strong className="text-gray-400">Drag</strong> to orbit,{' '}
          <strong className="text-gray-400">scroll</strong> to zoom. Every sphere here has
          the same radius, so the only thing changing between the four cells is how much
          room each one needs — the cage grows from a tight cube to a roomy one and the
          density falls with it.
        </p>
      </div>
    </div>
  );
}
