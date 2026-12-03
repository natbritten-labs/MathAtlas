'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { MASSES, PARTICLE_COLORS } from '@/lib/particle-physics/constants';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 520;

interface CollisionTrack {
  angle: number;
  speed: number;
  curvature: number; // 0 = straight (neutral), positive/negative = curved
  color: string;
  label: string;
  maxLength: number;
  width: number;
  decay: number; // trail fade rate
}

interface CollisionEvent {
  tracks: CollisionTrack[];
  time: number;
  energy: number;
}

const PARTICLE_TYPES = [
  { name: 'e-', color: PARTICLE_COLORS.lepton, charge: -1, mass: MASSES.electron, threshold: 0 },
  { name: 'e+', color: PARTICLE_COLORS.lepton, charge: 1, mass: MASSES.electron, threshold: 0 },
  { name: '\u03BC-', color: '#60a5fa', charge: -1, mass: MASSES.muon, threshold: 0.5 },
  { name: '\u03BC+', color: '#60a5fa', charge: 1, mass: MASSES.muon, threshold: 0.5 },
  { name: '\u03C0+', color: PARTICLE_COLORS.quark, charge: 1, mass: 0.140, threshold: 1 },
  { name: '\u03C0-', color: PARTICLE_COLORS.quark, charge: -1, mass: 0.140, threshold: 1 },
  { name: '\u03C0\u2070', color: '#fbbf24', charge: 0, mass: 0.135, threshold: 1 },
  { name: 'K+', color: '#f97316', charge: 1, mass: 0.494, threshold: 2 },
  { name: 'K-', color: '#f97316', charge: -1, mass: 0.494, threshold: 2 },
  { name: 'p', color: '#ef4444', charge: 1, mass: 0.938, threshold: 5 },
  { name: '\u0100p', color: '#ef4444', charge: -1, mass: 0.938, threshold: 5 },
  { name: '\u03B3', color: '#fde68a', charge: 0, mass: 0, threshold: 0 },
  { name: 'J/\u03C8', color: '#c084fc', charge: 0, mass: MASSES.charm * 2, threshold: 10 },
  { name: 'W+', color: PARTICLE_COLORS.weak, charge: 1, mass: MASSES.wBoson, threshold: 200 },
  { name: 'W-', color: PARTICLE_COLORS.weak, charge: -1, mass: MASSES.wBoson, threshold: 200 },
  { name: 'Z\u2070', color: PARTICLE_COLORS.weak, charge: 0, mass: MASSES.zBoson, threshold: 200 },
  { name: 'H', color: PARTICLE_COLORS.higgs, charge: 0, mass: MASSES.higgs, threshold: 300 },
  { name: 't', color: '#fb923c', charge: 2 / 3, mass: MASSES.top, threshold: 500 },
];

function generateEvent(energy: number): CollisionEvent {
  // More energy = more tracks
  const baseCount = 4 + Math.floor(Math.log2(energy + 1) * 2.5);
  const trackCount = baseCount + Math.floor(Math.random() * baseCount * 0.5);

  const availableParticles = PARTICLE_TYPES.filter((p) => p.threshold <= energy);
  const tracks: CollisionTrack[] = [];

  for (let i = 0; i < trackCount; i++) {
    const ptype = availableParticles[Math.floor(Math.random() * availableParticles.length)];
    const angle = (Math.random() * 2 - 1) * Math.PI; // full spread
    const speed = 1.5 + Math.random() * 3;
    const curvature = ptype.charge === 0 ? 0 : ptype.charge * (0.01 + Math.random() * 0.03);
    const maxLength = 60 + Math.random() * (energy > 100 ? 200 : 140);

    tracks.push({
      angle,
      speed,
      curvature,
      color: ptype.color,
      label: ptype.name,
      maxLength,
      width: 1 + Math.random() * 1.5,
      decay: 0.92 + Math.random() * 0.07,
    });
  }

  return { tracks, time: 0, energy };
}

/**
 * ParticleColliderSim -- Animated collision simulation with expanding particle tracks.
 * Two beams approach from left and right, collide at center, and produce
 * a shower of particle tracks curving in a magnetic field.
 */
export function ParticleColliderSim() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [energy, setEnergy] = useState(91); // GeV, default Z pole
  const [collisionEvent, setCollisionEvent] = useState<CollisionEvent | null>(null);

  // Phase: 'approaching' | 'colliding' | 'expanding'
  const phaseRef = useRef<'approaching' | 'colliding' | 'expanding'>('approaching');
  const beamPosRef = useRef(0); // 0..1 approach progress

  const triggerCollision = useCallback(() => {
    phaseRef.current = 'approaching';
    beamPosRef.current = 0;
    setCollisionEvent(generateEvent(energy));
  }, [energy]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;

    // Start in approaching phase
    if (!collisionEvent) {
      phaseRef.current = 'approaching';
      beamPosRef.current = 0;
    }

    const event = collisionEvent;
    let eventTime = 0;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle radial glow at center
      const bgGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 250);
      bgGlow.addColorStop(0, 'rgba(59, 130, 246, 0.03)');
      bgGlow.addColorStop(1, 'rgba(10, 10, 26, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Draw beam pipe
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(WIDTH, cy);
      ctx.stroke();

      // Beam pipe walls
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.beginPath();
      ctx.moveTo(0, cy - 12);
      ctx.lineTo(WIDTH, cy - 12);
      ctx.moveTo(0, cy + 12);
      ctx.lineTo(WIDTH, cy + 12);
      ctx.stroke();

      // Draw magnetic field indicators (into page)
      ctx.fillStyle = 'rgba(100, 100, 200, 0.05)';
      for (let gx = 50; gx < WIDTH; gx += 80) {
        for (let gy = 80; gy < HEIGHT - 40; gy += 80) {
          ctx.beginPath();
          ctx.arc(gx, gy, 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(100, 100, 200, 0.04)';
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(gx - 4, gy - 4);
          ctx.lineTo(gx + 4, gy + 4);
          ctx.moveTo(gx + 4, gy - 4);
          ctx.lineTo(gx - 4, gy + 4);
          ctx.stroke();
        }
      }

      const phase = phaseRef.current;

      if (phase === 'approaching') {
        beamPosRef.current += 0.02;
        const t = beamPosRef.current;

        if (t < 1) {
          // Left beam (e-)
          const leftX = t * cx;
          drawBeamParticle(ctx, leftX, cy, PARTICLE_COLORS.lepton, time, 1);
          // Trail
          drawBeamTrail(ctx, 0, cy, leftX, cy, PARTICLE_COLORS.lepton, 0.3);

          // Right beam (e+)
          const rightX = WIDTH - t * cx;
          drawBeamParticle(ctx, rightX, cy, '#f43f5e', time, -1);
          drawBeamTrail(ctx, WIDTH, cy, rightX, cy, '#f43f5e', 0.3);

          // Labels
          ctx.fillStyle = 'rgba(59, 130, 246, 0.8)';
          ctx.font = '12px monospace';
          ctx.fillText('e\u207B', leftX - 20, cy - 20);
          ctx.fillStyle = 'rgba(244, 63, 94, 0.8)';
          ctx.fillText('e\u207A', rightX + 8, cy - 20);
        } else {
          phaseRef.current = 'colliding';
        }
      }

      if (phase === 'colliding') {
        // Flash
        const flashAlpha = Math.max(0, 1 - beamPosRef.current + 1);
        if (flashAlpha > 0) {
          const flashGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 100 * (2 - flashAlpha));
          flashGrad.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha * 0.8})`);
          flashGrad.addColorStop(0.3, `rgba(200, 200, 255, ${flashAlpha * 0.4})`);
          flashGrad.addColorStop(1, 'rgba(200, 200, 255, 0)');
          ctx.fillStyle = flashGrad;
          ctx.fillRect(0, 0, WIDTH, HEIGHT);
        }

        beamPosRef.current += 0.04;
        if (beamPosRef.current > 1.3) {
          phaseRef.current = 'expanding';
          eventTime = 0;
        }
      }

      if (phase === 'expanding' && event) {
        eventTime += 0.016;
        const expandT = eventTime * 60; // pixels of expansion

        // Draw each track
        for (const track of event.tracks) {
          const steps = Math.min(Math.floor(expandT / track.speed * 2), Math.floor(track.maxLength));
          if (steps < 2) continue;

          ctx.beginPath();
          ctx.lineWidth = track.width;

          let prevX = cx;
          let prevY = cy;

          for (let s = 0; s < steps; s++) {
            const t = s / track.maxLength;
            const dist = s * track.speed * 0.8;
            // Helical path: angle changes with curvature
            const curAngle = track.angle + track.curvature * s * 2;
            const x = cx + Math.cos(curAngle) * dist;
            const y = cy + Math.sin(curAngle) * dist;

            const alpha = Math.max(0, (1 - t) * Math.pow(track.decay, s * 0.3));

            if (s === 0) {
              ctx.moveTo(x, y);
            } else {
              // Glow effect
              ctx.strokeStyle = track.color + Math.round(alpha * 60).toString(16).padStart(2, '0');
              ctx.lineWidth = track.width + 3;
              ctx.beginPath();
              ctx.moveTo(prevX, prevY);
              ctx.lineTo(x, y);
              ctx.stroke();

              // Core line
              ctx.strokeStyle = track.color + Math.round(alpha * 255).toString(16).padStart(2, '0');
              ctx.lineWidth = track.width;
              ctx.beginPath();
              ctx.moveTo(prevX, prevY);
              ctx.lineTo(x, y);
              ctx.stroke();
            }

            prevX = x;
            prevY = y;
          }
        }

        // Central glow fading
        const centralAlpha = Math.max(0, 0.6 - eventTime * 0.3);
        if (centralAlpha > 0) {
          const cGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30);
          cGlow.addColorStop(0, `rgba(255, 255, 255, ${centralAlpha})`);
          cGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = cGlow;
          ctx.beginPath();
          ctx.arc(cx, cy, 30, 0, Math.PI * 2);
          ctx.fill();
        }

        // Event info
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '11px monospace';
        ctx.fillText(`Tracks: ${event.tracks.length}`, WIDTH - 140, HEIGHT - 40);
        ctx.fillText(`\u221As = ${event.energy} GeV`, WIDTH - 140, HEIGHT - 24);
      }

      // Title
      ctx.fillStyle = 'rgba(59, 130, 246, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('Particle Collider Simulation', 16, 28);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px sans-serif';
      ctx.fillText('e\u207Ae\u207B collision \u2192 particle shower', 16, 46);

      // Energy label
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.fillText(`\u221As = ${energy} GeV`, WIDTH - 140, 28);

      // Collider name
      let colliderName = '';
      if (energy <= 50) colliderName = 'LEP-I range';
      else if (energy <= 209) colliderName = 'LEP-II range';
      else if (energy <= 2000) colliderName = 'Tevatron range';
      else colliderName = 'LHC range';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '10px sans-serif';
      ctx.fillText(colliderName, WIDTH - 140, 44);

      // Legend
      const legendItems = [
        { label: 'Charged (curved)', color: PARTICLE_COLORS.lepton },
        { label: 'Neutral (straight)', color: '#fde68a' },
        { label: 'Hadrons', color: PARTICLE_COLORS.quark },
      ];
      ctx.font = '10px sans-serif';
      legendItems.forEach((item, i) => {
        const ly = HEIGHT - 56 + i * 16;
        ctx.fillStyle = item.color;
        ctx.fillRect(16, ly, 10, 10);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fillText(item.label, 32, ly + 9);
      });

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [collisionEvent, energy]);

  // Auto-trigger first collision
  useEffect(() => {
    const timer = setTimeout(() => triggerCollision(), 100);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex flex-wrap items-center gap-4 text-sm">
        <ActionButton primary tone="blue" onClick={triggerCollision}>
          Collide!
        </ActionButton>
        <label className="text-gray-300 flex items-center gap-2">
          <span className="font-mono text-xs">Energy</span>
          <RangeInput
            min={10}
            max={14000}
            step={10}
            value={energy}
            onChange={(e) => setEnergy(parseInt(e.target.value))}
            className="w-36"
          />
          <span className="text-gray-400 w-20 font-mono text-xs">{energy} GeV</span>
        </label>
        <span className="text-gray-500 text-xs">
          Higher energy = more tracks, heavier particles
        </span>
      </div>
    </div>
  );
}

/** Draw a glowing beam particle */
function drawBeamParticle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  time: number,
  dir: number,
) {
  // Outer glow
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 20);
  glow.addColorStop(0, color + 'aa');
  glow.addColorStop(0.5, color + '33');
  glow.addColorStop(1, color + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 20, 0, Math.PI * 2);
  ctx.fill();

  // Core
  const coreGlow = ctx.createRadialGradient(x, y, 0, x, y, 6);
  coreGlow.addColorStop(0, '#ffffff');
  coreGlow.addColorStop(0.5, color);
  coreGlow.addColorStop(1, color + '00');
  ctx.fillStyle = coreGlow;
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fill();

  // Motion blur / Cherenkov-like ring
  const pulseR = 8 + 3 * Math.sin(time * 10);
  ctx.strokeStyle = color + '44';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x - dir * 5, y, pulseR, 0, Math.PI * 2);
  ctx.stroke();
}

/** Draw a fading beam trail */
function drawBeamTrail(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  alpha: number,
) {
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  grad.addColorStop(0, color + '00');
  grad.addColorStop(0.7, color + Math.round(alpha * 100).toString(16).padStart(2, '0'));
  grad.addColorStop(1, color + Math.round(alpha * 255).toString(16).padStart(2, '0'));
  ctx.strokeStyle = grad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
