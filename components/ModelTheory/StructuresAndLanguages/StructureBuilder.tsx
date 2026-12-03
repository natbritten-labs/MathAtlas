'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface RelationSymbol {
  name: string;
  arity: number;
}

interface RelationInstance {
  symbolName: string;
  tuple: string[];
}

const ELEMENT_COLORS = [
  { bg: '#059669', label: 'white' },
  { bg: '#0891b2', label: 'white' },
  { bg: '#7c3aed', label: 'white' },
  { bg: '#db2777', label: 'white' },
  { bg: '#ea580c', label: 'white' },
  { bg: '#ca8a04', label: 'white' },
];

const ELEMENT_NAMES = ['a', 'b', 'c', 'd', 'e', 'f'];

function getElementPosition(index: number, total: number, cx: number, cy: number, radius: number) {
  const angle = (2 * Math.PI * index) / Math.max(total, 1) - Math.PI / 2;
  return {
    x: cx + radius * Math.cos(angle),
    y: cy + radius * Math.sin(angle),
  };
}

export function StructureBuilder() {
  const [elements, setElements] = useState<string[]>(['a', 'b', 'c']);
  const [relationSymbols, setRelationSymbols] = useState<RelationSymbol[]>([
    { name: 'R', arity: 2 },
  ]);
  const [relations, setRelations] = useState<RelationInstance[]>([
    { symbolName: 'R', tuple: ['a', 'b'] },
    { symbolName: 'R', tuple: ['b', 'c'] },
  ]);
  const [newRelName, setNewRelName] = useState('');
  const [newRelArity, setNewRelArity] = useState(2);
  const [selectedRel, setSelectedRel] = useState('R');
  const [tupleInput, setTupleInput] = useState('');

  const handleReset = () => {
    setElements(['a', 'b', 'c']);
    setRelationSymbols([{ name: 'R', arity: 2 }]);
    setRelations([
      { symbolName: 'R', tuple: ['a', 'b'] },
      { symbolName: 'R', tuple: ['b', 'c'] },
    ]);
    setSelectedRel('R');
    setTupleInput('');
    setNewRelName('');
    setNewRelArity(2);
  };

  const addElement = () => {
    if (elements.length >= 6) return;
    const next = ELEMENT_NAMES.find((n) => !elements.includes(n));
    if (next) setElements([...elements, next]);
  };

  const removeElement = (el: string) => {
    setElements(elements.filter((e) => e !== el));
    setRelations(relations.filter((r) => !r.tuple.includes(el)));
  };

  const addRelationSymbol = () => {
    if (!newRelName || relationSymbols.find((r) => r.name === newRelName)) return;
    setRelationSymbols([...relationSymbols, { name: newRelName, arity: newRelArity }]);
    setNewRelName('');
  };

  const addTuple = () => {
    const parts = tupleInput.split(',').map((s) => s.trim());
    const sym = relationSymbols.find((r) => r.name === selectedRel);
    if (!sym || parts.length !== sym.arity) return;
    if (!parts.every((p) => elements.includes(p))) return;
    const exists = relations.some(
      (r) => r.symbolName === selectedRel && r.tuple.join(',') === parts.join(',')
    );
    if (exists) return;
    setRelations([...relations, { symbolName: selectedRel, tuple: parts }]);
    setTupleInput('');
  };

  const removeTuple = (idx: number) => {
    setRelations(relations.filter((_, i) => i !== idx));
  };

  const binaryRelations = relations.filter((r) => r.tuple.length === 2);

  const svgW = 360;
  const svgH = 280;
  const cx = svgW / 2;
  const cy = svgH / 2;
  const radius = 100;

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Structure Builder
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-4">
        Build a first-order structure by defining a domain of elements, declaring
        relation symbols with arities, and specifying which tuples belong to each relation.
      </p>

      {/* Domain */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-muted-foreground mb-1">
          Domain |M|
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {elements.map((el, i) => (
            <span
              key={el}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-sm font-semibold text-white"
              style={{ backgroundColor: ELEMENT_COLORS[i % ELEMENT_COLORS.length].bg }}
            >
              {el}
              <button
                onClick={() => removeElement(el)}
                className="ml-0.5 hover:opacity-70 text-xs"
              >
                x
              </button>
            </span>
          ))}
          {elements.length < 6 && (
            <button
              onClick={addElement}
              className="px-3 py-1 text-sm rounded-full border-2 border-dashed border-emerald-400 text-module hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
            >
              + Add Element
            </button>
          )}
        </div>
      </div>

      {/* Relation Symbols */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-muted-foreground mb-1">
          Relation Symbols
        </label>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          {relationSymbols.map((rs) => (
            <span
              key={rs.name}
              className={`px-2.5 py-1 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                selectedRel === rs.name
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-foreground/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/30'
              }`}
              onClick={() => setSelectedRel(rs.name)}
            >
              {rs.name} (arity {rs.arity})
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Name"
            value={newRelName}
            onChange={(e) => setNewRelName(e.target.value)}
            className="w-20 px-2 py-1 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-emerald-400 outline-none"
          />
          <select
            value={newRelArity}
            onChange={(e) => setNewRelArity(Number(e.target.value))}
            className="w-20 px-2 py-1 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-emerald-400 outline-none"
          >
            <option value={1}>Arity 1</option>
            <option value={2}>Arity 2</option>
            <option value={3}>Arity 3</option>
          </select>
          <ActionButton primary size="default" onClick={addRelationSymbol}>
            Add
          </ActionButton>
        </div>
      </div>

      {/* Add Tuples */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-muted-foreground mb-1">
          Add tuple to {selectedRel} (comma-separated, e.g. a,b)
        </label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder={`e.g. a,b`}
            value={tupleInput}
            onChange={(e) => setTupleInput(e.target.value)}
            className="w-32 px-2 py-1 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-emerald-400 outline-none"
          />
          <ActionButton primary size="default" onClick={addTuple}>
            Add Tuple
          </ActionButton>
        </div>
      </div>

      {/* Current Relations */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-muted-foreground mb-1">
          Interpretations
        </label>
        <div className="flex flex-wrap gap-1.5">
          {relations.map((r, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono bg-primary/10 text-module border border-primary/30"
            >
              {r.symbolName}({r.tuple.join(', ')})
              <button onClick={() => removeTuple(i)} className="hover:opacity-70">
                x
              </button>
            </span>
          ))}
          {relations.length === 0 && (
            <span className="text-xs text-gray-400 italic">No tuples defined yet</span>
          )}
        </div>
      </div>

      {/* SVG Visualization */}
      <div className="flex justify-center">
        <svg
          width={svgW}
          height={svgH}
          className="bg-muted/50 rounded-lg"
        >
          {/* Draw edges for binary relations */}
          {binaryRelations.map((rel, i) => {
            const fromIdx = elements.indexOf(rel.tuple[0]);
            const toIdx = elements.indexOf(rel.tuple[1]);
            if (fromIdx === -1 || toIdx === -1) return null;
            const from = getElementPosition(fromIdx, elements.length, cx, cy, radius);
            const to = getElementPosition(toIdx, elements.length, cx, cy, radius);
            // Self-loop
            if (fromIdx === toIdx) {
              const pos = from;
              return (
                <g key={`edge-${i}`}>
                  <ellipse
                    cx={pos.x}
                    cy={pos.y - 28}
                    rx={14}
                    ry={18}
                    fill="none"
                    stroke="#059669"
                    strokeWidth={2}
                    opacity={0.7}
                  />
                </g>
              );
            }
            // Directed edge with arrowhead
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const ux = dx / dist;
            const uy = dy / dist;
            const startX = from.x + ux * 22;
            const startY = from.y + uy * 22;
            const endX = to.x - ux * 22;
            const endY = to.y - uy * 22;
            // Offset for bidirectional edges
            const reverse = binaryRelations.some(
              (r2) => r2.tuple[0] === rel.tuple[1] && r2.tuple[1] === rel.tuple[0]
            );
            const offset = reverse ? 5 : 0;
            const nx = -uy * offset;
            const ny = ux * offset;

            return (
              <g key={`edge-${i}`}>
                <defs>
                  <marker
                    id={`arrow-${i}`}
                    markerWidth="8"
                    markerHeight="6"
                    refX="8"
                    refY="3"
                    orient="auto"
                  >
                    <polygon points="0 0, 8 3, 0 6" fill="#059669" />
                  </marker>
                </defs>
                <line
                  x1={startX + nx}
                  y1={startY + ny}
                  x2={endX + nx}
                  y2={endY + ny}
                  stroke="#059669"
                  strokeWidth={2}
                  opacity={0.7}
                  markerEnd={`url(#arrow-${i})`}
                />
                <text
                  x={(startX + endX) / 2 + nx * 2}
                  y={(startY + endY) / 2 + ny * 2 - 6}
                  textAnchor="middle"
                  className="text-[10px] fill-emerald-600 dark:fill-emerald-400 font-medium"
                >
                  {rel.symbolName}
                </text>
              </g>
            );
          })}

          {/* Draw unary relations as rings */}
          {relations
            .filter((r) => r.tuple.length === 1)
            .map((rel, i) => {
              const idx = elements.indexOf(rel.tuple[0]);
              if (idx === -1) return null;
              const pos = getElementPosition(idx, elements.length, cx, cy, radius);
              return (
                <circle
                  key={`unary-${i}`}
                  cx={pos.x}
                  cy={pos.y}
                  r={26}
                  fill="none"
                  stroke="#059669"
                  strokeWidth={2}
                  strokeDasharray="4 2"
                  opacity={0.7}
                />
              );
            })}

          {/* Draw elements */}
          {elements.map((el, i) => {
            const pos = getElementPosition(i, elements.length, cx, cy, radius);
            return (
              <g key={el}>
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={20}
                  fill={ELEMENT_COLORS[i % ELEMENT_COLORS.length].bg}
                  opacity={0.9}
                />
                <text
                  x={pos.x}
                  y={pos.y + 1}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-sm font-bold fill-white"
                >
                  {el}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Formal notation */}
      <div className="mt-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
        <div className="text-xs font-medium text-muted-foreground mb-1">
          Formal Notation
        </div>
        <p className="font-mono text-sm text-foreground/80">
          <span className="text-module font-semibold">M</span> = (
          {'{'}
          {elements.join(', ')}
          {'}'};{' '}
          {relationSymbols
            .map((rs) => {
              const tuples = relations
                .filter((r) => r.symbolName === rs.name)
                .map((r) => `(${r.tuple.join(',')})`)
                .join(', ');
              return `${rs.name}ᴹ = {${tuples}}`;
            })
            .join('; ')}
          )
        </p>
      </div>
    </div>
  );
}
