'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

function gcd(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { [a, b] = [b, a % b]; }
  return a;
}

function modPow(base: number, exp: number, mod: number): number {
  let result = 1;
  base = ((base % mod) + mod) % mod;
  while (exp > 0) {
    if (exp % 2 === 1) result = (result * base) % mod;
    exp = Math.floor(exp / 2);
    base = (base * base) % mod;
  }
  return result;
}

function modInverse(e: number, phi: number): number {
  let [old_r, r] = [e, phi];
  let [old_s, s] = [1, 0];
  while (r !== 0) {
    const q = Math.floor(old_r / r);
    [old_r, r] = [r, old_r - q * r];
    [old_s, s] = [s, old_s - q * s];
  }
  return ((old_s % phi) + phi) % phi;
}

interface Preset { p: number; q: number; label: string }
const PRESETS: Preset[] = [
  { p: 5, q: 11, label: 'p=5, q=11' },
  { p: 7, q: 13, label: 'p=7, q=13' },
  { p: 3, q: 17, label: 'p=3, q=17' },
];

export function RSADemo() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [step, setStep] = useState(1);
  const [message, setMessage] = useState(7);
  const preset = PRESETS[presetIdx];
  const { p, q } = preset;

  const n = p * q;
  const phi = (p - 1) * (q - 1);

  const eChoices = useMemo(() => {
    const choices: number[] = [];
    for (let e = 2; e < phi; e++) {
      if (gcd(e, phi) === 1) choices.push(e);
      if (choices.length >= 8) break;
    }
    return choices;
  }, [phi]);

  const [eVal, setEVal] = useState(eChoices[0]);
  const safeE = eChoices.includes(eVal) ? eVal : eChoices[0];
  const d = useMemo(() => modInverse(safeE, phi), [safeE, phi]);
  const ciphertext = useMemo(() => modPow(message, safeE, n), [message, safeE, n]);
  const decrypted = useMemo(() => modPow(ciphertext, d, n), [ciphertext, d, n]);

  const nextStep = useCallback(() => setStep(s => Math.min(s + 1, 6)), []);
  const prevStep = useCallback(() => setStep(s => Math.max(s - 1, 1)), []);
  const reset = useCallback((idx: number) => {
    setPresetIdx(idx);
    setStep(1);
    setMessage(7);
  }, []);

  const W = 660;
  const H = 280;

  const stepData = [
    { title: 'Step 1: Choose primes p, q', content: `p = ${p}, q = ${q}  (both prime)` },
    { title: 'Step 2: Compute n and \u03C6(n)', content: `n = p\u00B7q = ${p}\u00B7${q} = ${n}\n\u03C6(n) = (p-1)(q-1) = ${p - 1}\u00B7${q - 1} = ${phi}` },
    { title: 'Step 3: Choose e coprime to \u03C6(n)', content: `e = ${safeE}  (gcd(${safeE}, ${phi}) = ${gcd(safeE, phi)} = 1 \u2713)` },
    { title: 'Step 4: Compute d = e\u207B\u00B9 mod \u03C6(n)', content: `d = ${safeE}\u207B\u00B9 mod ${phi} = ${d}\n(${safeE} \u00B7 ${d} = ${safeE * d} \u2261 ${(safeE * d) % phi} mod ${phi})` },
    { title: 'Step 5: Encrypt', content: `m = ${message}\nc = m\u1D49 mod n = ${message}^${safeE} mod ${n} = ${ciphertext}` },
    { title: 'Step 6: Decrypt', content: `c = ${ciphertext}\nm = c\u1D48 mod n = ${ciphertext}^${d} mod ${n} = ${decrypted}\n${decrypted === message ? '\u2713 Decryption matches original!' : '\u2717 Mismatch'}` },
  ];

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxWidth: W }}>
        <rect width={W} height={H} fill="transparent" />
        {/* Progress bar */}
        {Array.from({ length: 6 }, (_, i) => {
          const x = 40 + i * 100;
          const active = i + 1 <= step;
          return (
            <g key={i}>
              <circle cx={x} cy={26} r={12} fill={active ? '#10b981' : '#1f2937'} stroke={active ? '#10b981' : '#4b5563'} strokeWidth={2} />
              <text x={x} y={30} textAnchor="middle" fill={active ? '#fff' : '#9ca3af'} fontSize={11} fontWeight="bold">{i + 1}</text>
              {i < 5 && <line x1={x + 14} y1={26} x2={x + 86} y2={26} stroke={i + 1 < step ? '#10b981' : '#374151'} strokeWidth={2} />}
            </g>
          );
        })}
        {/* Current step display */}
        <text x={W / 2} y={70} textAnchor="middle" fill="#10b981" fontSize={14} fontWeight="bold">
          <SvgMathText>{stepData[step - 1].title}</SvgMathText>
        </text>
        {stepData[step - 1].content.split('\n').map((line, i) => (
          <text key={i} x={W / 2} y={100 + i * 22} textAnchor="middle" fill="#e5e7eb" fontSize={12}>
            <SvgMathText>{line}</SvgMathText>
          </text>
        ))}
        {/* Key display */}
        {step >= 3 && (
          <>
            <rect x={30} y={170} width={280} height={44} rx={8} fill="#065f4620" stroke="#10b981" strokeWidth={1} />
            <text x={170} y={186} textAnchor="middle" fill="#10b981" fontSize={10} fontWeight="bold">Public Key</text>
            <text x={170} y={204} textAnchor="middle" fill="#e5e7eb" fontSize={12}>(e={safeE}, n={n})</text>
            {step >= 4 && (
              <>
                <rect x={350} y={170} width={280} height={44} rx={8} fill="#7f1d1d20" stroke="#ef4444" strokeWidth={1} />
                <text x={490} y={186} textAnchor="middle" fill="#ef4444" fontSize={10} fontWeight="bold">Private Key</text>
                <text x={490} y={204} textAnchor="middle" fill="#e5e7eb" fontSize={12}>(d={d}, n={n})</text>
              </>
            )}
          </>
        )}
        {/* Encrypt/decrypt visual */}
        {step >= 5 && (
          <>
            <rect x={80} y={226} width={80} height={30} rx={6} fill="#065f4640" stroke="#10b981" strokeWidth={1} />
            <text x={120} y={245} textAnchor="middle" fill="#10b981" fontSize={12} fontWeight="bold">m={message}</text>
            <line x1={164} y1={241} x2={260} y2={241} stroke="#10b981" strokeWidth={1.5} markerEnd="url(#rsa-arr)" />
            <text x={212} y={234} textAnchor="middle" fill="#9ca3af" fontSize={9}>encrypt</text>
            <rect x={264} y={226} width={100} height={30} rx={6} fill="#7f1d1d40" stroke="#ef4444" strokeWidth={1} />
            <text x={314} y={245} textAnchor="middle" fill="#ef4444" fontSize={12} fontWeight="bold">c={ciphertext}</text>
            {step >= 6 && (
              <>
                <line x1={368} y1={241} x2={460} y2={241} stroke="#ef4444" strokeWidth={1.5} markerEnd="url(#rsa-arr2)" />
                <text x={414} y={234} textAnchor="middle" fill="#9ca3af" fontSize={9}>decrypt</text>
                <rect x={464} y={226} width={80} height={30} rx={6} fill="#065f4640" stroke="#10b981" strokeWidth={1} />
                <text x={504} y={245} textAnchor="middle" fill="#10b981" fontSize={12} fontWeight="bold">m={decrypted}</text>
              </>
            )}
          </>
        )}
        <defs>
          <marker id="rsa-arr" markerWidth="6" markerHeight="5" refX="6" refY="2.5" orient="auto">
            <polygon points="0 0, 6 2.5, 0 5" fill="#10b981" />
          </marker>
          <marker id="rsa-arr2" markerWidth="6" markerHeight="5" refX="6" refY="2.5" orient="auto">
            <polygon points="0 0, 6 2.5, 0 5" fill="#ef4444" />
          </marker>
        </defs>
      </svg>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((pr, i) => (
            <ToggleButton
              pressed={i === presetIdx}
              onPressedChange={() => reset(i)}
              size="default"
              key={pr.label}
            ><MathText>{pr.label}</MathText></ToggleButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {step >= 3 && (
            <label className="flex items-center gap-1 text-sm text-foreground/80">
              e =
              <select value={safeE} onChange={e => setEVal(Number(e.target.value))}
                className="text-sm rounded border border-border bg-card text-foreground px-1 py-0.5">
                {eChoices.map(e => <option key={e} value={e}>{e}</option>)}
              </select>
            </label>
          )}
          {step >= 5 && (
            <label className="flex items-center gap-1 text-sm text-foreground/80">
              m =
              <input type="number" min={0} max={n - 1} value={message}
                onChange={e => setMessage(Math.max(0, Math.min(n - 1, Number(e.target.value))))}
                className="w-14 px-1 py-0.5 text-center text-sm rounded border border-border bg-card text-foreground" />
              <span className="text-xs text-gray-500">(0 to {n - 1})</span>
            </label>
          )}
        </div>
        <div className="flex gap-2">
          <ActionButton onClick={prevStep} size="default" disabled={step <= 1}>
            Previous
          </ActionButton>
          <ActionButton primary size="default" onClick={nextStep} disabled={step >= 6}>
            Next Step
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          RSA security relies on the difficulty of factoring n = p·q. With small primes this is trivial, but with 2048-bit primes it is computationally infeasible.
        </p>
      </div>
    </div>
  );
}
