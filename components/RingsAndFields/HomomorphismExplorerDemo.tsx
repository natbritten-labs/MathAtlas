'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

interface Target { n: number; label: string }

const TARGETS: Target[] = [
  { n: 3, label: 'Z/3Z' },
  { n: 2, label: 'Z/2Z' },
];

const SRC_N = 6;
const EMERALD = '#10b981';
const RED = '#ef4444';

export function HomomorphismExplorerDemo() {
  const [targetIdx, setTargetIdx] = useState(0);
  const target = TARGETS[targetIdx];
  const [mapping, setMapping] = useState<(number | null)[]>(Array(SRC_N).fill(null));

  const srcElements = useMemo(() => Array.from({ length: SRC_N }, (_, i) => i), []);
  const tgtElements = useMemo(() => Array.from({ length: target.n }, (_, i) => i), [target.n]);

  const resetMapping = useCallback(() => setMapping(Array(SRC_N).fill(null)), []);

  const setCanonical = useCallback(() => {
    setMapping(srcElements.map(a => mod(a, target.n)));
  }, [srcElements, target.n]);

  const cycleTarget = useCallback((srcEl: number) => {
    setMapping(prev => {
      const next = [...prev];
      const cur = next[srcEl];
      next[srcEl] = cur === null ? 0 : cur + 1 >= target.n ? null : cur + 1;
      return next;
    });
  }, [target.n]);

  const allDefined = mapping.every(v => v !== null);

  const checks = useMemo(() => {
    if (!allDefined) return { addOk: null, mulOk: null, violations: [] as string[] };
    const f = mapping as number[];
    const violations: string[] = [];
    let addOk = true;
    let mulOk = true;
    for (let a = 0; a < SRC_N; a++) {
      for (let b = 0; b < SRC_N; b++) {
        const lhsAdd = f[mod(a + b, SRC_N)];
        const rhsAdd = mod(f[a] + f[b], target.n);
        if (lhsAdd !== rhsAdd) {
          addOk = false;
          if (violations.length < 3)
            violations.push(`f(${a}+${b}) = f(${mod(a + b, SRC_N)}) = ${lhsAdd}, but f(${a})+f(${b}) = ${rhsAdd}`);
        }
        const lhsMul = f[mod(a * b, SRC_N)];
        const rhsMul = mod(f[a] * f[b], target.n);
        if (lhsMul !== rhsMul) {
          mulOk = false;
          if (violations.length < 3)
            violations.push(`f(${a}\u00B7${b}) = f(${mod(a * b, SRC_N)}) = ${lhsMul}, but f(${a})\u00B7f(${b}) = ${rhsMul}`);
        }
      }
    }
    return { addOk, mulOk, violations };
  }, [mapping, allDefined, target.n]);

  const isHom = checks.addOk === true && checks.mulOk === true;
  const W = 620;
  const H = 260;
  const srcCx = 140;
  const tgtCx = 480;
  const cy = 130;
  const srcR = 80;
  const tgtR = 60;

  const elPos = (cx: number, r: number, i: number, n: number) => {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxWidth: W }}>
        <rect width={W} height={H} fill="transparent" />
        <text x={srcCx} y={24} textAnchor="middle" fill="#10b981" fontSize={14} fontWeight="bold">Z/6Z</text>
        <text x={tgtCx} y={24} textAnchor="middle" fill="#10b981" fontSize={14} fontWeight="bold">{target.label}</text>
        <circle cx={srcCx} cy={cy} r={srcR + 16} fill="none" stroke="#374151" strokeWidth={1} strokeDasharray="4 4" />
        <circle cx={tgtCx} cy={cy} r={tgtR + 16} fill="none" stroke="#374151" strokeWidth={1} strokeDasharray="4 4" />
        {/* Arrows for defined mappings */}
        {srcElements.map(a => {
          if (mapping[a] === null) return null;
          const src = elPos(srcCx, srcR, a, SRC_N);
          const tgt = elPos(tgtCx, tgtR, mapping[a]!, target.n);
          return (
            <line key={`arrow-${a}`} x1={src.x} y1={src.y} x2={tgt.x} y2={tgt.y}
              stroke={isHom ? EMERALD : allDefined ? RED : '#6b7280'} strokeWidth={1.5} opacity={0.5}
              markerEnd="url(#arrowhead)" />
          );
        })}
        <defs>
          <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="#6b7280" />
          </marker>
        </defs>
        {/* Source elements */}
        {srcElements.map(a => {
          const pos = elPos(srcCx, srcR, a, SRC_N);
          const defined = mapping[a] !== null;
          return (
            <g key={`src-${a}`} onClick={() => cycleTarget(a)} className="cursor-pointer">
              <circle cx={pos.x} cy={pos.y} r={18} fill={defined ? '#065f46' : '#1f2937'}
                stroke={defined ? EMERALD : '#4b5563'} strokeWidth={2} />
              <text x={pos.x} y={pos.y + 1} textAnchor="middle" dominantBaseline="central"
                fill="#e5e7eb" fontSize={13} fontWeight="bold">{a}</text>
              {defined && (
                <text x={pos.x} y={pos.y + 14} textAnchor="middle" fill={EMERALD} fontSize={8}>
                  →{mapping[a]}
                </text>
              )}
            </g>
          );
        })}
        {/* Target elements */}
        {tgtElements.map(b => {
          const pos = elPos(tgtCx, tgtR, b, target.n);
          return (
            <g key={`tgt-${b}`}>
              <circle cx={pos.x} cy={pos.y} r={18} fill="#1f2937" stroke="#4b5563" strokeWidth={2} />
              <text x={pos.x} y={pos.y + 1} textAnchor="middle" dominantBaseline="central"
                fill="#e5e7eb" fontSize={13} fontWeight="bold">{b}</text>
            </g>
          );
        })}
        {/* Status */}
        {allDefined && (
          <text x={W / 2} y={H - 10} textAnchor="middle" fontSize={13} fontWeight="bold"
            fill={isHom ? EMERALD : RED}>
            {isHom ? '\u2713 Valid Homomorphism' : '\u2717 Not a Homomorphism'}
          </text>
        )}
        {!allDefined && (
          <text x={W / 2} y={H - 10} textAnchor="middle" fontSize={12} fill="#9ca3af">
            Click source elements to assign targets
          </text>
        )}
      </svg>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-2">
          {TARGETS.map((t, i) => (
            <ToggleButton
              pressed={i === targetIdx}
              onPressedChange={() => { setTargetIdx(i); resetMapping(); }}
              size="default"
              key={t.label}
            >Target: {t.label}</ToggleButton>
          ))}
          <ActionButton onClick={setCanonical} size="default">
            Canonical Projection
          </ActionButton>
          <ActionButton onClick={resetMapping} size="default">
            Reset
          </ActionButton>
        </div>
        {allDefined && checks.addOk !== null && (
          <div className="text-xs space-y-1">
            <p className={checks.addOk ? 'text-emerald-500' : 'text-red-500'}>
              {checks.addOk ? '\u2713' : '\u2717'} Preserves addition: f(a+b) = f(a)+f(b)
            </p>
            <p className={checks.mulOk ? 'text-emerald-500' : 'text-red-500'}>
              {checks.mulOk ? '\u2713' : '\u2717'} Preserves multiplication: f(a·b) = f(a)·f(b)
            </p>
            {checks.violations.length > 0 && (
              <div className="text-red-400 mt-1">
                {checks.violations.map((v, i) => <p key={i}>{v}</p>)}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
