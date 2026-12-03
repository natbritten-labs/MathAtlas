'use client';

import React, { useState, useMemo } from 'react';
import { NTT_PRIMES, multiplyNTT, modPow } from '@/lib/algorithms';
import { MathText } from '@/components/shared/MathText';

export function NumberTheoreticTransform() {
  const [inputA, setInputA] = useState('1,2,3');
  const [inputB, setInputB] = useState('1,1');
  const [selectedPrime, setSelectedPrime] = useState(0);

  const coeffsA = useMemo(() => {
    return inputA.split(',').map(s => BigInt(parseInt(s.trim()))).filter(n => !isNaN(Number(n)));
  }, [inputA]);

  const coeffsB = useMemo(() => {
    return inputB.split(',').map(s => BigInt(parseInt(s.trim()))).filter(n => !isNaN(Number(n)));
  }, [inputB]);

  const prime = NTT_PRIMES[selectedPrime];

  const nttResult = useMemo(() => {
    if (coeffsA.length === 0 || coeffsB.length === 0) return [];
    try {
      return multiplyNTT(coeffsA, coeffsB, BigInt(prime.p), BigInt(prime.g));
    } catch {
      return [];
    }
  }, [coeffsA, coeffsB, prime]);

  // Compute primitive root demonstration
  const primitiveRootDemo = useMemo(() => {
    const p = BigInt(prime.p);
    const g = BigInt(prime.g);
    const n = 8; // Small n for demonstration

    // Order of g in the multiplicative group is p-1
    // For NTT, we need ω such that ω^n ≡ 1 (mod p)
    // ω = g^((p-1)/n)
    const orderN = (p - BigInt(1)) / BigInt(n);
    const omega = modPow(g, orderN, p);

    // Compute powers
    const powers: bigint[] = [];
    let current = BigInt(1);
    for (let i = 0; i < n; i++) {
      powers.push(current);
      current = (current * omega) % p;
    }

    return { omega, powers, n };
  }, [prime]);

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Introduction */}
      <div className="bg-gray-800 rounded p-3 border border-gray-700">
        <h4 className="text-sm font-bold text-white mb-2">Number Theoretic Transform (NTT)</h4>
        <p className="text-sm text-gray-300">
          FFT over finite fields instead of complex numbers. NTT avoids floating-point errors
          entirely, making it perfect for exact integer arithmetic, cryptography, and
          competitive programming.
        </p>
      </div>

      {/* Prime selection */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-400">Prime modulus:</label>
          <select
            value={selectedPrime}
            onChange={(e) => setSelectedPrime(Number(e.target.value))}
            className="bg-gray-700 text-white px-3 py-1 rounded"
          >
            {NTT_PRIMES.map((p, i) => (
              <option key={i} value={i}>
                {p.p.toLocaleString()} (g={p.g})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Prime info */}
      <div className="bg-fuchsia-900/30 rounded p-4 border border-fuchsia-500">
        <h4 className="font-bold text-fuchsia-400 mb-2">Why These Primes?</h4>
        <div className="text-sm text-gray-300 space-y-2">
          <p>
            <strong>p = <MathText>{prime.p.toLocaleString()}</MathText></strong> has a special form: p = k·2<sup>m</sup> + 1
          </p>
          <p>
            This means (p-1) is divisible by large powers of 2, allowing NTT of size up to 2<sup>{Math.log2(prime.maxN)}</sup>.
          </p>
          <p>
            <strong>g = {prime.g}</strong> is a primitive root mod p, meaning g generates the multiplicative group Z<sub>p</sub>*.
          </p>
        </div>

        <div className="mt-3 bg-gray-800 rounded p-2">
          <div className="text-xs text-gray-400 mb-1">
            8th root of unity ω = g<sup>(p-1)/8</sup> mod p:
          </div>
          <div className="text-emerald-400 font-mono">
            ω = <MathText>{primitiveRootDemo.omega.toString()}</MathText>
          </div>
          <div className="text-xs text-gray-400 mt-2 mb-1">Powers of ω (should cycle back to 1):</div>
          <div className="font-mono text-xs flex flex-wrap gap-2">
            {primitiveRootDemo.powers.map((p, i) => (
              <span key={i} className={i === 0 || i === primitiveRootDemo.n - 1 ? 'text-emerald-400' : 'text-gray-300'}>
                ω<sup>{i}</sup>=<MathText>{p.toString().slice(0, 10)}</MathText>{p.toString().length > 10 ? '...' : ''}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Input */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-gray-400 mb-1">
            Polynomial A (integer coefficients):
          </label>
          <input
            type="text"
            value={inputA}
            onChange={(e) => setInputA(e.target.value)}
            className="w-full bg-gray-800 text-white px-3 py-2 rounded font-mono"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1">
            Polynomial B (integer coefficients):
          </label>
          <input
            type="text"
            value={inputB}
            onChange={(e) => setInputB(e.target.value)}
            className="w-full bg-gray-800 text-white px-3 py-2 rounded font-mono"
          />
        </div>
      </div>

      {/* Result */}
      <div className="bg-gray-800 rounded p-4">
        <h4 className="font-bold text-white mb-2">NTT Multiplication Result</h4>
        <div className="text-lg text-fuchsia-400 font-mono">
          [<MathText>{nttResult.map(n => n.toString()).join(', ')}</MathText>]
        </div>
        <p className="text-xs text-gray-400 mt-2">
          Exact integer multiplication with no floating-point errors!
        </p>
      </div>

      {/* Comparison: FFT vs NTT */}
      <div className="bg-gray-800 rounded p-4">
        <h4 className="font-bold text-white mb-3">FFT vs NTT Comparison</h4>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-400">
              <th className="text-left px-2">Property</th>
              <th className="text-left px-2">FFT</th>
              <th className="text-left px-2">NTT</th>
            </tr>
          </thead>
          <tbody className="text-gray-300">
            <tr className="border-t border-gray-700">
              <td className="px-2 py-1">Domain</td>
              <td className="px-2 py-1 text-blue-400">Complex numbers</td>
              <td className="px-2 py-1 text-emerald-400">Integers mod p</td>
            </tr>
            <tr className="border-t border-gray-700">
              <td className="px-2 py-1">Roots of unity</td>
              <td className="px-2 py-1 text-blue-400">e<sup>2πi/n</sup></td>
              <td className="px-2 py-1 text-emerald-400">g<sup>(p-1)/n</sup> mod p</td>
            </tr>
            <tr className="border-t border-gray-700">
              <td className="px-2 py-1">Precision</td>
              <td className="px-2 py-1 text-amber-400">Floating-point errors</td>
              <td className="px-2 py-1 text-emerald-400">Exact (modular)</td>
            </tr>
            <tr className="border-t border-gray-700">
              <td className="px-2 py-1">Size constraint</td>
              <td className="px-2 py-1">Power of 2</td>
              <td className="px-2 py-1">n | (p-1)</td>
            </tr>
            <tr className="border-t border-gray-700">
              <td className="px-2 py-1">Use cases</td>
              <td className="px-2 py-1">Signal processing</td>
              <td className="px-2 py-1">Cryptography, big integers</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Algorithm steps */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">NTT Algorithm</h4>
        <div className="text-sm text-gray-300 space-y-1">
          <p>1. Choose prime p = k·2<sup>m</sup> + 1 where n ≤ 2<sup>m</sup></p>
          <p>2. Find primitive root g mod p</p>
          <p>3. Compute ω = g<sup>(p-1)/n</sup> mod p (nth root of unity mod p)</p>
          <p>4. Apply same Cooley-Tukey algorithm, but all arithmetic is mod p</p>
          <p>5. Inverse NTT uses ω<sup>-1</sup> = g<sup>p-1-(p-1)/n</sup> mod p</p>
        </div>
      </div>

      {/* Applications */}
      <div className="bg-fuchsia-900/20 rounded p-3 border border-fuchsia-500/50">
        <h4 className="text-sm font-bold text-fuchsia-400 mb-2">Applications</h4>
        <ul className="text-sm text-gray-300 space-y-1 list-disc list-inside">
          <li><strong>Big integer multiplication</strong>: Multiply million-digit numbers exactly</li>
          <li><strong>Polynomial arithmetic</strong>: GCD, interpolation, division</li>
          <li><strong>Lattice cryptography</strong>: NTRU, Ring-LWE use NTT for efficiency</li>
          <li><strong>Error-correcting codes</strong>: Reed-Solomon encoding</li>
        </ul>
      </div>
    </div>
  );
}
