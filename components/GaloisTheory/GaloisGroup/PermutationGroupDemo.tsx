'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface PermExample {
  id: string;
  title: string;
  n: number; // acts on n roots
  rootLabels: string[];
  automorphisms: {
    name: string;
    perm: number[];
    description: string;
  }[];
  groupName: string;
  isProperSubgroup: boolean;
}

const EXAMPLES: PermExample[] = [
  {
    id: 'v4-in-s4',
    title: 'V₄ inside S₄',
    n: 4,
    rootLabels: ['√2', '-√2', '√3', '-√3'],
    automorphisms: [
      { name: 'e', perm: [0, 1, 2, 3], description: 'Identity' },
      { name: 'σ', perm: [1, 0, 2, 3], description: '(1 2): flip √2' },
      { name: 'τ', perm: [0, 1, 3, 2], description: '(3 4): flip √3' },
      { name: 'σ·τ', perm: [1, 0, 3, 2], description: '(1 2)(3 4): flip both' },
    ],
    groupName: 'V₄',
    isProperSubgroup: true,
  },
  {
    id: 's3-full',
    title: 'S₃ = full permutation group',
    n: 3,
    rootLabels: ['α', 'ω·α', 'ω²α'],
    automorphisms: [
      { name: 'e', perm: [0, 1, 2], description: 'Identity' },
      { name: 'r', perm: [1, 2, 0], description: '(1 2 3)' },
      { name: 'r²', perm: [2, 0, 1], description: '(1 3 2)' },
      { name: 's', perm: [0, 2, 1], description: '(2 3)' },
      { name: 'rs', perm: [2, 1, 0], description: '(1 3)' },
      { name: 'r²s', perm: [1, 0, 2], description: '(1 2)' },
    ],
    groupName: 'S₃',
    isProperSubgroup: false,
  },
];

function permToCycleNotation(perm: number[]): string {
  const visited = new Set<number>();
  const cycles: string[] = [];

  for (let i = 0; i < perm.length; i++) {
    if (visited.has(i) || perm[i] === i) continue;
    const cycle: number[] = [];
    let j = i;
    while (!visited.has(j)) {
      visited.add(j);
      cycle.push(j + 1); // 1-indexed
      j = perm[j];
    }
    if (cycle.length > 1) cycles.push(`(${cycle.join(' ')})`);
  }

  return cycles.length === 0 ? 'e' : cycles.join('');
}

function permToOneLine(perm: number[]): string {
  return `[${perm.map((p) => p + 1).join(', ')}]`;
}

export function PermutationGroupDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [exampleIdx, setExampleIdx] = useState(0);
  const [activeAuto, setActiveAuto] = useState(0);
  const example = EXAMPLES[exampleIdx];
  const auto = example.automorphisms[activeAuto];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function draw() {
      if (!ctx || !canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;

      ctx.clearRect(0, 0, w, h);

      // Background
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      ctx.fillStyle = isDark ? '#1f2937' : '#f9fafb';
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const radius = Math.min(w, h) * 0.32;

      // Draw root positions on a circle
      const n = example.n;
      const colors = ['#8b5cf6', '#ec4899', '#06b6d4', '#f59e0b', '#10b981', '#ef4444'];

      // Draw permutation arrows
      const perm = auto.perm;
      for (let i = 0; i < n; i++) {
        if (perm[i] === i) continue;
        const angle1 = (2 * Math.PI * i) / n - Math.PI / 2;
        const angle2 = (2 * Math.PI * perm[i]) / n - Math.PI / 2;
        const x1 = cx + radius * Math.cos(angle1);
        const y1 = cy + radius * Math.sin(angle1);
        const x2 = cx + radius * Math.cos(angle2);
        const y2 = cy + radius * Math.sin(angle2);

        // Curved arrow
        const midX = cx + radius * 0.4 * Math.cos((angle1 + angle2) / 2);
        const midY = cy + radius * 0.4 * Math.sin((angle1 + angle2) / 2);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(midX, midY, x2, y2);
        ctx.strokeStyle = colors[i % colors.length] + '80';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Arrowhead
        const arrowAngle = Math.atan2(y2 - midY, x2 - midX);
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 - 8 * Math.cos(arrowAngle - 0.3),
          y2 - 8 * Math.sin(arrowAngle - 0.3)
        );
        ctx.lineTo(
          x2 - 8 * Math.cos(arrowAngle + 0.3),
          y2 - 8 * Math.sin(arrowAngle + 0.3)
        );
        ctx.closePath();
        ctx.fillStyle = colors[i % colors.length] + '80';
        ctx.fill();
      }

      // Draw root nodes
      for (let i = 0; i < n; i++) {
        const angle = (2 * Math.PI * i) / n - Math.PI / 2;
        const x = cx + radius * Math.cos(angle);
        const y = cy + radius * Math.sin(angle);

        // Glow
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, 20);
        gradient.addColorStop(0, colors[i % colors.length] + '40');
        gradient.addColorStop(1, colors[i % colors.length] + '00');
        ctx.beginPath();
        ctx.arc(x, y, 20, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // Node
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Index
        ctx.font = 'bold 11px ui-monospace, monospace';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), x, y);

        // Label
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
        const labelX = cx + (radius + 28) * Math.cos(angle);
        const labelY = cy + (radius + 28) * Math.sin(angle);
        ctx.fillText(example.rootLabels[i], labelX, labelY);
      }
    }

    draw();
    // No animation loop needed -- static rendering per selection
  }, [exampleIdx, activeAuto, example, auto]);

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap gap-2 mb-3">
          {EXAMPLES.map((ex, i) => (
            <ToggleButton
              pressed={i === exampleIdx}
              onPressedChange={() => { setExampleIdx(i); setActiveAuto(0); }}
              key={ex.id}
            >
              {ex.title}
            </ToggleButton>
          ))}
        </div>
        {example.isProperSubgroup && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            Gal is a proper subgroup of S<sub>{example.n}</sub> — not every permutation is an automorphism
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={canvasRef}
          className="w-full"
          style={{ height: 260 }}
        />

        <div className="p-4 border-t md:border-t-0 md:border-l border-border">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Representations
          </h4>
          <div className="space-y-2 text-sm">
            <div>
              <span className="text-muted-foreground">Cycle notation: </span>
              <span className="font-mono font-semibold text-module">
                {permToCycleNotation(auto.perm)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">One-line: </span>
              <span className="font-mono text-foreground/80">
                {permToOneLine(auto.perm)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Name: </span>
              <span className="font-mono text-foreground/80">{auto.description}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-border">
        <div className="flex flex-wrap gap-2">
          {example.automorphisms.map((a, i) => (
            <ToggleButton
              pressed={i === activeAuto}
              onPressedChange={() => setActiveAuto(i)}
              key={a.name}
              className="font-mono"
            >
              {a.name}
            </ToggleButton>
          ))}
        </div>
      </div>
    </div>
  );
}
