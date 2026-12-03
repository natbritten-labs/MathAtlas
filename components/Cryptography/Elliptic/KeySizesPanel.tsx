'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { modPow } from '@/lib/crypto/bigint';
import { ecMultiply, P256, type ECPoint } from '@/lib/crypto/ec';
import { EQUAL_SECURITY, randomScalar } from '@/lib/crypto/ecdsa';
import { freshSeed, randomBits, seededRng } from '@/lib/crypto/random';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Equal-security key sizes from NIST SP 800-57 (symmetric key, elliptic-curve order, RSA modulus),
 * on a doubling scale, and a measurement in the reader's own browser: one 256-bit scalar
 * multiplication on P-256 against one 3072-bit modular exponentiation (an RSA-3072 private-key
 * operation without the Chinese remainder theorem shortcut).
 */

const COLOURS = { symmetric: INK.key, ecc: INK.accent, rsa: INK.plain };

interface Timing {
  ecMs: number;
  rsaMs: number;
}

/** Average milliseconds per call over `reps` calls (at least one). */
function time(fn: () => void, reps: number): number {
  const start = performance.now();
  for (let i = 0; i < reps; i++) fn();
  return (performance.now() - start) / Math.max(1, reps);
}

export function KeySizesPanel() {
  const [timing, setTiming] = useState<Timing | null>(null);
  const [busy, setBusy] = useState(false);

  const ref = useCanvas((ctx, width, height) => {
    const left = Math.min(92, width * 0.24);
    const right = 16;
    const top = 14;
    const bottom = 34;
    const plotW = Math.max(40, width - left - right);
    const rowH = (height - top - bottom) / EQUAL_SECURITY.length;
    const lo = 6; // 64 bits
    const hi = 14; // 16384 bits
    const x = (bits: number) => left + ((Math.log2(bits) - lo) / (hi - lo)) * plotW;
    // Grid on powers of two.
    ctx.save();
    ctx.strokeStyle = INK.grid;
    ctx.lineWidth = 1;
    for (let e = lo; e <= hi; e++) {
      const px = x(2 ** e);
      ctx.beginPath();
      ctx.moveTo(px, top);
      ctx.lineTo(px, height - bottom);
      ctx.stroke();
      if (e % 2 === 0 || width > 520) label(ctx, String(2 ** e), px, height - bottom + 12, INK.dim, 'center', '10px ui-monospace, SFMono-Regular, Menlo, monospace');
    }
    ctx.restore();
    label(ctx, 'key size in bits (each grid line doubles)', left + plotW / 2, height - 8, INK.muted, 'center', '11px ui-sans-serif, system-ui, sans-serif');
    EQUAL_SECURITY.forEach((row, i) => {
      const y0 = top + i * rowH;
      const bar = Math.min(9, (rowH - 10) / 3);
      label(ctx, `${row.securityBits}-bit`, left - 8, y0 + rowH / 2 - 6, INK.text, 'right', 'bold 11px ui-sans-serif, system-ui, sans-serif');
      label(ctx, 'security', left - 8, y0 + rowH / 2 + 7, INK.dim, 'right', '10px ui-sans-serif, system-ui, sans-serif');
      const bars: [number, string][] = [
        [row.securityBits, COLOURS.symmetric],
        [row.eccBits, COLOURS.ecc],
        [row.rsaBits, COLOURS.rsa],
      ];
      bars.forEach(([bits, colour], j) => {
        const yb = y0 + rowH / 2 - (3 * bar + 4) / 2 + j * (bar + 2);
        ctx.fillStyle = colour;
        ctx.fillRect(left, yb, Math.max(2, x(bits) - left), bar);
        label(ctx, String(bits), x(bits) + 4, yb + bar / 2, colour, 'left', '10px ui-monospace, SFMono-Regular, Menlo, monospace');
      });
    });
  }, []);

  const measure = () => {
    setBusy(true);
    // Let the "measuring" state paint before the work starts.
    window.setTimeout(() => {
      const rng = seededRng(freshSeed());
      const G = P256.G as ECPoint;
      const n = P256.n as bigint;
      const scalars = [0, 1, 2, 3, 4].map(() => randomScalar(rng, n));
      let i = 0;
      const ecMs = time(() => {
        ecMultiply(P256, scalars[i++ % scalars.length], G);
      }, 5);
      const modulus = randomBits(rng, 3072) | BigInt(1);
      const base = randomBits(rng, 3071);
      const exponents = [0, 1, 2].map(() => randomBits(rng, 3072) % modulus);
      let j = 0;
      const rsaMs = time(() => {
        modPow(base, exponents[j++ % exponents.length], modulus);
      }, 3);
      setTiming({ ecMs, rsaMs });
      setBusy(false);
    }, 30);
  };

  return (
    <>
      <canvas
        ref={ref}
        className="h-[320px] w-full"
        aria-label="Bar chart of equal-security key sizes from NIST SP 800-57: for 80, 112, 128, 192 and 256 bits of security, the symmetric key, the elliptic-curve size and the RSA modulus size, on a doubling scale."
      />
      <DemoControls>
        <Legend>
          <Key colour={COLOURS.symmetric}>symmetric key (AES)</Key>
          <Key colour={COLOURS.ecc}>elliptic-curve group size</Key>
          <Key colour={COLOURS.rsa}>RSA modulus</Key>
        </Legend>
        <DemoCallout>
          128-bit security, the level of AES-128, takes a 256-bit curve or a 3072-bit RSA modulus. The curve grows in step with the
          security level, because its best attacks cost √n; RSA has to grow much faster, because its best attack, the number field sieve, is far quicker than √n.
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={measure} disabled={busy}>
            {busy ? 'Measuring…' : timing ? 'Measure again' : 'Measure in this browser'}
          </ActionButton>
          <span className="text-xs text-muted-foreground">Times this page’s own code; takes well under a second.</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat label="k·G on P-256 (256-bit k)" value={timing ? `${timing.ecMs.toFixed(1)} ms` : '—'} tone="emerald" />
          <DemoStat label="3072-bit power mod n (RSA private key)" value={timing ? `${timing.rsaMs.toFixed(1)} ms` : '—'} />
          <DemoStat
            label="ratio, RSA ÷ curve"
            value={timing && timing.ecMs > 0 ? `${(timing.rsaMs / timing.ecMs).toFixed(1)}×` : '—'}
          />
        </div>
        <DemoNote>
          Sizes from NIST SP 800-57 Part 1 Rev. 5, Table 2 (the curve column is the smallest size in each range). The timing compares one
          scalar multiplication with one full-size power: real RSA libraries use the Chinese remainder theorem, roughly four times faster,
          and real curve libraries use faster formulas than this page’s, so treat the ratio as a rough guide. A compressed P-256 public key
          (33 bytes) is also about twelve times shorter than an RSA-3072 one, and an ECDSA signature (64 bytes) six times shorter.
        </DemoNote>
      </DemoControls>
    </>
  );
}
