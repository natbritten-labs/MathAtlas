'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  norm,
  normalize,
  sub,
  tetrahedronAreaVectors,
  tetrahedronVertices,
  tetrahedronVolumeFromAreas,
  vec,
  type Vec3,
} from '@/lib/loop-quantum-gravity/geometry';
import { casimirLength, nodeVolume, punctureArea } from '@/lib/loop-quantum-gravity/spectra';
import {
  formatSpin,
  intertwinerDimension,
  recouplingBasis,
} from '@/lib/loop-quantum-gravity/spin-network';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const HEIGHT = 460;
const GRAIN_FIT = 1.25;

const NODE_LABELS = ['A', 'B', 'C', 'D', 'E'];

/** A triangular bipyramid, purely so the five nodes are easy to tell apart. */
const NODE_POSITIONS: Vec3[] = [
  vec(0, 2.7, 0),
  vec(0, -2.7, 0),
  vec(2.7, 0, 0),
  vec(-1.35, 0, 2.34),
  vec(-1.35, 0, -2.34),
];

/** The complete graph on five nodes: every node is four-valent. */
const LINKS: [number, number][] = [];
for (let a = 0; a < 5; a++) {
  for (let b = a + 1; b < 5; b++) LINKS.push([a, b]);
}

const DEFAULT_SPINS = [1, 1, 0.5, 1.5, 1, 0.5, 1, 1, 1.5, 1];

/** One fixed shape angle per node, so the five grains do not all look alike. */
const NODE_PHI = [1.15, 1.95, 2.55, 0.95, 1.65];

const FACE_INDICES: [number, number, number][] = [
  [1, 3, 2],
  [0, 2, 3],
  [0, 3, 1],
  [0, 1, 2],
];

const EDGE_PAIRS: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
];

interface Grain {
  node: number;
  neighbours: number[];
  spins: number[];
  dimension: number;
  k: number | null;
  vectors: Vec3[] | null;
  local: Vec3[] | null;
  placed: Vec3[] | null;
  volume: number;
}

interface SceneData {
  grains: Grain[];
  spins: number[];
  selected: number;
  morph: number;
}

/** The three edge lengths of face `faceIndex`, in the tetrahedron's own units. */
function faceEdgeLengths(vertices: Vec3[], faceIndex: number): number[] {
  const [i, j, k] = FACE_INDICES[faceIndex];
  const p = [vertices[i], vertices[j], vertices[k]];
  return [
    norm(sub(p[1], p[0])),
    norm(sub(p[2], p[1])),
    norm(sub(p[0], p[2])),
  ].sort((a, b) => a - b);
}

/** Plant a triangle in the plane from its three edge lengths, centred on its centroid. */
function triangleFromEdges(edges: number[]): { x: number; y: number }[] {
  const [a, b, c] = [...edges].sort((p, q) => q - p);
  const cosB = (a * a + c * c - b * b) / (2 * a * c);
  const angle = Math.acos(Math.min(1, Math.max(-1, cosB)));
  const points = [
    { x: 0, y: 0 },
    { x: a, y: 0 },
    { x: c * cosB, y: c * Math.sin(angle) },
  ];
  const cx = (points[0].x + points[1].x + points[2].x) / 3;
  const cy = (points[0].y + points[1].y + points[2].y) / 3;
  return points.map((p) => ({ x: p.x - cx, y: p.y - cy }));
}

/**
 * Build a grain of space for one node: face areas from the incident spins, the
 * first admissible recoupling label that is not degenerate, then the solid.
 */
function buildGrain(node: number, spins: number[]): Grain {
  const neighbours = [0, 1, 2, 3, 4].filter((n) => n !== node);
  const incident = neighbours.map((n) => {
    const index = LINKS.findIndex(
      ([a, b]) => (a === node && b === n) || (a === n && b === node)
    );
    return spins[index];
  });
  const areas = incident.map(casimirLength);
  const dimension = intertwinerDimension(incident);
  const basis = recouplingBasis(incident[0], incident[1], incident[2], incident[3]);

  // Walk outwards from the middle of the basis for the first label that gives a
  // solid with volume: the extreme labels are the degenerate, flat ones.
  const order = basis
    .map((k, i) => ({ k, i }))
    .sort(
      (p, q) =>
        Math.abs(p.i - (basis.length - 1) / 2) - Math.abs(q.i - (basis.length - 1) / 2)
    );

  for (const { k } of order) {
    const vectors = tetrahedronAreaVectors(
      areas[0],
      areas[1],
      areas[2],
      areas[3],
      casimirLength(k),
      NODE_PHI[node]
    );
    if (!vectors) continue;
    const local = tetrahedronVertices(vectors);
    if (!local) continue;
    return {
      node,
      neighbours,
      spins: incident,
      dimension,
      k,
      vectors,
      local,
      placed: null,
      volume: tetrahedronVolumeFromAreas(vectors),
    };
  }

  return {
    node,
    neighbours,
    spins: incident,
    dimension,
    k: null,
    vectors: null,
    local: null,
    placed: null,
    volume: 0,
  };
}

/**
 * Rotate a grain so its first face points at its first neighbour and its second
 * face points as near its second neighbour as one rotation allows. Only the
 * first alignment can be exact; that no rotation makes all four faces meet their
 * neighbours squarely is the visual form of the twisting this demo is about.
 */
function placeGrain(grain: Grain, scaleFactor: number): Vec3[] | null {
  if (!grain.local || !grain.vectors) return null;

  const home = NODE_POSITIONS[grain.node];
  const toNeighbour = (index: number) => {
    const target = NODE_POSITIONS[grain.neighbours[index]];
    const d = normalize(sub(target, home));
    return new THREE.Vector3(d.x, d.y, d.z);
  };

  const a0 = normalize(grain.vectors[0]);
  const first = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(a0.x, a0.y, a0.z),
    toNeighbour(0)
  );

  const axis = toNeighbour(0);
  const a1 = normalize(grain.vectors[1]);
  const turned = new THREE.Vector3(a1.x, a1.y, a1.z).applyQuaternion(first);
  const wanted = toNeighbour(1);
  const project = (v: THREE.Vector3) =>
    v.clone().sub(axis.clone().multiplyScalar(v.dot(axis)));
  const u = project(turned);
  const w = project(wanted);
  let spin = 0;
  if (u.lengthSq() > 1e-12 && w.lengthSq() > 1e-12) {
    u.normalize();
    w.normalize();
    spin = Math.atan2(u.clone().cross(w).dot(axis), u.dot(w));
  }
  const second = new THREE.Quaternion().setFromAxisAngle(axis, spin);
  const total = second.multiply(first);

  return grain.local.map((v) => {
    const p = new THREE.Vector3(v.x, v.y, v.z)
      .applyQuaternion(total)
      .multiplyScalar(scaleFactor);
    return vec(home.x + p.x, home.y + p.y, home.z + p.z);
  });
}

function makeLabelSprite(): {
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false })
  );
  sprite.scale.set(0.85, 0.42, 1);
  return { sprite, canvas, texture };
}

/**
 * The dual picture, and the caveat that comes with it.
 *
 * A spin network can be read as a graph, or it can be read as a heap of grains
 * of space: each node a polyhedron, each link the face two neighbouring grains
 * share, and the link's spin the area of that shared face. The two readings are
 * the same state. But the sharing is only ever a sharing of area. Two adjacent
 * grains agree on how big the face between them is and disagree, in general,
 * about its shape, because each reconstructs it from its own four spins and its
 * own intertwiner. A generic spin network is therefore not a Regge geometry made
 * of flat pieces glued edge to edge; it is what Freidel and Speziale called a
 * twisted geometry in 2010. That mismatch is not a bug in the drawing. It is a
 * real feature of the kinematical states and an open question for the
 * semiclassical limit.
 */
export function GrainsOfSpace({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dataRef = useRef<SceneData | null>(null);

  const [spins, setSpins] = useState<number[]>(DEFAULT_SPINS);
  const [selected, setSelected] = useState(0);
  const [morph, setMorph] = useState(1);
  const [twisted, setTwisted] = useState(false);

  const grains = useMemo(() => {
    const built = [0, 1, 2, 3, 4].map((n) => buildGrain(n, spins));
    const spread = Math.max(
      ...built.flatMap((g) => (g.local ? g.local.map(norm) : [0])),
      1e-6
    );
    const factor = GRAIN_FIT / spread;
    return built.map((g) => ({ ...g, placed: placeGrain(g, factor) }));
  }, [spins]);

  useEffect(() => {
    dataRef.current = { grains, spins, selected, morph };
  }, [grains, spins, selected, morph]);

  const [nodeA, nodeB] = LINKS[selected];
  const grainA = grains[nodeA];
  const grainB = grains[nodeB];
  const faceInA = grainA.neighbours.indexOf(nodeB);
  const faceInB = grainB.neighbours.indexOf(nodeA);

  const edgesA = grainA.local ? faceEdgeLengths(grainA.local, faceInA) : null;
  const edgesB = grainB.local ? faceEdgeLengths(grainB.local, faceInB) : null;

  const mismatch =
    edgesA && edgesB
      ? edgesA.reduce((sum, e, i) => sum + Math.abs(e - edgesB[i]), 0) /
        edgesA.reduce((sum, e) => sum + e, 0)
      : null;

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);

    const camera = new THREE.PerspectiveCamera(46, width / HEIGHT, 0.1, 200);
    camera.position.set(6.4, 4.6, 8.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, HEIGHT);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 6;
    controls.maxDistance = 26;

    scene.add(new THREE.AmbientLight(0xffffff, 0.62));
    const key = new THREE.DirectionalLight(0xffffff, 0.7);
    key.position.set(4, 6, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x34d399, 0.4);
    fill.position.set(-5, -3, -4);
    scene.add(fill);

    const nodeSpheres = NODE_POSITIONS.map((p) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 20, 20),
        new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 1 })
      );
      mesh.position.set(p.x, p.y, p.z);
      scene.add(mesh);
      return mesh;
    });

    const linkGeometry = new THREE.BufferGeometry();
    const linkPositions = new Float32Array(LINKS.length * 6);
    LINKS.forEach(([a, b], i) => {
      const pa = NODE_POSITIONS[a];
      const pb = NODE_POSITIONS[b];
      linkPositions.set([pa.x, pa.y, pa.z, pb.x, pb.y, pb.z], i * 6);
    });
    linkGeometry.setAttribute('position', new THREE.BufferAttribute(linkPositions, 3));
    linkGeometry.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(LINKS.length * 6), 3)
    );
    const linkMaterial = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 1,
    });
    const linkLines = new THREE.LineSegments(linkGeometry, linkMaterial);
    scene.add(linkLines);

    const labels = LINKS.map(([a, b]) => {
      const { sprite, canvas, texture } = makeLabelSprite();
      const pa = NODE_POSITIONS[a];
      const pb = NODE_POSITIONS[b];
      sprite.position.set((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, (pa.z + pb.z) / 2);
      scene.add(sprite);
      return { sprite, canvas, texture, drawn: '' };
    });

    const grainMeshes = NODE_POSITIONS.map(() => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(36), 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(36), 3));
      const material = new THREE.MeshPhongMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        flatShading: true,
        shininess: 25,
      });
      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      const edgeGeometry = new THREE.BufferGeometry();
      edgeGeometry.setAttribute(
        'position',
        new THREE.BufferAttribute(new Float32Array(36), 3)
      );
      const edgeMaterial = new THREE.LineBasicMaterial({
        color: 0xd1fae5,
        transparent: true,
        opacity: 0.8,
      });
      const edgeLines = new THREE.LineSegments(edgeGeometry, edgeMaterial);
      scene.add(edgeLines);

      return { mesh, material, geometry, edgeLines, edgeMaterial, edgeGeometry };
    });

    const state = { animationId: 0 };

    const handleResize = () => {
      const w = container.clientWidth;
      camera.aspect = w / HEIGHT;
      camera.updateProjectionMatrix();
      renderer.setSize(w, HEIGHT);
    };
    window.addEventListener('resize', handleResize);

    const plain = new THREE.Color(0x34d399);
    const highlight = new THREE.Color(0xfbbf24);
    const dim = new THREE.Color(0x475569);

    const animate = () => {
      state.animationId = requestAnimationFrame(animate);
      const data = dataRef.current;

      if (data) {
        const graphWeight = 1 - data.morph;

        const linkColour = linkGeometry.attributes.color as THREE.BufferAttribute;
        LINKS.forEach((_, i) => {
          const c = i === data.selected ? highlight : plain;
          linkColour.setXYZ(i * 2, c.r, c.g, c.b);
          linkColour.setXYZ(i * 2 + 1, c.r, c.g, c.b);
        });
        linkColour.needsUpdate = true;
        linkMaterial.opacity = 0.25 + 0.65 * graphWeight;

        nodeSpheres.forEach((sphere, i) => {
          const size = 0.35 + 0.65 * graphWeight;
          sphere.scale.setScalar(size);
          const material = sphere.material as THREE.MeshBasicMaterial;
          material.opacity = 0.3 + 0.7 * graphWeight;
          material.color.set(
            data.grains[i].dimension === 0 ? 0xf87171 : 0x6ee7b7
          );
        });

        labels.forEach((label, i) => {
          const text = formatSpin(data.spins[i]);
          if (text !== label.drawn) {
            const ctx = label.canvas.getContext('2d');
            if (ctx) {
              ctx.clearRect(0, 0, label.canvas.width, label.canvas.height);
              ctx.fillStyle = 'rgba(5,5,16,0.72)';
              ctx.fillRect(0, 0, label.canvas.width, label.canvas.height);
              ctx.font = 'bold 42px ui-monospace, monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = '#a7f3d0';
              ctx.fillText(text, label.canvas.width / 2, label.canvas.height / 2);
              label.texture.needsUpdate = true;
            }
            label.drawn = text;
          }
          const material = label.sprite.material as THREE.SpriteMaterial;
          material.opacity = Math.max(0, graphWeight);
          label.sprite.visible = graphWeight > 0.02;
        });

        data.grains.forEach((grain, i) => {
          const parts = grainMeshes[i];
          if (!grain.placed || data.morph < 0.02) {
            parts.mesh.visible = false;
            parts.edgeLines.visible = false;
            return;
          }
          parts.mesh.visible = true;
          parts.edgeLines.visible = true;

          const centre = NODE_POSITIONS[grain.node];
          const grow = data.morph;
          const points = grain.placed.map(
            (v) =>
              new THREE.Vector3(
                centre.x + (v.x - centre.x) * grow,
                centre.y + (v.y - centre.y) * grow,
                centre.z + (v.z - centre.z) * grow
              )
          );

          const positionAttr = parts.geometry.attributes.position as THREE.BufferAttribute;
          const colourAttr = parts.geometry.attributes.color as THREE.BufferAttribute;
          const [sa, sb] = LINKS[data.selected];
          const sharedFace =
            grain.node === sa
              ? grain.neighbours.indexOf(sb)
              : grain.node === sb
                ? grain.neighbours.indexOf(sa)
                : -1;

          FACE_INDICES.forEach((triangle, f) => {
            const c = f === sharedFace ? highlight : f % 2 === 0 ? plain : dim;
            triangle.forEach((vertexIndex, corner) => {
              const p = points[vertexIndex];
              positionAttr.setXYZ(f * 3 + corner, p.x, p.y, p.z);
              colourAttr.setXYZ(f * 3 + corner, c.r, c.g, c.b);
            });
          });
          positionAttr.needsUpdate = true;
          colourAttr.needsUpdate = true;
          parts.geometry.computeVertexNormals();
          parts.geometry.computeBoundingSphere();
          parts.material.opacity = 0.6 * data.morph;

          const edgeAttr = parts.edgeGeometry.attributes.position as THREE.BufferAttribute;
          EDGE_PAIRS.forEach(([a, b], e) => {
            edgeAttr.setXYZ(e * 2, points[a].x, points[a].y, points[a].z);
            edgeAttr.setXYZ(e * 2 + 1, points[b].x, points[b].y, points[b].z);
          });
          edgeAttr.needsUpdate = true;
          parts.edgeGeometry.computeBoundingSphere();
          parts.edgeMaterial.opacity = 0.85 * data.morph;
        });
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(state.animationId);
      labels.forEach((label) => {
        label.texture.dispose();
        (label.sprite.material as THREE.SpriteMaterial).dispose();
        scene.remove(label.sprite);
      });
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
      });
      controls.dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  const setSelectedSpin = (value: number) => {
    setSpins((current) => current.map((s, i) => (i === selected ? value : s)));
  };

  const trianglePoints = (edges: number[] | null) => {
    if (!edges) return '';
    const pts = triangleFromEdges(edges);
    const scaleFactor = 46 / Math.max(...pts.map((p) => Math.hypot(p.x, p.y)), 1e-6);
    return pts.map((p) => `${60 + p.x * scaleFactor},${52 - p.y * scaleFactor}`).join(' ');
  };

  const badNodes = grains.filter((g) => g.dimension === 0).map((g) => NODE_LABELS[g.node]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <label className="text-xs text-gray-400 shrink-0" htmlFor="grains-morph">
          graph &rarr; grains
        </label>
        <RangeInput
          id="grains-morph"
          min={0}
          max={1}
          step={0.01}
          value={morph}
          onChange={(e) => setMorph(Number(e.target.value))}
          className="flex-1 min-w-[9rem]"
        />
        <ToggleButton pressed={twisted} onPressedChange={() => setTwisted((t) => !t)} tone="amber">
          twisted geometry check
        </ToggleButton>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3">
        {LINKS.map(([a, b], i) => (
          <ToggleButton
            pressed={selected === i}
            onPressedChange={() => setSelected(i)}
            tone="amber"
            key={i}
            className="font-mono"
          >
            {NODE_LABELS[a]}
            {NODE_LABELS[b]} : {formatSpin(spins[i])}
          </ToggleButton>
        ))}
      </div>

      <div className="flex items-center gap-3 mb-3">
        <label className="text-xs text-gray-400 shrink-0" htmlFor="grains-spin">
          spin on link {NODE_LABELS[nodeA]}
          {NODE_LABELS[nodeB]}
        </label>
        <RangeInput
          id="grains-spin"
          min={0.5}
          max={3}
          step={0.5}
          value={spins[selected]}
          onChange={(e) => setSelectedSpin(Number(e.target.value))}
          className="flex-1"
        />
        <span className="font-mono text-xs text-amber-300 w-28 text-right">
          j = {formatSpin(spins[selected])}, A = {punctureArea(spins[selected]).toFixed(2)} ℓ
          <sub>P</sub>²
        </span>
      </div>

      <div ref={containerRef} className="w-full rounded-md overflow-hidden" />

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            shared face
          </div>
          <div className="font-mono text-amber-300">
            {punctureArea(spins[selected]).toFixed(3)} ℓ<sub>P</sub>²
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            grain {NODE_LABELS[nodeA]}
          </div>
          <div className="font-mono text-emerald-300">
            {grainA.local
              ? `${nodeVolume(grainA.volume).toFixed(3)} ℓP³, k = ${formatSpin(grainA.k ?? 0)}`
              : 'degenerate'}
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            grain {NODE_LABELS[nodeB]}
          </div>
          <div className="font-mono text-emerald-300">
            {grainB.local
              ? `${nodeVolume(grainB.volume).toFixed(3)} ℓP³, k = ${formatSpin(grainB.k ?? 0)}`
              : 'degenerate'}
          </div>
        </div>
      </div>

      {badNodes.length > 0 && (
        <div className="mt-3 rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-xs text-red-300">
          Node{badNodes.length > 1 ? 's' : ''} {badNodes.join(', ')} now carr
          {badNodes.length > 1 ? 'y' : 'ies'} four spins with no invariant tensor, so this is
          not a spin network state at all. The Gauss constraint fails there, and so does
          closure.
        </div>
      )}

      {twisted && (
        <div className="mt-3 rounded-lg border border-amber-900/60 bg-amber-950/20 p-3">
          <div className="text-[10px] uppercase tracking-wide text-amber-400 mb-2">
            the shared face, as each neighbour reconstructs it
          </div>
          {edgesA && edgesB ? (
            <div className="flex flex-wrap items-center gap-5">
              <svg width="120" height="104" className="shrink-0">
                <polygon
                  points={trianglePoints(edgesA)}
                  fill="rgba(52,211,153,0.18)"
                  stroke="#34d399"
                  strokeWidth="1.6"
                />
                <polygon
                  points={trianglePoints(edgesB)}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="1.6"
                  strokeDasharray="4 3"
                />
              </svg>
              <div className="text-xs space-y-1 font-mono">
                <div className="text-emerald-300">
                  from {NODE_LABELS[nodeA]}: edges {edgesA.map((e) => e.toFixed(3)).join(', ')}
                </div>
                <div className="text-amber-300">
                  from {NODE_LABELS[nodeB]}: edges {edgesB.map((e) => e.toFixed(3)).join(', ')}
                </div>
                <div className="text-gray-400">
                  area on both sides: {punctureArea(spins[selected]).toFixed(3)} ℓ
                  <sub>P</sub>²
                </div>
                <div className={mismatch && mismatch > 1e-6 ? 'text-red-400' : 'text-gray-400'}>
                  shape mismatch: {((mismatch ?? 0) * 100).toFixed(1)}% of the perimeter
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-amber-300">
              One of the two grains is degenerate at these spins, so there is no face to
              compare.
            </div>
          )}
        </div>
      )}

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Slide left for the graph, right for the grains: five four-valent nodes, ten links, and
        every link a face shared by the two polyhedra it joins. Raise a link&rsquo;s spin and
        the highlighted face grows in both neighbours at once, because the same spin is the
        area of the same face read from either side. Then switch on the twisted geometry check.
        The two grains agree on the face&rsquo;s area exactly and disagree about its shape,
        since each builds it from its own four spins and its own intertwiner. That is why a
        generic spin network is not a Regge geometry of flat blocks glued face to face, and it
        is an open problem, not a settled one. The grains are drawn at their nodes with faces
        turned towards their neighbours as nearly as one rotation allows; the layout is a
        drawing aid, since a spin network has no positions of its own.
      </p>
    </div>
  );
}
