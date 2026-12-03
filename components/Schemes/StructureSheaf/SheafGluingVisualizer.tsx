'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Interactive sheaf gluing demo.
 * Shows overlapping open sets with local sections (functions).
 * If sections agree on overlaps, they glue to a global section.
 */

interface LocalSection {
  /** Amplitude of the sine wave section on this open set */
  amplitude: number;
  /** Phase offset */
  phase: number;
}

export function SheafGluingVisualizer({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [section1, setSection1] = useState<LocalSection>({ amplitude: 1.0, phase: 0 });
  const [section2, setSection2] = useState<LocalSection>({ amplitude: 1.0, phase: 0 });
  const [section3, setSection3] = useState<LocalSection>({ amplitude: 1.0, phase: 0 });

  // Check if sections agree on overlaps
  const overlap12Match = Math.abs(section1.amplitude - section2.amplitude) < 0.15 &&
    Math.abs(section1.phase - section2.phase) < 0.15;
  const overlap23Match = Math.abs(section2.amplitude - section3.amplitude) < 0.15 &&
    Math.abs(section2.phase - section3.phase) < 0.15;
  const allMatch = overlap12Match && overlap23Match;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const baseY = h * 0.5;
    const amp = 60;

    // Open set regions
    const sets = [
      { start: 0.05, end: 0.42, color: '#f43f5e', label: 'U₁', section: section1 },
      { start: 0.32, end: 0.68, color: '#a78bfa', label: 'U₂', section: section2 },
      { start: 0.58, end: 0.95, color: '#22d3ee', label: 'U₃', section: section3 },
    ];

    // Draw open set backgrounds
    for (const s of sets) {
      ctx.fillStyle = s.color + '10';
      ctx.fillRect(s.start * w, baseY - amp - 40, (s.end - s.start) * w, amp * 2 + 80);

      // Top label
      ctx.fillStyle = s.color;
      ctx.font = 'bold 12px monospace';
      ctx.fillText(s.label, s.start * w + 8, baseY - amp - 48);
    }

    // Overlap regions
    const overlaps = [
      { start: 0.32, end: 0.42, match: overlap12Match, label: 'U₁∩U₂' },
      { start: 0.58, end: 0.68, match: overlap23Match, label: 'U₂∩U₃' },
    ];

    for (const ov of overlaps) {
      ctx.fillStyle = ov.match ? '#10b98120' : '#ef444420';
      ctx.fillRect(ov.start * w, baseY - amp - 40, (ov.end - ov.start) * w, amp * 2 + 80);

      // Overlap label
      ctx.fillStyle = ov.match ? '#10b981' : '#ef4444';
      ctx.font = '10px monospace';
      ctx.fillText(ov.label, ov.start * w + 4, baseY + amp + 55);
      ctx.fillText(ov.match ? '✓ agree' : '✗ disagree', ov.start * w + 4, baseY + amp + 68);
    }

    // Baseline
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.lineTo(w, baseY);
    ctx.stroke();

    // Draw sections on each open set
    for (const s of sets) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();

      const startPx = s.start * w;
      const endPx = s.end * w;

      for (let px = startPx; px <= endPx; px++) {
        const t = (px - startPx) / (endPx - startPx);
        const x = t * Math.PI * 2;
        const y = baseY - s.section.amplitude * amp * Math.sin(x + s.section.phase);

        if (px === startPx) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
      }
      ctx.stroke();
    }

    // Global section (if sections glue)
    if (allMatch) {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 3;
      ctx.setLineDash([]);
      ctx.beginPath();

      const startPx = 0.05 * w;
      const endPx = 0.95 * w;

      for (let px = startPx; px <= endPx; px++) {
        const t = (px - startPx) / (endPx - startPx);
        const x = t * Math.PI * 6; // spans all three sets
        const y = baseY - section1.amplitude * amp * Math.sin(x + section1.phase);

        if (px === startPx) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
      }
      ctx.stroke();
    }

    // Status
    ctx.font = 'bold 14px monospace';
    if (allMatch) {
      ctx.fillStyle = '#10b981';
      ctx.fillText('✓ Sections glue → global section exists', 10, 24);
    } else {
      ctx.fillStyle = '#ef4444';
      ctx.fillText('✗ Sections don\'t agree on overlaps → no global section', 10, 24);
    }

    // Sheaf axiom labels
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    fillMathText(ctx, 'LOCALITY: if s|_{Uᵢ ∩ Uⱼ} = 0 for all j, then s = 0', 10, h - 24);
    fillMathText(ctx, 'GLUING: if sᵢ|_{Uᵢ ∩ Uⱼ} = sⱼ|_{Uᵢ ∩ Uⱼ}, then ∃! global s', 10, h - 10);
  }, [section1, section2, section3, overlap12Match, overlap23Match, allMatch]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-module mb-1">
            Section on U₁
          </label>
          <div className="space-y-2">
            <div>
              <span className="text-xs text-gray-500">Amplitude: {section1.amplitude.toFixed(2)}</span>
              <RangeInput
                min={0.2}
                max={2}
                step={0.05}
                value={section1.amplitude}
                onChange={(e) => setSection1({ ...section1, amplitude: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            <div>
              <span className="text-xs text-gray-500">Phase: {section1.phase.toFixed(2)}</span>
              <RangeInput
                min={-1.5}
                max={1.5}
                step={0.05}
                value={section1.phase}
                onChange={(e) => setSection1({ ...section1, phase: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-violet-600 dark:text-violet-400 mb-1">
            Section on U₂
          </label>
          <div className="space-y-2">
            <div>
              <span className="text-xs text-gray-500">Amplitude: {section2.amplitude.toFixed(2)}</span>
              <RangeInput
                min={0.2}
                max={2}
                step={0.05}
                value={section2.amplitude}
                onChange={(e) => setSection2({ ...section2, amplitude: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            <div>
              <span className="text-xs text-gray-500">Phase: {section2.phase.toFixed(2)}</span>
              <RangeInput
                min={-1.5}
                max={1.5}
                step={0.05}
                value={section2.phase}
                onChange={(e) => setSection2({ ...section2, phase: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-cyan-600 dark:text-cyan-400 mb-1">
            Section on U₃
          </label>
          <div className="space-y-2">
            <div>
              <span className="text-xs text-gray-500">Amplitude: {section3.amplitude.toFixed(2)}</span>
              <RangeInput
                min={0.2}
                max={2}
                step={0.05}
                value={section3.amplitude}
                onChange={(e) => setSection3({ ...section3, amplitude: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            <div>
              <span className="text-xs text-gray-500">Phase: {section3.phase.toFixed(2)}</span>
              <RangeInput
                min={-1.5}
                max={1.5}
                step={0.05}
                value={section3.phase}
                onChange={(e) => setSection3({ ...section3, phase: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <ActionButton
          primary
          tone="emerald"
          onClick={() => {
            setSection1({ amplitude: 1.0, phase: 0 });
            setSection2({ amplitude: 1.0, phase: 0 });
            setSection3({ amplitude: 1.0, phase: 0 });
          }}
        >
          Make compatible (glue ✓)
        </ActionButton>
        <ActionButton
          primary
          onClick={() => {
            setSection1({ amplitude: 1.0, phase: 0 });
            setSection2({ amplitude: 1.5, phase: 0.5 });
            setSection3({ amplitude: 0.7, phase: -0.3 });
          }}
        >
          Make incompatible (no glue ✗)
        </ActionButton>
      </div>

      <canvas
        ref={canvasRef}
        width={700}
        height={400}
        className="w-full rounded-lg border border-border"
      />
    </div>
  );
}
