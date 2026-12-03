'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// One String, Many Particles
// ---------------------------------------------------------------------------
// A single string morphs between vibration patterns while a "particle zoo"
// card updates: each vibrational state of the one fundamental string is
// perceived as a different elementary particle.
// ---------------------------------------------------------------------------

interface ParticleMode {
  id: number;
  name: string;
  spin: string;
  mass: string;
  role: string;
  closed: boolean; // closed loop or open string
  harmonics: number[]; // relative weights of harmonics 1..5
}

const MODES: ParticleMode[] = [
  {
    id: 0,
    name: 'Photon',
    spin: 'spin 1',
    mass: 'massless',
    role: 'Carrier of electromagnetism — an open string in its lowest excitation',
    closed: false,
    harmonics: [1, 0, 0, 0, 0],
  },
  {
    id: 1,
    name: 'Graviton',
    spin: 'spin 2',
    mass: 'massless',
    role: 'Carrier of gravity — a closed loop in its lowest excitation',
    closed: true,
    harmonics: [0, 1, 0, 0, 0],
  },
  {
    id: 2,
    name: 'Electron',
    spin: 'spin ½',
    mass: '0.511 MeV',
    role: 'Matter — a fermionic vibration (needs the superstring, coming later)',
    closed: false,
    harmonics: [0.5, 1, 0, 0, 0],
  },
  {
    id: 3,
    name: 'Quark',
    spin: 'spin ½',
    mass: '~2–170,000 MeV',
    role: 'Matter — another fermionic vibration pattern of the same string',
    closed: false,
    harmonics: [0, 0.4, 1, 0, 0],
  },
  {
    id: 4,
    name: 'Z boson',
    spin: 'spin 1',
    mass: '91,188 MeV',
    role: 'Carrier of the weak force — a heavier vibration pattern',
    closed: false,
    harmonics: [0, 0, 0.5, 1, 0],
  },
  {
    id: 5,
    name: 'Massive string state',
    spin: 'high spin',
    mass: '~Planck mass',
    role: 'A highly excited string — far too heavy for any collider to produce',
    closed: true,
    harmonics: [0, 0.3, 0.5, 0.8, 1],
  },
];

export function OneStringManyParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [modeIndex, setModeIndex] = useState(0);
  const [autoCycle, setAutoCycle] = useState(true);

  const modeIndexRef = useRef(modeIndex);
  const autoCycleRef = useRef(autoCycle);
  useEffect(() => { modeIndexRef.current = modeIndex; }, [modeIndex]);
  useEffect(() => { autoCycleRef.current = autoCycle; }, [autoCycle]);

  // Advance from the animation loop
  const advanceRef = useRef<() => void>(() => {});
  useEffect(() => {
    advanceRef.current = () => {
      setModeIndex((i) => (i + 1) % MODES.length);
    };
  }, []);

  const selectMode = useCallback((i: number) => {
    setAutoCycle(false);
    setModeIndex(i);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const h = 340;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    // Smoothly interpolated display state
    const currentHarmonics = [...MODES[0].harmonics];
    let currentClosed = 0; // 0 = open, 1 = closed

    let lastFrame = performance.now();
    let cycleTimer = 0;

    const draw = (now: number) => {
      animRef.current = requestAnimationFrame(draw);
      const dt = Math.min((now - lastFrame) / 1000, 0.1);
      lastFrame = now;
      const t = now / 1000;

      if (autoCycleRef.current) {
        cycleTimer += dt;
        if (cycleTimer > 3.2) {
          cycleTimer = 0;
          advanceRef.current();
        }
      } else {
        cycleTimer = 0;
      }

      const target = MODES[modeIndexRef.current];

      // Ease toward target shape
      const ease = Math.min(dt * 4, 1);
      for (let k = 0; k < 5; k++) {
        currentHarmonics[k] += (target.harmonics[k] - currentHarmonics[k]) * ease;
      }
      currentClosed += ((target.closed ? 1 : 0) - currentClosed) * ease;

      // ---- Draw ----
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const amp = 34;

      const displacement = (u: number): number => {
        // u in 0..1 along the string
        let y = 0;
        for (let k = 0; k < 5; k++) {
          const n = k + 1;
          y += currentHarmonics[k] * Math.sin(n * Math.PI * u) * Math.cos((2 + n * 0.9) * t);
        }
        return y * amp;
      };

      ctx.lineWidth = 3;
      ctx.strokeStyle = '#a5b4fc';
      ctx.shadowColor = '#6366f1';
      ctx.shadowBlur = 14;

      const nPts = 160;
      ctx.beginPath();
      if (currentClosed > 0.5) {
        // Closed loop: radial perturbation
        const R = Math.min(w * 0.18, 110);
        for (let i = 0; i <= nPts; i++) {
          const u = i / nPts;
          const th = u * Math.PI * 2;
          const r = R + displacement(u) * 0.9;
          const px = cx + r * Math.cos(th);
          const py = cy + r * Math.sin(th);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
      } else {
        // Open string: horizontal with transverse displacement
        const span = Math.min(w * 0.7, 520);
        for (let i = 0; i <= nPts; i++) {
          const u = i / nPts;
          const px = cx - span / 2 + u * span;
          const py = cy + displacement(u);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Endpoints for open strings
      if (currentClosed <= 0.5) {
        const span = Math.min(w * 0.7, 520);
        ctx.fillStyle = '#e0e7ff';
        for (const u of [0, 1]) {
          ctx.beginPath();
          ctx.arc(cx - span / 2 + u * span, cy + displacement(u), 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Caption
      ctx.fillStyle = '#6b7280';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        currentClosed > 0.5 ? 'closed string (loop)' : 'open string (free endpoints)',
        cx,
        h - 16,
      );
    };

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  const mode = MODES[modeIndex];

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a] relative">
        <canvas ref={canvasRef} className="w-full" style={{ height: 340 }} />
        {/* Particle zoo card */}
        <div className="absolute top-4 left-4 bg-gray-900/85 border border-indigo-500/40 rounded-lg px-4 py-3 max-w-[260px]">
          <div className="text-indigo-300 font-bold text-lg leading-tight">{mode.name}</div>
          <div className="text-xs font-mono text-gray-400 mt-1">
            {mode.spin} · {mode.mass}
          </div>
          <div className="text-xs text-gray-300 mt-2">{mode.role}</div>
        </div>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="flex flex-wrap gap-2">
          {MODES.map((m, i) => (
            <ToggleButton
              pressed={i === modeIndex}
              onPressedChange={() => selectMode(i)}
              key={m.id}
            >
              {m.name}
            </ToggleButton>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={autoCycle}
            onPressedChange={() => setAutoCycle(!autoCycle)}
            size="default"
          >
            {autoCycle ? 'Auto-Cycling…' : 'Auto-Cycle'}
          </ToggleButton>
          <span className="text-xs text-gray-500 font-mono">
            {modeIndex + 1} / {MODES.length} vibration patterns
          </span>
        </div>

        <p className="text-xs text-gray-500">
          One string, many identities. In the Standard Model each particle is a separate
          fundamental object; in string theory they are all the <em>same</em> string playing
          different notes. The mode assignments above are illustrative — the real dictionary
          between vibrations and particles is the subject of the rest of this module.
        </p>
      </div>
    </div>
  );
}
