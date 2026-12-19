'use client';

import React, { useState, useRef, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

interface StringNode {
  id: string;
  x: number;
  y: number;
  label: string;
  type: 'nat-trans' | 'identity';
}

interface StringWire {
  id: string;
  fromNode: string | null;
  toNode: string | null;
  fromPort: 'bottom';
  toPort: 'top';
  label: string;
  x: number;
}

interface Preset {
  name: string;
  description: string;
  nodes: StringNode[];
  wires: StringWire[];
}

const PRESETS: Preset[] = [
  {
    name: 'Composition',
    description: 'Two natural transformations composed vertically: beta after alpha.',
    nodes: [
      { id: 'n1', x: 200, y: 80, label: '\u03B1', type: 'nat-trans' },
      { id: 'n2', x: 200, y: 200, label: '\u03B2', type: 'nat-trans' },
    ],
    wires: [
      { id: 'w1', fromNode: null, toNode: 'n1', fromPort: 'bottom', toPort: 'top', label: 'F', x: 200 },
      { id: 'w2', fromNode: 'n1', toNode: 'n2', fromPort: 'bottom', toPort: 'top', label: 'G', x: 200 },
      { id: 'w3', fromNode: 'n2', toNode: null, fromPort: 'bottom', toPort: 'top', label: 'H', x: 200 },
    ],
  },
  {
    name: 'Identity',
    description: 'A single vertical string with no nodes: the identity natural transformation on F.',
    nodes: [],
    wires: [
      { id: 'w1', fromNode: null, toNode: null, fromPort: 'bottom', toPort: 'top', label: 'F', x: 200 },
    ],
  },
  {
    name: 'Horizontal',
    description: 'Two natural transformations side by side: horizontal composition (whiskering).',
    nodes: [
      { id: 'n1', x: 130, y: 140, label: '\u03B1', type: 'nat-trans' },
      { id: 'n2', x: 280, y: 140, label: '\u03B2', type: 'nat-trans' },
    ],
    wires: [
      { id: 'w1', fromNode: null, toNode: 'n1', fromPort: 'bottom', toPort: 'top', label: 'F', x: 130 },
      { id: 'w2', fromNode: 'n1', toNode: null, fromPort: 'bottom', toPort: 'top', label: 'G', x: 130 },
      { id: 'w3', fromNode: null, toNode: 'n2', fromPort: 'bottom', toPort: 'top', label: 'H', x: 280 },
      { id: 'w4', fromNode: 'n2', toNode: null, fromPort: 'bottom', toPort: 'top', label: 'K', x: 280 },
    ],
  },
  {
    name: 'Naturality',
    description: 'The naturality condition: sliding a node past a crossing gives the same result.',
    nodes: [
      { id: 'n1', x: 150, y: 100, label: '\u03B1', type: 'nat-trans' },
      { id: 'n2', x: 260, y: 180, label: '\u03B2', type: 'nat-trans' },
    ],
    wires: [
      { id: 'w1', fromNode: null, toNode: 'n1', fromPort: 'bottom', toPort: 'top', label: 'F', x: 150 },
      { id: 'w2', fromNode: 'n1', toNode: null, fromPort: 'bottom', toPort: 'top', label: 'G', x: 150 },
      { id: 'w3', fromNode: null, toNode: 'n2', fromPort: 'bottom', toPort: 'top', label: 'H', x: 260 },
      { id: 'w4', fromNode: 'n2', toNode: null, fromPort: 'bottom', toPort: 'top', label: 'K', x: 260 },
    ],
  },
];

/**
 * Demo 2: String Diagram Builder
 * Interactive canvas where vertical strings represent functors
 * and nodes represent natural transformations.
 */
export function StringDiagramBuilder() {
  const [nodes, setNodes] = useState<StringNode[]>(PRESETS[0].nodes);
  const [wires, setWires] = useState<StringWire[]>(PRESETS[0].wires);
  const [selectedPreset, setSelectedPreset] = useState(0);
  const [dragging, setDragging] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const getMousePos = useCallback((e: React.MouseEvent) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 400,
      y: ((e.clientY - rect.top) / rect.height) * 300,
    };
  }, []);

  const loadPreset = (index: number) => {
    setSelectedPreset(index);
    setNodes(PRESETS[index].nodes.map(n => ({ ...n })));
    setWires(PRESETS[index].wires.map(w => ({ ...w })));
    setDragging(null);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const pos = getMousePos(e);
    const hit = nodes.find(n => Math.hypot(n.x - pos.x, n.y - pos.y) < 20);
    if (hit) {
      setDragging(hit.id);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    const pos = getMousePos(e);
    setNodes(prev => prev.map(n =>
      n.id === dragging ? { ...n, x: pos.x, y: pos.y } : n
    ));
  };

  useTouchAsMouse(svgRef, { held: () => dragging !== null });

  const handleMouseUp = () => setDragging(null);

  const getNodePos = (nodeId: string | null, fallbackX: number, port: 'top' | 'bottom') => {
    if (!nodeId) {
      return { x: fallbackX, y: port === 'top' ? 20 : 280 };
    }
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return { x: fallbackX, y: port === 'top' ? 20 : 280 };
    return { x: node.x, y: port === 'top' ? node.y - 12 : node.y + 12 };
  };

  return (
    <>
      {/* Preset Selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        {PRESETS.map((p, i) => (
          <ToggleButton
            pressed={selectedPreset === i}
            onPressedChange={() => loadPreset(i)}
            size="default"
            key={i}
          >
            {p.name}
          </ToggleButton>
        ))}
        <ActionButton
          onClick={() => loadPreset(selectedPreset)}
          size="default"
          className="ml-auto gap-1.5"
        >
          <RotateCcw className="w-4 h-4" /> Reset
        </ActionButton>
      </div>

      {/* Description */}
      <div className="mb-4 p-3 bg-muted/50 rounded-lg border border-border">
        <p className="text-sm text-muted-foreground">
          {PRESETS[selectedPreset].description}
        </p>
      </div>

      {/* SVG Canvas */}
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg
          ref={svgRef}
          viewBox="0 0 400 300"
          className="w-full h-auto cursor-crosshair"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Background grid */}
          {Array.from({ length: 20 }).map((_, i) => (
            <line key={`gv${i}`} x1={i * 20} y1={0} x2={i * 20} y2={300}
              className="stroke-indigo-200 dark:stroke-indigo-800" strokeWidth="0.3" opacity={0.5} />
          ))}
          {Array.from({ length: 15 }).map((_, i) => (
            <line key={`gh${i}`} x1={0} y1={i * 20} x2={400} y2={i * 20}
              className="stroke-indigo-200 dark:stroke-indigo-800" strokeWidth="0.3" opacity={0.5} />
          ))}

          {/* Wires (strings) */}
          {wires.map(w => {
            const from = getNodePos(w.fromNode, w.x, 'bottom');
            const to = getNodePos(w.toNode, w.x, 'top');
            const midY = (from.y + to.y) / 2;
            return (
              <g key={w.id}>
                <path
                  d={`M ${from.x},${from.y} C ${from.x},${midY} ${to.x},${midY} ${to.x},${to.y}`}
                  fill="none"
                  className="stroke-violet-500"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {/* Functor label on wire */}
                <text
                  x={(from.x + to.x) / 2 + 12}
                  y={(from.y + to.y) / 2}
                  textAnchor="start"
                  className="fill-violet-600 dark:fill-violet-400 text-[10px] font-bold italic"
                >
                  {w.label}
                </text>
              </g>
            );
          })}

          {/* Nodes (natural transformations) */}
          {nodes.map(n => (
            <g key={n.id} style={{ cursor: 'grab' }}>
              {n.type === 'nat-trans' ? (
                <>
                  <circle cx={n.x} cy={n.y} r={16}
                    className="fill-indigo-500 stroke-indigo-700" strokeWidth="2" />
                  <text x={n.x} y={n.y + 5} textAnchor="middle"
                    className="fill-white text-sm font-bold" style={{ pointerEvents: 'none' }}>
                    {n.label}
                  </text>
                </>
              ) : (
                <circle cx={n.x} cy={n.y} r={4} className="fill-gray-400" />
              )}
            </g>
          ))}

          {/* Direction indicator */}
          <text x={385} y={155} textAnchor="middle"
            className="fill-gray-400 dark:fill-gray-500 text-[9px]" transform="rotate(90, 385, 155)">
            time &#8594;
          </text>
        </svg>
      </div>

      {/* Legend */}
      <div className="mb-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <div className="w-8 h-1 bg-violet-500 rounded" />
          <span>String = Functor</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-indigo-500 rounded-full" />
          <span>Node = Natural Transformation</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-400">Drag nodes to rearrange</span>
        </div>
      </div>

    </>
  );
}
