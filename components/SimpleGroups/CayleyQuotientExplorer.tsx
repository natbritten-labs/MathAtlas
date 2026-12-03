'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  GROUP_PRESETS,
  cayleyEdges,
  conjugacyClasses,
  cosetIndex,
  cycleString,
  elementOrder,
  stressLayout3D,
  generateGroup,
  identifySmallGroup,
  normalSubgroups,
  quotientGroup,
  type FiniteGroup,
} from '@/lib/simple-groups/permutation-groups';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { useThreeStage } from './useThreeStage';

const CLASS_COLORS = ['#ffffff', '#38bdf8', '#f43f5e', '#a78bfa', '#34d399', '#fb923c', '#e879f9', '#facc15'];
const GEN_COLORS = ['#5eead4', '#fbbf24'];
const SIMPLE_IDS = new Set(['Z5', 'A5', 'PSL27']);
const LAYOUT_RADIUS = 3;

function cosetColor(k: number, count: number): THREE.Color {
  if (k === 0) return new THREE.Color('#fbbf24');
  return new THREE.Color().setHSL((0.55 + (k - 1) / Math.max(1, count - 1) * 0.8) % 1, 0.7, 0.62);
}

/** Restrict the multiplication table to a subgroup and name it. */
function nameSubgroup(G: FiniteGroup, els: number[], groupName: string): string {
  if (els.length === 1) return '{e}';
  if (els.length === G.order) return groupName;
  const pos = new Map(els.map((g, i) => [g, i]));
  const mul = els.map((a) => els.map((b) => pos.get(G.mul[a][b])!));
  const name = identifySmallGroup({ order: els.length, mul });
  return name.startsWith('a') ? `order ${els.length}` : name;
}

interface Built {
  G: FiniteGroup;
  classes: number[][];
  classOf: Int32Array;
  normals: { elements: number[]; classes: number[]; name: string }[];
  edges: { from: number; to: number; gen: number }[];
  layout: Float32Array;
}

function build(presetId: string): Built {
  const preset = GROUP_PRESETS.find((p) => p.id === presetId)!;
  const G = generateGroup(preset.generators);
  const classes = conjugacyClasses(G);
  const classOf = new Int32Array(G.order);
  classes.forEach((c, i) => c.forEach((g) => (classOf[g] = i)));
  const edges = cayleyEdges(G.mul, G.generators);
  const layout = stressLayout3D(
    G.order,
    edges.map((e) => [e.from, e.to] as const),
    { radius: LAYOUT_RADIUS, iterations: G.order > 100 ? 120 : 250, seed: 11 },
  );
  const normals = normalSubgroups(G, classes).map((N) => ({
    ...N,
    name: nameSubgroup(G, N.elements, preset.name),
  }));
  return { G, classes, classOf, normals, edges, layout };
}

interface Candidate {
  elements: number[];
  divides: boolean;
  closed: boolean;
  witness: [number, number, number] | null;
}

function examine(b: Built, chosen: number[]): Candidate {
  const elements = chosen.flatMap((c) => b.classes[c]).sort((x, y) => x - y);
  const inSet = new Uint8Array(b.G.order);
  elements.forEach((g) => (inSet[g] = 1));
  let witness: [number, number, number] | null = null;
  outer: for (const x of elements) {
    for (const y of elements) {
      const z = b.G.mul[x][y];
      if (!inSet[z]) {
        witness = [x, y, z];
        break outer;
      }
    }
  }
  return {
    elements,
    divides: b.G.order % elements.length === 0,
    closed: witness === null,
    witness,
  };
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function CayleyQuotientExplorer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stage = useThreeStage(containerRef, { cameraDistance: 9.5 });

  const [presetId, setPresetId] = useState('S4');
  const [chosen, setChosen] = useState<number[]>([0]);
  const [collapsed, setCollapsed] = useState(false);
  const [hover, setHover] = useState<{ g: number; x: number; y: number } | null>(null);

  const preset = GROUP_PRESETS.find((p) => p.id === presetId)!;
  const built = useMemo(() => build(presetId), [presetId]);
  const candidate = useMemo(() => examine(built, chosen), [built, chosen]);
  // Every union of classes containing the identity: the only places a normal subgroup can hide.
  const unions = useMemo(() => {
    const k = built.classes.length - 1;
    if (k > 6) return null;
    const out: { classes: number[]; size: number; status: 'normal' | 'divides' | 'no' }[] = [];
    for (let mask = 0; mask < 1 << k; mask++) {
      const cl = [0];
      for (let i = 0; i < k; i++) if (mask & (1 << i)) cl.push(i + 1);
      const c = examine(built, cl);
      out.push({ classes: cl, size: c.elements.length, status: c.closed ? 'normal' : c.divides ? 'divides' : 'no' });
    }
    return out.sort((a, b) => a.size - b.size);
  }, [built]);
  const isNormal = candidate.closed;

  const quotient = useMemo(() => {
    if (!isNormal) return null;
    const N = candidate.elements;
    const coset = cosetIndex(built.G, N);
    const Q = quotientGroup(built.G, N);
    const name = identifySmallGroup(Q);
    let target: Float32Array;
    if (N.length === 1) target = built.layout;
    else {
      const qEdges = cayleyEdges(Q.mul, Q.generators).map((e) => [e.from, e.to] as const);
      const qLayout = stressLayout3D(Q.order, qEdges, {
        radius: Q.order === 1 ? 0 : Math.max(1.4, LAYOUT_RADIUS * Math.cbrt(Q.order / built.G.order) * 1.3),
        seed: 5,
      });
      target = new Float32Array(built.G.order * 3);
      for (let g = 0; g < built.G.order; g++)
        for (let k = 0; k < 3; k++) target[3 * g + k] = qLayout[3 * coset[g] + k];
    }
    return { coset, order: Q.order, name, target };
  }, [built, candidate, isNormal]);

  // Everything the render loop reads lives in a ref.
  const anim = useRef({
    t: 0,
    goal: 0,
    built,
    candidate,
    quotient,
  });
  anim.current.built = built;
  anim.current.candidate = candidate;
  anim.current.quotient = quotient;
  anim.current.goal = collapsed && quotient ? 1 : 0;

  useEffect(() => {
    if (!stage) return;
    const { scene, camera, renderer, onFrame } = stage;
    const n = built.G.order;
    const nodeRadius = n > 100 ? 0.085 : n > 40 ? 0.11 : 0.16;
    const sphere = new THREE.SphereGeometry(nodeRadius, 18, 14);
    const material = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1 });
    const nodes = new THREE.InstancedMesh(sphere, material, n);
    nodes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(nodes);

    const E = built.edges.length;
    const edgeGeo = new THREE.BufferGeometry();
    const edgePos = new Float32Array(E * 6);
    const edgeCol = new Float32Array(E * 6);
    built.edges.forEach((e, i) => {
      const c = new THREE.Color(GEN_COLORS[e.gen % GEN_COLORS.length]);
      for (const k of [0, 3]) c.toArray(edgeCol, i * 6 + k);
    });
    edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePos, 3).setUsage(THREE.DynamicDrawUsage));
    edgeGeo.setAttribute('color', new THREE.BufferAttribute(edgeCol, 3));
    const edgeMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55 });
    const lines = new THREE.LineSegments(edgeGeo, edgeMat);
    scene.add(lines);

    const pos = new Float32Array(n * 3);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const v = new THREE.Vector3();
    const from = new THREE.Color();
    const to = new THREE.Color();
    const classColors = CLASS_COLORS.map((c) => new THREE.Color(c));
    const inN = new Uint8Array(n);

    // A flat quotient (a cycle, say) is turned to face the camera as it forms.
    let aligned: Float32Array | null = null;
    let alignedFor: unknown = null;
    const alignToCamera = (src: Float32Array): Float32Array => {
      const C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (let g = 0; g < n; g++)
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[3 * i + j] += src[3 * g + i] * src[3 * g + j];
      const tr = C[0] + C[4] + C[8];
      if (tr < 1e-9) return src;
      // Power iteration on tr·I − C finds C's smallest eigenvector: the plane's normal.
      let v = new THREE.Vector3(0.31, 0.52, 0.79);
      for (let it = 0; it < 60; it++) {
        const w = new THREE.Vector3(
          tr * v.x - (C[0] * v.x + C[1] * v.y + C[2] * v.z),
          tr * v.y - (C[3] * v.x + C[4] * v.y + C[5] * v.z),
          tr * v.z - (C[6] * v.x + C[7] * v.y + C[8] * v.z),
        );
        v = w.normalize();
      }
      const smallest = v.x * (C[0] * v.x + C[1] * v.y + C[2] * v.z) + v.y * (C[3] * v.x + C[4] * v.y + C[5] * v.z) + v.z * (C[6] * v.x + C[7] * v.y + C[8] * v.z);
      if (smallest / tr > 0.04) return src; // genuinely three-dimensional
      const rot = new THREE.Quaternion().setFromUnitVectors(v, camera.position.clone().normalize());
      const out = new Float32Array(src.length);
      const p = new THREE.Vector3();
      for (let g = 0; g < n; g++) {
        p.set(src[3 * g], src[3 * g + 1], src[3 * g + 2]).applyQuaternion(rot);
        out.set([p.x, p.y, p.z], 3 * g);
      }
      return out;
    };

    const tick = (dt: number) => {
      const a = anim.current;
      if (a.built !== built) return;
      if (a.goal === 1 && a.quotient && a.t === 0) {
        alignedFor = a.quotient;
        aligned = a.quotient.target === built.layout ? built.layout : alignToCamera(a.quotient.target);
        stage.controls.autoRotate = false;
      }
      if (!a.quotient) {
        aligned = null;
        alignedFor = null;
      }
      a.t += Math.sign(a.goal - a.t) * Math.min(Math.abs(a.goal - a.t), dt / 1.6);
      const e = ease(a.t);
      const target = (alignedFor === a.quotient && aligned) || a.quotient?.target || built.layout;
      inN.fill(0);
      a.candidate.elements.forEach((g) => (inN[g] = 1));
      const highlighting = a.candidate.elements.length > 1 && a.candidate.elements.length < n;
      const cosetCount = a.quotient?.order ?? 1;
      const grow = a.quotient ? 1 + e * Math.min(1.6, Math.cbrt(n / cosetCount) - 1) : 1;
      for (let g = 0; g < n; g++) {
        for (let k = 0; k < 3; k++)
          pos[3 * g + k] = built.layout[3 * g + k] * (1 - e) + target[3 * g + k] * e;
        const scale = (highlighting && inN[g] ? 1.45 : 1) * grow;
        s.set(scale, scale, scale);
        v.set(pos[3 * g], pos[3 * g + 1], pos[3 * g + 2]);
        nodes.setMatrixAt(g, m4.compose(v, q, s));
        from.copy(classColors[built.classOf[g] % classColors.length]);
        if (highlighting && !inN[g] && !a.quotient) from.multiplyScalar(0.3);
        if (a.quotient && e > 0) {
          to.copy(cosetColor(a.quotient.coset[g], cosetCount));
          from.lerp(to, Math.min(1, e * 1.5));
        }
        nodes.setColorAt(g, from);
      }
      nodes.instanceMatrix.needsUpdate = true;
      if (nodes.instanceColor) nodes.instanceColor.needsUpdate = true;
      built.edges.forEach((ed, i) => {
        edgePos.set(pos.subarray(3 * ed.from, 3 * ed.from + 3), i * 6);
        edgePos.set(pos.subarray(3 * ed.to, 3 * ed.to + 3), i * 6 + 3);
      });
      edgeGeo.attributes.position.needsUpdate = true;
      edgeGeo.computeBoundingSphere();
    };
    onFrame.add(tick);
    tick(0);

    // Hover: which element is under the pointer?
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const onMove = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObject(nodes)[0];
      if (hit?.instanceId !== undefined) setHover({ g: hit.instanceId, x: ev.clientX - rect.left, y: ev.clientY - rect.top });
      else setHover(null);
    };
    const onLeave = () => setHover(null);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerleave', onLeave);

    return () => {
      onFrame.delete(tick);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerleave', onLeave);
      scene.remove(nodes, lines);
      nodes.dispose();
      sphere.dispose();
      material.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
    };
  }, [stage, built]);

  const choosePreset = (id: string) => {
    setPresetId(id);
    setChosen([0]);
    setCollapsed(false);
    anim.current.t = 0;
  };

  const toggleClass = (c: number) => {
    if (c === 0) return;
    setCollapsed(false);
    setChosen((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c].sort((a, b) => a - b)));
  };

  const selectClasses = (classes: number[]) => {
    setCollapsed(false);
    setChosen(classes);
  };

  const { G, classes, normals } = built;
  const size = candidate.elements.length;
  const sumText = chosen.map((c) => classes[c].length).join(' + ');
  const label = (g: number) => cycleString(G.elements[g], preset.pointLabels);
  const simple = normals.length === 2;
  const matchingNormal = normals.find((N) => N.elements.length === size && N.classes.join() === chosen.join());

  let verdict: React.ReactNode;
  if (size === 1) {
    verdict = <>Just the identity: the trivial subgroup {'{e}'}, which every group has. Add classes to build a bigger candidate.</>;
  } else if (!candidate.divides) {
    verdict = (
      <>
        {sumText} = {size} elements. {size} does not divide {G.order}, so by Lagrange&apos;s theorem this cannot be a
        subgroup.
      </>
    );
  } else if (!candidate.closed && candidate.witness) {
    const [x, y, z] = candidate.witness;
    verdict = (
      <>
        {sumText} = {size} elements, and {size} divides {G.order}, but the set is not closed:{' '}
        <span className="font-mono">{label(x)}</span> · <span className="font-mono">{label(y)}</span> ={' '}
        <span className="font-mono">{label(z)}</span>, which is outside it. Not a subgroup.
      </>
    );
  } else {
    verdict = (
      <>
        {size === G.order ? (
          <>All {G.order} elements: the whole group, which is always normal. </>
        ) : (
          <>
            {sumText} = {size} elements, closed under multiplication: a normal subgroup
            {matchingNormal ? <> isomorphic to {matchingNormal.name}</> : null}.{' '}
          </>
        )}
        Its {G.order / size} coset{G.order / size === 1 ? '' : 's'} can be collapsed.
      </>
    );
  }

  let quotientText: React.ReactNode = null;
  if (collapsed && quotient) {
    const N = matchingNormal?.name ?? `N`;
    if (size === 1) quotientText = <>Collapsing {'{e}'} merges nothing: {preset.name} / {'{e}'} ≅ {preset.name}.</>;
    else if (size === G.order) quotientText = <>Everything merges into one point: {preset.name} / {preset.name} is the trivial group.</>;
    else
      quotientText = (
        <>
          Each coset of {N} has merged into a single node. The {quotient.order} nodes left, joined by the images of
          the generators, form the Cayley graph of {preset.name} / {N} ≅ {quotient.name}.
        </>
      );
  }

  return (
    <DemoFrame>
      <div className="relative">
        <div
          ref={containerRef}
          className="h-[360px] w-full sm:h-[460px]"
          role="img"
          aria-label={`Cayley graph of ${preset.blurb}, with ${G.order} elements colored by conjugacy class`}
        />
        <div className="pointer-events-none absolute left-3 top-3 rounded-md bg-black/50 px-2.5 py-1.5 text-xs text-white/90">
          <div className="font-semibold">
            {preset.name} · {G.order} elements · {classes.length} classes
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-white/70">
            {preset.generatorNames.map((name, i) => (
              <span key={name} className="flex items-center gap-1">
                <span className="inline-block h-0.5 w-4" style={{ backgroundColor: GEN_COLORS[i] }} />
                {name}
              </span>
            ))}
          </div>
        </div>
        {hover && (
          <div
            className="pointer-events-none absolute z-10 rounded-md bg-black/80 px-2 py-1 text-xs text-white"
            style={{ left: Math.min(hover.x + 12, 9999), top: hover.y + 12 }}
          >
            <div className="font-mono">{label(hover.g)}</div>
            <div className="text-white/70">
              order {elementOrder(G, hover.g)} · class of size {classes[built.classOf[hover.g]].length}
            </div>
          </div>
        )}
      </div>
      <DemoControls>
        <div>
          <div className="mb-1.5 text-xs text-muted-foreground">Group (● = simple)</div>
          <OptionGroup
            aria-label="Group"
            value={presetId}
            onValueChange={choosePreset}
            options={GROUP_PRESETS.map((p) => ({
              value: p.id,
              label: (
                <span>
                  {SIMPLE_IDS.has(p.id) && <span className="mr-1 text-module">●</span>}
                  {p.name}
                </span>
              ),
            }))}
          />
        </div>

        <div>
          <div className="mb-1.5 text-xs text-muted-foreground">
            Conjugacy classes: tap to add a class to your candidate subgroup
          </div>
          <div className="flex flex-wrap gap-1.5">
            {classes.map((cls, i) => {
              const on = chosen.includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => toggleClass(i)}
                  aria-pressed={on}
                  disabled={i === 0}
                  className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors ${
                    on ? 'border-foreground/50 bg-muted text-foreground' : 'border-border text-muted-foreground hover:bg-muted'
                  } ${i === 0 ? 'cursor-default' : ''}`}
                >
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: CLASS_COLORS[i % CLASS_COLORS.length] }}
                  />
                  <span className="font-mono tabular-nums">{cls.length}</span>
                  <span className="opacity-70">
                    {i === 0 ? 'identity' : `order ${elementOrder(G, cls[0])}`}
                  </span>
                </button>
              );
            })}
          </div>
          <DemoNote className="mt-1.5">
            Class sizes: {classes.map((c) => c.length).join(' + ')} = {G.order}
          </DemoNote>
        </div>

        <div>
          <div className="mb-1.5 text-xs text-muted-foreground">
            All normal subgroups ({normals.length}){simple ? ': only the two trivial ones, so the group is simple' : ''}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {normals.map((N) => (
              <ActionButton
                key={N.elements.join()}
                onClick={() => selectClasses(N.classes)}
                className="font-mono"
              >
                {N.name}{' '}
                <span className="text-muted-foreground">
                  ({N.classes.map((c) => classes[c].length).join('+')})
                </span>
              </ActionButton>
            ))}
          </div>
        </div>

        {unions && (
          <div>
            <div className="mb-1.5 text-xs text-muted-foreground">
              All {unions.length} unions of classes that contain the identity, by size. Only these can be normal
              subgroups.
            </div>
            <div className="flex flex-wrap gap-1">
              {unions.map((u) => {
                const active = u.classes.join() === chosen.join();
                const tone =
                  u.status === 'normal'
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-foreground'
                    : u.status === 'divides'
                      ? 'border-border text-foreground/80'
                      : 'border-transparent text-muted-foreground/60 line-through';
                return (
                  <button
                    key={u.classes.join()}
                    type="button"
                    title={u.classes.map((c) => classes[c].length).join(' + ')}
                    onClick={() => selectClasses(u.classes)}
                    className={`rounded border px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${tone} ${
                      active ? 'ring-2 ring-primary' : ''
                    }`}
                  >
                    {u.size}
                  </button>
                );
              })}
            </div>
            <DemoNote className="mt-1.5">
              Green: a normal subgroup. Struck through: the size does not divide {G.order}. Plain: the size
              divides {G.order}, but the set is not closed under multiplication.
            </DemoNote>
          </div>
        )}

        <DemoCallout>
          <p>{verdict}</p>
          {quotientText && <p className="mt-2">{quotientText}</p>}
        </DemoCallout>

        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setCollapsed(true)} disabled={!isNormal || collapsed}>
            Collapse the cosets
          </ActionButton>
          <ActionButton onClick={() => setCollapsed(false)} disabled={!collapsed}>
            Expand again
          </ActionButton>
        </div>
        <DemoNote>
          Nodes are the {G.order} elements; an edge joins g to g·s for each generator s. Colors show conjugacy
          classes. Drag to rotate; hover a node to see its permutation
          {preset.pointLabels ? ' of the points 0–6 and ∞ of the projective line over F₇' : ''}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
