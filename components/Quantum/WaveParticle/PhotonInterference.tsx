'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Mach-Zehnder Interferometer simulation.
 * A single photon enters, hits a beam splitter, travels two paths,
 * and recombines. Adjusting the phase in one arm changes which detector clicks.
 */
export function PhotonInterference() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);
  const detectionCountsRef = useRef({ d1: 0, d2: 0 });

  const [phase, setPhase] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [d1Count, setD1Count] = useState(0);
  const [d2Count, setD2Count] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 380;

  // Probabilities from Mach-Zehnder with phase difference φ
  const probD1 = Math.cos(phase / 2) ** 2;
  const probD2 = Math.sin(phase / 2) ** 2;

  const reset = useCallback(() => {
    detectionCountsRef.current = { d1: 0, d2: 0 };
    setD1Count(0);
    setD2Count(0);
    setIsRunning(false);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Layout coordinates
    const sourceX = 50, sourceY = 180;
    const bs1X = 180, bs1Y = 180; // Beam splitter 1
    const m1X = 180, m1Y = 60;   // Mirror 1 (top)
    const m2X = 420, m2Y = 180;  // Mirror 2 (bottom)
    const bs2X = 420, bs2Y = 60;  // Beam splitter 2
    const d1X = 560, d1Y = 60;   // Detector 1
    const d2X = 420, d2Y = 280;  // Detector 2 - now goes down from BS2

    // Draw beam paths
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;

    // Source → BS1
    ctx.beginPath();
    ctx.moveTo(sourceX, sourceY);
    ctx.lineTo(bs1X, bs1Y);
    ctx.stroke();

    // Upper path: BS1 → M1 → BS2
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.3)';
    ctx.beginPath();
    ctx.moveTo(bs1X, bs1Y);
    ctx.lineTo(m1X, m1Y);
    ctx.lineTo(bs2X, bs2Y);
    ctx.stroke();

    // Lower path: BS1 → M2 → BS2
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.3)';
    ctx.beginPath();
    ctx.moveTo(bs1X, bs1Y);
    ctx.lineTo(m2X, m2Y);
    ctx.lineTo(bs2X, bs2Y);
    ctx.stroke();

    // BS2 → D1 (right)
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.3)';
    ctx.beginPath();
    ctx.moveTo(bs2X, bs2Y);
    ctx.lineTo(d1X, d1Y);
    ctx.stroke();

    // BS2 → D2 (down)
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)';
    ctx.beginPath();
    ctx.moveTo(bs2X, bs2Y);
    ctx.lineTo(d2X, d2Y);
    ctx.stroke();

    // Draw components
    const drawComponent = (x: number, y: number, label: string, color: string, angle: number = 0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      ctx.fillStyle = color;
      ctx.fillRect(-12, -12, 24, 24);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.strokeRect(-12, -12, 24, 24);

      ctx.restore();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y + 26);
    };

    // Source
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(sourceX, sourceY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('source', sourceX, sourceY + 22);

    // Beam splitters (rotated 45°)
    drawComponent(bs1X, bs1Y, 'BS₁', 'rgba(99, 102, 241, 0.3)', Math.PI / 4);
    drawComponent(bs2X, bs2Y, 'BS₂', 'rgba(99, 102, 241, 0.3)', Math.PI / 4);

    // Mirrors
    drawComponent(m1X, m1Y, 'M₁', 'rgba(148, 163, 184, 0.3)', Math.PI / 4);
    drawComponent(m2X, m2Y, 'M₂', 'rgba(148, 163, 184, 0.3)', Math.PI / 4);

    // Phase shifter on upper path
    const phaseX = (m1X + bs2X) / 2;
    const phaseY = m1Y;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(phaseX, phaseY, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('φ', phaseX, phaseY + 4);
    ctx.font = '10px monospace';
    ctx.fillText(`${(phase / Math.PI).toFixed(2)}π`, phaseX, phaseY + 28);

    // Detectors
    const drawDetector = (x: number, y: number, label: string, count: number, prob: number, color: string) => {
      // Detector box
      ctx.fillStyle = color;
      ctx.fillRect(x - 18, y - 18, 36, 36);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 18, y - 18, 36, 36);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y + 4);

      // Count and probability
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px monospace';
      ctx.fillText(`${count}`, x, y + 32);
      ctx.fillStyle = color.replace('0.4', '1');
      ctx.fillText(`P=${(prob * 100).toFixed(0)}%`, x, y + 44);
    };

    drawDetector(d1X, d1Y, 'D₁', d1Count, probD1, 'rgba(74, 222, 128, 0.4)');
    drawDetector(d2X, d2Y, 'D₂', d2Count, probD2, 'rgba(251, 191, 36, 0.4)');

    // Animated photon travelling through the interferometer
    if (isRunning) {
      const period = 90; // frames per photon journey
      const progress = (t % period) / period;

      // Photon on upper path
      ctx.fillStyle = 'rgba(129, 140, 248, 0.8)';
      if (progress < 0.33) {
        // Source → BS1 → M1
        const p = progress / 0.33;
        const px = bs1X + (m1X - bs1X) * p;
        const py = bs1Y + (m1Y - bs1Y) * p;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (progress < 0.66) {
        // M1 → BS2
        const p = (progress - 0.33) / 0.33;
        const px = m1X + (bs2X - m1X) * p;
        const py = m1Y + (bs2Y - m1Y) * p;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Photon on lower path
      ctx.fillStyle = 'rgba(34, 211, 238, 0.8)';
      if (progress < 0.33) {
        const p = progress / 0.33;
        const px = bs1X + (m2X - bs1X) * p;
        const py = bs1Y + (m2Y - bs1Y) * p;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (progress < 0.66) {
        const p = (progress - 0.33) / 0.33;
        const px = m2X + (bs2X - m2X) * p;
        const py = m2Y + (bs2Y - m2Y) * p;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Detection flash
      if (progress > 0.85 && progress < 0.95) {
        // Determine which detector "clicks"
        const hashVal = Math.floor(t / period);
        // Use a seeded pseudo-random based on frame
        const rand = ((hashVal * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
        if (rand < probD1) {
          ctx.fillStyle = 'rgba(74, 222, 128, 0.6)';
          ctx.beginPath();
          ctx.arc(d1X, d1Y, 20, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(251, 191, 36, 0.6)';
          ctx.beginPath();
          ctx.arc(d2X, d2Y, 20, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Accumulate counts at detection
      if (t % period === period - 1) {
        if (Math.random() < probD1) {
          detectionCountsRef.current.d1++;
        } else {
          detectionCountsRef.current.d2++;
        }
        setD1Count(detectionCountsRef.current.d1);
        setD2Count(detectionCountsRef.current.d2);
      }
    }

    // Path labels
    ctx.fillStyle = 'rgba(129, 140, 248, 0.6)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('upper path', (m1X + bs2X) / 2, m1Y - 20);

    ctx.fillStyle = 'rgba(34, 211, 238, 0.6)';
    ctx.fillText('lower path', (bs1X + m2X) / 2, m2Y + 30);
  }, [phase, isRunning, probD1, probD2, d1Count, d2Count]);

  // Animation loop
  useEffect(() => {
    const loop = () => {
      if (isRunning) {
        timeRef.current++;
      }
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw, isRunning]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={isRunning}
            onPressedChange={() => setIsRunning(!isRunning)}
            tone="rose"
            size="default"
          >
            {isRunning ? 'Pause' : 'Send Photons'}
          </ToggleButton>
          <ActionButton onClick={reset} size="default">
            Reset Counts
          </ActionButton>

          {/* Quick phase presets */}
          <div className="flex gap-1 ml-auto">
            {[0, 0.5, 1, 1.5].map((mult) => (
              <ToggleButton
                pressed={Math.abs(phase - mult * Math.PI) < 0.01}
                onPressedChange={() => setPhase(mult * Math.PI)}
                tone="amber"
                key={mult}
              >
                {mult === 0 ? '0' : `${mult}π`}
              </ToggleButton>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Phase Shift φ = {(phase / Math.PI).toFixed(2)}π
          </label>
          <RangeInput
            min={0}
            max={2 * Math.PI}
            step={0.01}
            value={phase}
            onChange={(e) => setPhase(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <p className="text-sm text-muted-foreground">
          A single photon enters the interferometer and takes <em>both paths simultaneously</em>.
          At φ = 0, constructive interference sends every photon to D₁. At φ = π,
          every photon goes to D₂. In between, the photon&apos;s quantum amplitudes interfere
          to produce a probabilistic mixture.
        </p>
      </div>
    </div>
  );
}
