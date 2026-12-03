'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { formatSpin, intertwinerDimension } from '@/lib/loop-quantum-gravity/spin-network';
import { totalArea } from '@/lib/loop-quantum-gravity/spectra';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const HEIGHT = 460;
const TOP = 6.2;
/** Where the graph changes. Everything below is a boring cylinder; here it is not. */
const TV = 0.5;
/** How long the new nodes take to move apart, in sweep units. */
const SPLIT = 0.16;
const R_OUT = 3.1;
const R_IN = 1.05;
const SAMPLES = 28;

type NodeId = 'O0' | 'O1' | 'O2' | 'C' | 'N0' | 'N1' | 'N2';

interface NodeTrack {
  id: NodeId;
  tStart: number;
  tEnd: number;
}

const NODE_TRACKS: NodeTrack[] = [
  { id: 'O0', tStart: 0, tEnd: 1 },
  { id: 'O1', tStart: 0, tEnd: 1 },
  { id: 'O2', tStart: 0, tEnd: 1 },
  { id: 'C', tStart: 0, tEnd: TV },
  { id: 'N0', tStart: TV, tEnd: 1 },
  { id: 'N1', tStart: TV, tEnd: 1 },
  { id: 'N2', tStart: TV, tEnd: 1 },
];

type LinkRole = 'outer' | 'spoke' | 'new-spoke' | 'triangle';

interface LinkTrack {
  id: string;
  a: NodeId;
  b: NodeId;
  tStart: number;
  tEnd: number;
  role: LinkRole;
}

const LINK_TRACKS: LinkTrack[] = [
  { id: 'outer0', a: 'O0', b: 'O1', tStart: 0, tEnd: 1, role: 'outer' },
  { id: 'outer1', a: 'O1', b: 'O2', tStart: 0, tEnd: 1, role: 'outer' },
  { id: 'outer2', a: 'O2', b: 'O0', tStart: 0, tEnd: 1, role: 'outer' },
  { id: 'spoke0', a: 'C', b: 'O0', tStart: 0, tEnd: TV, role: 'spoke' },
  { id: 'spoke1', a: 'C', b: 'O1', tStart: 0, tEnd: TV, role: 'spoke' },
  { id: 'spoke2', a: 'C', b: 'O2', tStart: 0, tEnd: TV, role: 'spoke' },
  { id: 'nspoke0', a: 'N0', b: 'O0', tStart: TV, tEnd: 1, role: 'new-spoke' },
  { id: 'nspoke1', a: 'N1', b: 'O1', tStart: TV, tEnd: 1, role: 'new-spoke' },
  { id: 'nspoke2', a: 'N2', b: 'O2', tStart: TV, tEnd: 1, role: 'new-spoke' },
  { id: 'tri0', a: 'N0', b: 'N1', tStart: TV, tEnd: 1, role: 'triangle' },
  { id: 'tri1', a: 'N1', b: 'N2', tStart: TV, tEnd: 1, role: 'triangle' },
  { id: 'tri2', a: 'N2', b: 'N0', tStart: TV, tEnd: 1, role: 'triangle' },
];

const OUTER_SPIN = 1;
const TRIANGLE_SPIN = 1;

const SPIN_COLORS: Record<string, number> = {
  '1/2': 0x22d3ee,
  '1': 0x34d399,
  '3/2': 0xa78bfa,
  '2': 0xfbbf24,
  '5/2': 0xf472b6,
  '3': 0xfb923c,
};

function spinColour(j: number): number {
  return SPIN_COLORS[formatSpin(j)] ?? 0x94a3b8;
}

function smoothstep(x: number): number {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
}

/** Where a node sits at sweep parameter t. Only the split ever moves anything. */
function nodePosition(id: NodeId, t: number): THREE.Vector3 {
  const y = t * TOP;
  if (id === 'C') return new THREE.Vector3(0, y, 0);
  const index = Number(id[1]);
  const angle = (index * 2 * Math.PI) / 3 - Math.PI / 2;
  if (id[0] === 'O') {
    return new THREE.Vector3(R_OUT * Math.cos(angle), y, R_OUT * Math.sin(angle));
  }
  const r = R_IN * smoothstep((t - TV) / SPLIT);
  return new THREE.Vector3(r * Math.cos(angle), y, r * Math.sin(angle));
}

/**
 * A spin network sweeping out its own history.
 *
 * The canonical theory gives states: graphs with spins on the links. The
 * covariant theory gives histories. Push a spin network through a "time"
 * direction and every link drags out a two-dimensional face, every node drags
 * out a one-dimensional edge, and the whole thing is a two-complex. Colour the
 * faces with the spins the links carried and the edges with the intertwiners the
 * nodes carried and you have a spin foam.
 *
 * Nothing interesting happens while the graph just sits there: the foam is a
 * cylinder and the geometry is frozen. All the dynamics is concentrated at the
 * points where the graph itself changes, and those are the vertices. Here one
 * node opens into a triangle of three nodes, which is the 1-to-3 move, and the
 * amplitude of the whole history is a product over vertices like that one.
 */
export function FoamSweep({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sweepRef = useRef(0.28);
  const playingRef = useRef(false);
  const highlightRef = useRef(false);
  const facesRef = useRef<{ mesh: THREE.Mesh; track: LinkTrack }[]>([]);
  const edgesRef = useRef<THREE.Mesh[]>([]);
  const vertexRef = useRef<THREE.Mesh | null>(null);

  const [sweep, setSweep] = useState(0.28);
  const [playing, setPlaying] = useState(false);
  const [highlight, setHighlight] = useState(false);
  const [spokeSpin, setSpokeSpin] = useState(1);

  const spinOf = useMemo(() => {
    const map: Record<LinkRole, number> = {
      outer: OUTER_SPIN,
      spoke: spokeSpin,
      'new-spoke': spokeSpin,
      triangle: TRIANGLE_SPIN,
    };
    return map;
  }, [spokeSpin]);

  useEffect(() => {
    sweepRef.current = sweep;
  }, [sweep]);
  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  // Recolour without rebuilding: the geometry of the foam does not depend on the
  // labels, only on the combinatorics.
  useEffect(() => {
    highlightRef.current = highlight;
    for (const { mesh, track } of facesRef.current) {
      const material = mesh.material as THREE.MeshPhongMaterial;
      material.color.setHex(highlight ? 0x10b981 : spinColour(spinOf[track.role]));
      material.opacity = highlight ? 0.34 : 0.42;
    }
    for (const edge of edgesRef.current) {
      (edge.material as THREE.MeshPhongMaterial).color.setHex(
        highlight ? 0xfbbf24 : 0xcbd5e1
      );
    }
    if (vertexRef.current) {
      (vertexRef.current.material as THREE.MeshBasicMaterial).color.setHex(
        highlight ? 0xf87171 : 0xfde68a
      );
    }
  }, [highlight, spinOf]);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(45, width / HEIGHT, 0.1, 200);
    camera.position.set(8.4, 6.2, 9.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, HEIGHT);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.localClippingEnabled = true;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 7;
    controls.maxDistance = 26;
    controls.target.set(0, TOP * 0.45, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.62));
    const key = new THREE.DirectionalLight(0xffffff, 0.75);
    key.position.set(4, 8, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x34d399, 0.4);
    fill.position.set(-4, 2, -3);
    scene.add(fill);

    // Everything belonging to the foam is cut off above the current sweep height.
    const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);

    const disposables: (THREE.BufferGeometry | THREE.Material)[] = [];
    const faces: { mesh: THREE.Mesh; track: LinkTrack }[] = [];
    const edges: THREE.Mesh[] = [];

    // Faces: each link drags out a ribbon between the worldlines of its two ends.
    for (const track of LINK_TRACKS) {
      const positions = new Float32Array((SAMPLES + 1) * 2 * 3);
      const indices: number[] = [];
      for (let i = 0; i <= SAMPLES; i++) {
        const t = track.tStart + ((track.tEnd - track.tStart) * i) / SAMPLES;
        const pa = nodePosition(track.a, t);
        const pb = nodePosition(track.b, t);
        positions.set([pa.x, pa.y, pa.z], i * 6);
        positions.set([pb.x, pb.y, pb.z], i * 6 + 3);
        if (i < SAMPLES) {
          const base = i * 2;
          indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const material = new THREE.MeshPhongMaterial({
        color: spinColour(spinOf[track.role]),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.42,
        shininess: 30,
        clippingPlanes: [clip],
      });
      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);
      faces.push({ mesh, track });
      disposables.push(geometry, material);
    }

    // Edges: each node drags out a worldline.
    for (const track of NODE_TRACKS) {
      const points: THREE.Vector3[] = [];
      for (let i = 0; i <= SAMPLES; i++) {
        points.push(
          nodePosition(track.id, track.tStart + ((track.tEnd - track.tStart) * i) / SAMPLES)
        );
      }
      const curve = new THREE.CatmullRomCurve3(points);
      const geometry = new THREE.TubeGeometry(curve, SAMPLES, 0.045, 6, false);
      const material = new THREE.MeshPhongMaterial({
        color: 0xcbd5e1,
        clippingPlanes: [clip],
      });
      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);
      edges.push(mesh);
      disposables.push(geometry, material);
    }

    // The vertex: the one place where the graph is not simply carried along.
    const vertexGeometry = new THREE.SphereGeometry(0.2, 20, 20);
    const vertexMaterial = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      clippingPlanes: [clip],
    });
    const vertexMesh = new THREE.Mesh(vertexGeometry, vertexMaterial);
    vertexMesh.position.set(0, TV * TOP, 0);
    scene.add(vertexMesh);
    disposables.push(vertexGeometry, vertexMaterial);

    // The slice the reader is looking at, drawn without clipping so it always shows.
    const sliceGeometry = new THREE.CircleGeometry(R_OUT + 1.1, 48);
    const sliceMaterial = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.07,
      side: THREE.DoubleSide,
    });
    const slice = new THREE.Mesh(sliceGeometry, sliceMaterial);
    slice.rotation.x = -Math.PI / 2;
    scene.add(slice);
    disposables.push(sliceGeometry, sliceMaterial);

    // Node markers riding on the slice: this is the spin network as it is now.
    const markerGeometry = new THREE.SphereGeometry(0.13, 16, 16);
    const markerMaterial = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const markers = NODE_TRACKS.map(() => {
      const m = new THREE.Mesh(markerGeometry, markerMaterial);
      scene.add(m);
      return m;
    });
    disposables.push(markerGeometry, markerMaterial);

    facesRef.current = faces;
    edgesRef.current = edges;
    vertexRef.current = vertexMesh;

    const state = { frame: 0 };
    let last = performance.now();
    let lastReport = 0;

    const handleResize = () => {
      const w = container.clientWidth;
      camera.aspect = w / HEIGHT;
      camera.updateProjectionMatrix();
      renderer.setSize(w, HEIGHT);
    };
    window.addEventListener('resize', handleResize);

    const animate = () => {
      state.frame = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (playingRef.current) {
        let next = sweepRef.current + dt * 0.14;
        if (next >= 1) next = 0.02;
        sweepRef.current = next;
        if (now - lastReport > 60) {
          lastReport = now;
          setSweep(next);
        }
      }

      const h = sweepRef.current;
      clip.constant = h * TOP + 1e-4;
      slice.position.y = h * TOP;
      vertexMesh.visible = h >= TV;

      NODE_TRACKS.forEach((track, i) => {
        const marker = markers[i];
        const alive = h >= track.tStart && h <= track.tEnd + 1e-6;
        marker.visible = alive;
        if (alive) marker.position.copy(nodePosition(track.id, h));
      });

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(state.frame);
      facesRef.current = [];
      edgesRef.current = [];
      vertexRef.current = null;
      for (const item of disposables) item.dispose();
      controls.dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
    // Built once: the two-complex is fixed, only labels and the cut change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const liveLinks = LINK_TRACKS.filter((l) => sweep >= l.tStart && sweep <= l.tEnd + 1e-6);
  const sliceSpins = liveLinks.map((l) => spinOf[l.role]);
  const facesSoFar = LINK_TRACKS.filter((l) => sweep > l.tStart).length;
  const edgesSoFar = NODE_TRACKS.filter((n) => sweep > n.tStart).length;
  const beforeDim = intertwinerDimension([OUTER_SPIN, OUTER_SPIN, spokeSpin]);
  const centreDim = intertwinerDimension([spokeSpin, spokeSpin, spokeSpin]);
  const afterDim = intertwinerDimension([spokeSpin, TRIANGLE_SPIN, TRIANGLE_SPIN]);
  const legal = beforeDim > 0 && centreDim > 0 && afterDim > 0;

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <ActionButton onClick={() => setPlaying((p) => !p)}>
          {playing ? 'pause' : 'sweep'}
        </ActionButton>
        <ActionButton
          onClick={() => {
            setPlaying(false);
            setSweep(TV + 0.06);
          }}
        >
          jump to the vertex
        </ActionButton>
        <ToggleButton
          pressed={highlight}
          onPressedChange={() => setHighlight((h) => !h)}
          className="ml-auto"
        >
          {highlight ? 'colour by role' : 'colour by spin'}
        </ToggleButton>
      </div>

      <div ref={containerRef} className="w-full rounded-md overflow-hidden" />

      <label className="mt-3 flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-20">sweep</span>
        <RangeInput
          min={0.02}
          max={1}
          step={0.002}
          value={sweep}
          onChange={(e) => {
            setPlaying(false);
            setSweep(parseFloat(e.target.value));
          }}
          className="flex-1"
        />
        <span className="font-mono w-32 text-right">
          {sweep < TV ? 'before the vertex' : 'after the vertex'}
        </span>
      </label>

      <label className="mt-2 flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-20">spoke spin</span>
        <RangeInput
          min={0.5}
          max={3}
          step={0.5}
          value={spokeSpin}
          onChange={(e) => setSpokeSpin(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className={`font-mono w-32 text-right ${legal ? 'text-emerald-300' : 'text-red-400'}`}>
          j = {formatSpin(spokeSpin)} {legal ? 'admissible' : 'illegal'}
        </span>
      </label>

      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            faces so far
          </div>
          <div className="text-emerald-300">{facesSoFar}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            edges so far
          </div>
          <div className="text-amber-300">{edgesSoFar}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">vertices</div>
          <div className="text-red-300">{sweep >= TV ? 1 : 0}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            area of this slice
          </div>
          <div className="text-gray-300">{totalArea(sliceSpins).toFixed(1)} ℓ<sub>P</sub>²</div>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-1.5 text-gray-400">
          rim node before: dim {beforeDim}
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-1.5 text-gray-400">
          centre node: dim {centreDim}
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-1.5 text-gray-400">
          new node after: dim {afterDim}
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Drag the sweep slowly. For most of its length the foam is a cylinder: nothing happens,
        because the graph is only being carried along and a spin foam with no vertices assigns
        the same geometry to the top slice as to the bottom one. Then the single node in the
        middle opens into a triangle. Three new faces appear, three new edges start, and the
        area of the slice jumps, because area is carried by the links and there are suddenly
        more of them. That one point is a vertex, and the amplitude of the entire history is a
        product over vertices. Switch to colour-by-role to see the dictionary directly: link to
        face, node to edge, change to vertex. The spoke spin slider shows the other half of the
        rule &mdash; the Gauss constraint has to hold on every slice, so a labelling that leaves
        any node with a zero-dimensional intertwiner space is not a history at all.
      </p>
    </div>
  );
}
