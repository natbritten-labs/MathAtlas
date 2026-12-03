'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { KEPLER_DENSITY } from '@/lib/sphere-packing/constants';
import { ActionButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// A, B, or C — the choice that never costs anything
// ---------------------------------------------------------------------------
// Lay down a close-packed triangular layer. The next layer drops into hollows,
// and there is only one way to do that up to a shift. The layer after it has a
// genuine choice: sit directly over the first layer (…ABAB…, hexagonal close
// packing) or over the hollows nobody used (…ABCABC…, face-centred cubic).
//
// The choice repeats at every layer, forever, and every one of the resulting
// packings has density exactly π/√18. Kepler's number is achieved by
// uncountably many different arrangements — which is precisely why proving
// nothing beats it is so much harder than finding something that reaches it.
//
// Geometry, with sphere radius ½ so touching centres are 1 apart:
//   in-plane basis  a₁ = (1, 0, 0),  a₂ = (½, 0, √3/2)
//   hollow offset   d  = (½, 0, √3/6),   |d| = 1/√3
//   layer rise      h  = √(2/3)
//   letters         A → 0,  B → +d,  C → −d      (3d = a₁ + a₂, so −2d ≡ +d)
// ---------------------------------------------------------------------------

type Letter = 'A' | 'B' | 'C';

const RADIUS = 0.5;
const RISE = Math.sqrt(2 / 3);
const ROOT3 = Math.sqrt(3);

/** Hexagonal patch radius, in lattice steps. 1 + 3R(R+1) spheres per layer. */
const PATCH = 3;
const MAX_LAYERS = 9;
const MAX_INSTANCES = 340;

const A1 = { x: 1, z: 0 };
const A2 = { x: 0.5, z: ROOT3 / 2 };
const HOLLOW = { x: 0.5, z: ROOT3 / 6 };

const LETTER_OFFSET: Record<Letter, { x: number; z: number }> = {
  A: { x: 0, z: 0 },
  B: { x: HOLLOW.x, z: HOLLOW.z },
  C: { x: -HOLLOW.x, z: -HOLLOW.z },
};

const LETTER_HEX: Record<Letter, number> = {
  A: 0xa78bfa,
  B: 0x22d3ee,
  C: 0xfbbf24,
};

const LETTER_CLASS: Record<Letter, string> = {
  A: 'bg-primary text-primary-foreground',
  B: 'bg-cyan-500 text-white',
  C: 'bg-amber-500 text-white',
};

const LETTER_INDEX: Record<Letter, number> = { A: 0, B: 1, C: 2 };
const LETTERS: Letter[] = ['A', 'B', 'C'];

const WHITE = new THREE.Color(0xffffff);

interface Site {
  i: number;
  j: number;
  x: number;
  z: number;
}

/** The in-plane lattice sites of one layer: a hexagonal patch around the origin. */
function hexPatch(radius: number): Site[] {
  const sites: Site[] = [];
  for (let i = -radius; i <= radius; i++) {
    for (let j = -radius; j <= radius; j++) {
      if (Math.abs(i + j) > radius) continue;
      sites.push({ i, j, x: i * A1.x + j * A2.x, z: i * A1.z + j * A2.z });
    }
  }
  return sites;
}

interface Sphere {
  x: number;
  y: number;
  z: number;
  layer: number;
  letter: Letter;
}

function layerY(layer: number): number {
  return RADIUS + layer * RISE;
}

function buildSpheres(sequence: Letter[], sites: Site[]): Sphere[] {
  const out: Sphere[] = [];
  sequence.forEach((letter, layer) => {
    const off = LETTER_OFFSET[letter];
    const y = layerY(layer);
    for (const s of sites) {
      out.push({ x: s.x + off.x, y, z: s.z + off.z, layer, letter });
    }
  });
  return out;
}

type Kind = 'hcp' | 'fcc' | 'barlow' | 'open';

interface Classification {
  kind: Kind;
  label: string;
  detail: string;
  /** True when the run so far is a forward A→B→C cycle rather than backward. */
  forward: boolean;
}

function classify(sequence: Letter[]): Classification {
  const n = sequence.length;
  if (n < 3) {
    return {
      kind: 'open',
      label: 'Undecided',
      detail:
        n === 1
          ? 'One layer down. Wherever the second goes, it lands in hollows — every choice is the same packing shifted sideways.'
          : 'Two layers down, and nothing is settled yet. The third layer is where the packings part company.',
      forward: true,
    };
  }

  let periodTwo = true;
  for (let k = 2; k < n; k++) {
    if (sequence[k] !== sequence[k - 2]) {
      periodTwo = false;
      break;
    }
  }
  if (periodTwo) {
    return {
      kind: 'hcp',
      label: 'Hexagonal close packing',
      detail:
        'Every third layer repeats after two: each layer sits directly above the one two below it. The unit cell is a hexagonal prism, and magnesium, zinc and titanium crystallise this way.',
      forward: true,
    };
  }

  const distinct = new Set(sequence.slice(0, 3)).size === 3;
  let periodThree = distinct;
  for (let k = 3; k < n && periodThree; k++) {
    if (sequence[k] !== sequence[k - 3]) periodThree = false;
  }
  if (periodThree) {
    const forward =
      (LETTER_INDEX[sequence[1]] - LETTER_INDEX[sequence[0]] + 3) % 3 === 1;
    return {
      kind: 'fcc',
      label: 'Face-centred cubic',
      detail:
        'Three layers before anything repeats, using every hollow in turn. Hidden inside this stack is a cube with a sphere at each corner and one at the centre of each face — copper, silver, gold and aluminium all take it.',
      forward,
    };
  }

  return {
    kind: 'barlow',
    label: 'A Barlow packing — neither, and no worse',
    detail:
      'The sequence has no period, so this is neither of the two crystals named in textbooks. It is still made entirely of close-packed layers in hollows, so its density is still exactly π/√18. Nature builds these too: cobalt and silicon carbide stack with faults and mixed sequences.',
    forward: true,
  };
}

/**
 * The three cube edge vectors of the FCC cell, in scene coordinates.
 *
 * Each is the sum of two perpendicular nearest-neighbour vectors, so each has
 * length √2 — the cube side for unit-diameter spheres. Their sum is (0, 3h, 0):
 * the cube's body diagonal is exactly three layers tall, which is the ABC
 * period seen from a different angle. Reversing the cycle mirrors the cell.
 */
function cubeEdges(forward: boolean): THREE.Vector3[] {
  const s = forward ? 1 : -1;
  return [
    new THREE.Vector3(1, RISE, (-s * ROOT3) / 3),
    new THREE.Vector3(0, RISE, (s * 2 * ROOT3) / 3),
    new THREE.Vector3(-1, RISE, (-s * ROOT3) / 3),
  ];
}

interface CellHighlight {
  /** Wireframe line segment endpoints, flattened. */
  segments: number[];
  /** Centres of the spheres that belong to the cell. */
  members: THREE.Vector3[];
  caption: string;
}

function buildCell(
  sequence: Letter[],
  info: Classification,
): CellHighlight | null {
  const origin = new THREE.Vector3(0, layerY(0), 0);

  if (info.kind === 'fcc' && sequence.length >= 4) {
    const [e1, e2, e3] = cubeEdges(info.forward);
    const corner = (a: number, b: number, c: number) =>
      origin
        .clone()
        .addScaledVector(e1, a)
        .addScaledVector(e2, b)
        .addScaledVector(e3, c);

    const corners = [
      corner(0, 0, 0), corner(1, 0, 0), corner(0, 1, 0), corner(0, 0, 1),
      corner(1, 1, 0), corner(1, 0, 1), corner(0, 1, 1), corner(1, 1, 1),
    ];
    const segments: number[] = [];
    for (let a = 0; a < corners.length; a++) {
      for (let b = a + 1; b < corners.length; b++) {
        // Cube edges are the pairs one unit step apart.
        if (Math.abs(corners[a].distanceTo(corners[b]) - Math.SQRT2) < 1e-6) {
          segments.push(
            corners[a].x, corners[a].y, corners[a].z,
            corners[b].x, corners[b].y, corners[b].z,
          );
        }
      }
    }

    const faceCentres = [
      corner(0.5, 0.5, 0), corner(0.5, 0, 0.5), corner(0, 0.5, 0.5),
      corner(0.5, 0.5, 1), corner(0.5, 1, 0.5), corner(1, 0.5, 0.5),
    ];

    return {
      segments,
      members: [...corners, ...faceCentres],
      caption:
        '8 spheres at the corners, 6 at the face centres — the face-centred cubic cell, tilted so its body diagonal points straight up through three layers.',
    };
  }

  if (info.kind === 'hcp' && sequence.length >= 3) {
    const ringDirs = [
      { x: A1.x, z: A1.z },
      { x: A2.x, z: A2.z },
      { x: A2.x - A1.x, z: A2.z - A1.z },
      { x: -A1.x, z: -A1.z },
      { x: -A2.x, z: -A2.z },
      { x: A1.x - A2.x, z: A1.z - A2.z },
    ];
    // Order the ring by angle so consecutive entries share a hexagon edge.
    const ring = [...ringDirs].sort(
      (p, q) => Math.atan2(p.z, p.x) - Math.atan2(q.z, q.x),
    );

    const yBottom = layerY(0);
    const yTop = layerY(2);
    const segments: number[] = [];
    for (let k = 0; k < 6; k++) {
      const p = ring[k];
      const q = ring[(k + 1) % 6];
      segments.push(p.x, yBottom, p.z, q.x, yBottom, q.z);
      segments.push(p.x, yTop, p.z, q.x, yTop, q.z);
      segments.push(p.x, yBottom, p.z, p.x, yTop, p.z);
    }

    const members: THREE.Vector3[] = [
      new THREE.Vector3(0, yBottom, 0),
      new THREE.Vector3(0, yTop, 0),
    ];
    for (const p of ring) {
      members.push(new THREE.Vector3(p.x, yBottom, p.z));
      members.push(new THREE.Vector3(p.x, yTop, p.z));
    }
    // The three spheres of the middle layer that fall inside the prism.
    const mid = LETTER_OFFSET[sequence[1]];
    const yMid = layerY(1);
    const candidates = [
      { x: mid.x, z: mid.z },
      { x: mid.x - A1.x, z: mid.z - A1.z },
      { x: mid.x - A2.x, z: mid.z - A2.z },
      { x: mid.x + A1.x, z: mid.z + A1.z },
      { x: mid.x + A2.x, z: mid.z + A2.z },
      { x: mid.x + A1.x - A2.x, z: mid.z + A1.z - A2.z },
      { x: mid.x - A1.x + A2.x, z: mid.z - A1.z + A2.z },
    ]
      .sort((p, q) => Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z))
      .slice(0, 3);
    for (const p of candidates) members.push(new THREE.Vector3(p.x, yMid, p.z));

    return {
      segments,
      members,
      caption:
        'A hexagonal prism two layers tall: seven spheres top and bottom, three wedged in the middle. Its height-to-width ratio is fixed at √(8/3) ≈ 1.633 by the geometry of the hollows.',
    };
  }

  return null;
}

function randomSequence(length: number): Letter[] {
  const seq: Letter[] = ['A'];
  while (seq.length < length) {
    const options = LETTERS.filter((l) => l !== seq[seq.length - 1]);
    seq.push(options[Math.floor(Math.random() * options.length)]);
  }
  return seq;
}

function cycleTo(length: number, pattern: Letter[]): Letter[] {
  return Array.from({ length }, (_, k) => pattern[k % pattern.length]);
}

export function StackingChoice() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [sequence, setSequence] = useState<Letter[]>(['A', 'B']);
  const [preview, setPreview] = useState<Letter | null>(null);
  const [showCell, setShowCell] = useState(true);

  const sites = useMemo(() => hexPatch(PATCH), []);
  const spheres = useMemo(() => buildSpheres(sequence, sites), [sequence, sites]);
  const info = useMemo(() => classify(sequence), [sequence]);
  const cell = useMemo(() => buildCell(sequence, info), [sequence, info]);

  const spheresRef = useRef(spheres);
  const cellRef = useRef(cell);
  const showCellRef = useRef(showCell);
  const previewRef = useRef<Letter | null>(preview);
  const layoutDirtyRef = useRef(true);
  const previewDirtyRef = useRef(true);
  const prevCountRef = useRef(0);
  const prevPrefixRef = useRef<Letter[]>([]);

  useEffect(() => {
    spheresRef.current = spheres;
    cellRef.current = cell;
    layoutDirtyRef.current = true;
  }, [spheres, cell]);

  useEffect(() => {
    showCellRef.current = showCell;
    layoutDirtyRef.current = true;
  }, [showCell]);

  useEffect(() => {
    previewRef.current = preview;
    previewDirtyRef.current = true;
  }, [preview]);

  const place = useCallback((letter: Letter) => {
    setPreview(null);
    setSequence((s) => (s.length >= MAX_LAYERS ? s : [...s, letter]));
  }, []);

  const nextOptions = useMemo(
    () => LETTERS.filter((l) => l !== sequence[sequence.length - 1]),
    [sequence],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060614);
    scene.fog = new THREE.Fog(0x060614, 22, 58);

    const width = container.clientWidth || 700;
    const height = 480;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 200);
    camera.position.set(10, 7.5, 12);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 2.4, 0);
    controls.minDistance = 6;
    controls.maxDistance = 38;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.5;

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 1.3);
    key.position.set(8, 14, 7);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x8b7cf6, 0.75);
    rim.position.set(-9, 4, -8);
    scene.add(rim);

    const sphereGeo = new THREE.SphereGeometry(RADIUS, 22, 16);
    const sphereMat = new THREE.MeshStandardMaterial({
      roughness: 0.32,
      metalness: 0.28,
    });
    const mesh = new THREE.InstancedMesh(sphereGeo, sphereMat, MAX_INSTANCES);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.frustumCulled = false;
    scene.add(mesh);

    const ghostGeo = new THREE.SphereGeometry(RADIUS * 0.98, 18, 12);
    const ghostMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.32,
      roughness: 0.4,
      metalness: 0.1,
      depthWrite: false,
    });
    const ghost = new THREE.InstancedMesh(ghostGeo, ghostMat, sites.length);
    ghost.count = 0;
    ghost.frustumCulled = false;
    scene.add(ghost);

    // Room for the fattest cell we draw: the hexagonal prism, 18 segments.
    const CELL_SEGMENT_CAPACITY = 24;
    const cellPositions = new Float32Array(CELL_SEGMENT_CAPACITY * 2 * 3);
    const cellGeo = new THREE.BufferGeometry();
    const cellAttr = new THREE.BufferAttribute(cellPositions, 3);
    cellAttr.setUsage(THREE.DynamicDrawUsage);
    cellGeo.setAttribute('position', cellAttr);
    cellGeo.setDrawRange(0, 0);
    const cellMat = new THREE.LineBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.85,
    });
    const cellLines = new THREE.LineSegments(cellGeo, cellMat);
    cellLines.visible = false;
    cellLines.frustumCulled = false;
    scene.add(cellLines);

    const dummy = new THREE.Object3D();
    const colour = new THREE.Color();
    const births = new Float32Array(MAX_INSTANCES).fill(Number.POSITIVE_INFINITY);

    const clock = new THREE.Clock();
    let elapsed = 0;

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);
      elapsed += Math.min(clock.getDelta(), 1 / 30);

      if (layoutDirtyRef.current) {
        layoutDirtyRef.current = false;
        const list = spheresRef.current;
        const highlight = showCellRef.current ? cellRef.current : null;
        const members = highlight?.members ?? [];

        // A rebuild that only extends or trims the previous stack leaves the
        // shared spheres exactly where they are; anything else restages the lot.
        const prefix = prevPrefixRef.current;
        const letters = list
          .filter((_, k) => k % sites.length === 0)
          .map((s) => s.letter);
        const shared = Math.min(prefix.length, letters.length);
        let matches = true;
        for (let k = 0; k < shared; k++) {
          if (prefix[k] !== letters[k]) {
            matches = false;
            break;
          }
        }
        const keep = matches ? Math.min(list.length, prevCountRef.current) : 0;

        for (let i = 0; i < list.length; i++) {
          const s = list[i];
          const inCell = members.some(
            (m) =>
              Math.abs(m.x - s.x) < 0.05 &&
              Math.abs(m.y - s.y) < 0.05 &&
              Math.abs(m.z - s.z) < 0.05,
          );
          colour.setHex(LETTER_HEX[s.letter]);
          if (highlight && !inCell) colour.multiplyScalar(0.28);
          else if (highlight) colour.lerp(WHITE, 0.18);
          mesh.setColorAt(i, colour);
          if (i >= keep) {
            births[i] = elapsed + s.layer * 0.09;
          }
        }
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        prevCountRef.current = list.length;
        prevPrefixRef.current = letters;

        if (highlight) {
          const n = Math.min(highlight.segments.length, cellPositions.length);
          cellPositions.set(highlight.segments.slice(0, n));
          cellAttr.needsUpdate = true;
          cellGeo.setDrawRange(0, n / 3);
          cellGeo.computeBoundingSphere();
          cellLines.visible = true;
        } else {
          cellGeo.setDrawRange(0, 0);
          cellLines.visible = false;
        }

        const layers = Math.max(1, list.length / sites.length);
        controls.target.set(0, layerY(Math.max(0, layers - 1)) * 0.55, 0);
      }

      if (previewDirtyRef.current) {
        previewDirtyRef.current = false;
        const letter = previewRef.current;
        const layers = spheresRef.current.length / sites.length;
        if (letter && layers < MAX_LAYERS) {
          const off = LETTER_OFFSET[letter];
          const y = layerY(layers);
          ghost.count = sites.length;
          ghostMat.color.setHex(LETTER_HEX[letter]);
          for (let k = 0; k < sites.length; k++) {
            dummy.position.set(sites[k].x + off.x, y, sites[k].z + off.z);
            dummy.scale.setScalar(1);
            dummy.updateMatrix();
            ghost.setMatrixAt(k, dummy.matrix);
          }
          ghost.instanceMatrix.needsUpdate = true;
        } else {
          ghost.count = 0;
        }
      }

      const list = spheresRef.current;
      mesh.count = list.length;
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        const age = elapsed - births[i];
        const u = age >= 0.45 ? 1 : Math.max(0, age / 0.45);
        const ease = 1 - Math.pow(1 - u, 3);
        dummy.position.set(s.x, s.y + (1 - ease) * 3.5, s.z);
        dummy.scale.setScalar(0.2 + 0.8 * ease);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;

      if (cellLines.visible) {
        cellMat.opacity = 0.6 + 0.25 * Math.sin(elapsed * 2.2);
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const w = container.clientWidth || 700;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      sphereGeo.dispose();
      sphereMat.dispose();
      ghostGeo.dispose();
      ghostMat.dispose();
      cellGeo.dispose();
      cellMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [sites]);

  const stackings = Math.pow(2, Math.max(0, sequence.length - 1));

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border">
        <div className="flex flex-wrap items-center gap-1">
          {sequence.map((letter, k) => (
            <span
              key={k}
              className={`inline-flex items-center justify-center w-6 h-6 rounded text-xs font-bold font-mono ${LETTER_CLASS[letter]}`}
            >
              {letter}
            </span>
          ))}
          {sequence.length < MAX_LAYERS && (
            <span className="inline-flex items-center justify-center w-6 h-6 rounded text-xs font-bold font-mono border border-dashed border-border text-gray-400">
              ?
            </span>
          )}
        </div>
        <span
          className={`px-3 py-0.5 rounded-full text-xs font-bold ${
            info.kind === 'fcc'
              ? 'bg-amber-500 text-white'
              : info.kind === 'hcp'
                ? 'bg-cyan-600 text-white'
                : info.kind === 'barlow'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-gray-500 text-white'
          }`}
        >
          {info.label}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 480 }}
      />

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap gap-2">
          {nextOptions.map((letter) => (
            <button
              key={letter}
              onClick={() => place(letter)}
              onMouseEnter={() => setPreview(letter)}
              onMouseLeave={() => setPreview((p) => (p === letter ? null : p))}
              onFocus={() => setPreview(letter)}
              onBlur={() => setPreview((p) => (p === letter ? null : p))}
              disabled={sequence.length >= MAX_LAYERS}
              className={`px-4 py-2 rounded-lg text-sm font-semibold text-white transition-transform disabled:opacity-40 disabled:cursor-not-allowed ${
                letter === 'A'
                  ? 'bg-violet-600 hover:bg-violet-500'
                  : letter === 'B'
                    ? 'bg-cyan-600 hover:bg-cyan-500'
                    : 'bg-amber-500 hover:bg-amber-400'
              } enabled:hover:-translate-y-0.5`}
            >
              Place layer {letter}
            </button>
          ))}
          <span className="w-px bg-muted mx-1" />
          <ActionButton
            onClick={() => setSequence((s) => (s.length > 1 ? s.slice(0, -1) : s))}
            disabled={sequence.length <= 1}
          >
            Undo
          </ActionButton>
          <ActionButton onClick={() => setSequence(['A'])}>
            Reset
          </ActionButton>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="text-xs text-muted-foreground self-center mr-1">
            Jump to:
          </span>
          <ActionButton onClick={() => setSequence(cycleTo(8, ['A', 'B']))} className="font-mono">
            ABABABAB — hexagonal
          </ActionButton>
          <ActionButton
            onClick={() => setSequence(cycleTo(9, ['A', 'B', 'C']))}
            className="font-mono"
          >
            ABCABCABC — cubic
          </ActionButton>
          <ActionButton onClick={() => setSequence(randomSequence(8))} className="font-mono">
            Flip a coin each layer
          </ActionButton>
          <label className="flex items-center gap-2 text-xs text-foreground/80 ml-auto">
            <input
              type="checkbox"
              checked={showCell}
              onChange={(e) => setShowCell(e.target.checked)}
              className="accent-primary"
            />
            Highlight the unit cell
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <div className="text-lg font-bold font-mono text-module">
              {(KEPLER_DENSITY * 100).toFixed(2)}%
            </div>
            <div className="text-[10px] text-muted-foreground">
              density — every sequence
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-cyan-600 dark:text-cyan-400">12</div>
            <div className="text-[10px] text-muted-foreground">
              contacts per interior sphere
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-amber-600 dark:text-amber-400">
              {sequence.length}
            </div>
            <div className="text-[10px] text-muted-foreground">layers placed</div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-foreground">
              {stackings.toLocaleString()}
            </div>
            <div className="text-[10px] text-muted-foreground">
              2<sup>{Math.max(0, sequence.length - 1)}</sup> stacks this tall
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-muted/50 p-3 space-y-2">
          <p className="text-sm text-foreground/80">
            <span className="font-semibold text-foreground">{info.label}.</span>{' '}
            {info.detail}
          </p>
          {showCell && cell && (
            <p className="text-xs text-muted-foreground">{cell.caption}</p>
          )}
          {showCell && !cell && info.kind === 'barlow' && (
            <p className="text-xs text-muted-foreground">
              No cell to draw — this sequence never repeats, so there is no finite block
              that tiles the stack. The density is exactly the same regardless.
            </p>
          )}
          {showCell && !cell && info.kind === 'fcc' && (
            <p className="text-xs text-muted-foreground">
              One more layer and the cube closes: its body diagonal spans three layer
              steps, so a cell needs four layers to sit in.
            </p>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          The two buttons are always equally good. Each one drops the next layer into a
          set of hollows, every sphere still touches twelve others, and the density
          never moves off π/√18 ≈ 74.05%. A stack {MAX_LAYERS} layers tall already admits
          2<sup>{MAX_LAYERS - 1}</sup> = {Math.pow(2, MAX_LAYERS - 1)} distinct sequences;
          an infinite stack admits a free binary choice at every layer, which is
          uncountably many packings all tied for first place.
        </p>
      </div>
    </div>
  );
}
