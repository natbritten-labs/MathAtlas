'use client';

import React, { useState, useMemo } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

function gcd(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { [a, b] = [b, a % b]; }
  return a;
}

function lcm(a: number, b: number): number {
  return (a * b) / gcd(a, b);
}

const LINE_MAX = 60;
const SVG_W = 640;
const LINE_H = 30;
const PAD_X = 30;
const PAD_Y = 20;

function NumberLine({ generator, color, label, y }: { generator: number; color: string; label: string; y: number }) {
  const elements = useMemo(() => {
    const els: number[] = [];
    for (let v = 0; v <= LINE_MAX; v++) {
      if (generator > 0 && v % generator === 0) els.push(v);
    }
    return els;
  }, [generator]);

  const toX = (val: number) => PAD_X + (val / LINE_MAX) * (SVG_W - PAD_X * 2);

  return (
    <g>
      <line x1={toX(0)} y1={y} x2={toX(LINE_MAX)} y2={y} stroke="#334155" strokeWidth={1.5} />
      {[0, 10, 20, 30, 40, 50, 60].map((v) => (
        <g key={v}>
          <line x1={toX(v)} y1={y - 4} x2={toX(v)} y2={y + 4} stroke="#475569" strokeWidth={1} />
          <text x={toX(v)} y={y + 16} textAnchor="middle" fill="#64748b" fontSize={9} fontFamily="monospace">
            {v}
          </text>
        </g>
      ))}
      {elements.map((v) => (
        <circle key={v} cx={toX(v)} cy={y} r={4} fill={color} />
      ))}
      <text x={toX(0) - 5} y={y + 4} textAnchor="end" fill={color} fontSize={11} fontFamily="monospace">
        {label}
      </text>
    </g>
  );
}

export function IdealOperationsDemo() {
  const [a, setA] = useState(6);
  const [b, setB] = useState(10);

  const sumGen = useMemo(() => gcd(a, b), [a, b]);
  const productGen = useMemo(() => a * b, [a, b]);
  const intersectionGen = useMemo(() => lcm(a, b), [a, b]);

  const SVG_H = PAD_Y + 4 * (LINE_H + 30) + 20;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="p-4 overflow-x-auto flex justify-center">
        <svg width={SVG_W} height={SVG_H} style={{ maxWidth: '100%' }} className="block">
          <rect width={SVG_W} height={SVG_H} fill="#0a0a1a" rx={4} />

          {/* Title */}
          <text x={SVG_W / 2} y={18} textAnchor="middle" fill="#94a3b8" fontSize={12} fontFamily="monospace">
            Ideal Operations on ({a}) and ({b}) in Z
          </text>

          {/* Sum = gcd */}
          <text x={SVG_W / 2} y={PAD_Y + 35} textAnchor="middle" fill="#10b981" fontSize={11} fontFamily="monospace">
            ({a}) + ({b}) = (gcd({a},{b})) = ({sumGen})
          </text>
          <NumberLine generator={sumGen} color="#10b981" label={`(${sumGen})`} y={PAD_Y + 55} />

          {/* Product = a*b */}
          <text x={SVG_W / 2} y={PAD_Y + 105} textAnchor="middle" fill="#8b5cf6" fontSize={11} fontFamily="monospace">
            ({a})({b}) = ({a}·{b}) = ({productGen})
          </text>
          <NumberLine
            generator={productGen <= LINE_MAX ? productGen : productGen}
            color="#8b5cf6" label={`(${productGen})`} y={PAD_Y + 125}
          />

          {/* Intersection = lcm */}
          <text x={SVG_W / 2} y={PAD_Y + 175} textAnchor="middle" fill="#f59e0b" fontSize={11} fontFamily="monospace">
            ({a}) ∩ ({b}) = (lcm({a},{b})) = ({intersectionGen})
          </text>
          <NumberLine
            generator={intersectionGen <= LINE_MAX ? intersectionGen : intersectionGen}
            color="#f59e0b" label={`(${intersectionGen})`} y={PAD_Y + 195}
          />

          {/* Containment info */}
          <text x={SVG_W / 2} y={PAD_Y + 240} textAnchor="middle" fill="#64748b" fontSize={10} fontFamily="monospace">
            ({productGen}) ⊆ ({intersectionGen}) ⊆ ({a}),({b}) ⊆ ({sumGen})
          </text>
        </svg>
      </div>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <span className="font-medium">a =</span>
            <RangeInput
              min={2}
              max={20}
              value={a}
              onChange={(e) => setA(Number(e.target.value))}
              className="w-28"
            />
            <span className="font-mono w-5">{a}</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <span className="font-medium">b =</span>
            <RangeInput
              min={2}
              max={20}
              value={b}
              onChange={(e) => setB(Number(e.target.value))}
              className="w-28"
            />
            <span className="font-mono w-5">{b}</span>
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
          <div className="bg-primary/10 rounded p-2 text-module">
            Sum: ({a})+({b}) = ({sumGen})
          </div>
          <div className="bg-purple-50 dark:bg-purple-950/30 rounded p-2 text-purple-700 dark:text-purple-300">
            Product: ({a})({b}) = ({productGen})
          </div>
          <div className="bg-amber-50 dark:bg-amber-950/30 rounded p-2 text-amber-700 dark:text-amber-300">
            Intersection: ({a}){'\u2229'}({b}) = ({intersectionGen})
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          In Z, principal ideals satisfy: (a)+(b) = (gcd(a,b)), (a)(b) = (ab), and (a){'\u2229'}(b) = (lcm(a,b)).
        </p>
      </div>
    </div>
  );
}
