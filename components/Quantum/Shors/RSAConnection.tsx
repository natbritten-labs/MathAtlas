'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * RSA Connection visualizer.
 * Shows how factoring breaks RSA encryption.
 * Interactive demo: generate keys, encrypt, then "break" with factoring.
 */

function gcd(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { const t = b; b = a % b; a = t; }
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

function modInverse(a: number, m: number): number {
  let [old_r, r] = [a, m];
  let [old_s, s] = [1, 0];
  while (r !== 0) {
    const q = Math.floor(old_r / r);
    [old_r, r] = [r, old_r - q * r];
    [old_s, s] = [s, old_s - q * s];
  }
  return ((old_s % m) + m) % m;
}

interface RSAKeys {
  p: number;
  q: number;
  n: number;
  phi: number;
  e: number;
  d: number;
}

const PRIMES = [3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];

function generateKeys(p: number, q: number): RSAKeys {
  const n = p * q;
  const phi = (p - 1) * (q - 1);
  // Find e coprime to phi
  let e = 3;
  while (gcd(e, phi) !== 1) e += 2;
  const d = modInverse(e, phi);
  return { p, q, n, phi, e, d };
}

export function RSAConnection() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [pIdx, setPIdx] = useState(3); // p = 11
  const [qIdx, setQIdx] = useState(5); // q = 17
  const [message, setMessage] = useState(42);
  const [showFactored, setShowFactored] = useState(false);

  const WIDTH = 700;
  const HEIGHT = 420;

  const p = PRIMES[pIdx];
  const q = PRIMES[qIdx];
  const keys = generateKeys(p, q);
  const encrypted = modPow(message % keys.n, keys.e, keys.n);
  const decrypted = modPow(encrypted, keys.d, keys.n);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.02;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // ---- Title ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('RSA Encryption & Quantum Threat', 30, 25);

    // ---- Key generation ----
    const keyY = 50;

    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    ctx.fillText('KEY GENERATION (private):', 30, keyY);

    ctx.fillStyle = showFactored ? '#f87171' : '#4ade80';
    ctx.font = '11px monospace';
    ctx.fillText(`p = ${p} (secret prime)`, 30, keyY + 18);
    ctx.fillText(`q = ${q} (secret prime)`, 30, keyY + 34);

    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`n = p × q = ${keys.n}`, 230, keyY + 18);
    ctx.fillText(`φ(n) = (p-1)(q-1) = ${keys.phi}`, 230, keyY + 34);

    // Public/Private keys
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`Public key: (e=${keys.e}, n=${keys.n})`, 30, keyY + 60);
    ctx.fillStyle = '#f87171';
    ctx.fillText(`Private key: (d=${keys.d}, n=${keys.n})`, 30, keyY + 78);

    // ---- Encryption flow ----
    const flowY = keyY + 105;

    // Alice box
    ctx.fillStyle = '#818cf822';
    ctx.fillRect(20, flowY, 160, 70);
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, flowY, 160, 70);
    ctx.fillStyle = '#818cf8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ALICE (sender)', 100, flowY + 16);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '10px monospace';
    ctx.fillText(`Message: ${message}`, 100, flowY + 35);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px monospace';
    fillMathText(ctx, `${message}^${keys.e} mod ${keys.n} = ${encrypted}`, 100, flowY + 52);

    // Arrow
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('→  encrypted: ' + encrypted + '  →', WIDTH / 2, flowY + 35);

    // Eavesdropper
    ctx.fillStyle = '#f8717122';
    ctx.fillRect(245, flowY + 45, 210, 25);
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 1;
    ctx.strokeRect(245, flowY + 45, 210, 25);
    ctx.fillStyle = '#f87171';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Eve sees: ${encrypted}, n=${keys.n}, e=${keys.e}`, 350, flowY + 62);

    // Bob box
    ctx.fillStyle = '#22d3ee22';
    ctx.fillRect(520, flowY, 160, 70);
    ctx.strokeStyle = '#22d3ee';
    ctx.strokeRect(520, flowY, 160, 70);
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BOB (receiver)', 600, flowY + 16);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '10px monospace';
    ctx.fillText(`Decrypted: ${decrypted}`, 600, flowY + 35);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px monospace';
    fillMathText(ctx, `${encrypted}^${keys.d} mod ${keys.n} = ${decrypted}`, 600, flowY + 52);

    // ---- Quantum attack ----
    const attackY = flowY + 90;

    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText("Shor's Algorithm Attack:", 30, attackY);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';

    if (!showFactored) {
      ctx.fillText(`Eve knows: n = ${keys.n}  (public)`, 30, attackY + 20);
      ctx.fillText(`Eve needs: p and q such that p × q = ${keys.n}`, 30, attackY + 38);
      ctx.fillText('Classical: try all primes up to √n — exponentially hard for large n', 30, attackY + 58);
      ctx.fillStyle = '#22d3ee';
      ctx.fillText("Quantum: Shor's finds factors in polynomial time!", 30, attackY + 78);
    } else {
      const pulse = Math.sin(t * 3) * 0.2 + 0.8;

      ctx.fillStyle = '#f87171';
      ctx.globalAlpha = pulse;
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`FACTORED: ${keys.n} = ${p} × ${q}`, 30, attackY + 20);
      ctx.globalAlpha = 1;

      ctx.fillStyle = '#f87171';
      ctx.font = '11px monospace';
      ctx.fillText(`φ(n) = (${p}-1)(${q}-1) = ${keys.phi}`, 30, attackY + 42);
      ctx.fillText(`d = e⁻¹ mod φ(n) = ${keys.e}⁻¹ mod ${keys.phi} = ${keys.d}`, 30, attackY + 60);
      fillMathText(ctx, `Decrypt: ${encrypted}^${keys.d} mod ${keys.n} = ${decrypted}`, 30, attackY + 80);

      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(`Eve recovers message: ${decrypted}`, 30, attackY + 104);
    }

    // ---- Scale perspective ----
    const scaleY = HEIGHT - 55;

    ctx.fillStyle = '#475569';
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Real RSA uses 2048-bit numbers (~617 digits). Our demo uses tiny primes for illustration.', 30, scaleY);
    ctx.fillText('Current quantum computers are too small. But future fault-tolerant machines could break RSA.', 30, scaleY + 14);
    ctx.fillText('Post-quantum cryptography (lattice-based, hash-based) is being standardized now (NIST 2024).', 30, scaleY + 28);
  }, [keys, message, encrypted, decrypted, p, q, showFactored]);

  useEffect(() => {
    const loop = () => {
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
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
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">p:</span>
          {[2, 3, 4, 5, 6].map((i) => (
            <ToggleButton
              pressed={pIdx === i}
              onPressedChange={() => { setPIdx(i); setShowFactored(false); }}
              key={i}
              className="font-mono"
            >
              {PRIMES[i]}
            </ToggleButton>
          ))}

          <span className="text-sm text-muted-foreground ml-2">q:</span>
          {[4, 5, 6, 7, 8].map((i) => (
            <ToggleButton
              pressed={qIdx === i}
              onPressedChange={() => { setQIdx(i); setShowFactored(false); }}
              key={i}
              className="font-mono"
            >
              {PRIMES[i]}
            </ToggleButton>
          ))}

          <span className="text-sm text-muted-foreground ml-2">msg:</span>
          <input
            type="number"
            min={2}
            max={keys.n - 1}
            value={message}
            onChange={(e) => setMessage(Math.max(2, Math.min(keys.n - 1, Number(e.target.value))))}
            className="w-16 px-2 py-1 rounded text-xs font-mono bg-secondary text-foreground/80 border border-border"
          />
        </div>

        <div className="flex items-center gap-3">
          <ToggleButton
            pressed={showFactored}
            onPressedChange={() => setShowFactored(!showFactored)}
            tone="rose"
            size="default"
            className="font-mono font-bold"
          >
            {showFactored ? 'RSA Broken!' : "Run Shor's Attack"}
          </ToggleButton>
        </div>
      </div>
    </div>
  );
}
