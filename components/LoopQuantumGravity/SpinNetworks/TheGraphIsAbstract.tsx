'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  checkGaussConstraint,
  formatSpin,
  SpinNetwork,
  SpinNetworkLink,
} from '@/lib/loop-quantum-gravity/spin-network';
import { areaInSquareMetres, totalArea } from '@/lib/loop-quantum-gravity/spectra';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const W = 620;
const H = 360;
const NODE_R = 11;

/** The abstract graph. Only this data is physical; the coordinates below are not. */
const LINKS: SpinNetworkLink[] = [
  { id: 'ab', from: 'a', to: 'b', spin: 0.5 },
  { id: 'ac', from: 'a', to: 'c', spin: 0.5 },
  { id: 'ad', from: 'a', to: 'd', spin: 1 },
  { id: 'ae', from: 'a', to: 'e', spin: 1 },
  { id: 'bc', from: 'b', to: 'c', spin: 1 },
  { id: 'bd', from: 'b', to: 'd', spin: 0.5 },
  { id: 'cd', from: 'c', to: 'd', spin: 0.5 },
  { id: 'ce', from: 'c', to: 'e', spin: 1 },
  { id: 'de', from: 'd', to: 'e', spin: 1 },
];

/**
 * The marked surface S is the boundary of a region holding nodes a and b, so it
 * is punctured by exactly the links running from {a, b} to {c, d, e}. Which
 * links those are is combinatorial data, not a fact about the drawing.
 */
const INSIDE = new Set(['a', 'b']);
const PUNCTURES = LINKS.filter(
  (l) => INSIDE.has(l.from) !== INSIDE.has(l.to)
);

type Positions = Record<string, { x: number; y: number }>;

const LAYOUTS: { id: string; label: string; positions: Positions }[] = [
  {
    id: 'tidy',
    label: 'tidy',
    positions: {
      a: { x: 160, y: 96 },
      b: { x: 160, y: 264 },
      c: { x: 360, y: 60 },
      d: { x: 360, y: 300 },
      e: { x: 520, y: 180 },
    },
  },
  {
    id: 'stretched',
    label: 'stretched',
    positions: {
      a: { x: 44, y: 176 },
      b: { x: 96, y: 200 },
      c: { x: 300, y: 40 },
      d: { x: 330, y: 330 },
      e: { x: 580, y: 168 },
    },
  },
  {
    id: 'squashed',
    label: 'squashed',
    positions: {
      a: { x: 250, y: 172 },
      b: { x: 288, y: 196 },
      c: { x: 322, y: 160 },
      d: { x: 300, y: 226 },
      e: { x: 352, y: 200 },
    },
  },
  {
    id: 'inside-out',
    label: 'inside out',
    positions: {
      a: { x: 520, y: 300 },
      b: { x: 470, y: 70 },
      c: { x: 110, y: 300 },
      d: { x: 250, y: 46 },
      e: { x: 60, y: 130 },
    },
  },
];

/** A second, deliberately unrecognisable embedding of the very same graph. */
const WILD: Positions = {
  a: { x: 300, y: 40 },
  b: { x: 560, y: 190 },
  c: { x: 70, y: 210 },
  d: { x: 470, y: 330 },
  e: { x: 180, y: 330 },
};

function buildNetwork(positions: Positions): SpinNetwork {
  return {
    nodes: Object.entries(positions).map(([id, p]) => ({ id, x: p.x, y: p.y })),
    links: LINKS,
  };
}

/** Everything about the state that a diffeomorphism cannot touch. */
function signature(links: SpinNetworkLink[]): string {
  return links
    .map((l) => `${[l.from, l.to].sort().join('')}:${formatSpin(l.spin)}`)
    .sort()
    .join(' ');
}

function spinColour(j: number): string {
  const twoJ = Math.round(2 * j);
  if (twoJ <= 1) return '#34d399';
  if (twoJ === 2) return '#22d3ee';
  if (twoJ === 3) return '#a78bfa';
  return '#fbbf24';
}

function spinWidth(j: number): number {
  return 1.6 + 2.1 * j;
}

/** Sample an arc of a circle as an SVG path, used for the over-strand casings. */
function arcPath(cx: number, cy: number, r: number, from: number, to: number): string {
  const steps = 14;
  const points: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = from + ((to - from) * i) / steps;
    points.push(`${(cx + r * Math.cos(t)).toFixed(2)} ${(cy + r * Math.sin(t)).toFixed(2)}`);
  }
  return `M ${points.join(' L ')}`;
}

/** The two loops of the knotting panel, and where their diagram crosses. */
const LOOP_A = { cx: 200, cy: 92, r: 62, colour: '#34d399' };
const LOOP_B = { cx: 310, cy: 92, r: 62, colour: '#22d3ee' };
const CROSS_DX = (LOOP_B.cx - LOOP_A.cx) / 2;
const CROSS_DY = Math.sqrt(LOOP_A.r * LOOP_A.r - CROSS_DX * CROSS_DX);
const CROSSINGS = [
  { x: LOOP_A.cx + CROSS_DX, y: LOOP_A.cy - CROSS_DY, orientation: 1 },
  { x: LOOP_A.cx + CROSS_DX, y: LOOP_A.cy + CROSS_DY, orientation: -1 },
];

/**
 * The single most misunderstood point in the subject: a spin network is not a
 * graph sitting somewhere in space. The diffeomorphism constraint quotients out
 * every smooth deformation of the embedding, so any two drawings related by a
 * stretch, a squash or a rotation are the same physical state. The coordinates
 * of the nodes are not observables and never appear in any prediction.
 *
 * What survives the quotient is the combinatorics of the labelled graph: which
 * node is joined to which, by a link of which spin, with which intertwiner. The
 * area of a surface is one of those survivors, because it depends only on which
 * links puncture the surface and on their spins, so it is unchanged by any
 * amount of dragging.
 *
 * There is one thing a diffeomorphism cannot do, and the last panel is about it.
 * A diffeomorphism is smooth and invertible, so it carries the graph along
 * continuously and can never pass one strand through another. In three
 * dimensions knotting and linking therefore survive as well, and physical states
 * are knot classes of labelled graphs, called s-knots. The linking number shown
 * there is computed from the signs of the crossings actually drawn, not asserted.
 */
export function TheGraphIsAbstract({ className = '' }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [positions, setPositions] = useState<Positions>(LAYOUTS[0].positions);
  const [dragId, setDragId] = useState<string | null>(null);
  const [moves, setMoves] = useState(0);
  const [passedThrough, setPassedThrough] = useState(false);

  const network = useMemo(() => buildNetwork(positions), [positions]);
  const wildNetwork = useMemo(() => buildNetwork(WILD), []);
  const checks = useMemo(() => checkGaussConstraint(network), [network]);

  const punctureSpins = PUNCTURES.map((l) => l.spin);
  const areaPlanck = totalArea(punctureSpins);
  const areaMetres = areaInSquareMetres(areaPlanck);

  const baseSignature = useMemo(() => signature(LINKS), []);
  const currentSignature = signature(network.links);
  const wildSignature = signature(wildNetwork.links);
  const sameState = currentSignature === wildSignature;

  /** A quantity built out of the drawing, which is exactly why it is not physical. */
  const drawnLength = network.links.reduce((sum, l) => {
    const p = positions[l.from];
    const q = positions[l.to];
    return sum + Math.hypot(q.x - p.x, q.y - p.y);
  }, 0);

  const toSvg = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  };

  const handleMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!dragId) return;
    const { x, y } = toSvg(event.clientX, event.clientY);
    setPositions((prev) => ({
      ...prev,
      [dragId]: {
        x: Math.max(NODE_R, Math.min(W - NODE_R, x)),
        y: Math.max(NODE_R, Math.min(H - NODE_R, y)),
      },
    }));
    setMoves((m) => m + 1);
  };

  const linkingNumber =
    CROSSINGS.reduce((sum, crossing, index) => {
      // The upper crossing always has loop B on top. The control below flips the
      // lower one, which is the move a diffeomorphism is forbidden to make.
      const bOver = index === 0 ? true : !passedThrough;
      return sum + crossing.orientation * (bOver ? 1 : -1);
    }, 0) / 2;

  const renderGraph = (
    net: SpinNetwork,
    opts: { interactive: boolean; scale: number }
  ) => {
    const byId = new Map(net.nodes.map((n) => [n.id, n]));
    return (
      <>
        {net.links.map((link) => {
          const p = byId.get(link.from);
          const q = byId.get(link.to);
          if (!p || !q) return null;
          const punctured = PUNCTURES.some((l) => l.id === link.id);
          const mx = (p.x + q.x) / 2;
          const my = (p.y + q.y) / 2;
          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * 13;
          const ny = (dx / len) * 13;
          return (
            <g key={link.id}>
              <line
                x1={p.x}
                y1={p.y}
                x2={q.x}
                y2={q.y}
                stroke={spinColour(link.spin)}
                strokeWidth={spinWidth(link.spin) * opts.scale}
                strokeLinecap="round"
                opacity={0.85}
              />
              {punctured && (
                <line
                  x1={mx - nx}
                  y1={my - ny}
                  x2={mx + nx}
                  y2={my + ny}
                  stroke="#fbbf24"
                  strokeWidth={2 * opts.scale}
                  strokeDasharray="3 3"
                />
              )}
              {opts.interactive && (
                <text
                  x={mx + nx * 1.6}
                  y={my + ny * 1.6}
                  textAnchor="middle"
                  fontSize={11}
                  fontFamily="ui-monospace, monospace"
                  fill={spinColour(link.spin)}
                >
                  {formatSpin(link.spin)}
                </text>
              )}
            </g>
          );
        })}
        {net.nodes.map((node) => (
          <g key={node.id}>
            <circle
              cx={node.x}
              cy={node.y}
              r={NODE_R * opts.scale}
              fill={INSIDE.has(node.id) ? '#065f46' : '#064e3b'}
              stroke="#34d399"
              strokeWidth={2 * opts.scale}
              style={opts.interactive ? { cursor: 'grab' } : undefined}
              onPointerDown={
                opts.interactive
                  ? (e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setDragId(node.id);
                    }
                  : undefined
              }
            />
            {opts.interactive && (
              <text
                x={node.x}
                y={node.y + 4}
                textAnchor="middle"
                fontSize={11}
                fontFamily="ui-monospace, monospace"
                fill="#d1fae5"
                style={{ pointerEvents: 'none' }}
              >
                {node.id}
              </text>
            )}
          </g>
        ))}
      </>
    );
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {LAYOUTS.map((layout) => (
          <ActionButton
            onClick={() => {
              setPositions(layout.positions);
              setMoves((m) => m + 1);
            }}
            key={layout.id}
          >
            {layout.label}
          </ActionButton>
        ))}
        <span className="ml-auto text-[11px] text-gray-500">
          drag any node, or pick a deformation
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full rounded-lg touch-none"
        style={{ background: '#0a0a1a' }}
        onPointerMove={handleMove}
        onPointerUp={() => setDragId(null)}
        onPointerLeave={() => setDragId(null)}
      >
        {renderGraph(network, { interactive: true, scale: 1 })}
        <text x={16} y={H - 14} fontSize={11} fontFamily="ui-monospace, monospace" fill="#fbbf24">
          dashed ticks: the {PUNCTURES.length} links puncturing the marked surface S
        </text>
      </svg>

      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-lg border border-gray-800 bg-gray-950/60 p-3">
          <div className="text-xs text-gray-500 mb-2">
            coordinates: not observables, and changing as you drag
          </div>
          <div className="space-y-1 opacity-50">
            {network.nodes.map((node) => (
              <div key={node.id} className="font-mono text-[11px] text-gray-500">
                {node.id} at ({node.x.toFixed(0)}, {node.y.toFixed(0)})
              </div>
            ))}
            <div className="font-mono text-[11px] text-gray-500">
              total drawn length {drawnLength.toFixed(0)} canvas units
            </div>
          </div>
          <div className="mt-2 text-[11px] text-gray-600">
            {moves} coordinate update{moves === 1 ? '' : 's'} so far, none of which any prediction
            of the theory is allowed to depend on.
          </div>
        </div>

        <div className="rounded-lg border border-emerald-900 bg-emerald-950/30 p-3">
          <div className="text-xs text-emerald-300 mb-2">
            observables: unchanged through every one of them
          </div>
          <div className="space-y-1">
            <div className="font-mono text-[11px] text-gray-300">
              graph: {network.nodes.length} nodes, {network.links.length} links
            </div>
            <div className="font-mono text-[11px] text-gray-300 break-all">{currentSignature}</div>
            <div className="font-mono text-[11px] text-gray-300">
              intertwiner dimensions:{' '}
              {checks.map((c) => `${c.nodeId}:${c.dimension}`).join(' ')}
            </div>
            <div className="font-mono text-[11px] text-amber-300">
              area of S = {areaPlanck.toFixed(3)} Planck areas = {areaMetres.toExponential(2)} m
              <sup>2</sup>
            </div>
            <div className="font-mono text-[11px] text-gray-500">
              from punctures {PUNCTURES.map((l) => formatSpin(l.spin)).join(', ')}
            </div>
          </div>
          <div className="mt-2 text-[11px] text-emerald-400/80">
            identical to the state you started with:{' '}
            {currentSignature === baseSignature ? 'yes' : 'no'}
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-gray-800 bg-gray-950/60 p-3">
        <div className="text-xs text-gray-400 mb-2">
          two embeddings, one state
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[network, wildNetwork].map((net, i) => (
            <svg
              key={i}
              viewBox={`0 0 ${W} ${H}`}
              className="w-full rounded-md"
              style={{ background: '#050510' }}
            >
              {renderGraph(net, { interactive: false, scale: 1.4 })}
            </svg>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-gray-500">
          Left is your arrangement, right is one nobody would recognise as the same picture. The
          verdict is computed by comparing the labelled adjacency of the two:{' '}
          <span className={sameState ? 'text-emerald-300' : 'text-red-400'}>
            {sameState ? 'identical state' : 'different states'}
          </span>
          . Every geometric quantity the theory predicts takes the same value in both.
        </p>
      </div>

      <div className="mt-4 rounded-lg border border-gray-800 bg-gray-950/60 p-3">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="text-xs text-gray-400">the one move a diffeomorphism cannot make</span>
          <ToggleButton
            pressed={passedThrough}
            onPressedChange={() => setPassedThrough((p) => !p)}
            tone="rose"
            className="ml-auto"
          >
            {passedThrough ? 'undo the pass-through' : 'pass one link through the other'}
          </ToggleButton>
        </div>
        <svg viewBox="0 0 520 184" className="w-full rounded-md" style={{ background: '#050510' }}>
          <circle
            cx={LOOP_A.cx}
            cy={LOOP_A.cy}
            r={LOOP_A.r}
            fill="none"
            stroke={LOOP_A.colour}
            strokeWidth={4}
          />
          <circle
            cx={LOOP_B.cx}
            cy={LOOP_B.cy}
            r={LOOP_B.r}
            fill="none"
            stroke={LOOP_B.colour}
            strokeWidth={4}
          />
          {CROSSINGS.map((crossing, index) => {
            const bOver = index === 0 ? true : !passedThrough;
            const loop = bOver ? LOOP_B : LOOP_A;
            const theta = Math.atan2(crossing.y - loop.cy, crossing.x - loop.cx);
            const d = arcPath(loop.cx, loop.cy, loop.r, theta - 0.3, theta + 0.3);
            return (
              <g key={index}>
                <path d={d} fill="none" stroke="#050510" strokeWidth={13} />
                <path d={d} fill="none" stroke={loop.colour} strokeWidth={4} />
              </g>
            );
          })}
          <polygon points="196,26 208,30 196,34" fill={LOOP_A.colour} />
          <polygon points="306,26 318,30 306,34" fill={LOOP_B.colour} />
          <text x={16} y={172} fontSize={11} fontFamily="ui-monospace, monospace" fill="#64748b">
            two links of the graph, both oriented anticlockwise; crossing signs{' '}
            {CROSSINGS.map((c, i) => {
              const bOver = i === 0 ? true : !passedThrough;
              return c.orientation * (bOver ? 1 : -1) > 0 ? '+1' : '-1';
            }).join(', ')}
          </text>
        </svg>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="font-mono text-xs text-gray-300">
            linking number = {linkingNumber}
          </span>
          <span
            className={`text-[11px] ${linkingNumber === 0 ? 'text-emerald-300' : 'text-red-400'}`}
          >
            {linkingNumber === 0
              ? 'unlinked: this diagram can be pulled apart without cutting anything'
              : 'linked: no smooth deformation undoes this, so it is a genuinely different state'}
          </span>
        </div>
        <p className="mt-2 text-[11px] text-gray-500">
          The two configurations have the same nodes, the same links and the same spins. Only the
          crossing has changed. The linking number, computed here from the signs of the crossings
          actually drawn, reads {linkingNumber} in this configuration and {passedThrough ? 0 : 1} in
          the other. Linking number cannot change under a smooth deformation, so the two are
          genuinely different physical states with identical combinatorics. That is why physical
          states are knot classes of labelled graphs, called s-knots, and not merely graphs.
        </p>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Drag until the picture is unrecognisable and watch the right-hand panel refuse to move. The
        node positions are gauge, the labelled graph is the state, and the area of the marked
        surface is fixed at {areaPlanck.toFixed(2)} Planck areas by the spins of the links that
        cross it and by nothing else.
      </p>
    </div>
  );
}
