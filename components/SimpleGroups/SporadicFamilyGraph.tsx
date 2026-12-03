'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import {
  GENERATION_COLORS,
  GENERATION_LABELS,
  INVOLVEMENTS,
  PARIAH_INVOLVEMENTS,
  SPORADIC_GROUPS,
  buildInvolvementGraph,
  formatBigInt,
  formatFactorization,
  groupOrder,
  involvementChain,
  log10BigInt,
  type Generation,
  type SporadicGroup,
} from '@/lib/simple-groups/sporadic';
import { mulberry32 } from '@/lib/simple-groups/permutation-groups';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { useThreeStage } from './useThreeStage';

type Focus = 'all' | 'happy' | Generation;
type Mode = 'family' | 'size';

const IDS = SPORADIC_GROUPS.map((g) => g.id);
const INDEX = new Map(IDS.map((id, i) => [id, i]));
const LOG_ORDER = SPORADIC_GROUPS.map((g) => log10BigInt(groupOrder(g)));
const MIN_LOG = Math.min(...LOG_ORDER);
const MAX_LOG = Math.max(...LOG_ORDER);

const HAPPY_GRAPH = buildInvolvementGraph(INVOLVEMENTS);
const FULL_GRAPH = buildInvolvementGraph([...INVOLVEMENTS, ...PARIAH_INVOLVEMENTS]);
const REASONS = new Map(
  [...INVOLVEMENTS, ...PARIAH_INVOLVEMENTS].map(([a, b, why]) => [`${a}>${b}`, why]),
);

const FOCUS_OPTIONS: { value: Focus; label: string }[] = [
  { value: 'all', label: 'All 26' },
  { value: 'happy', label: 'Inside the Monster (20)' },
  { value: 'first', label: '1st generation' },
  { value: 'second', label: '2nd generation' },
  { value: 'third', label: '3rd generation' },
  { value: 'pariah', label: 'Pariahs' },
];

const inFocus = (g: SporadicGroup, focus: Focus) =>
  focus === 'all' || (focus === 'happy' ? g.generation !== 'pariah' : g.generation === focus);

const GEN_HEIGHT: Record<Generation, number> = { third: 1.6, second: 0, first: -1.6, pariah: 0 };
const SIZE_BOTTOM = -2.4;
const SIZE_RANGE = 6.4;
const sizeHeight = (log10: number) => SIZE_BOTTOM + ((log10 - MIN_LOG) / (MAX_LOG - MIN_LOG)) * SIZE_RANGE;

function heightOf(i: number, mode: Mode): number {
  const g = SPORADIC_GROUPS[i];
  const t = (LOG_ORDER[i] - MIN_LOG) / (MAX_LOG - MIN_LOG);
  if (mode === 'size') return sizeHeight(LOG_ORDER[i]);
  if (g.id === 'M') return 3.4;
  if (g.generation === 'pariah') return -1.6 + Math.min(1, t * 2.4) * 3.2;
  return GEN_HEIGHT[g.generation];
}

const nodeRadius = (i: number) => 0.09 + 0.0085 * LOG_ORDER[i];

/**
 * Positions for one view. Heights are fixed (by generation, or by order);
 * horizontal positions relax under springs along edges and repulsion, with
 * the happy family and the pariahs pulled toward separate centers.
 */
function computeLayout(focus: Focus, mode: Mode, edges: [string, string][]): Float32Array {
  const n = IDS.length;
  const pos = new Float32Array(n * 3);
  const active = SPORADIC_GROUPS.map((g) => inFocus(g, focus));
  const bothClusters = focus === 'all';
  const center = (i: number): [number, number] =>
    bothClusters && SPORADIC_GROUPS[i].generation === 'pariah' ? [5.4, 0] : bothClusters ? [-1.6, 0] : [0, 0];
  const rand = mulberry32(42);
  for (let i = 0; i < n; i++) {
    const [cx, cz] = center(i);
    const a = rand() * Math.PI * 2;
    pos[3 * i] = cx + Math.cos(a) * 1.5;
    pos[3 * i + 1] = heightOf(i, mode);
    pos[3 * i + 2] = cz + Math.sin(a) * 1.5;
  }
  const spread = focus === 'all' || focus === 'happy' ? 1 : 1.35;
  const links = edges
    .map(([a, b]) => [INDEX.get(a)!, INDEX.get(b)!] as const)
    .filter(([a, b]) => active[a] && active[b]);
  for (let it = 0; it < 400; it++) {
    const step = 0.05 * (1 - it / 400) + 0.004;
    const fx = new Float32Array(n);
    const fz = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      if (!active[i]) continue;
      for (let j = i + 1; j < n; j++) {
        if (!active[j]) continue;
        const dx = pos[3 * i] - pos[3 * j];
        const dy = (pos[3 * i + 1] - pos[3 * j + 1]) * 1.6;
        const dz = pos[3 * i + 2] - pos[3 * j + 2];
        const d2 = dx * dx + dy * dy + dz * dz + 0.02;
        const minD = (nodeRadius(i) + nodeRadius(j)) * 1.6;
        const f = (3.2 * spread * spread) / d2 + (d2 < minD * minD ? 2 : 0);
        const h = Math.hypot(dx, dz) + 1e-6;
        fx[i] += (dx / h) * f;
        fz[i] += (dz / h) * f;
        fx[j] -= (dx / h) * f;
        fz[j] -= (dz / h) * f;
      }
      const [cx, cz] = center(i);
      fx[i] += (cx - pos[3 * i]) * 0.35;
      fz[i] += (cz - pos[3 * i + 2]) * 0.35;
    }
    for (const [a, b] of links) {
      const dx = pos[3 * b] - pos[3 * a];
      const dz = pos[3 * b + 2] - pos[3 * a + 2];
      fx[a] += dx * 0.3;
      fz[a] += dz * 0.3;
      fx[b] -= dx * 0.3;
      fz[b] -= dz * 0.3;
    }
    for (let i = 0; i < n; i++) {
      if (!active[i]) continue;
      pos[3 * i] += Math.max(-1, Math.min(1, fx[i])) * step * 4;
      pos[3 * i + 2] += Math.max(-1, Math.min(1, fz[i])) * step * 4;
    }
  }
  // Groups outside the focus step aside onto a wide, low ring.
  for (let i = 0; i < n; i++) {
    if (active[i]) continue;
    const a = (i / n) * Math.PI * 2;
    pos[3 * i] = Math.cos(a) * 8.5;
    pos[3 * i + 1] = -4.2;
    pos[3 * i + 2] = Math.sin(a) * 8.5;
  }
  return pos;
}

export function SporadicFamilyGraph({ initialSelected = null }: { initialSelected?: string | null }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stage = useThreeStage(containerRef, { cameraDistance: 13.5, labels: true });
  const [focus, setFocus] = useState<Focus>('all');
  const [mode, setMode] = useState<Mode>('family');
  const [showPariahLinks, setShowPariahLinks] = useState(false);
  const [selected, setSelected] = useState<string | null>(initialSelected);

  const graph = showPariahLinks ? FULL_GRAPH : HAPPY_GRAPH;
  const layout = useMemo(() => computeLayout(focus, mode, graph.edges), [focus, mode, graph]);
  const chain = useMemo(
    () => (selected ? (involvementChain(HAPPY_GRAPH, selected, 'M') ?? []) : []),
    [selected],
  );

  const live = useRef({ layout, focus, mode, selected, chain, graph, setSelected });
  live.current = { layout, focus, mode, selected, chain, graph, setSelected };

  useEffect(() => {
    if (!stage) return;
    const { scene, camera, renderer, onFrame } = stage;
    const n = IDS.length;
    const root = new THREE.Group();
    root.position.y = -0.5;
    scene.add(root);

    const sphere = new THREE.SphereGeometry(1, 28, 20);
    const nodes = SPORADIC_GROUPS.map((g, i) => {
      const mat = new THREE.MeshStandardMaterial({
        color: GENERATION_COLORS[g.generation],
        emissive: GENERATION_COLORS[g.generation],
        emissiveIntensity: 0.25,
        roughness: 0.4,
        transparent: true,
      });
      const mesh = new THREE.Mesh(sphere, mat);
      mesh.userData.index = i;
      mesh.position.set(live.current.layout[3 * i], live.current.layout[3 * i + 1], live.current.layout[3 * i + 2]);
      root.add(mesh);

      const el = document.createElement('div');
      el.textContent = g.symbol;
      el.style.cssText =
        'font: 600 12px ui-sans-serif, system-ui, sans-serif; color: #e5e7eb; text-shadow: 0 0 4px #000, 0 0 2px #000; pointer-events: auto; cursor: pointer; white-space: nowrap; user-select: none;';
      el.addEventListener('click', () => live.current.setSelected((s) => (s === g.id ? null : g.id)));
      const label = new CSS2DObject(el);
      // Hang the label just below the sphere (local units are radii).
      label.position.set(0, -1.1, 0);
      label.center.set(0.5, 0);
      mesh.add(label);
      return { mesh, mat, el, label };
    });

    // Edges are thin cylinders so their thickness can carry meaning.
    const cylinder = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
    cylinder.translate(0, 0.5, 0);
    cylinder.rotateX(Math.PI / 2);
    const allEdges = FULL_GRAPH.edges.concat(
      HAPPY_GRAPH.edges.filter(([a, b]) => !FULL_GRAPH.edges.some(([c, d]) => c === a && d === b)),
    );
    const edges = allEdges.map(([a, b]) => {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 });
      const mesh = new THREE.Mesh(cylinder, mat);
      root.add(mesh);
      return { a: INDEX.get(a)!, b: INDEX.get(b)!, key: `${a}>${b}`, mesh, mat, opacity: 0, width: 0.012 };
    });

    // Sparks that climb the selected group's chain to the Monster.
    const sparkGeo = new THREE.SphereGeometry(0.05, 10, 8);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfff1c1 });
    const sparks = Array.from({ length: 24 }, () => {
      const m = new THREE.Mesh(sparkGeo, sparkMat);
      m.visible = false;
      root.add(m);
      return m;
    });

    // Faint rings for the "height = size" view, labelled on the viewer's left.
    const axisMat = new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0 });
    const RING = 6.2;
    const ticks = [5, 10, 20, 30, 40, 50].map((p) => {
      const y = sizeHeight(p);
      const pts = Array.from({ length: 97 }, (_, j) => {
        const a = (j / 96) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(a) * RING, y, Math.sin(a) * RING);
      });
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, axisMat);
      root.add(line);
      const el = document.createElement('div');
      el.textContent = `10${p.toString().replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])}`;
      el.style.cssText = 'font: 12px ui-monospace, monospace; color: #94a3b8; pointer-events: none;';
      const lab = new CSS2DObject(el);
      lab.position.set(-RING, y, 0);
      root.add(lab);
      return { line, geo, el, lab, y };
    });

    const scales = new Float32Array(n).fill(1);
    const opac = new Float32Array(n).fill(1);
    const up = new THREE.Vector3();
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    let time = 0;
    let sizeMix = 0;

    const tick = (dt: number) => {
      time += dt;
      const L = live.current;
      const k = 1 - Math.exp(-dt * 4);
      const sel = L.selected ? INDEX.get(L.selected)! : -1;
      const related = new Set<number>();
      if (L.selected) {
        related.add(sel);
        L.graph.above.get(L.selected)?.forEach((id) => related.add(INDEX.get(id)!));
        L.graph.below.get(L.selected)?.forEach((id) => related.add(INDEX.get(id)!));
      }
      const chainIdx = L.chain.map((id) => INDEX.get(id)!);
      const chainEdges = new Set<string>();
      for (let i = 0; i + 1 < L.chain.length; i++) chainEdges.add(`${L.chain[i]}>${L.chain[i + 1]}`);

      sizeMix += ((L.mode === 'size' ? 1 : 0) - sizeMix) * k;
      axisMat.opacity = 0.6 * sizeMix;
      const az = Math.atan2(camera.position.x, camera.position.z);
      ticks.forEach((t) => {
        t.el.style.opacity = String(sizeMix);
        t.lab.visible = sizeMix > 0.02;
        t.lab.position.set(-Math.cos(az) * (RING + 0.3), t.y, Math.sin(az) * (RING + 0.3));
      });

      nodes.forEach(({ mesh, mat, el }, i) => {
        const focused = inFocus(SPORADIC_GROUPS[i], L.focus);
        tmpA.set(L.layout[3 * i], L.layout[3 * i + 1], L.layout[3 * i + 2]);
        mesh.position.lerp(tmpA, k);
        const targetScale = (focused ? 1 : 0.45) * (i === sel ? 1.25 : 1);
        scales[i] += (targetScale - scales[i]) * k;
        mesh.scale.setScalar(nodeRadius(i) * scales[i] * (i === sel ? 1 + 0.06 * Math.sin(time * 4) : 1));
        const dim = !focused ? 0.18 : sel >= 0 && !related.has(i) ? 0.3 : 1;
        opac[i] += (dim - opac[i]) * k;
        mat.opacity = opac[i];
        const wantTransparent = opac[i] < 0.98;
        if (mat.transparent !== wantTransparent) {
          mat.transparent = wantTransparent;
          mat.needsUpdate = true;
        }
        mat.emissiveIntensity = i === sel ? 0.8 : 0.25;
        el.style.opacity = String(focused ? Math.max(0.2, opac[i]) : 0);
        el.style.pointerEvents = focused ? 'auto' : 'none';
        el.style.fontSize = i === sel ? '14px' : '12px';
        el.style.color = i === sel ? '#ffffff' : '#e5e7eb';
      });

      edges.forEach((e) => {
        const visible = L.graph.edges.some(([a, b]) => `${a}>${b}` === e.key);
        const focused = inFocus(SPORADIC_GROUPS[e.a], L.focus) && inFocus(SPORADIC_GROUPS[e.b], L.focus);
        const onChain = chainEdges.has(e.key);
        const touches = sel >= 0 && related.has(e.a) && related.has(e.b);
        const isPariahLink = SPORADIC_GROUPS[e.b].generation === 'pariah';
        let target = !visible || !focused ? 0 : sel >= 0 ? (onChain ? 1 : touches ? 0.55 : 0.08) : 0.35;
        if (isPariahLink && target > 0 && sel < 0) target = 0.3;
        e.opacity += (target - e.opacity) * k;
        e.width += ((onChain ? 0.035 : touches ? 0.02 : 0.012) - e.width) * k;
        e.mat.opacity = e.opacity;
        e.mat.color.set(onChain ? '#fde68a' : isPariahLink ? '#a78bfa' : '#cbd5e1');
        e.mesh.visible = e.opacity > 0.01;
        // Run the tube from surface to surface, not centre to centre.
        tmpA.copy(nodes[e.a].mesh.position);
        tmpB.copy(nodes[e.b].mesh.position);
        up.subVectors(tmpB, tmpA).normalize();
        tmpA.addScaledVector(up, nodes[e.a].mesh.scale.x * 0.95);
        tmpB.addScaledVector(up, -nodes[e.b].mesh.scale.x * 0.95);
        const len = Math.max(0.001, tmpA.distanceTo(tmpB));
        e.mesh.position.copy(tmpA);
        e.mesh.lookAt(tmpB);
        e.mesh.scale.set(e.width, e.width, len);
      });

      // Sparks flow up the chain.
      const segs = chainIdx.length - 1;
      sparks.forEach((s, j) => {
        if (segs < 1) {
          s.visible = false;
          return;
        }
        const perSeg = Math.max(1, Math.floor(sparks.length / segs));
        const seg = Math.floor(j / perSeg);
        if (seg >= segs) {
          s.visible = false;
          return;
        }
        const t = (time * 0.45 + (j % perSeg) / perSeg) % 1;
        s.visible = true;
        s.position.lerpVectors(nodes[chainIdx[seg]].mesh.position, nodes[chainIdx[seg + 1]].mesh.position, t);
      });
    };
    onFrame.add(tick);

    // Clicking a sphere selects it; clicking empty space clears.
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let downAt: [number, number] | null = null;
    const pick = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      return raycaster.intersectObjects(nodes.map((x) => x.mesh))[0]?.object.userData.index as number | undefined;
    };
    const onDown = (ev: PointerEvent) => (downAt = [ev.clientX, ev.clientY]);
    const onUp = (ev: PointerEvent) => {
      if (!downAt || Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]) > 5) return;
      const hit = pick(ev);
      live.current.setSelected(hit === undefined ? null : IDS[hit]);
    };
    const onMove = (ev: PointerEvent) => {
      renderer.domElement.style.cursor = pick(ev) === undefined ? 'grab' : 'pointer';
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointermove', onMove);

    return () => {
      onFrame.delete(tick);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointermove', onMove);
      nodes.forEach(({ mesh, mat, label }) => {
        mesh.remove(label);
        mat.dispose();
      });
      edges.forEach((e) => e.mat.dispose());
      ticks.forEach((t) => t.geo.dispose());
      root.traverse((o) => {
        if (o instanceof CSS2DObject) o.element.remove();
      });
      scene.remove(root);
      sphere.dispose();
      cylinder.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      axisMat.dispose();
    };
  }, [stage]);

  const group = selected ? SPORADIC_GROUPS[INDEX.get(selected)!] : null;

  return (
    <DemoFrame>
      <div className="relative">
        <div
          ref={containerRef}
          className="relative h-[420px] w-full sm:h-[520px]"
          role="img"
          aria-label="Three-dimensional graph of the 26 sporadic simple groups. Lines join a group to a larger group it is a subquotient of. The Monster is at the top; the six pariahs sit apart."
        />
        <div className="pointer-events-none absolute left-3 top-3 hidden space-y-1 rounded-md bg-black/50 px-2.5 py-1.5 text-[11px] text-white/80 sm:block">
          {(Object.keys(GENERATION_LABELS) as Generation[]).map((gen) => (
            <div key={gen} className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: GENERATION_COLORS[gen] }} />
              {GENERATION_LABELS[gen]}
            </div>
          ))}
          <div className="pt-0.5 text-white/60">Line: lower group is a subquotient of the upper</div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground sm:hidden">
          {(Object.keys(GENERATION_LABELS) as Generation[]).map((gen) => (
            <span key={gen} className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: GENERATION_COLORS[gen] }} />
              {GENERATION_LABELS[gen]}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <div>
            <div className="mb-1.5 text-xs text-muted-foreground">Show</div>
            <OptionGroup aria-label="Which groups to show" value={focus} onValueChange={setFocus} options={FOCUS_OPTIONS} />
          </div>
          <div>
            <div className="mb-1.5 text-xs text-muted-foreground">Height</div>
            <OptionGroup
              aria-label="What height shows"
              value={mode}
              onValueChange={setMode}
              options={[
                { value: 'family', label: 'Generation' },
                { value: 'size', label: 'Size of the group' },
              ]}
            />
          </div>
          <ToggleButton pressed={showPariahLinks} onPressedChange={setShowPariahLinks}>
            Show what the pariahs contain
          </ToggleButton>
        </div>

        {group ? (
          <SelectedGroupCard group={group} chain={chain} graph={graph} onSelect={setSelected} />
        ) : (
          <DemoNote>
            Tap any group to see its exact order, who found it, and its relatives. Drag to rotate, scroll or
            pinch to zoom.
          </DemoNote>
        )}
      </DemoControls>
    </DemoFrame>
  );
}

function GroupChip({ id, onSelect }: { id: string; onSelect: (id: string) => void }) {
  const g = SPORADIC_GROUPS[INDEX.get(id)!];
  return (
    <ActionButton onClick={() => onSelect(id)} className="h-7 gap-1.5 px-2 font-mono">
      <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: GENERATION_COLORS[g.generation] }} />
      {g.symbol}
    </ActionButton>
  );
}

function SelectedGroupCard({
  group,
  chain,
  graph,
  onSelect,
}: {
  group: SporadicGroup;
  chain: string[];
  graph: ReturnType<typeof buildInvolvementGraph>;
  onSelect: (id: string) => void;
}) {
  const order = groupOrder(group);
  const digits = order.toString().length;
  const log = log10BigInt(order);
  const above = IDS.filter((id) => graph.above.get(group.id)?.has(id));
  const below = IDS.filter((id) => graph.below.get(group.id)?.has(id));
  const direct = graph.edges.filter(([a, b]) => a === group.id || b === group.id);

  return (
    <div className="space-y-3 rounded-lg border bg-muted/40 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold text-foreground">{group.fullName}</h3>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: GENERATION_COLORS[group.generation] }} />
          {GENERATION_LABELS[group.generation]}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <div className="rounded-md bg-card p-3">
          <div className="text-xs text-muted-foreground">
            Order ({digits} digits, about 10<sup>{log.toFixed(1)}</sup>)
          </div>
          <div className="break-all font-mono text-sm text-module">{formatBigInt(order)}</div>
          <div className="mt-1 font-mono text-xs text-foreground/80">= {formatFactorization(group)}</div>
        </div>
        <div className="rounded-md bg-card p-3">
          <div className="text-xs text-muted-foreground">Found</div>
          <div className="text-sm text-foreground">{group.year}</div>
          <div className="text-xs text-muted-foreground">{group.discoverers}</div>
        </div>
      </div>
      <p className="text-sm text-foreground/80">{group.description}</p>

      <div className="text-sm">
        {group.id === 'M' ? (
          <p className="text-foreground/80">
            Every one of the other 19 happy-family groups is a subquotient of the Monster.
          </p>
        ) : group.generation === 'pariah' ? (
          <p className="text-foreground/80">A pariah: not a subquotient of the Monster.</p>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Path to the Monster:</span>
            {chain.map((id, i) => (
              <React.Fragment key={id}>
                {i > 0 && <span className="text-muted-foreground">→</span>}
                <GroupChip id={id} onSelect={onSelect} />
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      {above.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Sits inside:</span>
          {above.map((id) => (
            <GroupChip key={id} id={id} onSelect={onSelect} />
          ))}
        </div>
      )}
      {below.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Contains:</span>
          {below.map((id) => (
            <GroupChip key={id} id={id} onSelect={onSelect} />
          ))}
        </div>
      )}
      {direct.length > 0 && (
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer">Why these lines? ({direct.length})</summary>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
            {direct.map(([a, b]) => (
              <li key={`${a}>${b}`}>{REASONS.get(`${a}>${b}`)}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
