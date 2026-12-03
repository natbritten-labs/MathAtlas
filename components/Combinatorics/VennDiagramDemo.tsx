'use client';

import React, { useState, useMemo } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

export function VennDiagramDemo() {
  const [mode, setMode] = useState<2 | 3>(2);
  const [a, setA] = useState(10);
  const [b, setB] = useState(8);
  const [c, setC] = useState(6);
  const [ab, setAB] = useState(3);
  const [ac, setAC] = useState(2);
  const [bc, setBC] = useState(2);
  const [abc, setABC] = useState(1);

  // Clamp intersections
  const abClamped = Math.min(ab, a, b);
  const acClamped = mode === 3 ? Math.min(ac, a, c) : 0;
  const bcClamped = mode === 3 ? Math.min(bc, b, c) : 0;
  const abcClamped = mode === 3 ? Math.min(abc, abClamped, acClamped, bcClamped) : 0;

  const regions = useMemo(() => {
    if (mode === 2) {
      const onlyA = a - abClamped;
      const onlyB = b - abClamped;
      const union = a + b - abClamped;
      return { onlyA, onlyB, onlyC: 0, abOnly: abClamped, acOnly: 0, bcOnly: 0, abc: 0, union };
    }
    const abOnly = abClamped - abcClamped;
    const acOnly = acClamped - abcClamped;
    const bcOnly = bcClamped - abcClamped;
    const onlyA = a - abOnly - acOnly - abcClamped;
    const onlyB = b - abOnly - bcOnly - abcClamped;
    const onlyC = c - acOnly - bcOnly - abcClamped;
    const union = a + b + c - abClamped - acClamped - bcClamped + abcClamped;
    return { onlyA, onlyB, onlyC, abOnly, acOnly, bcOnly, abc: abcClamped, union };
  }, [mode, a, b, c, abClamped, acClamped, bcClamped, abcClamped]);

  const svgW = 500;
  const svgH = 360;
  const cx = svgW / 2;
  const cy = mode === 2 ? svgH / 2 : svgH / 2 - 10;
  const r = 100;
  const offset = 55;

  // Circle centers
  const cA = { x: cx - offset, y: cy };
  const cB = { x: cx + offset, y: cy };
  const cC = { x: cx, y: cy + offset * 0.9 };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="bg-[#0a0a1a] p-4 flex flex-col items-center">
        <svg width={svgW} height={svgH} style={{ maxWidth: '100%' }}>
          {/* Set circles */}
          <circle cx={cA.x} cy={cA.y} r={r} fill="#f9731640" stroke="#f97316" strokeWidth={2} />
          <circle cx={cB.x} cy={cB.y} r={r} fill="#3b82f640" stroke="#3b82f6" strokeWidth={2} />
          {mode === 3 && (
            <circle cx={cC.x} cy={cC.y} r={r} fill="#10b98140" stroke="#10b981" strokeWidth={2} />
          )}

          {/* Labels */}
          <text x={cA.x - r + 15} y={cA.y - r + 20} fill="#f97316" fontSize={14} fontWeight="bold">A</text>
          <text x={cB.x + r - 25} y={cB.y - r + 20} fill="#3b82f6" fontSize={14} fontWeight="bold">B</text>
          {mode === 3 && (
            <text x={cC.x} y={cC.y + r - 5} fill="#10b981" fontSize={14} fontWeight="bold" textAnchor="middle">C</text>
          )}

          {/* Region values */}
          {/* Only A */}
          <text x={cA.x - 40} y={cA.y + 5} fill="#e5e7eb" fontSize={16} fontWeight="bold" textAnchor="middle">
            {regions.onlyA}
          </text>
          {/* Only B */}
          <text x={cB.x + 40} y={cB.y + 5} fill="#e5e7eb" fontSize={16} fontWeight="bold" textAnchor="middle">
            {regions.onlyB}
          </text>
          {/* A∩B */}
          <text x={cx} y={mode === 2 ? cy + 5 : cy - 25} fill="#fbbf24" fontSize={16} fontWeight="bold" textAnchor="middle">
            {mode === 2 ? abClamped : regions.abOnly}
          </text>

          {mode === 3 && (
            <>
              {/* Only C */}
              <text x={cC.x} y={cC.y + 40} fill="#e5e7eb" fontSize={16} fontWeight="bold" textAnchor="middle">
                {regions.onlyC}
              </text>
              {/* A∩C */}
              <text x={cx - 45} y={cy + 40} fill="#fbbf24" fontSize={14} fontWeight="bold" textAnchor="middle">
                {regions.acOnly}
              </text>
              {/* B∩C */}
              <text x={cx + 45} y={cy + 40} fill="#fbbf24" fontSize={14} fontWeight="bold" textAnchor="middle">
                {regions.bcOnly}
              </text>
              {/* A∩B∩C */}
              <text x={cx} y={cy + 15} fill="#ef4444" fontSize={15} fontWeight="bold" textAnchor="middle">
                {regions.abc}
              </text>
            </>
          )}

          {/* Formula */}
          <text x={cx} y={svgH - 20} fill="#9ca3af" fontSize={12} textAnchor="middle" fontFamily="monospace">
            {mode === 2
              ? `|A∪B| = ${a} + ${b} - ${abClamped} = ${regions.union}`
              : `|A∪B∪C| = ${a}+${b}+${c} - ${abClamped}-${acClamped}-${bcClamped} + ${abcClamped} = ${regions.union}`}
          </text>
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex gap-3 mb-2">
          <ToggleButton pressed={mode === 2} onPressedChange={() => setMode(2)} size="default">
            2 Sets
          </ToggleButton>
          <ToggleButton pressed={mode === 3} onPressedChange={() => setMode(3)} size="default">
            3 Sets
          </ToggleButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            |A|: <RangeInput min={0} max={20} value={a} onChange={e => setA(Number(e.target.value))} className="w-20" />
            <span className="font-mono font-bold text-orange-500 w-5">{a}</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            |B|: <RangeInput min={0} max={20} value={b} onChange={e => setB(Number(e.target.value))} className="w-20" />
            <span className="font-mono font-bold text-orange-500 w-5">{b}</span>
          </label>
          {mode === 3 && (
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              |C|: <RangeInput min={0} max={20} value={c} onChange={e => setC(Number(e.target.value))} className="w-20" />
              <span className="font-mono font-bold text-orange-500 w-5">{c}</span>
            </label>
          )}
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            |A∩B|: <RangeInput min={0} max={Math.min(a, b)} value={abClamped} onChange={e => setAB(Number(e.target.value))} className="w-20" />
            <span className="font-mono font-bold text-orange-500 w-5">{abClamped}</span>
          </label>
          {mode === 3 && (
            <>
              <label className="flex items-center gap-2 text-sm text-foreground/80">
                |A∩C|: <RangeInput min={0} max={Math.min(a, c)} value={acClamped} onChange={e => setAC(Number(e.target.value))} className="w-20" />
                <span className="font-mono font-bold text-orange-500 w-5">{acClamped}</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-foreground/80">
                |B∩C|: <RangeInput min={0} max={Math.min(b, c)} value={bcClamped} onChange={e => setBC(Number(e.target.value))} className="w-20" />
                <span className="font-mono font-bold text-orange-500 w-5">{bcClamped}</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-foreground/80">
                |A∩B∩C|: <RangeInput min={0} max={Math.min(abClamped, acClamped, bcClamped)} value={abcClamped} onChange={e => setABC(Number(e.target.value))} className="w-20" />
                <span className="font-mono font-bold text-orange-500 w-5">{abcClamped}</span>
              </label>
            </>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          <strong>Inclusion-Exclusion:</strong> {mode === 2
            ? '|A∪B| = |A| + |B| - |A∩B|'
            : '|A∪B∪C| = |A| + |B| + |C| - |A∩B| - |A∩C| - |B∩C| + |A∩B∩C|'}
          . Each region shows its exclusive count.
        </p>
      </div>
    </div>
  );
}
