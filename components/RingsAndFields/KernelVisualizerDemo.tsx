'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

const SRC_N = 6;
const TGT_N = 3;
const KERNEL = [0, 3];
const EMERALD = '#10b981';

export function KernelVisualizerDemo() {
  const [selectedR, setSelectedR] = useState<number | null>(null);
  const [selectedK, setSelectedK] = useState<number | null>(null);

  const srcElements = useMemo(() => Array.from({ length: SRC_N }, (_, i) => i), []);
  const f = useCallback((a: number) => mod(a, TGT_N), []);
  const isKernel = useCallback((a: number) => KERNEL.includes(a), []);

  const product = useMemo(() => {
    if (selectedR === null || selectedK === null) return null;
    const val = mod(selectedR * selectedK, SRC_N);
    return { value: val, inKernel: isKernel(val) };
  }, [selectedR, selectedK, isKernel]);

  const additionCheck = useMemo(() => {
    const results: { a: number; b: number; sum: number; inK: boolean }[] = [];
    for (const a of KERNEL) {
      for (const b of KERNEL) {
        const sum = mod(a + b, SRC_N);
        results.push({ a, b, sum, inK: isKernel(sum) });
      }
    }
    return results;
  }, [isKernel]);

  const W = 620;
  const H = 300;
  const srcCx = 130;
  const tgtCx = 490;
  const cy = 140;
  const srcR = 85;
  const tgtR = 65;

  const pos = (cx: number, r: number, i: number, n: number) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxWidth: W }}>
        <rect width={W} height={H} fill="transparent" />
        <text x={srcCx} y={24} textAnchor="middle" fill={EMERALD} fontSize={14} fontWeight="bold">Z/6Z</text>
        <text x={tgtCx} y={24} textAnchor="middle" fill={EMERALD} fontSize={14} fontWeight="bold">Z/3Z</text>
        <text x={310} y={cy - 10} textAnchor="middle" fill="#9ca3af" fontSize={12}>f(a) = a mod 3</text>
        <text x={310} y={cy + 8} textAnchor="middle" fill="#9ca3af" fontSize={11}>→</text>

        {/* Arrows from source to target */}
        {srcElements.map(a => {
          const s = pos(srcCx, srcR, a, SRC_N);
          const t = pos(tgtCx, tgtR, f(a), TGT_N);
          return (
            <line key={`arr-${a}`} x1={s.x + 14} y1={s.y} x2={t.x - 14} y2={t.y}
              stroke={isKernel(a) ? '#ef4444' : '#4b5563'} strokeWidth={1} opacity={0.4}
              strokeDasharray={isKernel(a) ? '4 3' : 'none'} />
          );
        })}

        {/* Source ring */}
        <circle cx={srcCx} cy={cy} r={srcR + 18} fill="none" stroke="#374151" strokeWidth={1} strokeDasharray="4 4" />
        {srcElements.map(a => {
          const p = pos(srcCx, srcR, a, SRC_N);
          const inK = isKernel(a);
          const isSelR = selectedR === a;
          const isSelK = selectedK === a;
          return (
            <g key={`src-${a}`} onClick={() => inK ? setSelectedK(a) : setSelectedR(a)} className="cursor-pointer">
              <circle cx={p.x} cy={p.y} r={18}
                fill={inK ? '#7f1d1d' : (isSelR ? '#065f46' : '#1f2937')}
                stroke={isSelR || isSelK ? '#fbbf24' : inK ? '#ef4444' : '#4b5563'} strokeWidth={isSelR || isSelK ? 3 : 2} />
              <text x={p.x} y={p.y + 1} textAnchor="middle" dominantBaseline="central"
                fill="#e5e7eb" fontSize={13} fontWeight="bold">{a}</text>
              {inK && (
                <text x={p.x} y={p.y - 22} textAnchor="middle" fill="#ef4444" fontSize={8} fontWeight="bold">ker</text>
              )}
            </g>
          );
        })}

        {/* Target ring */}
        <circle cx={tgtCx} cy={cy} r={tgtR + 18} fill="none" stroke="#374151" strokeWidth={1} strokeDasharray="4 4" />
        {Array.from({ length: TGT_N }, (_, b) => {
          const p = pos(tgtCx, tgtR, b, TGT_N);
          const isImage0 = b === 0;
          return (
            <g key={`tgt-${b}`}>
              <circle cx={p.x} cy={p.y} r={18}
                fill={isImage0 ? '#7f1d1d' : '#1f2937'}
                stroke={isImage0 ? '#ef4444' : '#4b5563'} strokeWidth={2} />
              <text x={p.x} y={p.y + 1} textAnchor="middle" dominantBaseline="central"
                fill="#e5e7eb" fontSize={13} fontWeight="bold">{b}</text>
            </g>
          );
        })}

        {/* Product highlight */}
        {product !== null && (
          <g>
            <circle cx={pos(srcCx, srcR, product.value, SRC_N).x} cy={pos(srcCx, srcR, product.value, SRC_N).y}
              r={22} fill="none" stroke="#fbbf24" strokeWidth={2.5} strokeDasharray="3 2" />
            <text x={310} y={cy + 30} textAnchor="middle" fill="#fbbf24" fontSize={11} fontWeight="bold">
              {selectedR}·{selectedK} = {product.value} mod 6
              {product.inKernel ? ' \u2208 ker(f) \u2713' : ' \u2209 ker(f) \u2717'}
            </text>
          </g>
        )}

        <text x={W / 2} y={H - 12} textAnchor="middle" fill={EMERALD} fontSize={12} fontWeight="bold">
          ker(f) = {'{'}0, 3{'}'} = ⟨3⟩ = ideal generated by 3
        </text>
      </svg>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <p className="text-sm font-semibold text-foreground">Verify ker(f) is an ideal</p>
        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <p className="font-medium text-muted-foreground mb-1">Closed under addition:</p>
            {additionCheck.map((c, i) => (
              <p key={i} className={c.inK ? 'text-emerald-500' : 'text-red-500'}>
                {c.a} + {c.b} = {c.sum} {c.inK ? '\u2713' : '\u2717'}
              </p>
            ))}
          </div>
          <div>
            <p className="font-medium text-muted-foreground mb-1">Absorbs multiplication:</p>
            <p className="text-gray-400">Click r ∈ Z/6Z (non-red), then k ∈ ker(f) (red) to check r·k ∈ ker(f)</p>
            {product && (
              <p className={product.inKernel ? 'text-emerald-500 mt-1 font-bold' : 'text-red-500 mt-1 font-bold'}>
                {selectedR}·{selectedK} = {product.value} {product.inKernel ? '\u2208 ker(f) \u2713' : '\u2209 ker(f) \u2717'}
              </p>
            )}
          </div>
        </div>
        <ActionButton onClick={() => { setSelectedR(null); setSelectedK(null); }} size="default">
          Clear Selection
        </ActionButton>
      </div>
    </div>
  );
}
