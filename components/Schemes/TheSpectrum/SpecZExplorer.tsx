'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31];

export function SpecZExplorer({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedN, setSelectedN] = useState(6);
  const [hoveredPrime, setHoveredPrime] = useState<number | null>(null);
  const [showGenericPoint, setShowGenericPoint] = useState(true);

  const closedPrimes = PRIMES.filter(p => selectedN % p === 0);
  const openPrimes = PRIMES.filter(p => selectedN % p !== 0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const baseY = h * 0.7;
    const startX = 60;
    const spacing = (w - 120) / (PRIMES.length - 1);

    // D(n) region — open set background
    if (openPrimes.length > 0) {
      ctx.fillStyle = '#10b98120';
      ctx.fillRect(0, baseY - 50, w, 100);

      // Open set border
      ctx.strokeStyle = '#10b98140';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(4, baseY - 50, w - 8, 100);
      ctx.setLineDash([]);

      ctx.fillStyle = '#10b981';
      ctx.font = '13px monospace';
      ctx.fillText(`D(${selectedN}) = Spec(Z) \\ V(${selectedN})`, 14, baseY + 64);
      ctx.fillStyle = '#10b98180';
      ctx.font = '11px monospace';
      ctx.fillText('[open set — complement of V]', 14, baseY + 80);
    }

    // V(n) highlights — closed set halos
    for (const p of closedPrimes) {
      const idx = PRIMES.indexOf(p);
      const x = startX + idx * spacing;

      // Bright red halo
      const grad = ctx.createRadialGradient(x, baseY, 8, x, baseY, 32);
      grad.addColorStop(0, '#ef444450');
      grad.addColorStop(1, '#ef444400');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, baseY, 32, 0, Math.PI * 2);
      ctx.fill();

      // Red ring
      ctx.strokeStyle = '#ef444460';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, baseY, 24, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Base line
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX - 20, baseY);
    ctx.lineTo(w - 20, baseY);
    ctx.stroke();

    // "..." at end
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('···', w - 24, baseY + 6);

    // Generic point (0)
    if (showGenericPoint) {
      const genY = h * 0.28;

      // Encompassing region — more visible
      ctx.fillStyle = '#fb718518';
      ctx.beginPath();
      ctx.ellipse(w / 2, (genY + baseY) / 2, w / 2 - 20, (baseY - genY) / 2 + 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fb718550';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(w / 2, (genY + baseY) / 2, w / 2 - 20, (baseY - genY) / 2 + 20, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Connection lines — more visible
      ctx.strokeStyle = '#fb718530';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < PRIMES.length; i++) {
        const x = startX + i * spacing;
        ctx.beginPath();
        ctx.moveTo(w / 2, genY + 14);
        ctx.lineTo(x, baseY - 14);
        ctx.stroke();
      }

      // Generic point glow
      const genGrad = ctx.createRadialGradient(w / 2, genY, 0, w / 2, genY, 30);
      genGrad.addColorStop(0, '#fb718540');
      genGrad.addColorStop(1, '#fb718500');
      ctx.fillStyle = genGrad;
      ctx.beginPath();
      ctx.arc(w / 2, genY, 30, 0, Math.PI * 2);
      ctx.fill();

      // Generic point dot
      ctx.beginPath();
      ctx.arc(w / 2, genY, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#fb7185';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // "(0)" label inside
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('(0)', w / 2, genY + 4);
      ctx.textAlign = 'left';

      // Label
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('Generic Point', w / 2 + 20, genY - 12);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px monospace';
      ctx.fillText('Closure = all of Spec(Z)', w / 2 + 20, genY + 6);

      const inOpen = selectedN !== 0;
      if (inOpen) {
        ctx.fillStyle = '#10b981';
        ctx.font = '12px monospace';
        ctx.fillText(`∈ D(${selectedN}) ✓`, w / 2 + 20, genY + 22);
      }
    }

    // Prime points
    for (let i = 0; i < PRIMES.length; i++) {
      const p = PRIMES[i];
      const x = startX + i * spacing;
      const inClosed = closedPrimes.includes(p);
      const isHovered = hoveredPrime === p;

      // Hover glow
      if (isHovered) {
        const grad = ctx.createRadialGradient(x, baseY, 0, x, baseY, 28);
        grad.addColorStop(0, '#f4364850');
        grad.addColorStop(1, '#f4364800');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, baseY, 28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Point — bigger, bolder
      const radius = isHovered ? 13 : 11;
      ctx.beginPath();
      ctx.arc(x, baseY, radius, 0, Math.PI * 2);
      ctx.fillStyle = inClosed ? '#ef4444' : '#f43f5e';
      ctx.fill();
      ctx.strokeStyle = isHovered ? '#fff' : '#ffffff60';
      ctx.lineWidth = isHovered ? 2.5 : 1.5;
      ctx.stroke();

      // Prime number inside the dot
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${p > 9 ? '10' : '12'}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(String(p), x, baseY + (p > 9 ? 4 : 4));
      ctx.textAlign = 'left';

      // Label below
      ctx.fillStyle = inClosed ? '#ef4444' : '#e2e8f0';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`(${p})`, x, baseY + 30);
      ctx.textAlign = 'left';

      // V(n) membership
      if (inClosed) {
        ctx.fillStyle = '#ef4444';
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`∈ V(${selectedN})`, x, baseY + 44);
        ctx.textAlign = 'left';
      }
    }

    // Title
    ctx.fillStyle = '#f1f5f9';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('Spec(ℤ)', 14, 30);

    // V(n) info at bottom
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '13px monospace';
    ctx.fillText(`V(${selectedN}) = { primes dividing ${selectedN} }`, 14, h - 22);
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(
      `= { ${closedPrimes.map(p => `(${p})`).join(', ') || '∅'} }`,
      14, h - 6
    );
  }, [selectedN, hoveredPrime, showGenericPoint, closedPrimes, openPrimes]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const my = (e.clientY - rect.top) * (canvas.height / rect.height);

    const baseY = canvas.height * 0.7;
    const startX = 60;
    const spacing = (canvas.width - 120) / (PRIMES.length - 1);

    let found: number | null = null;
    for (let i = 0; i < PRIMES.length; i++) {
      const x = startX + i * spacing;
      if (Math.abs(mx - x) < 20 && Math.abs(my - baseY) < 20) {
        found = PRIMES[i];
        break;
      }
    }
    setHoveredPrime(found);
  }, []);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            V(n) / D(n) for n = {selectedN}
          </label>
          <RangeInput
            min={1}
            max={210}
            step={1}
            value={selectedN}
            onChange={(e) => setSelectedN(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="flex gap-2">
          {[6, 30, 210, 1, 0].map(n => (
            <ToggleButton
              pressed={selectedN === n}
              onPressedChange={() => setSelectedN(n)}
              key={n}
              className="font-mono"
            >
              {n === 0 ? 'V(0)' : `n=${n}`}
            </ToggleButton>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox" checked={showGenericPoint}
            onChange={(e) => setShowGenericPoint(e.target.checked)}
            className="rounded border-gray-300 text-rose-600 focus:ring-rose-500"
          />
          Generic point (0)
        </label>
      </div>

      <canvas
        ref={canvasRef}
        width={700}
        height={450}
        onMouseMove={handleMouseMove}
        className="w-full rounded-lg border border-border cursor-crosshair"
      />

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-primary/10 rounded-md p-3 border border-primary/30">
          <div className="text-[10px] font-mono text-rose-500 dark:text-rose-400 uppercase tracking-wider mb-1">Closed set</div>
          <div className="font-mono text-sm text-module">
            V({selectedN}) = {'{'}{closedPrimes.map(p => `(${p})`).join(', ') || '∅'}{'}'}
          </div>
          <div className="text-xs text-module mt-1">
            Primes dividing {selectedN}
          </div>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-950 rounded-md p-3 border border-emerald-200 dark:border-emerald-800">
          <div className="text-[10px] font-mono text-emerald-500 dark:text-emerald-400 uppercase tracking-wider mb-1">Open set</div>
          <div className="font-mono text-sm text-emerald-700 dark:text-emerald-300">
            D({selectedN}) = Spec(Z) \ V({selectedN})
          </div>
          <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
            {openPrimes.length} visible primes + generic point{selectedN === 0 ? ' (empty!)' : ''}
          </div>
        </div>
      </div>
    </div>
  );
}
