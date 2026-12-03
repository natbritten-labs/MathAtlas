'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const P = 7; // GF(7)

function mod(a: number, p: number): number {
  return ((a % p) + p) % p;
}

function evalPoly(coeffs: number[], x: number): number {
  let result = 0;
  let xPow = 1;
  for (const c of coeffs) {
    result = mod(result + c * xPow, P);
    xPow = mod(xPow * x, P);
  }
  return result;
}

function lagrangeInterp(points: [number, number][]): number[] | null {
  const n = points.length;
  const coeffs = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    const [xi, yi] = points[i];
    const basis = new Array(n).fill(0);
    basis[0] = 1;
    let denom = 1;
    let tempLen = 1;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const [xj] = points[j];
      denom = mod(denom * mod(xi - xj, P), P);
      for (let k = tempLen; k >= 1; k--) {
        basis[k] = mod(basis[k] - basis[k - 1] * xj, P);
      }
      tempLen++;
    }
    let inv = 1;
    for (let e = 0; e < P - 2; e++) inv = mod(inv * denom, P);
    const scale = mod(yi * inv, P);
    for (let k = 0; k < n; k++) {
      coeffs[k] = mod(coeffs[k] + scale * basis[k], P);
    }
  }
  return coeffs;
}

export function ReedSolomonDemo() {
  const [msg, setMsg] = useState([1, 2, 3]);
  const [errorPos, setErrorPos] = useState<number | null>(null);
  const [errorVal, setErrorVal] = useState(1);

  const evalPoints = [1, 2, 3, 4, 5];
  const codeword = useMemo(() => evalPoints.map(x => evalPoly(msg, x)), [msg]);

  const received = useMemo(() => {
    const r = [...codeword];
    if (errorPos !== null) r[errorPos] = mod(r[errorPos] + errorVal, P);
    return r;
  }, [codeword, errorPos, errorVal]);

  const hasError = errorPos !== null;

  const detection = useMemo(() => {
    if (!hasError) return { detected: false, corrected: null as number[] | null };
    const pts: [number, number][] = evalPoints.map((x, i) => [x, received[i]]);
    const poly = lagrangeInterp(pts);
    const isDeg2 = poly && poly.length >= 4 ? poly.slice(3).every(c => c === 0) : true;
    if (isDeg2 && poly) return { detected: false, corrected: null };
    // Try all subsets of 3 points, find one that gives degree-2 polynomial
    for (let a = 0; a < 5; a++) {
      for (let b = a + 1; b < 5; b++) {
        for (let c = b + 1; c < 5; c++) {
          const subset: [number, number][] = [[evalPoints[a], received[a]], [evalPoints[b], received[b]], [evalPoints[c], received[c]]];
          const p = lagrangeInterp(subset);
          if (!p) continue;
          let matches = 0;
          for (let i = 0; i < 5; i++) {
            if (evalPoly(p, evalPoints[i]) === received[i]) matches++;
          }
          if (matches >= 4) return { detected: true, corrected: p.slice(0, 3) };
        }
      }
    }
    return { detected: true, corrected: null };
  }, [hasError, received, evalPoints]);

  const setMsgDigit = useCallback((idx: number, val: number) => {
    setMsg(prev => { const n = [...prev]; n[idx] = mod(val, P); return n; });
    setErrorPos(null);
  }, []);

  const polyStr = (c: number[]) => {
    const terms = c.map((v, i) => {
      if (v === 0) return '';
      const coeff = v === 1 && i > 0 ? '' : String(v);
      const xPart = i === 0 ? '' : i === 1 ? 'x' : `x\u00B2`;
      return coeff + xPart;
    }).filter(Boolean);
    return terms.join(' + ') || '0';
  };

  const W = 660;
  const H = 260;
  const colW = W / 5;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxWidth: W }}>
        <rect width={W} height={H} fill="transparent" />
        <text x={W / 2} y={22} textAnchor="middle" fill="#10b981" fontSize={13} fontWeight="bold">
          Reed-Solomon over GF(7) &mdash; m(x) = {polyStr(msg)}
        </text>
        {/* Evaluation table header */}
        <text x={30} y={52} fill="#9ca3af" fontSize={11}>x</text>
        <text x={30} y={72} fill="#9ca3af" fontSize={11}>m(x)</text>
        <text x={30} y={92} fill="#9ca3af" fontSize={11}>recv</text>
        {evalPoints.map((x, i) => {
          const cx = 90 + i * colW;
          const isErr = errorPos === i;
          return (
            <g key={i}>
              <text x={cx} y={52} textAnchor="middle" fill="#e5e7eb" fontSize={12} fontWeight="bold">{x}</text>
              <text x={cx} y={72} textAnchor="middle" fill="#10b981" fontSize={12}>{codeword[i]}</text>
              <rect x={cx - 14} y={78} width={28} height={20} rx={4}
                fill={isErr ? '#7f1d1d' : 'transparent'} stroke={isErr ? '#ef4444' : '#4b5563'} strokeWidth={1} />
              <text x={cx} y={92} textAnchor="middle" fill={isErr ? '#ef4444' : '#e5e7eb'} fontSize={12} fontWeight={isErr ? 'bold' : 'normal'}>
                {received[i]}
              </text>
            </g>
          );
        })}
        {/* Polynomial visualization */}
        <text x={W / 2} y={130} textAnchor="middle" fill="#9ca3af" fontSize={11}>
          Codeword = [{codeword.join(', ')}] &mdash; evaluated at x = 1,2,3,4,5
        </text>
        {hasError && (
          <>
            <text x={W / 2} y={155} textAnchor="middle" fill="#ef4444" fontSize={12} fontWeight="bold">
              Error detected: received values don&apos;t fit a degree-2 polynomial
            </text>
            {detection.corrected && (
              <text x={W / 2} y={178} textAnchor="middle" fill="#10b981" fontSize={12} fontWeight="bold">
                Corrected: m(x) = {polyStr(detection.corrected)} &mdash; matches original!
              </text>
            )}
          </>
        )}
        {!hasError && (
          <text x={W / 2} y={155} textAnchor="middle" fill="#10b981" fontSize={11}>
            No errors. All 5 points lie on the degree-2 polynomial m(x).
          </text>
        )}
        {/* Point plot */}
        {evalPoints.map((x, i) => {
          const px = 100 + i * 110;
          const py = 220 - (received[i] / (P - 1)) * 60;
          const isErr = errorPos === i;
          return (
            <g key={`pt-${i}`}>
              <circle cx={px} cy={py} r={5} fill={isErr ? '#ef4444' : '#10b981'} />
              <text x={px} y={py - 9} textAnchor="middle" fill="#9ca3af" fontSize={9}>({x},{received[i]})</text>
            </g>
          );
        })}
        <line x1={80} y1={230} x2={W - 80} y2={230} stroke="#374151" strokeWidth={1} />
      </svg>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-foreground/80">Message:</span>
          {msg.map((v, i) => (
            <div key={i} className="flex items-center gap-1">
              <span className="text-xs text-gray-500">m{'\u2080\u2081\u2082'[i]}=</span>
              <input type="number" min={0} max={6} value={v}
                onChange={e => setMsgDigit(i, Number(e.target.value))}
                className="w-12 px-1 py-0.5 text-center text-sm rounded border border-border bg-card text-foreground" />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={hasError}
            onPressedChange={() => { setErrorPos(errorPos === null ? 2 : null); setErrorVal(1); }}
            tone="rose"
            size="default"
          >
            {hasError ? 'Remove Error' : 'Introduce Error'}
          </ToggleButton>
          {hasError && (
            <>
              <label className="text-xs text-gray-500">Position:</label>
              <select value={errorPos ?? 0} onChange={e => setErrorPos(Number(e.target.value))}
                className="text-sm rounded border border-border bg-card text-foreground px-1 py-0.5">
                {evalPoints.map((_, i) => <option key={i} value={i}>x={evalPoints[i]}</option>)}
              </select>
              <label className="text-xs text-gray-500">Shift:</label>
              <input type="number" min={1} max={6} value={errorVal}
                onChange={e => setErrorVal(mod(Number(e.target.value), P) || 1)}
                className="w-12 px-1 py-0.5 text-center text-sm rounded border border-border bg-card text-foreground" />
            </>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          A 3-symbol message is encoded as a degree-2 polynomial over GF(7), evaluated at 5 points for redundancy.
          With 5 evaluation points, we can detect and correct a single-symbol error.
        </p>
      </div>
    </div>
  );
}
