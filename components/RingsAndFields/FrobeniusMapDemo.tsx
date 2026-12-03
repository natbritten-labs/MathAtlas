'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface FieldPreset {
  label: string;
  p: number;
  n: number;
  elements: string[];
  frobMap: number[]; // index of Frobenius image for each element
}

// GF(4) = F2[x]/(x^2+x+1): elements {0, 1, a, a+1} where a^2=a+1
// Frobenius: x -> x^2. 0->0, 1->1, a->a^2=a+1, a+1->(a+1)^2=a^2+1=(a+1)+1=a
const GF4: FieldPreset = {
  label: 'GF(4)', p: 2, n: 2,
  elements: ['0', '1', '\u03B1', '\u03B1+1'],
  frobMap: [0, 1, 3, 2],
};

// GF(8) = F2[x]/(x^3+x+1): elements as 3-bit: 0,1,a,a+1,a^2,a^2+1,a^2+a,a^2+a+1
// Frobenius: x->x^2. Compute each:
// 0->0, 1->1, a->a^2, a+1->a^2+1, a^2->a^4=a^2+a(since a^3=a+1, a^4=a*a^3=a^2+a), a^2+1->a^4+1=a^2+a+1
// a^2+a->a^4+a^2=(a^2+a)+a^2=a, a^2+a+1->a^4+a^2+1=a+1
const GF8: FieldPreset = {
  label: 'GF(8)', p: 2, n: 3,
  elements: ['0', '1', '\u03B1', '\u03B1+1', '\u03B1\u00B2', '\u03B1\u00B2+1', '\u03B1\u00B2+\u03B1', '\u03B1\u00B2+\u03B1+1'],
  frobMap: [0, 1, 4, 5, 6, 7, 2, 3],
};

// GF(9) = F3[x]/(x^2+1): elements {0,1,2,a,a+1,a+2,2a,2a+1,2a+2}
// Frobenius: x->x^3. a->a^3=a*a^2=a*(-1)=-a=2a, etc.
// 0->0, 1->1, 2->2, a->2a, a+1->2a+1, a+2->2a+2, 2a->a, 2a+1->a+1, 2a+2->a+2
const GF9: FieldPreset = {
  label: 'GF(9)', p: 3, n: 2,
  elements: ['0', '1', '2', '\u03B1', '\u03B1+1', '\u03B1+2', '2\u03B1', '2\u03B1+1', '2\u03B1+2'],
  frobMap: [0, 1, 2, 6, 7, 8, 3, 4, 5],
};

const PRESETS = [GF4, GF8, GF9];

function getOrbits(frobMap: number[]): number[][] {
  const visited = new Set<number>();
  const orbits: number[][] = [];
  for (let i = 0; i < frobMap.length; i++) {
    if (visited.has(i)) continue;
    const orbit: number[] = [];
    let j = i;
    while (!visited.has(j)) {
      visited.add(j);
      orbit.push(j);
      j = frobMap[j];
    }
    orbits.push(orbit);
  }
  return orbits;
}

const ORBIT_COLORS = ['#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4', '#ef4444'];

export function FrobeniusMapDemo() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [hoveredOrbit, setHoveredOrbit] = useState<number | null>(null);
  const field = PRESETS[presetIdx];

  const orbits = useMemo(() => getOrbits(field.frobMap), [field.frobMap]);

  const orbitOf = useMemo(() => {
    const map: number[] = new Array(field.elements.length).fill(0);
    orbits.forEach((orbit, oi) => orbit.forEach((idx) => { map[idx] = oi; }));
    return map;
  }, [orbits, field.elements.length]);

  const fixedPoints = useMemo(
    () => field.frobMap.map((img, i) => img === i).filter(Boolean).length,
    [field.frobMap]
  );

  const cx = 240;
  const cy = 200;
  const R = 150;
  const svgW = 480;
  const svgH = 400;

  const nodePositions = useCallback(() => {
    const n = field.elements.length;
    return field.elements.map((_, i) => {
      const angle = (2 * Math.PI * i) / n - Math.PI / 2;
      return { x: cx + R * Math.cos(angle), y: cy + R * Math.sin(angle) };
    });
  }, [field.elements]);

  const positions = nodePositions();

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-col md:flex-row">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full md:w-2/3" style={{ maxHeight: 420 }}>
          <rect width={svgW} height={svgH} className="fill-gray-50 dark:fill-gray-900" />
          {/* Draw arrows */}
          <defs>
            <marker id="frob-arrow" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
              <path d="M0,0 L8,3 L0,6" className="fill-gray-400 dark:fill-gray-500" />
            </marker>
          </defs>
          {field.frobMap.map((target, i) => {
            if (target === i) return null;
            const src = positions[i];
            const dst = positions[target];
            const dx = dst.x - src.x;
            const dy = dst.y - src.y;
            const len = Math.sqrt(dx * dx + dy * dy);
            const nx = dx / len;
            const ny = dy / len;
            const srcX = src.x + nx * 18;
            const srcY = src.y + ny * 18;
            const dstX = dst.x - nx * 18;
            const dstY = dst.y - ny * 18;
            // Curve offset
            const midX = (srcX + dstX) / 2 - ny * 20;
            const midY = (srcY + dstY) / 2 + nx * 20;
            const color = ORBIT_COLORS[orbitOf[i] % ORBIT_COLORS.length];
            const isHovered = hoveredOrbit === orbitOf[i];
            return (
              <path
                key={`arrow-${i}`}
                d={`M${srcX},${srcY} Q${midX},${midY} ${dstX},${dstY}`}
                fill="none"
                stroke={color}
                strokeWidth={isHovered ? 2.5 : 1.5}
                opacity={hoveredOrbit !== null && !isHovered ? 0.2 : 0.8}
                markerEnd="url(#frob-arrow)"
              />
            );
          })}
          {/* Draw nodes */}
          {positions.map((pos, i) => {
            const color = ORBIT_COLORS[orbitOf[i] % ORBIT_COLORS.length];
            const isFixed = field.frobMap[i] === i;
            const isHovered = hoveredOrbit === orbitOf[i];
            return (
              <g key={`node-${i}`}
                onMouseEnter={() => setHoveredOrbit(orbitOf[i])}
                onMouseLeave={() => setHoveredOrbit(null)}
                style={{ cursor: 'pointer' }}
              >
                <circle cx={pos.x} cy={pos.y} r={16} fill={color}
                  opacity={hoveredOrbit !== null && !isHovered ? 0.3 : 1}
                  stroke={isFixed ? '#fff' : 'none'} strokeWidth={isFixed ? 3 : 0}
                />
                <text x={pos.x} y={pos.y} textAnchor="middle" dominantBaseline="central"
                  fill="white" fontSize={11} fontFamily="ui-monospace, monospace" fontWeight="bold"
                >
                  {field.elements[i]}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="p-4 md:w-1/3 border-t md:border-t-0 md:border-l border-border text-sm space-y-3">
          <h4 className="font-semibold text-module">Frobenius: α → α<sup>{field.p}</sup></h4>
          <div className="space-y-2">
            {orbits.map((orbit, oi) => (
              <div key={oi}
                className="flex items-start gap-2 cursor-pointer rounded px-1 py-0.5 transition-colors hover:bg-muted/50"
                onMouseEnter={() => setHoveredOrbit(oi)}
                onMouseLeave={() => setHoveredOrbit(null)}
              >
                <span className="inline-block w-3 h-3 rounded-full mt-0.5 flex-shrink-0"
                  style={{ backgroundColor: ORBIT_COLORS[oi % ORBIT_COLORS.length] }} />
                <span className="font-mono text-xs text-foreground/80">
                  {orbit.length === 1
                    ? `${field.elements[orbit[0]]} (fixed)`
                    : orbit.map((idx) => field.elements[idx]).join(' \u2192 ') + ` \u2192 ${field.elements[orbit[0]]}`
                  }
                </span>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-border text-xs text-muted-foreground space-y-1">
            <p>Fixed points: <span className="font-semibold text-module">{fixedPoints}</span> = |GF({field.p})| (the prime subfield)</p>
            <p>Frobenius order: <span className="font-semibold text-module">{field.n}</span></p>
            <p className="font-mono text-[10px] mt-2 text-gray-500">Gal(GF({field.p}<sup>{field.n}</sup>)/GF({field.p})) = ⟨Frob⟩, order {field.n}</p>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-border bg-muted/50">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((pr, i) => (
            <ToggleButton
              pressed={i === presetIdx}
              onPressedChange={() => { setPresetIdx(i); setHoveredOrbit(null); }}
              size="default"
              key={pr.label}
            >
              {pr.label}
            </ToggleButton>
          ))}
        </div>
      </div>
    </div>
  );
}
