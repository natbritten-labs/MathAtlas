'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { STANDARD_MODEL_PARTICLES, formatMass } from '@/lib/particle-physics/particles';
import { PARTICLE_COLORS } from '@/lib/particle-physics/constants';
import { Particle } from '@/lib/particle-physics/types';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * DecayChainAnimator -- Animated branching decay trees.
 * Select a heavy particle; watch it cascade into lighter products.
 */

function getColor(p: Particle): string {
  if (p.type === 'quark') return PARTICLE_COLORS.quark;
  if (p.type === 'lepton') return PARTICLE_COLORS.lepton;
  if (p.type === 'gauge_boson') return PARTICLE_COLORS.gaugeBoson;
  if (p.type === 'scalar_boson') return PARTICLE_COLORS.higgs;
  return '#9ca3af';
}

function findParticle(id: string): Particle | undefined {
  return STANDARD_MODEL_PARTICLES.find((p) => p.id === id);
}

// Decay chain definitions (real physics, simplified)
interface DecayNode {
  id: string;
  children?: DecayNode[];
  label?: string; // override label for intermediate states
}

const DECAY_CHAINS: Record<string, DecayNode> = {
  top: {
    id: 'top',
    children: [
      {
        id: 'w-boson',
        children: [
          { id: 'muon' },
          { id: 'muon-neutrino' },
        ],
      },
      { id: 'bottom' },
    ],
  },
  higgs: {
    id: 'higgs',
    children: [
      {
        id: 'bottom',
        label: 'b',
      },
      {
        id: 'bottom',
        label: 'b\u0304',
      },
    ],
  },
  'higgs-ww': {
    id: 'higgs',
    children: [
      {
        id: 'w-boson',
        label: 'W\u207A',
        children: [
          { id: 'electron', label: 'e\u207A' },
          { id: 'electron-neutrino' },
        ],
      },
      {
        id: 'w-boson',
        label: 'W\u207B',
        children: [
          { id: 'muon' },
          { id: 'muon-neutrino', label: '\u03BD\u0304_\u03BC' },
        ],
      },
    ],
  },
  'w-boson': {
    id: 'w-boson',
    children: [
      { id: 'electron' },
      { id: 'electron-neutrino', label: '\u03BD\u0304\u2091' },
    ],
  },
  'z-boson': {
    id: 'z-boson',
    children: [
      { id: 'muon', label: '\u03BC\u207B' },
      { id: 'muon', label: '\u03BC\u207A' },
    ],
  },
  tau: {
    id: 'tau',
    children: [
      { id: 'tau-neutrino' },
      {
        id: 'w-boson',
        label: 'W* (virtual)',
        children: [
          { id: 'electron' },
          { id: 'electron-neutrino', label: '\u03BD\u0304\u2091' },
        ],
      },
    ],
  },
  muon: {
    id: 'muon',
    children: [
      { id: 'muon-neutrino' },
      { id: 'electron' },
      { id: 'electron-neutrino', label: '\u03BD\u0304\u2091' },
    ],
  },
};

const CHAIN_OPTIONS: { value: string; label: string }[] = [
  { value: 'top', label: 't \u2192 W\u207A + b \u2192 \u03BC + \u03BD_\u03BC + b' },
  { value: 'higgs', label: 'H \u2192 b + b\u0304' },
  { value: 'higgs-ww', label: 'H \u2192 W\u207AW\u207B \u2192 4 leptons' },
  { value: 'w-boson', label: 'W \u2192 e + \u03BD\u0304\u2091' },
  { value: 'z-boson', label: 'Z\u2070 \u2192 \u03BC\u207B + \u03BC\u207A' },
  { value: 'tau', label: '\u03C4 \u2192 \u03BD_\u03C4 + e + \u03BD\u0304\u2091' },
  { value: 'muon', label: '\u03BC \u2192 e + \u03BD_\u03BC + \u03BD\u0304\u2091' },
];

// Flatten tree to positioned nodes for rendering
interface LayoutNode {
  x: number;
  y: number;
  particle: Particle;
  label: string;
  color: string;
  depth: number;
  parentX?: number;
  parentY?: number;
}

function layoutTree(
  node: DecayNode,
  x: number,
  y: number,
  width: number,
  depth: number,
  parentX?: number,
  parentY?: number,
): LayoutNode[] {
  const p = findParticle(node.id);
  if (!p) return [];

  const result: LayoutNode[] = [];
  const label = node.label || p.symbol;
  const color = getColor(p);

  result.push({ x, y, particle: p, label, color, depth, parentX, parentY });

  if (node.children && node.children.length > 0) {
    const childY = y + 100;
    const childWidth = width / node.children.length;
    const startX = x - width / 2 + childWidth / 2;

    for (let i = 0; i < node.children.length; i++) {
      const cx = startX + i * childWidth;
      result.push(
        ...layoutTree(node.children[i], cx, childY, childWidth * 0.8, depth + 1, x, y),
      );
    }
  }

  return result;
}

export function DecayChainAnimator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [chainKey, setChainKey] = useState('top');
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);

  // Animation time reset on chain change
  const timeRef = useRef(0);
  useEffect(() => {
    timeRef.current = 0;
  }, [chainKey]);

  const WIDTH = 650;
  const HEIGHT = 420;

  const chain = DECAY_CHAINS[chainKey];
  const nodes = chain ? layoutTree(chain, WIDTH / 2, 60, WIDTH * 0.8, 0) : [];
  const maxDepth = nodes.reduce((m, n) => Math.max(m, n.depth), 0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      if (playing) {
        timeRef.current += 0.016 * speed;
      }
      const t = timeRef.current;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      const opt = CHAIN_OPTIONS.find((o) => o.value === chainKey);
      if (opt) fillMathText(ctx, opt.label, WIDTH / 2, HEIGHT - 12);

      // Animate: each depth level appears after a delay
      const DEPTH_DELAY = 1.2; // seconds per depth level

      for (const node of nodes) {
        const appearTime = node.depth * DEPTH_DELAY;
        const progress = Math.min(1, Math.max(0, (t - appearTime) / 0.6));
        if (progress <= 0) continue;

        const ease = 1 - Math.pow(1 - progress, 3);

        // Draw connection line from parent
        if (node.parentX !== undefined && node.parentY !== undefined) {
          const lineProgress = Math.min(1, Math.max(0, (t - appearTime + 0.3) / 0.5));
          if (lineProgress > 0) {
            const lx = node.parentX + (node.x - node.parentX) * lineProgress;
            const ly = node.parentY + (node.y - node.parentY) * lineProgress;

            // Gradient line
            const grad = ctx.createLinearGradient(node.parentX, node.parentY, lx, ly);
            grad.addColorStop(0, 'rgba(255,255,255,0.15)');
            grad.addColorStop(1, node.color + '88');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(node.parentX, node.parentY);
            ctx.lineTo(lx, ly);
            ctx.stroke();

            // Flowing particle dots along the line
            if (lineProgress >= 1) {
              const flowSpeed = 2.5 * speed;
              const numDots = 3;
              for (let d = 0; d < numDots; d++) {
                const phase = ((t * flowSpeed + d / numDots) % 1);
                const fx = node.parentX + (node.x - node.parentX) * phase;
                const fy = node.parentY + (node.y - node.parentY) * phase;
                const dotAlpha = Math.sin(phase * Math.PI);
                ctx.fillStyle = node.color + Math.round(dotAlpha * 180).toString(16).padStart(2, '0');
                ctx.beginPath();
                ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
                ctx.fill();
              }
            }

            // Arrowhead
            if (lineProgress >= 1) {
              const dx = node.x - node.parentX;
              const dy = node.y - node.parentY;
              const len = Math.sqrt(dx * dx + dy * dy);
              const ux = dx / len;
              const uy = dy / len;
              const arrowX = node.x - ux * 22;
              const arrowY = node.y - uy * 22;
              ctx.fillStyle = node.color + '99';
              ctx.beginPath();
              ctx.moveTo(arrowX + ux * 8, arrowY + uy * 8);
              ctx.lineTo(arrowX - ux * 2 - uy * 5, arrowY - uy * 2 + ux * 5);
              ctx.lineTo(arrowX - ux * 2 + uy * 5, arrowY - uy * 2 - ux * 5);
              ctx.closePath();
              ctx.fill();
            }
          }
        }

        // Draw particle node
        const nodeR = 20 * ease;

        // Glow
        const glowR = nodeR * 2;
        const glow = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, glowR);
        glow.addColorStop(0, node.color + '44');
        glow.addColorStop(0.5, node.color + '11');
        glow.addColorStop(1, node.color + '00');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(node.x, node.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        // Sphere
        const sGrad = ctx.createRadialGradient(
          node.x - nodeR * 0.3,
          node.y - nodeR * 0.3,
          nodeR * 0.05,
          node.x,
          node.y,
          nodeR,
        );
        sGrad.addColorStop(0, '#fff');
        sGrad.addColorStop(0.3, node.color);
        sGrad.addColorStop(1, '#111');
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.arc(node.x, node.y, nodeR, 0, Math.PI * 2);
        ctx.fill();

        // Specular
        const specR = nodeR * 0.4;
        const spec = ctx.createRadialGradient(
          node.x - nodeR * 0.3,
          node.y - nodeR * 0.3,
          0,
          node.x - nodeR * 0.3,
          node.y - nodeR * 0.3,
          specR,
        );
        spec.addColorStop(0, 'rgba(255,255,255,0.45)');
        spec.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = spec;
        ctx.beginPath();
        ctx.arc(node.x - nodeR * 0.3, node.y - nodeR * 0.3, specR, 0, Math.PI * 2);
        ctx.fill();

        // Symbol
        if (ease > 0.3) {
          ctx.globalAlpha = Math.min(1, (ease - 0.3) / 0.7);
          ctx.fillStyle = '#fff';
          ctx.font = `bold ${Math.round(13 * ease)}px serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          fillMathText(ctx, node.label, node.x, node.y + 1);

          // Name below
          ctx.font = '10px sans-serif';
          ctx.textBaseline = 'alphabetic';
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.fillText(node.particle.name, node.x, node.y + nodeR + 14);

          // Mass below name
          ctx.fillStyle = 'rgba(255,255,255,0.3)';
          ctx.font = '9px monospace';
          ctx.fillText(formatMass(node.particle.mass), node.x, node.y + nodeR + 26);

          ctx.globalAlpha = 1;
        }
      }

      // Time indicator
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      const elapsed = t.toFixed(1);
      ctx.fillText(`t = ${elapsed}s (animation)`, 10, HEIGHT - 12);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [chainKey, playing, speed, nodes, maxDepth]);

  const restart = useCallback(() => {
    timeRef.current = 0;
  }, []);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
      />
      <div className="p-3 flex flex-wrap items-center gap-3 text-sm">
        <label className="text-gray-400">Decay:</label>
        <select
          value={chainKey}
          onChange={(e) => setChainKey(e.target.value)}
          className="bg-gray-800 text-gray-200 border border-gray-700 rounded px-2 py-1 text-sm"
        >
          {CHAIN_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label.replace(/[_^{}]/g, '')}
            </option>
          ))}
        </select>

        <ActionButton onClick={() => setPlaying((p) => !p)}>
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton onClick={restart}>
          Restart
        </ActionButton>

        <label className="text-gray-400 ml-auto flex items-center gap-2">
          Speed
          <RangeInput
            min={0.2}
            max={3}
            step={0.1}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-20"
          />
          <span className="text-gray-500 text-xs w-8">{speed.toFixed(1)}x</span>
        </label>
      </div>
    </div>
  );
}
