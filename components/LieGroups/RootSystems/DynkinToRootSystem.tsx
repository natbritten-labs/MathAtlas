'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Dynkin to Root System — step-by-step animation showing:
 * (1) Cartan matrix computation, (2) simple root placement,
 * (3) Weyl reflections generating new roots, (4) full root system.
 * Play/pause/step controls.
 */
type PresetKey = 'A1A1' | 'A2' | 'B2' | 'G2';

interface Preset {
  label: string;
  cartan: number[][];
  simpleRoots: [number, number][];
  description: string;
}

const PRESETS: Record<PresetKey, Preset> = {
  A1A1: {
    label: 'A\u2081\u00d7A\u2081',
    cartan: [[2, 0], [0, 2]],
    simpleRoots: [[1, 0], [0, 1]],
    description: '4 roots, orthogonal',
  },
  A2: {
    label: 'A\u2082',
    cartan: [[2, -1], [-1, 2]],
    simpleRoots: [[1, 0], [-0.5, Math.sqrt(3) / 2]],
    description: '6 roots, hexagonal',
  },
  B2: {
    label: 'B\u2082',
    cartan: [[2, -1], [-2, 2]],
    simpleRoots: [[1, 0], [-1, 1]],
    description: '8 roots, two lengths',
  },
  G2: {
    label: 'G\u2082',
    cartan: [[2, -1], [-3, 2]],
    simpleRoots: [[1, 0], [-1.5, Math.sqrt(3) / 2]],
    description: '12 roots, double hexagon',
  },
};

export function DynkinToRootSystem() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [preset, setPreset] = useState<PresetKey>('A2');
  const [step, setStep] = useState(0); // 0=Dynkin, 1=Cartan, 2=Simple roots, 3=Generating, 4=Complete
  const [playing, setPlaying] = useState(false);
  const [generatedRoots, setGeneratedRoots] = useState<[number, number][]>([]);
  const [generationIndex, setGenerationIndex] = useState(0);
  const timerRef = useRef<number>(0);

  const WIDTH = 600;
  const HEIGHT = 400;
  const CX = 380;
  const CY = HEIGHT / 2;
  const SCALE = 80;

  // Generate all roots for the preset
  const generateAllRoots = useCallback((key: PresetKey): [number, number][] => {
    const p = PRESETS[key];
    const roots: [number, number][] = [...p.simpleRoots];

    // Reflect and collect
    const addRoot = (r: [number, number]) => {
      const exists = roots.some(([x, y]) => Math.abs(x - r[0]) < 0.01 && Math.abs(y - r[1]) < 0.01);
      if (!exists && Math.hypot(r[0], r[1]) > 0.01) {
        roots.push(r);
        return true;
      }
      return false;
    };

    // Add negatives
    for (const s of p.simpleRoots) {
      addRoot([-s[0], -s[1]]);
    }

    // Weyl reflections
    let changed = true;
    let iter = 0;
    while (changed && iter < 20) {
      changed = false;
      iter++;
      const current = [...roots];
      for (const simple of p.simpleRoots) {
        const sNorm = simple[0] * simple[0] + simple[1] * simple[1];
        for (const root of current) {
          // Reflect root over hyperplane perpendicular to simple
          const dot = root[0] * simple[0] + root[1] * simple[1];
          const reflected: [number, number] = [
            root[0] - (2 * dot / sNorm) * simple[0],
            root[1] - (2 * dot / sNorm) * simple[1],
          ];
          if (addRoot(reflected)) changed = true;
          // Also add negatives
          if (addRoot([-reflected[0], -reflected[1]])) changed = true;
        }
      }
    }

    return roots;
  }, []);

  // Reset when preset changes
  useEffect(() => {
    setStep(0);
    setPlaying(false);
    setGeneratedRoots([]);
    setGenerationIndex(0);
  }, [preset]);

  // Auto-advance when playing
  useEffect(() => {
    if (!playing) return;

    const allRoots = generateAllRoots(preset);

    timerRef.current = window.setInterval(() => {
      setStep((s) => {
        if (s < 3) return s + 1;
        if (s === 3) {
          setGenerationIndex((gi) => {
            if (gi < allRoots.length) {
              setGeneratedRoots(allRoots.slice(0, gi + 1));
              return gi + 1;
            }
            setPlaying(false);
            return gi;
          });
          if (generationIndex >= allRoots.length - 1) return 4;
          return 3;
        }
        setPlaying(false);
        return s;
      });
    }, 600);

    return () => clearInterval(timerRef.current);
  }, [playing, preset, generationIndex, generateAllRoots]);

  const stepForward = useCallback(() => {
    const allRoots = generateAllRoots(preset);
    if (step < 3) {
      setStep(step + 1);
      if (step + 1 === 3) {
        setGeneratedRoots(allRoots.slice(0, 1));
        setGenerationIndex(1);
      }
    } else if (step === 3) {
      if (generationIndex < allRoots.length) {
        setGeneratedRoots(allRoots.slice(0, generationIndex + 1));
        setGenerationIndex(generationIndex + 1);
      } else {
        setStep(4);
      }
    }
  }, [step, preset, generationIndex, generateAllRoots]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const p = PRESETS[preset];

      // Step labels
      const stepNames = ['Dynkin Diagram', 'Cartan Matrix', 'Simple Roots', 'Generating Roots', 'Complete'];
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`${p.label}: Step ${step + 1} \u2014 ${stepNames[step]}`, 16, 28);

      // Step indicators
      for (let i = 0; i < 5; i++) {
        const sx = 16 + i * 32;
        const sy = 46;
        ctx.fillStyle = i <= step ? '#f43f5e' : 'rgba(255, 255, 255, 0.15)';
        ctx.beginPath();
        ctx.arc(sx + 10, sy, 8, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = i <= step ? '#fff' : 'rgba(255, 255, 255, 0.3)';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${i + 1}`, sx + 10, sy + 3);
        ctx.textAlign = 'left';
      }

      // Left panel: info
      const panelX = 16;
      const panelY = 75;

      if (step >= 0) {
        // Dynkin diagram drawing
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '11px monospace';
        ctx.fillText('Dynkin diagram:', panelX, panelY);
        // Simple node drawing
        const dNodes = p.cartan.length;
        for (let i = 0; i < dNodes; i++) {
          const nx = panelX + 30 + i * 50;
          const ny = panelY + 25;
          ctx.fillStyle = step === 0 ? '#f43f5e' : 'rgba(244, 63, 94, 0.5)';
          ctx.beginPath();
          ctx.arc(nx, ny, 8, 0, 2 * Math.PI);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
          ctx.lineWidth = 1;
          ctx.stroke();
          if (i < dNodes - 1) {
            // Bond multiplicity between adjacent nodes is a_ij * a_ji (1, 2, or 3)
            const bond = Math.abs(p.cartan[i][i + 1] * p.cartan[i + 1][i]);
            for (let b = 0; b < bond; b++) {
              const off = (b - (bond - 1) / 2) * 4;
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(nx + 10, ny + off);
              ctx.lineTo(nx + 40, ny + off);
              ctx.stroke();
            }
          }
        }
      }

      if (step >= 1) {
        // Cartan matrix
        ctx.fillStyle = step === 1 ? '#60a5fa' : 'rgba(96, 165, 250, 0.5)';
        ctx.font = '11px monospace';
        ctx.fillText('Cartan matrix:', panelX, panelY + 60);
        for (let i = 0; i < p.cartan.length; i++) {
          let row = '[ ';
          for (let j = 0; j < p.cartan[i].length; j++) {
            row += `${p.cartan[i][j] >= 0 ? ' ' : ''}${p.cartan[i][j]} `;
          }
          row += ']';
          ctx.fillText(row, panelX + 10, panelY + 78 + i * 16);
        }
      }

      // Right panel: root system visualization
      // Origin
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath();
      ctx.arc(CX, CY, 3, 0, 2 * Math.PI);
      ctx.fill();

      // Axes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(CX - 150, CY);
      ctx.lineTo(CX + 150, CY);
      ctx.moveTo(CX, CY - 150);
      ctx.lineTo(CX, CY + 150);
      ctx.stroke();

      if (step >= 2) {
        // Draw simple roots
        for (let i = 0; i < p.simpleRoots.length; i++) {
          const [rx, ry] = p.simpleRoots[i];
          const tipX = CX + rx * SCALE;
          const tipY = CY - ry * SCALE;
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(CX, CY);
          ctx.lineTo(tipX, tipY);
          ctx.stroke();

          // Arrow
          const angle = Math.atan2(-ry, rx);
          const as = 8;
          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(tipX - as * Math.cos(angle - 0.3), tipY + as * Math.sin(angle - 0.3));
          ctx.lineTo(tipX - as * Math.cos(angle + 0.3), tipY + as * Math.sin(angle + 0.3));
          ctx.closePath();
          ctx.fill();

          // Label
          ctx.fillStyle = '#4ade80';
          ctx.font = '11px monospace';
          ctx.fillText(`\u03B1${i + 1}`, tipX + 8, tipY - 8);
        }
      }

      if (step >= 3) {
        // Draw generated roots with wave effect
        for (let i = 0; i < generatedRoots.length; i++) {
          const [rx, ry] = generatedRoots[i];
          const tipX = CX + rx * SCALE;
          const tipY = CY - ry * SCALE;

          // Check if simple root
          const isSimple = p.simpleRoots.some(
            ([sx, sy]) => Math.abs(sx - rx) < 0.01 && Math.abs(sy - ry) < 0.01
          );

          const wave = Math.max(0, 1 - (time * 2 - i * 0.15));
          const radius = isSimple ? 0 : 4 + wave * 8;

          if (!isSimple) {
            // Glow
            const grd = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, radius + 8);
            grd.addColorStop(0, `rgba(244, 63, 94, ${0.4 + wave * 0.3})`);
            grd.addColorStop(1, 'rgba(244, 63, 94, 0)');
            ctx.fillStyle = grd;
            ctx.beginPath();
            ctx.arc(tipX, tipY, radius + 8, 0, 2 * Math.PI);
            ctx.fill();

            // Root line
            ctx.strokeStyle = `rgba(244, 63, 94, ${0.6 + wave * 0.4})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(CX, CY);
            ctx.lineTo(tipX, tipY);
            ctx.stroke();

            // Dot
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.arc(tipX, tipY, 4, 0, 2 * Math.PI);
            ctx.fill();
          }
        }
      }

      // Root count
      if (step >= 3) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '11px monospace';
        ctx.fillText(`Roots: ${generatedRoots.length}`, CX + 80, CY + 160);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [preset, step, generatedRoots, generationIndex]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-gray-400 text-xs">Diagram:</span>
          {(Object.keys(PRESETS) as PresetKey[]).map((key) => (
            <ToggleButton pressed={preset === key} onPressedChange={() => setPreset(key)} key={key}>
              {PRESETS[key].label}
            </ToggleButton>
          ))}
          <span className="text-gray-600">|</span>
          <ActionButton primary tone="blue" onClick={() => setPlaying(!playing)}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={stepForward}>
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setStep(0);
              setPlaying(false);
              setGeneratedRoots([]);
              setGenerationIndex(0);
            }}
          >
            Reset
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
