'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

/**
 * Bell state visualizer.
 * Shows the 4 Bell states as 2-qubit amplitude diagrams with
 * measurement outcome probabilities.
 */

interface BellState {
  name: string;
  ket: string;
  formula: string;
  amplitudes: { state: string; real: number; imag: number }[];
  color: string;
  description: string;
}

const BELL_STATES: BellState[] = [
  {
    name: '|Φ⁺⟩',
    ket: 'Φ+',
    formula: '(|00⟩ + |11⟩) / √2',
    amplitudes: [
      { state: '|00⟩', real: 1 / Math.SQRT2, imag: 0 },
      { state: '|01⟩', real: 0, imag: 0 },
      { state: '|10⟩', real: 0, imag: 0 },
      { state: '|11⟩', real: 1 / Math.SQRT2, imag: 0 },
    ],
    color: '#22d3ee',
    description: 'Maximally entangled: both qubits always agree. If Alice measures 0, Bob gets 0. If Alice measures 1, Bob gets 1.',
  },
  {
    name: '|Φ⁻⟩',
    ket: 'Φ-',
    formula: '(|00⟩ − |11⟩) / √2',
    amplitudes: [
      { state: '|00⟩', real: 1 / Math.SQRT2, imag: 0 },
      { state: '|01⟩', real: 0, imag: 0 },
      { state: '|10⟩', real: 0, imag: 0 },
      { state: '|11⟩', real: -1 / Math.SQRT2, imag: 0 },
    ],
    color: '#818cf8',
    description: 'Same correlations as |Φ⁺⟩ in Z basis, but with a relative phase. The difference shows up in X-basis measurements.',
  },
  {
    name: '|Ψ⁺⟩',
    ket: 'Ψ+',
    formula: '(|01⟩ + |10⟩) / √2',
    amplitudes: [
      { state: '|00⟩', real: 0, imag: 0 },
      { state: '|01⟩', real: 1 / Math.SQRT2, imag: 0 },
      { state: '|10⟩', real: 1 / Math.SQRT2, imag: 0 },
      { state: '|11⟩', real: 0, imag: 0 },
    ],
    color: '#4ade80',
    description: 'Anti-correlated: qubits always disagree. If Alice measures 0, Bob gets 1. If Alice measures 1, Bob gets 0.',
  },
  {
    name: '|Ψ⁻⟩',
    ket: 'Ψ-',
    formula: '(|01⟩ − |10⟩) / √2',
    amplitudes: [
      { state: '|00⟩', real: 0, imag: 0 },
      { state: '|01⟩', real: 1 / Math.SQRT2, imag: 0 },
      { state: '|10⟩', real: -1 / Math.SQRT2, imag: 0 },
      { state: '|11⟩', real: 0, imag: 0 },
    ],
    color: '#f59e0b',
    description: 'The singlet state — rotationally invariant. Anti-correlated in EVERY measurement basis. Used in quantum key distribution.',
  },
];

export function BellStateSelector() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 300;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bs = BELL_STATES[activeIdx];

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Title
    ctx.fillStyle = bs.color;
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(bs.name, WIDTH / 2, 30);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px monospace';
    ctx.fillText(bs.formula, WIDTH / 2, 52);

    // ---- Amplitude bars ----
    const barAreaX = 60;
    const barAreaW = WIDTH - 120;
    const barH = 120;
    const barY = 80;
    const barWidth = barAreaW / 4 - 20;

    for (let i = 0; i < 4; i++) {
      const amp = bs.amplitudes[i];
      const bx = barAreaX + i * (barWidth + 20) + 10;

      // Background
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx, barY, barWidth, barH);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, barY, barWidth, barH);

      // Zero line
      const zeroY = barY + barH / 2;
      ctx.strokeStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(bx, zeroY);
      ctx.lineTo(bx + barWidth, zeroY);
      ctx.stroke();

      // Amplitude bar
      const ampVal = amp.real; // All Bell state amps are real
      const barHeight = Math.abs(ampVal) * (barH / 2 - 5);

      if (Math.abs(ampVal) > 0.001) {
        ctx.fillStyle = ampVal > 0 ? bs.color : '#f87171';
        if (ampVal > 0) {
          ctx.fillRect(bx + 10, zeroY - barHeight, barWidth - 20, barHeight);
        } else {
          ctx.fillRect(bx + 10, zeroY, barWidth - 20, barHeight);
        }

        // Value label
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          `${ampVal > 0 ? '+' : ''}${ampVal.toFixed(3)}`,
          bx + barWidth / 2,
          ampVal > 0 ? zeroY - barHeight - 5 : zeroY + barHeight + 12
        );
      }

      // Probability
      const prob = ampVal * ampVal;
      ctx.fillStyle = prob > 0 ? '#4ade80' : '#475569';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`P=${(prob * 100).toFixed(0)}%`, bx + barWidth / 2, barY + barH + 14);

      // State label
      ctx.fillStyle = prob > 0 ? '#e2e8f0' : '#475569';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(amp.state, bx + barWidth / 2, barY + barH + 32);
    }

    // ---- Circuit to create this state ----
    const circY = barY + barH + 55;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Creation circuit:', 60, circY);

    // Simple circuit diagram
    const cLineY1 = circY + 15;
    const cLineY2 = circY + 40;
    const cStartX = 120;
    const cEndX = 420;

    // Qubit lines
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cStartX, cLineY1);
    ctx.lineTo(cEndX, cLineY1);
    ctx.moveTo(cStartX, cLineY2);
    ctx.lineTo(cEndX, cLineY2);
    ctx.stroke();

    // Input labels
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('|0⟩', cStartX - 8, cLineY1 + 4);

    const inputB = (bs.ket === 'Ψ+' || bs.ket === 'Ψ-') ? '|1⟩' : '|0⟩';
    ctx.fillText(inputB, cStartX - 8, cLineY2 + 4);

    // H gate on qubit 1
    const hX = cStartX + 60;
    ctx.fillStyle = `${bs.color}33`;
    ctx.fillRect(hX - 15, cLineY1 - 15, 30, 30);
    ctx.strokeStyle = bs.color;
    ctx.lineWidth = 1;
    ctx.strokeRect(hX - 15, cLineY1 - 15, 30, 30);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('H', hX, cLineY1 + 5);

    // CNOT
    const cnotX = hX + 80;
    // Control dot
    ctx.fillStyle = bs.color;
    ctx.beginPath();
    ctx.arc(cnotX, cLineY1, 5, 0, Math.PI * 2);
    ctx.fill();
    // Vertical line
    ctx.strokeStyle = bs.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cnotX, cLineY1);
    ctx.lineTo(cnotX, cLineY2);
    ctx.stroke();
    // Target ⊕
    ctx.beginPath();
    ctx.arc(cnotX, cLineY2, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cnotX, cLineY2 - 12);
    ctx.lineTo(cnotX, cLineY2 + 12);
    ctx.moveTo(cnotX - 12, cLineY2);
    ctx.lineTo(cnotX + 12, cLineY2);
    ctx.stroke();

    // Z gate for minus variants
    if (bs.ket === 'Φ-' || bs.ket === 'Ψ-') {
      const zX = cnotX + 70;
      ctx.fillStyle = '#f8717133';
      ctx.fillRect(zX - 15, cLineY1 - 15, 30, 30);
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 1;
      ctx.strokeRect(zX - 15, cLineY1 - 15, 30, 30);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Z', zX, cLineY1 + 5);
    }

    // Output label
    ctx.fillStyle = bs.color;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(bs.name, cEndX + 10, (cLineY1 + cLineY2) / 2 + 4);
  }, [activeIdx]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-3">
        {/* Bell state buttons */}
        <div className="flex flex-wrap gap-2">
          {BELL_STATES.map((bs, i) => (
            <button
              key={bs.ket}
              onClick={() => setActiveIdx(i)}
              className={`px-4 py-2 rounded-md text-sm font-mono font-bold transition-all ${
                activeIdx === i ? 'scale-105 ring-2' : 'hover:scale-105'
              }`}
              style={{
                backgroundColor: activeIdx === i ? `${bs.color}25` : `${bs.color}10`,
                color: bs.color,
                borderWidth: 1,
                borderColor: activeIdx === i ? bs.color : `${bs.color}30`,
              }}
            >
              {bs.name}
            </button>
          ))}
        </div>

        <p className="text-sm text-muted-foreground">
          {BELL_STATES[activeIdx].description}
        </p>
      </div>
    </div>
  );
}
