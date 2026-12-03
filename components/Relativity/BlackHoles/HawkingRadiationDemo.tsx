'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

// ---------------------------------------------------------------------------
// Hawking Radiation Demo
// ---------------------------------------------------------------------------
// Animates virtual particle pairs created near the event horizon.
// One particle (red) falls into the black hole, the other (cyan) escapes.
// The black hole slowly shrinks as it radiates.
//
// Hawking temperature: T = hbar * c^3 / (8 * pi * G * M * k_B)
// For display we use dimensionless units scaled by solar masses.
// ---------------------------------------------------------------------------

interface VirtualPair {
  // Position of creation
  x: number;
  y: number;
  angle: number; // angle from center
  progress: number; // 0 to 1
  speed: number;
  escapeAngle: number; // angle the escaping particle goes
  inAngle: number; // angle the infalling particle goes
}

function hawkingTemp(massSolar: number): number {
  // T = hbar c^3 / (8 pi G M k_B)
  // T ~ 6.17e-8 / M (solar masses) Kelvin
  return 6.17e-8 / massSolar;
}

function formatSciNotation(x: number): string {
  if (x === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(x)));
  const mantissa = x / Math.pow(10, exp);
  return `${mantissa.toFixed(2)} x 10^${exp}`;
}

export function HawkingRadiationDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const pairsRef = useRef<VirtualPair[]>([]);
  const timeRef = useRef(0);

  const [mass, setMass] = useState(3); // solar masses
  const [isRunning, setIsRunning] = useState(true);
  const [displayMass, setDisplayMass] = useState(3);

  const spawnPair = useCallback((bhRadius: number, cx: number, cy: number) => {
    const angle = Math.random() * Math.PI * 2;
    const dist = bhRadius + 3 + Math.random() * 12;
    const x = cx + Math.cos(angle) * dist;
    const y = cy + Math.sin(angle) * dist;

    // Escaping particle goes roughly radially outward
    const escapeAngle = angle + (Math.random() - 0.5) * 0.6;
    // Infalling particle goes roughly radially inward
    const inAngle = angle + Math.PI + (Math.random() - 0.5) * 0.4;

    pairsRef.current.push({
      x,
      y,
      angle,
      progress: 0,
      speed: 0.005 + Math.random() * 0.008,
      escapeAngle,
      inAngle,
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const h = 460;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    const W = w;
    const H = h;
    const cx = W / 2;
    const cy = H / 2;

    let currentMass = mass;
    let spawnTimer = 0;

    function draw() {
      animRef.current = requestAnimationFrame(draw);

      if (!isRunning) return;

      ctx!.clearRect(0, 0, W, H);
      ctx!.fillStyle = '#0a0a1a';
      ctx!.fillRect(0, 0, W, H);

      // Black hole radius proportional to mass
      const bhRadius = Math.max(8, currentMass * 18);

      // Slowly shrink the BH (Hawking evaporation -- exaggerated for demo)
      currentMass -= 0.00003 / (currentMass * currentMass);
      if (currentMass < 0.3) currentMass = 0.3;
      setDisplayMass(currentMass);

      // Spawn new pairs periodically (more often for smaller BH = higher temperature)
      spawnTimer += 1;
      const spawnRate = Math.max(3, Math.floor(15 * currentMass));
      if (spawnTimer >= spawnRate) {
        spawnPair(bhRadius, cx, cy);
        spawnTimer = 0;
      }

      // Draw accretion glow
      const gradient = ctx!.createRadialGradient(cx, cy, bhRadius * 0.8, cx, cy, bhRadius * 3);
      gradient.addColorStop(0, 'rgba(245, 158, 11, 0.15)');
      gradient.addColorStop(0.5, 'rgba(245, 158, 11, 0.05)');
      gradient.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx!.fillStyle = gradient;
      ctx!.beginPath();
      ctx!.arc(cx, cy, bhRadius * 3, 0, Math.PI * 2);
      ctx!.fill();

      // Event horizon ring
      ctx!.strokeStyle = '#f59e0b';
      ctx!.lineWidth = 1.5;
      ctx!.setLineDash([4, 4]);
      ctx!.beginPath();
      ctx!.arc(cx, cy, bhRadius, 0, Math.PI * 2);
      ctx!.stroke();
      ctx!.setLineDash([]);

      // Black hole interior
      const bhGrad = ctx!.createRadialGradient(cx, cy, 0, cx, cy, bhRadius);
      bhGrad.addColorStop(0, '#000000');
      bhGrad.addColorStop(0.8, '#0a0a0a');
      bhGrad.addColorStop(1, '#1a1a2e');
      ctx!.fillStyle = bhGrad;
      ctx!.beginPath();
      ctx!.arc(cx, cy, bhRadius, 0, Math.PI * 2);
      ctx!.fill();

      // Update and draw virtual pairs
      const pairs = pairsRef.current;
      const alivePairs: VirtualPair[] = [];

      for (const pair of pairs) {
        pair.progress += pair.speed;

        if (pair.progress > 1.5) continue; // Remove old pairs

        const t = pair.progress;
        const maxDist = 80;

        // Escaping particle (cyan)
        const escDist = t * maxDist;
        const escX = pair.x + Math.cos(pair.escapeAngle) * escDist;
        const escY = pair.y + Math.sin(pair.escapeAngle) * escDist;
        const escAlpha = Math.max(0, 1 - t * 0.8);

        if (escAlpha > 0) {
          ctx!.fillStyle = `rgba(34, 211, 238, ${escAlpha})`;
          ctx!.beginPath();
          ctx!.arc(escX, escY, 2.5, 0, Math.PI * 2);
          ctx!.fill();

          // Glow
          ctx!.fillStyle = `rgba(34, 211, 238, ${escAlpha * 0.3})`;
          ctx!.beginPath();
          ctx!.arc(escX, escY, 5, 0, Math.PI * 2);
          ctx!.fill();
        }

        // Infalling particle (red)
        const inDist = t * maxDist * 0.6; // moves slower / shorter distance
        const inX = pair.x + Math.cos(pair.inAngle) * inDist;
        const inY = pair.y + Math.sin(pair.inAngle) * inDist;
        const distFromCenter = Math.sqrt((inX - cx) ** 2 + (inY - cy) ** 2);
        const inAlpha = distFromCenter < bhRadius ? 0 : Math.max(0, 1 - t * 1.2);

        if (inAlpha > 0) {
          ctx!.fillStyle = `rgba(239, 68, 68, ${inAlpha})`;
          ctx!.beginPath();
          ctx!.arc(inX, inY, 2.5, 0, Math.PI * 2);
          ctx!.fill();

          ctx!.fillStyle = `rgba(239, 68, 68, ${inAlpha * 0.3})`;
          ctx!.beginPath();
          ctx!.arc(inX, inY, 5, 0, Math.PI * 2);
          ctx!.fill();
        }

        // Creation flash at birth
        if (t < 0.1) {
          const flashAlpha = (0.1 - t) * 10;
          ctx!.fillStyle = `rgba(255, 255, 255, ${flashAlpha * 0.6})`;
          ctx!.beginPath();
          ctx!.arc(pair.x, pair.y, 4, 0, Math.PI * 2);
          ctx!.fill();
        }

        alivePairs.push(pair);
      }

      pairsRef.current = alivePairs;

      // Temperature display
      const temp = hawkingTemp(currentMass);
      ctx!.fillStyle = '#f59e0b';
      ctx!.font = '13px monospace';
      ctx!.textAlign = 'left';
      fillMathText(ctx!, `T = ${formatSciNotation(temp)} K`, 14, 24);
      ctx!.fillStyle = '#9ca3af';
      ctx!.font = '11px monospace';
      fillMathText(ctx!, `M = ${currentMass.toFixed(2)} M\u2609`, 14, 42);
      fillMathText(ctx!, `r_s = ${(2 * currentMass).toFixed(2)} r_g`, 14, 58);

      // Formula
      ctx!.fillStyle = '#6b7280';
      ctx!.font = '10px monospace';
      ctx!.textAlign = 'right';
      fillMathText(ctx!, 'T = \u0127c\u00B3 / (8\u03C0GMk_B)', W - 14, 24);

      // Legend
      ctx!.textAlign = 'left';
      ctx!.font = '10px sans-serif';
      ctx!.fillStyle = '#22d3ee';
      ctx!.fillText('\u2022 escaping particle', W - 140, H - 36);
      ctx!.fillStyle = '#ef4444';
      ctx!.fillText('\u2022 infalling particle', W - 140, H - 20);

      timeRef.current += 1;
    }

    draw();

    return () => {
      cancelAnimationFrame(animRef.current);
    };
  }, [mass, isRunning, spawnPair]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a] relative">
        <canvas ref={canvasRef} className="w-full" style={{ height: 460 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Initial Mass: <MathText>{mass.toFixed(1)}</MathText> M<sub>&#x2609;</sub>
          </label>
          <RangeInput
            min={0.5}
            max={10}
            step={0.1}
            value={mass}
            onChange={(e) => setMass(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-0.5">
            <span>0.5 M&#x2609; (hot)</span>
            <span>10 M&#x2609; (cold)</span>
          </div>
        </div>

        <div className="flex gap-3">
          <ToggleButton
            pressed={isRunning}
            onPressedChange={() => setIsRunning((r) => !r)}
            size="default"
          >
            {isRunning ? 'Pause' : 'Play'}
          </ToggleButton>
          <ActionButton
            onClick={() => {
              pairsRef.current = [];
              setMass(3);
            }}
            size="default"
          >
            Reset
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-gray-100 dark:bg-gray-900/60 rounded p-2">
          <div>
            <span className="text-gray-500 block">Current Mass</span>
            <span className="text-white"><MathText>{displayMass.toFixed(3)}</MathText> M&#x2609;</span>
          </div>
          <div>
            <span className="text-gray-500 block">Temperature</span>
            <span className="text-amber-400"><MathText>{formatSciNotation(hawkingTemp(displayMass))}</MathText> K</span>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          Virtual particle-antiparticle pairs spontaneously form near the event horizon.
          Occasionally one particle escapes while its partner falls in, causing the black hole
          to lose mass and slowly evaporate. Smaller black holes are hotter and radiate faster.
        </p>
      </div>
    </div>
  );
}
