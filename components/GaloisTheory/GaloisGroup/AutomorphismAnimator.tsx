'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Root {
  x: number;
  y: number;
  label: string;
  color: string;
}

interface Automorphism {
  name: string;
  latex: string;
  description: string;
  permutation: number[]; // permutation[i] = j means root i maps to root j
}

interface Example {
  id: string;
  title: string;
  roots: Root[];
  automorphisms: Automorphism[];
  groupName: string;
}

const EXAMPLES: Example[] = [
  {
    id: 'sqrt2-sqrt3',
    title: 'Q(√2, √3) / Q',
    groupName: 'Klein 4-group (V₄)',
    roots: [
      { x: 0.65, y: 0.25, label: '√2', color: '#8b5cf6' },
      { x: 0.35, y: 0.25, label: '-√2', color: '#a78bfa' },
      { x: 0.65, y: 0.75, label: '√3', color: '#ec4899' },
      { x: 0.35, y: 0.75, label: '-√3', color: '#f472b6' },
    ],
    automorphisms: [
      { name: 'e', latex: 'e', description: 'Identity', permutation: [0, 1, 2, 3] },
      { name: 'σ', latex: '\\sigma', description: '√2 → -√2, fixes √3', permutation: [1, 0, 2, 3] },
      { name: 'τ', latex: '\\tau', description: '√3 → -√3, fixes √2', permutation: [0, 1, 3, 2] },
      { name: 'σ·τ', latex: '\\sigma\\tau', description: 'Both signs flip', permutation: [1, 0, 3, 2] },
    ],
  },
  {
    id: 'x3-2',
    title: 'Splitting field of x³ - 2 over Q',
    groupName: 'S₃ (symmetric group on 3)',
    roots: [
      { x: 0.5, y: 0.2, label: '∛2', color: '#8b5cf6' },
      { x: 0.25, y: 0.75, label: 'ω·∛2', color: '#ec4899' },
      { x: 0.75, y: 0.75, label: 'ω²∛2', color: '#06b6d4' },
    ],
    automorphisms: [
      { name: 'e', latex: 'e', description: 'Identity', permutation: [0, 1, 2] },
      { name: 'r', latex: 'r', description: 'Cyclic rotation of roots', permutation: [1, 2, 0] },
      { name: 'r²', latex: 'r²', description: 'Rotate twice', permutation: [2, 0, 1] },
      { name: 's', latex: 's', description: 'Swap ω·∛2 and ω²∛2', permutation: [0, 2, 1] },
      { name: 'rs', latex: 'rs', description: 'Rotate then swap', permutation: [2, 1, 0] },
      { name: 'r²s', latex: 'r²s', description: 'Rotate twice then swap', permutation: [1, 0, 2] },
    ],
  },
];

export function AutomorphismAnimator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [exampleIdx, setExampleIdx] = useState(0);
  const [animProgress, setAnimProgress] = useState(1); // 0..1, 1 = done
  const [activeAuto, setActiveAuto] = useState<number | null>(null);
  const prevPositions = useRef<{ x: number; y: number }[]>([]);
  const targetPositions = useRef<{ x: number; y: number }[]>([]);
  const currentPositions = useRef<{ x: number; y: number }[]>([]);

  const example = EXAMPLES[exampleIdx];

  // Initialize positions
  useEffect(() => {
    currentPositions.current = example.roots.map((r) => ({ x: r.x, y: r.y }));
    prevPositions.current = [...currentPositions.current];
    targetPositions.current = [...currentPositions.current];
    setAnimProgress(1);
    setActiveAuto(null);
  }, [exampleIdx, example.roots]);

  const applyAutomorphism = useCallback(
    (autoIdx: number) => {
      const auto = example.automorphisms[autoIdx];
      prevPositions.current = currentPositions.current.map((p) => ({ ...p }));
      targetPositions.current = auto.permutation.map(
        (target) => ({ ...example.roots[target] })
      );
      setAnimProgress(0);
      setActiveAuto(autoIdx);
    },
    [example]
  );

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let progress = animProgress;
    const startTime = performance.now();
    const duration = 600;

    function draw(now: number) {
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
      ctx.fillStyle = getComputedStyle(canvas).getPropertyValue('color').includes('255')
        ? '#1f2937' : '#f9fafb';
      ctx.fillRect(0, 0, w, h);

      // Interpolate positions
      if (progress < 1) {
        const elapsed = now - startTime;
        progress = Math.min(1, elapsed / duration);
        const ease = 1 - Math.pow(1 - progress, 3); // ease-out cubic
        currentPositions.current = prevPositions.current.map((prev, i) => ({
          x: prev.x + (targetPositions.current[i].x - prev.x) * ease,
          y: prev.y + (targetPositions.current[i].y - prev.y) * ease,
        }));
        if (progress >= 1) {
          setAnimProgress(1);
        }
      }

      // Draw trace lines during animation
      if (progress < 1) {
        ctx.globalAlpha = 0.3;
        ctx.setLineDash([4, 4]);
        for (let i = 0; i < prevPositions.current.length; i++) {
          const prev = prevPositions.current[i];
          const cur = currentPositions.current[i];
          ctx.beginPath();
          ctx.moveTo(prev.x * w, prev.y * h);
          ctx.lineTo(cur.x * w, cur.y * h);
          ctx.strokeStyle = example.roots[i].color;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      // Draw roots
      const positions = currentPositions.current;
      for (let i = 0; i < positions.length; i++) {
        const pos = positions[i];
        const root = example.roots[i];
        const px = pos.x * w;
        const py = pos.y * h;

        // Glow
        const gradient = ctx.createRadialGradient(px, py, 0, px, py, 24);
        gradient.addColorStop(0, root.color + '40');
        gradient.addColorStop(1, root.color + '00');
        ctx.beginPath();
        ctx.arc(px, py, 24, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // Circle
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fillStyle = root.color;
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Label
        ctx.font = '12px ui-monospace, monospace';
        ctx.fillStyle = '#6b7280';
        ctx.textAlign = 'center';
        ctx.fillText(root.label, px, py + 28);
      }

      animRef.current = requestAnimationFrame(draw);
    }

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [animProgress, example]);

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap gap-2 mb-3">
          {EXAMPLES.map((ex, i) => (
            <ToggleButton
              pressed={i === exampleIdx}
              onPressedChange={() => setExampleIdx(i)}
              key={ex.id}
            >
              {ex.title}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Galois group: <strong>{example.groupName}</strong> — click an automorphism to animate
        </p>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full"
        style={{ height: 300 }}
      />

      <div className="p-4 border-t border-border">
        <div className="flex flex-wrap gap-2">
          {example.automorphisms.map((auto, i) => (
            <button
              key={auto.name}
              onClick={() => applyAutomorphism(i)}
              className={`px-3 py-2 text-sm rounded-lg border transition-colors ${
                activeAuto === i && animProgress >= 1
                  ? 'border-purple-400 bg-primary/10 text-module'
                  : 'border-border bg-white dark:bg-gray-700 text-foreground/80 hover:border-purple-300 dark:hover:border-purple-600'
              }`}
            >
              <span className="font-mono font-semibold">{auto.name}</span>
              <span className="block text-[10px] text-muted-foreground mt-0.5">
                {auto.description}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
