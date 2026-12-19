'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  select,
  zoom,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3';
import type { AtlasEdge, AtlasNode } from '@/lib/atlas-graph';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { useHoldTouch } from '@/hooks/useTouchDrag';

/** The 500-shade hex of each accent colour, for node fills and edge strokes. */
const COLOR_HEX: Record<AccentColor, string> = {
  blue:    '#3b82f6',
  cyan:    '#06b6d4',
  teal:    '#14b8a6',
  emerald: '#10b981',
  amber:   '#f59e0b',
  orange:  '#f97316',
  rose:    '#f43f5e',
  purple:  '#a855f7',
  violet:  '#8b5cf6',
  fuchsia: '#d946ef',
  indigo:  '#6366f1',
};

interface SimNode extends SimulationNodeDatum, AtlasNode {}
type SimLink = SimulationLinkDatum<SimNode>;

const NODE_R = 13;
const NODE_R_HOVER = 18;

interface AtlasGraphProps {
  nodes: AtlasNode[];
  edges: readonly AtlasEdge[];
}

export function AtlasGraph({ nodes: atlasNodes, edges: atlasEdges }: AtlasGraphProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const viewportRef = useRef<SVGGElement>(null);
  const rotationGroupRef = useRef<SVGGElement>(null);
  const linksGroupRef = useRef<SVGGElement>(null);
  const nodesGroupRef = useRef<SVGGElement>(null);
  const simulationRef = useRef<Simulation<SimNode, SimLink> | null>(null);
  const draggedNodeRef = useRef<SimNode | null>(null);
  const dragStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const didDragRef = useRef(false);

  const [size, setSize] = useState({ width: 960, height: 640 });
  const [hovered, setHovered] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);
  const rotationDragRef = useRef<{ startAngle: number; startRotation: number } | null>(null);

  // Build mutable simulation data once. The simulation mutates nodes in place.
  const { nodes, links, neighbors } = useMemo(() => {
    const ns: SimNode[] = atlasNodes.map((n) => ({ ...n }));
    const byId = new Map(ns.map((n) => [n.id, n]));
    // Disabled modules have no node, so drop their edges.
    const shown = atlasEdges.filter((e) => byId.has(e.source) && byId.has(e.target));
    const ls: SimLink[] = shown.map((e) => ({ source: e.source, target: e.target }));
    const adj = new Map<string, Set<string>>();
    for (const n of ns) adj.set(n.id, new Set());
    for (const e of shown) {
      adj.get(e.source)?.add(e.target);
      adj.get(e.target)?.add(e.source);
    }
    return { nodes: ns, links: ls, neighbors: adj };
  }, [atlasNodes, atlasEdges]);

  // Resize observer
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      const w = Math.max(320, r.width);
      const h = Math.max(420, r.height);
      setSize({ width: w, height: h });
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Pan + zoom: drag the background to pan, scroll/pinch to zoom. The zoom
  // transform applies to the viewport <g> so node/link positions in world
  // coordinates stay untouched.
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = select(svgRef.current);
    const zoomBehavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.25, 4])
      // Skip zoom interaction when the user pressed on a node — lets click
      // navigation through to the node's onClick.
      .filter((event: Event) => {
        const target = event.target as Element | null;
        if (!target) return false;
        if (target.closest && target.closest('.atlas-node')) return false;
        // Shift+drag is reserved for rotation — let it pass through.
        if ((event as MouseEvent).shiftKey) return false;
        return !(event as MouseEvent).button;
      })
      .on('zoom', (event: { transform: { toString(): string } }) => {
        const g = viewportRef.current;
        if (g) g.setAttribute('transform', event.transform.toString());
      });

    svg.call(zoomBehavior);
    return () => {
      svg.on('.zoom', null);
    };
  }, []);

  // Force simulation. The tick handler updates DOM imperatively by index —
  // independent of React's data binding, so it survives re-renders.
  useEffect(() => {
    const sim = forceSimulation<SimNode>(nodes)
      .force(
        'link',
        forceLink<SimNode, SimLink>(links)
          .id((d) => d.id)
          .distance(75)
          .strength(0.5)
      )
      .force('charge', forceManyBody<SimNode>().strength(-360))
      .force('center', forceCenter(size.width / 2, size.height / 2))
      .force('collide', forceCollide<SimNode>(NODE_R + 10))
      .alpha(1)
      .alphaDecay(0.025);

    simulationRef.current = sim;

    const draw = () => {
      const linksGroup = linksGroupRef.current;
      if (linksGroup) {
        const lineEls = linksGroup.children;
        for (let i = 0; i < links.length; i++) {
          const el = lineEls[i] as SVGLineElement | undefined;
          if (!el) continue;
          const link = links[i];
          const s = link.source as SimNode;
          const t = link.target as SimNode;
          el.setAttribute('x1', String(s.x ?? 0));
          el.setAttribute('y1', String(s.y ?? 0));
          el.setAttribute('x2', String(t.x ?? 0));
          el.setAttribute('y2', String(t.y ?? 0));
        }
      }
      const nodesGroup = nodesGroupRef.current;
      if (nodesGroup) {
        const groupEls = nodesGroup.children;
        for (let i = 0; i < nodes.length; i++) {
          const el = groupEls[i] as SVGGElement | undefined;
          if (!el) continue;
          const n = nodes[i];
          el.setAttribute('transform', `translate(${n.x ?? 0},${n.y ?? 0})`);
        }
      }
    };

    sim.on('tick', draw);
    // Run one synchronous tick so initial positions populate before paint.
    draw();

    return () => {
      sim.stop();
    };
  }, [nodes, links, size.width, size.height]);

  const isNeighbor = (id: string) =>
    hovered === null || id === hovered || (neighbors.get(hovered)?.has(id) ?? false);

  // Rotation: shift+drag spins the graph around its layout center.
  // We track angle in screen space relative to the SVG's bounding rect.
  const angleFromEvent = (e: React.PointerEvent | PointerEvent) => {
    const svg = svgRef.current;
    if (!svg) return 0;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
  };

  useHoldTouch(svgRef, () => draggedNodeRef.current !== null);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!e.shiftKey) return;
    const target = e.target as Element | null;
    if (target?.closest('.atlas-node')) return;
    e.preventDefault();
    svgRef.current?.setPointerCapture(e.pointerId);
    rotationDragRef.current = {
      startAngle: angleFromEvent(e),
      startRotation: rotation,
    };
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = rotationDragRef.current;
    if (!drag) return;
    const delta = angleFromEvent(e) - drag.startAngle;
    setRotation(drag.startRotation + delta);
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (rotationDragRef.current) {
      svgRef.current?.releasePointerCapture(e.pointerId);
      rotationDragRef.current = null;
    }
  };

  // Convert screen-space pointer coordinates into the rotation group's local
  // coordinates, so dragging works correctly regardless of zoom or rotation.
  const screenToLayout = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    const rotGroup = rotationGroupRef.current;
    if (!svg || !rotGroup) return null;
    const ctm = rotGroup.getScreenCTM();
    if (!ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const local = pt.matrixTransform(ctm.inverse());
    return { x: local.x, y: local.y };
  };

  const onNodePointerDown = (e: React.PointerEvent<SVGGElement>, node: SimNode) => {
    // Shift+drag is rotation — let the SVG handle that; don't start a node drag.
    if (e.shiftKey) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    // Pin at current position; reheat the simulation so neighbours respond.
    node.fx = node.x ?? 0;
    node.fy = node.y ?? 0;
    draggedNodeRef.current = node;
    dragStartPosRef.current = { x: e.clientX, y: e.clientY };
    didDragRef.current = false;
    simulationRef.current?.alphaTarget(0.3).restart();
  };

  const onNodePointerMove = (e: React.PointerEvent<SVGGElement>) => {
    const node = draggedNodeRef.current;
    if (!node) return;
    // Promote to a real drag once movement exceeds the click threshold.
    const start = dragStartPosRef.current;
    if (start && !didDragRef.current) {
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (dx * dx + dy * dy > 16) didDragRef.current = true;
    }
    const local = screenToLayout(e.clientX, e.clientY);
    if (!local) return;
    node.fx = local.x;
    node.fy = local.y;
  };

  const onNodePointerUp = (e: React.PointerEvent<SVGGElement>, node: SimNode) => {
    if (!draggedNodeRef.current) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    simulationRef.current?.alphaTarget(0);
    const wasDrag = didDragRef.current;
    draggedNodeRef.current = null;
    dragStartPosRef.current = null;
    didDragRef.current = false;
    // Treat a clean press+release without movement as a click — navigate.
    if (!wasDrag) {
      router.push(node.href);
    }
    // Otherwise leave node.fx / node.fy so it stays pinned where dropped.
  };

  const hoveredNode = hovered ? nodes.find((n) => n.id === hovered) : null;
  const hoveredLessons = hoveredNode?.lessons ?? 0;
  const hoveredNeighbors = hovered
    ? Array.from(neighbors.get(hovered) ?? [])
        .map((id) => nodes.find((n) => n.id === id))
        .filter((n): n is SimNode => Boolean(n))
    : [];

  return (
    <div
      ref={containerRef}
      className="relative w-full h-screen bg-gray-950 overflow-hidden"
    >
      <svg
        ref={svgRef}
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        className="block cursor-grab active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* Viewport group — pan + zoom transforms apply here. */}
        <g ref={viewportRef}>
          {/* Rotation group — shift+drag rotates around the layout center. */}
          <g
            ref={rotationGroupRef}
            transform={`rotate(${rotation} ${size.width / 2} ${size.height / 2})`}
          >
        {/* Edges — positions set imperatively by the simulation tick. */}
        <g ref={linksGroupRef}>
          {links.map((link, i) => {
            const s = typeof link.source === 'string' ? link.source : (link.source as SimNode).id;
            const t = typeof link.target === 'string' ? link.target : (link.target as SimNode).id;
            const sourceNode = nodes.find((n) => n.id === s);
            const stroke = sourceNode ? COLOR_HEX[sourceNode.color] : '#475569';
            const isHover = hovered !== null && (s === hovered || t === hovered);
            const isFaded = hovered !== null && !isHover;
            return (
              <line
                key={`${s}-${t}-${i}`}
                className="atlas-link"
                stroke={stroke}
                strokeOpacity={isFaded ? 0.06 : isHover ? 0.85 : 0.28}
                strokeWidth={isHover ? 2.2 : 1}
              />
            );
          })}
        </g>

        {/* Nodes — transform set imperatively by the simulation tick. */}
        <g ref={nodesGroupRef}>
          {nodes.map((node) => {
            const isHover = node.id === hovered;
            const isFaded = !isNeighbor(node.id);
            return (
              <g
                key={node.id}
                className="atlas-node cursor-grab active:cursor-grabbing"
                opacity={isFaded ? 0.25 : 1}
                style={{ transition: 'opacity 200ms' }}
                onMouseEnter={() => setHovered(node.id)}
                onMouseLeave={() => setHovered(null)}
                onPointerDown={(e) => onNodePointerDown(e, node)}
                onPointerMove={onNodePointerMove}
                onPointerUp={(e) => onNodePointerUp(e, node)}
                onPointerCancel={(e) => onNodePointerUp(e, node)}
              >
                <circle
                  r={NODE_R + 6}
                  fill={COLOR_HEX[node.color]}
                  opacity={isHover ? 0.18 : 0}
                  style={{ transition: 'opacity 200ms' }}
                />
                <circle
                  className="node-fill"
                  r={isHover ? NODE_R_HOVER : NODE_R}
                  fill={COLOR_HEX[node.color]}
                  stroke="#0b1220"
                  strokeWidth={2}
                  style={{ transition: 'r 200ms' }}
                />
                <text
                  y={NODE_R + 14}
                  textAnchor="middle"
                  fontSize={11}
                  fill="#e2e8f0"
                  fontFamily="ui-sans-serif, system-ui, sans-serif"
                  fontWeight={500}
                  style={{ pointerEvents: 'none', userSelect: 'none' }}
                >
                  {node.title}
                </text>
              </g>
            );
          })}
        </g>
          </g>
        </g>
      </svg>

      {/* Tooltip card */}
      <div className="absolute top-3 left-3 right-3 sm:right-auto sm:max-w-sm pointer-events-none">
        {hoveredNode ? (
          <div className="bg-gray-900/95 border border-gray-700 rounded-lg p-3 shadow-lg backdrop-blur-sm">
            <div className="flex items-baseline gap-2 mb-1">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full"
                style={{ background: COLOR_HEX[hoveredNode.color] }}
              />
              <h3 className="text-sm font-semibold text-white">{hoveredNode.title}</h3>
              <span className="text-[10px] uppercase tracking-wide text-gray-500 font-mono ml-auto">
                {hoveredLessons} lessons
              </span>
            </div>
            {hoveredNeighbors.length > 0 && (
              <div className="text-[11px] text-gray-400 leading-relaxed">
                <span className="text-gray-500">connects to:</span>{' '}
                {hoveredNeighbors.map((n, i) => (
                  <React.Fragment key={n.id}>
                    {i > 0 && <span className="text-gray-600">, </span>}
                    <span style={{ color: COLOR_HEX[n.color] }}>{n.title}</span>
                  </React.Fragment>
                ))}
              </div>
            )}
            <div className="text-[10px] text-gray-500 mt-2">click to enter the module</div>
          </div>
        ) : (
          <div className="bg-gray-900/80 border border-gray-800 rounded-lg p-3 backdrop-blur-sm text-[11px] text-gray-400">
            <strong className="text-gray-200">{nodes.length} modules</strong>
            <span className="text-gray-600 mx-2">·</span>
            <strong className="text-gray-200">{links.length} connections</strong>
            <div className="text-gray-500 mt-1">hover a node to highlight its neighborhood, click to navigate.</div>
          </div>
        )}
      </div>

      {/* Controls hint */}
      <div className="absolute bottom-3 right-3 pointer-events-none">
        <div className="bg-gray-900/80 border border-gray-800 rounded-lg px-3 py-2 backdrop-blur-sm font-mono text-[10px] text-gray-500 leading-relaxed">
          <div><span className="text-gray-300">drag background</span> · pan</div>
          <div><span className="text-gray-300">scroll</span> · zoom</div>
          <div><span className="text-gray-300">shift + drag</span> · rotate</div>
          <div><span className="text-gray-300">drag a node</span> · move it</div>
          <div><span className="text-gray-300">click a node</span> · open module</div>
        </div>
      </div>
    </div>
  );
}
