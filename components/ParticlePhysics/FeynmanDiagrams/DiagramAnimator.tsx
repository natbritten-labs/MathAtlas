'use client';

import React, { useRef, useEffect, useState } from 'react';
import { drawPropagator, drawVertex } from '@/lib/particle-physics/feynman';
import { FeynmanDiagram } from '@/lib/particle-physics/types';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 500;

const MARGIN_LEFT = 110;
const MARGIN_RIGHT = 110;
const MARGIN_TOP = 80;
const MARGIN_BOTTOM = 70;
const DRAW_W = WIDTH - MARGIN_LEFT - MARGIN_RIGHT;
const DRAW_H = HEIGHT - MARGIN_TOP - MARGIN_BOTTOM;

/** Propagator type to color */
const TYPE_COLORS: Record<string, string> = {
  fermion: '#ffffff',
  photon: '#3b82f6',
  gluon: '#ef4444',
  weak_boson: '#a855f7',
  higgs: '#10b981',
  scalar: '#10b981',
};

/** Virtual particle glow color (golden) */
const VIRTUAL_GLOW = '#f59e0b';

interface ResolvedPos {
  x: number;
  y: number;
}

/**
 * Preset diagrams for the animator, with explicit vertex positions.
 */
const PRESET_DIAGRAMS: FeynmanDiagram[] = [
  {
    name: 'Electron Scattering (M\u00F8ller)',
    description: 'Two electrons exchange a virtual photon — the simplest QED scattering',
    vertices: [
      { id: 'v1', x: 0.35, y: 0.25, type: 'interaction' },
      { id: 'v2', x: 0.65, y: 0.75, type: 'interaction' },
    ],
    propagators: [
      { id: 'p1', from: 'in1', to: 'v1', particleId: 'electron', type: 'fermion', label: 'e\u207B' },
      { id: 'p2', from: 'v1', to: 'out1', particleId: 'electron', type: 'fermion', label: 'e\u207B' },
      { id: 'p3', from: 'in2', to: 'v2', particleId: 'electron', type: 'fermion', label: 'e\u207B' },
      { id: 'p4', from: 'v2', to: 'out2', particleId: 'electron', type: 'fermion', label: 'e\u207B' },
      { id: 'p5', from: 'v1', to: 'v2', particleId: 'photon', type: 'photon', label: '\u03B3 (virtual)' },
    ],
  },
  {
    name: 'Beta Decay',
    description: 'A down quark converts to an up quark via W\u207B emission',
    vertices: [
      { id: 'v1', x: 0.35, y: 0.5, type: 'interaction' },
      { id: 'v2', x: 0.65, y: 0.5, type: 'interaction' },
    ],
    propagators: [
      { id: 'p1', from: 'in1', to: 'v1', particleId: 'down', type: 'fermion', label: 'd' },
      { id: 'p2', from: 'v1', to: 'out1', particleId: 'up', type: 'fermion', label: 'u' },
      { id: 'p3', from: 'v1', to: 'v2', particleId: 'w-boson', type: 'weak_boson', label: 'W\u207B (virtual)' },
      { id: 'p4', from: 'v2', to: 'out2', particleId: 'electron', type: 'fermion', label: 'e\u207B' },
      { id: 'p5', from: 'out3', to: 'v2', particleId: 'electron-neutrino', type: 'fermion', label: '\u03BD\u0304\u2091' },
    ],
  },
  {
    name: 'Compton Scattering',
    description: 'A photon scatters off an electron through a virtual electron exchange',
    vertices: [
      { id: 'v1', x: 0.35, y: 0.5, type: 'interaction' },
      { id: 'v2', x: 0.65, y: 0.5, type: 'interaction' },
    ],
    propagators: [
      { id: 'p1', from: 'in1', to: 'v1', particleId: 'electron', type: 'fermion', label: 'e\u207B' },
      { id: 'p2', from: 'in2', to: 'v1', particleId: 'photon', type: 'photon', label: '\u03B3' },
      { id: 'p3', from: 'v1', to: 'v2', particleId: 'electron', type: 'fermion', label: 'e\u207B (virtual)' },
      { id: 'p4', from: 'v2', to: 'out1', particleId: 'electron', type: 'fermion', label: 'e\u207B' },
      { id: 'p5', from: 'v2', to: 'out2', particleId: 'photon', type: 'photon', label: '\u03B3' },
    ],
  },
];

/**
 * Build positions for external nodes.
 */
function buildExternalMap(diagram: FeynmanDiagram): Map<string, ResolvedPos> {
  const map = new Map<string, ResolvedPos>();
  const inIds: string[] = [];
  const outIds: string[] = [];

  for (const p of diagram.propagators) {
    if (p.from.startsWith('in') && !inIds.includes(p.from)) inIds.push(p.from);
    if (p.to.startsWith('in') && !inIds.includes(p.to)) inIds.push(p.to);
    if (p.from.startsWith('out') && !outIds.includes(p.from)) outIds.push(p.from);
    if (p.to.startsWith('out') && !outIds.includes(p.to)) outIds.push(p.to);
  }

  inIds.sort();
  outIds.sort();

  const inSpacing = DRAW_H / (inIds.length + 1);
  inIds.forEach((id, i) => {
    map.set(id, { x: MARGIN_LEFT - 50, y: MARGIN_TOP + inSpacing * (i + 1) });
  });

  const outSpacing = DRAW_H / (outIds.length + 1);
  outIds.forEach((id, i) => {
    map.set(id, { x: WIDTH - MARGIN_RIGHT + 50, y: MARGIN_TOP + outSpacing * (i + 1) });
  });

  return map;
}

function resolvePosition(
  id: string,
  diagram: FeynmanDiagram,
  extMap: Map<string, ResolvedPos>
): ResolvedPos {
  const vert = diagram.vertices.find((v) => v.id === id);
  if (vert) {
    return {
      x: MARGIN_LEFT + vert.x * DRAW_W,
      y: MARGIN_TOP + vert.y * DRAW_H,
    };
  }
  const ext = extMap.get(id);
  if (ext) return ext;
  return { x: WIDTH / 2, y: HEIGHT / 2 };
}

function lerpPoint(a: ResolvedPos, b: ResolvedPos, t: number): ResolvedPos {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/**
 * DiagramAnimator -- Animate particles propagating along Feynman diagram lines.
 * Select from preset diagrams. Glowing dots travel along propagators following
 * arrow direction. Virtual (internal) particles shown with a distinct golden glow.
 * Time slider controls animation speed.
 */
export function DiagramAnimator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [presetIndex, setPresetIndex] = useState(0);
  const [speed, setSpeed] = useState(0.5);


  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const draw = () => {
      time += 0.016 * speed;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const currentDiagram = PRESET_DIAGRAMS[presetIndex];
      const extMap = buildExternalMap(currentDiagram);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Diagram Animator', 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText('Watch particles flow along Feynman diagram lines', 16, 48);

      // Diagram name
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(currentDiagram.name || '', WIDTH / 2, MARGIN_TOP - 20);
      ctx.textAlign = 'left';

      // Time arrow
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(MARGIN_LEFT - 50, HEIGHT - 40);
      ctx.lineTo(WIDTH - MARGIN_RIGHT + 50, HEIGHT - 40);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.beginPath();
      ctx.moveTo(WIDTH - MARGIN_RIGHT + 50, HEIGHT - 40);
      ctx.lineTo(WIDTH - MARGIN_RIGHT + 40, HEIGHT - 44);
      ctx.lineTo(WIDTH - MARGIN_RIGHT + 40, HEIGHT - 36);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('time', WIDTH / 2, HEIGHT - 30);
      ctx.textAlign = 'left';

      // Draw all propagators (static lines)
      for (const prop of currentDiagram.propagators) {
        const from = resolvePosition(prop.from, currentDiagram, extMap);
        const to = resolvePosition(prop.to, currentDiagram, extMap);
        const color = TYPE_COLORS[prop.type] || '#ffffff';

        // Draw slightly dimmed so the animated dots stand out
        ctx.globalAlpha = 0.5;
        drawPropagator(ctx, from.x, from.y, to.x, to.y, prop.type, color, 2);
        ctx.globalAlpha = 1;
      }

      // Draw vertices
      for (const vert of currentDiagram.vertices) {
        const pos = resolvePosition(vert.id, currentDiagram, extMap);
        drawVertex(ctx, pos.x, pos.y, 5, '#ffffff');
      }

      // Animate particle dots along each propagator
      for (let pi = 0; pi < currentDiagram.propagators.length; pi++) {
        const prop = currentDiagram.propagators[pi];
        const from = resolvePosition(prop.from, currentDiagram, extMap);
        const to = resolvePosition(prop.to, currentDiagram, extMap);
        const baseColor = TYPE_COLORS[prop.type] || '#ffffff';

        // Determine if this is an internal (virtual) propagator
        const isInternal =
          currentDiagram.vertices.some((v) => v.id === prop.from) &&
          currentDiagram.vertices.some((v) => v.id === prop.to);

        const glowColor = isInternal ? VIRTUAL_GLOW : baseColor;
        const numDots = 4;
        const flowSpeed = 0.5;

        for (let d = 0; d < numDots; d++) {
          const phase = ((d / numDots) + time * flowSpeed + pi * 0.13) % 1;
          const dotPos = lerpPoint(from, to, phase);

          // Outer glow
          const glowR = isInternal ? 12 : 8;
          const grd = ctx.createRadialGradient(
            dotPos.x, dotPos.y, 0,
            dotPos.x, dotPos.y, glowR
          );
          grd.addColorStop(0, glowColor + 'cc');
          grd.addColorStop(0.5, glowColor + '44');
          grd.addColorStop(1, glowColor + '00');
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(dotPos.x, dotPos.y, glowR, 0, Math.PI * 2);
          ctx.fill();

          // Core dot
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(dotPos.x, dotPos.y, isInternal ? 2.5 : 2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Label
        if (prop.label) {
          const mid = lerpPoint(from, to, 0.5);
          const dx = to.x - from.x;
          const dy = to.y - from.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const nx = dist > 0 ? -dy / dist : 0;
          const ny = dist > 0 ? dx / dist : 0;
          const labelOffset = isInternal ? 22 : 18;
          ctx.fillStyle = isInternal ? VIRTUAL_GLOW : baseColor;
          ctx.font = isInternal ? 'bold 11px serif' : '11px serif';
          ctx.textAlign = 'center';
          ctx.fillText(prop.label, mid.x + nx * labelOffset, mid.y + ny * labelOffset + 4);
          ctx.textAlign = 'left';
        }
      }

      // External particle labels at the edges
      for (const prop of currentDiagram.propagators) {
        for (const endId of [prop.from, prop.to]) {
          if (endId.startsWith('in') || endId.startsWith('out')) {
            const pos = resolvePosition(endId, currentDiagram, extMap);
            const isIn = endId.startsWith('in');
            // Find the label for this external line
            const label = endId.startsWith('in')
              ? (prop.from === endId ? prop.label : null)
              : (prop.to === endId ? prop.label : null);
            if (label) {
              ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
              ctx.font = '11px sans-serif';
              ctx.textAlign = isIn ? 'right' : 'left';
              const xOff = isIn ? -10 : 10;
              ctx.fillText(label, pos.x + xOff, pos.y + 4);
              ctx.textAlign = 'left';
            }
          }
        }
      }

      // Legend: virtual vs external
      const legendY = MARGIN_TOP;
      // Virtual
      const vGrd = ctx.createRadialGradient(WIDTH - 30, legendY, 0, WIDTH - 30, legendY, 6);
      vGrd.addColorStop(0, VIRTUAL_GLOW);
      vGrd.addColorStop(1, VIRTUAL_GLOW + '00');
      ctx.fillStyle = vGrd;
      ctx.beginPath();
      ctx.arc(WIDTH - 30, legendY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(WIDTH - 30, legendY, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('virtual', WIDTH - 42, legendY + 4);
      ctx.textAlign = 'left';

      // Real
      const rGrd = ctx.createRadialGradient(WIDTH - 30, legendY + 20, 0, WIDTH - 30, legendY + 20, 5);
      rGrd.addColorStop(0, '#ffffff');
      rGrd.addColorStop(1, '#ffffff00');
      ctx.fillStyle = rGrd;
      ctx.beginPath();
      ctx.arc(WIDTH - 30, legendY + 20, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(WIDTH - 30, legendY + 20, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('real', WIDTH - 42, legendY + 24);
      ctx.textAlign = 'left';

      // Description
      if (currentDiagram.description) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(currentDiagram.description, WIDTH / 2, HEIGHT - 12);
        ctx.textAlign = 'left';
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [presetIndex, speed]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
      />
      <div className="p-3 flex flex-wrap items-center gap-3">
        <span className="text-gray-400 text-xs">Diagram:</span>
        {PRESET_DIAGRAMS.map((d, i) => (
          <ToggleButton
            pressed={presetIndex === i}
            onPressedChange={() => setPresetIndex(i)}
            key={i}
          >
            {d.name}
          </ToggleButton>
        ))}
      </div>
      <div className="px-3 pb-3 flex items-center gap-3">
        <span className="text-gray-400 text-xs">Speed:</span>
        <RangeInput
          min={0.1}
          max={2}
          step={0.1}
          value={speed}
          onChange={(e) => setSpeed(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="text-gray-500 text-xs w-10 text-right">{speed.toFixed(1)}x</span>
      </div>
    </div>
  );
}
