'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  checkGaussConstraint,
  formatSpin,
  isValidSpinNetwork,
  SpinNetwork,
  SpinNetworkLink,
} from '@/lib/loop-quantum-gravity/spin-network';
import { ToggleButton } from '@/components/shared/DemoControls';

const W = 640;
const H = 400;
const NODE_R = 11;

/** The spins the palette offers. Any positive half-integer is legal. */
const SPIN_PALETTE = [0.5, 1, 1.5, 2, 2.5];

/** Link colour by spin, so the labelling is readable at a glance. */
function spinColour(j: number): string {
  const twoJ = Math.round(2 * j);
  if (twoJ <= 1) return '#34d399';
  if (twoJ === 2) return '#22d3ee';
  if (twoJ === 3) return '#a78bfa';
  if (twoJ === 4) return '#fbbf24';
  return '#fb7185';
}

function spinWidth(j: number): number {
  return 1.6 + 2.1 * j;
}

type Mode = 'move' | 'node' | 'link' | 'erase';

interface Preset {
  id: string;
  label: string;
  blurb: string;
  build: () => SpinNetwork;
}

const PRESETS: Preset[] = [
  {
    id: 'theta',
    label: 'theta graph',
    blurb:
      'Two nodes joined by three links. The smallest graph with a genuinely three-valent node, and the smallest one whose labelling can fail.',
    build: () => ({
      nodes: [
        { id: 'a', x: 230, y: 200 },
        { id: 'b', x: 430, y: 200 },
      ],
      links: [
        { id: 'l1', from: 'a', to: 'b', spin: 0.5 },
        { id: 'l2', from: 'a', to: 'b', spin: 0.5 },
        { id: 'l3', from: 'a', to: 'b', spin: 1 },
      ],
    }),
  },
  {
    id: 'tetra',
    label: 'tetrahedral graph',
    blurb:
      'Four three-valent nodes, six links. Read the other way round this is a tetrahedron: four grains of space, each face shared with a neighbour.',
    build: () => ({
      nodes: [
        { id: 'a', x: 320, y: 70 },
        { id: 'b', x: 150, y: 320 },
        { id: 'c', x: 490, y: 320 },
        { id: 'd', x: 320, y: 215 },
      ],
      links: [
        { id: 'ab', from: 'a', to: 'b', spin: 1 },
        { id: 'ac', from: 'a', to: 'c', spin: 1 },
        { id: 'bc', from: 'b', to: 'c', spin: 1 },
        { id: 'ad', from: 'a', to: 'd', spin: 1 },
        { id: 'bd', from: 'b', to: 'd', spin: 1 },
        { id: 'cd', from: 'c', to: 'd', spin: 1 },
      ],
    }),
  },
  {
    id: 'lattice',
    label: 'lattice patch',
    blurb:
      'A three by three patch with a four-valent node in the middle. Its intertwiner space has dimension three, so the node carries information beyond its spins.',
    build: () => {
      const xs = [190, 320, 450];
      const ys = [90, 200, 310];
      const nodes = [];
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          nodes.push({ id: `n${i}${j}`, x: xs[i], y: ys[j] });
        }
      }
      const links: SpinNetworkLink[] = [];
      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 2; i++) {
          const from = `n${i}${j}`;
          const to = `n${i + 1}${j}`;
          const spoke = from === 'n11' || to === 'n11';
          links.push({ id: `h${i}${j}`, from, to, spin: spoke ? 1 : 0.5 });
        }
      }
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 2; j++) {
          const from = `n${i}${j}`;
          const to = `n${i}${j + 1}`;
          const spoke = from === 'n11' || to === 'n11';
          links.push({ id: `v${i}${j}`, from, to, spin: spoke ? 1 : 0.5 });
        }
      }
      return { nodes, links };
    },
  },
  {
    id: 'broken',
    label: 'illegal labelling',
    blurb:
      'The theta graph with three half-integer spins. Their sum is 3/2, so the trivial representation never appears in the product and no intertwiner exists at either node.',
    build: () => ({
      nodes: [
        { id: 'a', x: 230, y: 200 },
        { id: 'b', x: 430, y: 200 },
      ],
      links: [
        { id: 'l1', from: 'a', to: 'b', spin: 0.5 },
        { id: 'l2', from: 'a', to: 'b', spin: 0.5 },
        { id: 'l3', from: 'a', to: 'b', spin: 0.5 },
      ],
    }),
  },
];

/** Plain English for why no invariant tensor exists at a node. */
function failureReason(spins: number[]): string {
  if (spins.length === 1) {
    return 'a single link cannot be gauge invariant on its own';
  }
  const total = spins.reduce((s, j) => s + j, 0);
  if (Math.abs(total - Math.round(total)) > 1e-9) {
    return 'the spins do not sum to a whole number, so the trivial representation never appears';
  }
  const largest = Math.max(...spins);
  if (largest > total - largest + 1e-9) {
    return 'one spin is larger than all the others put together, so the triangle inequality fails';
  }
  return 'the tensor product contains no invariant vector';
}

interface LinkPath {
  link: SpinNetworkLink;
  d: string;
  labelX: number;
  labelY: number;
}

/** Geometry for every link, fanning parallel links apart and looping self-links. */
function layoutLinks(network: SpinNetwork): LinkPath[] {
  const byId = new Map(network.nodes.map((n) => [n.id, n]));
  const groups = new Map<string, SpinNetworkLink[]>();
  for (const link of network.links) {
    const key = [link.from, link.to].sort().join('~');
    const bucket = groups.get(key);
    if (bucket) bucket.push(link);
    else groups.set(key, [link]);
  }

  const out: LinkPath[] = [];
  for (const bucket of groups.values()) {
    bucket.forEach((link, index) => {
      const a = byId.get(link.from);
      const b = byId.get(link.to);
      if (!a || !b) return;

      if (link.from === link.to) {
        const spread = 46 + 22 * index;
        const lift = 92 + 30 * index;
        const d = `M ${a.x} ${a.y} C ${a.x - spread} ${a.y - lift} ${a.x + spread} ${a.y - lift} ${a.x} ${a.y}`;
        out.push({ link, d, labelX: a.x, labelY: a.y - (3 * lift) / 4 });
        return;
      }

      const offset = (index - (bucket.length - 1) / 2) * 34;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const cx = (a.x + b.x) / 2 + nx * offset * 2;
      const cy = (a.y + b.y) / 2 + ny * offset * 2;
      const d = `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;
      out.push({
        link,
        d,
        labelX: 0.25 * a.x + 0.5 * cx + 0.25 * b.x,
        labelY: 0.25 * a.y + 0.5 * cy + 0.25 * b.y,
      });
    });
  }
  return out;
}

/**
 * A spin network is a graph whose links carry SU(2) irreducible representations
 * and whose nodes carry intertwiners: invariant tensors in the tensor product of
 * the representations meeting there. Rovelli and Smolin found in 1995 that these
 * states form an orthonormal basis, which the loop states of the previous lesson
 * did not. Penrose had written the same combinatorics down in 1971 for entirely
 * different reasons.
 *
 * The requirement that an invariant tensor exists at every node is the Gauss
 * constraint, SU(2) gauge invariance made discrete. At a three-valent node it is
 * the familiar Clebsch-Gordan condition: triangle inequalities plus an integer
 * total. At higher valence the space of invariants has dimension greater than
 * one, and the node then carries information that its spins alone do not fix.
 *
 * Everything on this canvas is checked live against the library, so the reader
 * can build an illegal state and be told exactly which node fails and why. The
 * positions of the nodes are pure convenience and carry no physics whatever.
 */
export function SpinNetworkBuilder({ className = '' }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const counterRef = useRef(0);
  const draggedRef = useRef(false);

  const [presetId, setPresetId] = useState('theta');
  const [network, setNetwork] = useState<SpinNetwork>(() => PRESETS[0].build());
  const [mode, setMode] = useState<Mode>('move');
  const [pendingNode, setPendingNode] = useState<string | null>(null);
  const [selectedLink, setSelectedLink] = useState<string | null>(null);
  const [defaultSpin, setDefaultSpin] = useState(0.5);
  const [dragId, setDragId] = useState<string | null>(null);

  const checks = useMemo(() => checkGaussConstraint(network), [network]);
  const legal = useMemo(() => isValidSpinNetwork(network), [network]);
  const paths = useMemo(() => layoutLinks(network), [network]);
  const checkById = useMemo(() => new Map(checks.map((c) => [c.nodeId, c])), [checks]);
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const failing = checks.filter((c) => !c.admissible);

  const loadPreset = (p: Preset) => {
    setPresetId(p.id);
    setNetwork(p.build());
    setPendingNode(null);
    setSelectedLink(null);
    setMode('move');
  };

  const toSvg = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  };

  const handleBackground = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.target !== event.currentTarget) return;
    if (mode === 'node') {
      const { x, y } = toSvg(event.clientX, event.clientY);
      counterRef.current += 1;
      const id = `u${counterRef.current}`;
      setNetwork((prev) => ({
        nodes: [...prev.nodes, { id, x, y }],
        links: prev.links,
      }));
      setPresetId('custom');
    } else {
      setSelectedLink(null);
      setPendingNode(null);
    }
  };

  const handleNodePointerDown = (event: React.PointerEvent<SVGCircleElement>, id: string) => {
    event.stopPropagation();
    if (mode === 'move') {
      draggedRef.current = false;
      setDragId(id);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const handleNodeClick = (id: string) => {
    if (mode === 'erase') {
      setNetwork((prev) => ({
        nodes: prev.nodes.filter((n) => n.id !== id),
        links: prev.links.filter((l) => l.from !== id && l.to !== id),
      }));
      setPresetId('custom');
      return;
    }
    if (mode === 'link') {
      if (pendingNode === null) {
        setPendingNode(id);
        return;
      }
      counterRef.current += 1;
      const linkId = `e${counterRef.current}`;
      setNetwork((prev) => ({
        nodes: prev.nodes,
        links: [...prev.links, { id: linkId, from: pendingNode, to: id, spin: defaultSpin }],
      }));
      setSelectedLink(linkId);
      setPendingNode(null);
      setPresetId('custom');
    }
  };

  const handleMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!dragId) return;
    draggedRef.current = true;
    const { x, y } = toSvg(event.clientX, event.clientY);
    setNetwork((prev) => ({
      nodes: prev.nodes.map((n) =>
        n.id === dragId
          ? { ...n, x: Math.max(NODE_R, Math.min(W - NODE_R, x)), y: Math.max(NODE_R, Math.min(H - NODE_R, y)) }
          : n
      ),
      links: prev.links,
    }));
  };

  const handleLinkClick = (id: string) => {
    if (mode === 'erase') {
      setNetwork((prev) => ({
        nodes: prev.nodes,
        links: prev.links.filter((l) => l.id !== id),
      }));
      setPresetId('custom');
      setSelectedLink(null);
      return;
    }
    setSelectedLink((current) => (current === id ? null : id));
  };

  const applySpin = (j: number) => {
    if (selectedLink === null) {
      setDefaultSpin(j);
      return;
    }
    setNetwork((prev) => ({
      nodes: prev.nodes,
      links: prev.links.map((l) => (l.id === selectedLink ? { ...l, spin: j } : l)),
    }));
    setDefaultSpin(j);
    setPresetId('custom');
  };

  const modeLabel: Record<Mode, string> = {
    move: 'drag nodes',
    node: 'add node',
    link: 'add link',
    erase: 'delete',
  };

  const hint: Record<Mode, string> = {
    move: 'Drag any node. Nothing physical changes when you do. Click a link to select it, then pick a spin.',
    node: 'Click empty space to drop a node. A node with no links is trivially invariant and carries nothing.',
    link: pendingNode
      ? 'Now click the second node. Clicking the same node again makes a self-loop, which is a Wilson loop.'
      : 'Click one node, then another, to join them with a link at the current spin.',
    erase: 'Click a node to remove it with all its links, or click a link to remove just the link.',
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {PRESETS.map((p) => (
          <ToggleButton
            pressed={presetId === p.id}
            onPressedChange={() => loadPreset(p)}
            key={p.id}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        {(Object.keys(modeLabel) as Mode[]).map((m) => (
          <ToggleButton
            pressed={mode === m}
            onPressedChange={() => {
              setMode(m);
              setPendingNode(null);
            }}
            key={m}
          >
            {modeLabel[m]}
          </ToggleButton>
        ))}
        <span className="ml-auto text-[11px] text-gray-500">
          {network.nodes.length} nodes, {network.links.length} links
        </span>
      </div>

      <div
        className={`rounded-lg border px-3 py-2 mb-3 text-xs ${
          legal
            ? 'border-emerald-800 bg-emerald-950/50 text-emerald-300'
            : 'border-red-900 bg-red-950/40 text-red-300'
        }`}
      >
        {legal
          ? 'Legal state. Every node carries at least one intertwiner, so the Gauss constraint is solved and this labelled graph is a vector in the kinematical Hilbert space.'
          : `Not a state. ${failing.length} node${failing.length === 1 ? '' : 's'} carry no intertwiner, so nothing gauge invariant can live on this graph.`}
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full rounded-lg touch-none"
        style={{ background: '#0a0a1a' }}
        onPointerDown={handleBackground}
        onPointerMove={handleMove}
        onPointerUp={() => setDragId(null)}
        onPointerLeave={() => setDragId(null)}
      >
        {paths.map(({ link, d, labelX, labelY }) => {
          const chosen = selectedLink === link.id;
          return (
            <g key={link.id}>
              <path
                d={d}
                fill="none"
                stroke={spinColour(link.spin)}
                strokeWidth={spinWidth(link.spin)}
                strokeLinecap="round"
                opacity={chosen ? 1 : 0.85}
              />
              <path
                d={d}
                fill="none"
                stroke="transparent"
                strokeWidth={18}
                style={{ cursor: 'pointer' }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  handleLinkClick(link.id);
                }}
              />
              <rect
                x={labelX - 13}
                y={labelY - 9}
                width={26}
                height={18}
                rx={4}
                fill="#0a0a1a"
                stroke={chosen ? '#34d399' : 'transparent'}
                opacity={0.92}
              />
              <text
                x={labelX}
                y={labelY + 4}
                textAnchor="middle"
                fontSize={12}
                fontFamily="ui-monospace, monospace"
                fill={spinColour(link.spin)}
                style={{ pointerEvents: 'none' }}
              >
                {formatSpin(link.spin)}
              </text>
            </g>
          );
        })}

        {network.nodes.map((node) => {
          const check = checkById.get(node.id);
          const bad = check ? !check.admissible : false;
          const pending = pendingNode === node.id;
          return (
            <g key={node.id}>
              <circle
                cx={node.x}
                cy={node.y}
                r={NODE_R}
                fill={bad ? '#7f1d1d' : '#064e3b'}
                stroke={pending ? '#fbbf24' : bad ? '#f87171' : '#34d399'}
                strokeWidth={pending ? 3 : 2}
                style={{ cursor: mode === 'move' ? 'grab' : 'pointer' }}
                onPointerDown={(e) => handleNodePointerDown(e, node.id)}
                onPointerUp={() => {
                  if (mode === 'move' && draggedRef.current) return;
                  handleNodeClick(node.id);
                }}
              />
              <text
                x={node.x}
                y={node.y - NODE_R - 6}
                textAnchor="middle"
                fontSize={10}
                fontFamily="ui-monospace, monospace"
                fill={bad ? '#fca5a5' : '#94a3b8'}
                style={{ pointerEvents: 'none' }}
              >
                {check ? `dim ${check.dimension}` : ''}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[11px] text-gray-500 mr-1">
          {selectedLink ? 'spin of the selected link' : 'spin for new links'}
        </span>
        {SPIN_PALETTE.map((j) => {
          const active = selectedLink
            ? network.links.find((l) => l.id === selectedLink)?.spin === j
            : defaultSpin === j;
          return (
            <button
              key={j}
              onClick={() => applySpin(j)}
              className={`px-3 py-1 text-xs rounded-md border font-mono transition-colors ${
                active
                  ? 'bg-emerald-600 border-emerald-500 text-white'
                  : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
              }`}
              style={{ color: active ? undefined : spinColour(j) }}
            >
              j = {formatSpin(j)}
            </button>
          );
        })}
      </div>

      <p className="mt-2 text-[11px] text-gray-500">{hint[mode]}</p>

      <div className="mt-4 rounded-lg border border-gray-800 bg-gray-950/60 p-3">
        <div className="text-xs text-gray-400 mb-2">
          the Gauss constraint, node by node
        </div>
        <div className="space-y-1.5 max-h-56 overflow-y-auto">
          {checks.length === 0 && (
            <div className="text-[11px] text-gray-500">No nodes yet.</div>
          )}
          {checks.map((check) => (
            <div key={check.nodeId} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <span className="font-mono text-[11px] text-gray-500 w-12 shrink-0">
                {check.nodeId}
              </span>
              <span className="font-mono text-[11px] text-gray-500 w-20 shrink-0">
                {check.valence}-valent
              </span>
              <span className="font-mono text-xs text-gray-300">
                {check.spins.length > 0 ? check.spins.map(formatSpin).join(', ') : 'no links'}
              </span>
              <span
                className={`font-mono text-xs ${
                  check.admissible ? 'text-emerald-300' : 'text-red-400'
                }`}
              >
                dim Inv = {check.dimension}
              </span>
              {!check.admissible && (
                <span className="text-[11px] text-red-400/90">
                  {failureReason(check.spins)}
                </span>
              )}
              {check.admissible && check.dimension > 1 && (
                <span className="text-[11px] text-gray-500">
                  {check.dimension} independent intertwiners, so the spins do not fix the state
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        {preset.id === 'custom'
          ? 'Every number here is computed from the labelling, not stored with it. Notice that the node positions never enter any of it: drag a node anywhere and the whole panel is unchanged, which is the first hint that the embedding is not part of the state.'
          : preset.blurb}
      </p>
    </div>
  );
}
