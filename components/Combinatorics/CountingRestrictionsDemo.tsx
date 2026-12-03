'use client';

import React, { useState, useMemo } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

export function CountingRestrictionsDemo() {
  const [letters, setLetters] = useState(3);
  const [digits, setDigits] = useState(4);
  const [allowRepeat, setAllowRepeat] = useState(true);

  const totalSlots = letters + digits;

  const factors = useMemo(() => {
    const f: { value: number; label: string }[] = [];
    for (let i = 0; i < letters; i++) {
      const base = 26;
      const val = allowRepeat ? base : base - i;
      f.push({ value: val, label: allowRepeat ? '26' : `${val}` });
    }
    for (let i = 0; i < digits; i++) {
      const base = 10;
      const val = allowRepeat ? base : base - i;
      f.push({ value: Math.max(val, 1), label: allowRepeat ? '10' : `${Math.max(val, 1)}` });
    }
    return f;
  }, [letters, digits, allowRepeat]);

  const total = useMemo(() => {
    return factors.reduce((acc, f) => acc * f.value, 1);
  }, [factors]);

  const plateW = 440;
  const plateH = 80;
  const slotW = totalSlots > 0 ? Math.min(48, (plateW - 40) / totalSlots) : 40;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex items-center justify-center py-6 bg-[#0a0a1a]">
        <svg
          width={plateW}
          height={plateH + 120}
          viewBox={`0 0 ${plateW} ${plateH + 120}`}
          className="max-w-full"
        >
          {/* Plate background */}
          <rect x={10} y={10} width={plateW - 20} height={plateH} rx={10}
            fill="#1f2937" stroke="#f97316" strokeWidth={2} />
          <text x={plateW / 2} y={plateH + 4} textAnchor="middle"
            fill="#9ca3af" fontSize={11}>
            {totalSlots === 0 ? 'Add slots below' : 'License Plate Format'}
          </text>

          {/* Slots */}
          {Array.from({ length: totalSlots }, (_, i) => {
            const isLetter = i < letters;
            const xOff = (plateW - totalSlots * (slotW + 4)) / 2;
            const x = xOff + i * (slotW + 4);
            return (
              <g key={i}>
                <rect x={x} y={22} width={slotW} height={plateH - 26} rx={4}
                  fill={isLetter ? 'rgba(59,130,246,0.15)' : 'rgba(16,185,129,0.15)'}
                  stroke={isLetter ? '#3b82f6' : '#10b981'} strokeWidth={1.5} />
                <text x={x + slotW / 2} y={52} textAnchor="middle"
                  fill={isLetter ? '#60a5fa' : '#34d399'} fontSize={18} fontWeight="bold">
                  {isLetter ? 'A' : '0'}
                </text>
                <text x={x + slotW / 2} y={72} textAnchor="middle"
                  fill="#6b7280" fontSize={9}>
                  {isLetter ? 'letter' : 'digit'}
                </text>
              </g>
            );
          })}

          {/* Multiplication formula */}
          {factors.length > 0 && (
            <text x={plateW / 2} y={plateH + 36} textAnchor="middle"
              fill="#e5e7eb" fontSize={14} fontFamily="monospace">
              {factors.map(f => f.label).join(' × ')}
            </text>
          )}
          {factors.length > 0 && (
            <text x={plateW / 2} y={plateH + 58} textAnchor="middle"
              fill="#f97316" fontSize={16} fontWeight="bold" fontFamily="monospace">
              = {total.toLocaleString()} combinations
            </text>
          )}

          {/* Repetition label */}
          <text x={plateW / 2} y={plateH + 80} textAnchor="middle"
            fill="#9ca3af" fontSize={11}>
            {allowRepeat ? 'With repetition allowed' : 'Without repetition (each used once)'}
          </text>

          {/* Explanation for no-repeat */}
          {!allowRepeat && factors.length > 0 && (
            <text x={plateW / 2} y={plateH + 98} textAnchor="middle"
              fill="#6b7280" fontSize={10}>
              Each successive slot has one fewer choice available
            </text>
          )}
        </svg>
      </div>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-6 items-center">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            Letters:
            <RangeInput
              min={0}
              max={4}
              value={letters}
              onChange={e => setLetters(Number(e.target.value))}
              className="w-24"
            />
            <span className="font-mono font-bold text-blue-500 w-4">{letters}</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            Digits:
            <RangeInput
              min={0}
              max={4}
              value={digits}
              onChange={e => setDigits(Number(e.target.value))}
              className="w-24"
            />
            <span className="font-mono font-bold text-emerald-500 w-4">{digits}</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
            <input type="checkbox" checked={allowRepeat}
              onChange={e => setAllowRepeat(e.target.checked)}
              className="accent-primary" />
            Allow repetition
          </label>
        </div>
        <p className="text-xs text-muted-foreground">
          Each letter slot has 26 choices (A-Z) and each digit slot has 10 choices (0-9).
          Without repetition, available choices decrease per slot.
        </p>
      </div>
    </div>
  );
}
