'use client';

import { useState, useMemo } from 'react';
import { hasseDiagramLayout } from '@/lib/number-theory/visualization';
import { primeFactorization, isPrime } from '@/lib/number-theory/primes';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function FactorLatticeExplorer() {
  const [n, setN] = useState(12);
  const [highlighted, setHighlighted] = useState<number | null>(null);

  const factorization = useMemo(() => primeFactorization(n), [n]);

  const nodes = useMemo(() => hasseDiagramLayout(n), [n]);

  // Compute Hasse edges: d1 -> d2 where d1 | d2 and no d3 between them
  const edges = useMemo(() => {
    const divisors = nodes.map((nd) => nd.value);
    const result: Array<[number, number]> = [];

    for (const d1 of divisors) {
      for (const d2 of divisors) {
        if (d1 >= d2 || d2 % d1 !== 0) continue;
        // Check that no divisor d3 exists with d1 | d3 | d2
        const hasBetween = divisors.some(
          (d3) => d3 > d1 && d3 < d2 && d3 % d1 === 0 && d2 % d3 === 0
        );
        if (!hasBetween) result.push([d1, d2]);
      }
    }
    return result;
  }, [nodes]);

  // Build a lookup from value -> node for positioning
  const nodeMap = useMemo(() => {
    const map = new Map<number, (typeof nodes)[0]>();
    for (const nd of nodes) map.set(nd.value, nd);
    return map;
  }, [nodes]);

  // SVG layout parameters
  const maxLevel = Math.max(...nodes.map((nd) => nd.level), 0);
  const svgWidth = 600;
  const svgHeight = Math.max(300, (maxLevel + 1) * 80 + 60);
  const padX = 60;
  const padY = 40;

  function toSvg(node: (typeof nodes)[0]) {
    // Compute width range for this level to center nodes
    const levelNodes = nodes.filter((nd) => nd.level === node.level);
    const count = levelNodes.length;
    const usableWidth = svgWidth - 2 * padX;
    const spacing = count > 1 ? usableWidth / (count - 1) : 0;
    const idx = levelNodes.findIndex((nd) => nd.value === node.value);
    const cx = count === 1 ? svgWidth / 2 : padX + idx * spacing;
    // Invert y so level 0 (the number 1) is at the bottom
    const cy = padY + (maxLevel - node.level) * ((svgHeight - 2 * padY) / Math.max(maxLevel, 1));
    return { cx, cy };
  }

  const factorStr = factorization.factors
    .map((f) => (f.exponent === 1 ? `${f.prime}` : `${f.prime}^${f.exponent}`))
    .join(' \u00d7 ');

  const isHighlightedMultiple = (value: number) =>
    highlighted !== null && value !== highlighted && value % highlighted === 0;

  return (
    <div className="rounded-xl bg-white p-6 shadow dark:bg-gray-800">
      <h3 className="mb-2 text-lg font-semibold text-foreground">
        Divisor Lattice Explorer
      </h3>

      <div className="mb-3 flex items-center gap-4">
        <label className="text-sm text-muted-foreground">
          n = {n}
        </label>
        <RangeInput
          min={2}
          max={120}
          value={n}
          onChange={(e) => {
            setN(Number(e.target.value));
            setHighlighted(null);
          }}
          className="w-48"
        />
      </div>

      <p className="mb-4 text-sm text-muted-foreground">
        {n} = <MathText>{factorStr}</MathText>
      </p>

      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="w-full max-w-[600px]"
      >
        {/* Edges */}
        {edges.map(([d1, d2]) => {
          const a = nodeMap.get(d1)!;
          const b = nodeMap.get(d2)!;
          const pa = toSvg(a);
          const pb = toSvg(b);
          return (
            <line
              key={`${d1}-${d2}`}
              x1={pa.cx}
              y1={pa.cy}
              x2={pb.cx}
              y2={pb.cy}
              stroke="#9ca3af"
              strokeWidth={1.5}
            />
          );
        })}

        {/* Nodes */}
        {nodes.map((nd) => {
          const { cx, cy } = toSvg(nd);
          const prime = isPrime(nd.value);
          const isActive = highlighted === nd.value;
          const isMultiple = isHighlightedMultiple(nd.value);

          let fill = prime ? '#6366f1' : '#e5e7eb'; // indigo for primes, gray otherwise
          let textFill = prime ? '#fff' : '#1f2937';
          if (isActive) {
            fill = '#f59e0b'; // amber
            textFill = '#fff';
          } else if (isMultiple) {
            fill = '#fcd34d'; // lighter amber
            textFill = '#1f2937';
          }

          return (
            <g
              key={nd.value}
              onClick={() =>
                setHighlighted(highlighted === nd.value ? null : nd.value)
              }
              className="cursor-pointer"
            >
              <circle
                cx={cx}
                cy={cy}
                r={18}
                fill={fill}
                stroke={isActive ? '#d97706' : prime ? '#4f46e5' : '#9ca3af'}
                strokeWidth={isActive ? 2.5 : 1.5}
              />
              <text
                x={cx}
                y={cy}
                textAnchor="middle"
                dominantBaseline="central"
                fill={textFill}
                fontSize={nd.value >= 100 ? 10 : 12}
                fontWeight={600}
              >
                {nd.value}
              </text>
            </g>
          );
        })}
      </svg>

      {highlighted !== null && (
        <p className="mt-3 text-sm text-module">
          Showing multiples of {highlighted} in the lattice of {n}
        </p>
      )}
    </div>
  );
}
