'use client';

import React, { useState } from 'react';
import { MathText } from '@/components/shared/MathText';

type ApplicationArea =
  | 'signal-processing'
  | 'control-theory'
  | 'quantum-mechanics'
  | 'aerodynamics'
  | 'cryptography'
  | 'number-theory';

interface Application {
  name: string;
  field: string;
  description: string;
  howComplexAnalysisIsUsed: string[];
  keyFormulas: string[];
  realWorldExample: string;
  funFact: string;
}

const APPLICATIONS: Record<ApplicationArea, Application> = {
  'signal-processing': {
    name: 'Signal Processing & Fourier Analysis',
    field: 'Electrical Engineering',
    description:
      'Complex analysis is fundamental to understanding signals, filters, and frequency analysis.',
    howComplexAnalysisIsUsed: [
      'Fourier Transform: F(ω) = ∫ f(t)·e^(-iωt) dt maps time → frequency domain',
      'Laplace Transform: F(s) = ∫ f(t)·e^(-st) dt where s ∈ ℂ',
      'Z-Transform: F(z) = Σ f[n]·z^(-n) for discrete signals',
      'Poles and zeros of transfer functions determine filter behavior',
      'Residue theorem evaluates inverse transforms',
    ],
    keyFormulas: [
      'Transfer Function: H(s) = Y(s)/X(s)',
      'Inverse Laplace: f(t) = (1/2πi) ∮ F(s)·e^(st) ds',
    ],
    realWorldExample:
      'MP3 compression, noise cancellation in headphones, WiFi signal processing, MRI image reconstruction',
    funFact:
      'Every time you make a phone call, complex Fourier analysis is separating your voice from millions of other signals!',
  },
  'control-theory': {
    name: 'Control Theory & Stability',
    field: 'Systems Engineering',
    description:
      'Complex analysis determines whether control systems (autopilots, thermostats, rockets) are stable.',
    howComplexAnalysisIsUsed: [
      'Transfer functions H(s) in complex s-plane (s = σ + iω)',
      'Poles in right half-plane → unstable system (exponential growth)',
      'Poles in left half-plane → stable system (decay to equilibrium)',
      'Nyquist criterion uses argument principle to count unstable poles',
      'Bode plots show frequency response using |H(iω)|',
    ],
    keyFormulas: [
      'Characteristic equation: 1 + G(s)H(s) = 0',
      'Routh-Hurwitz criterion for stability',
    ],
    realWorldExample:
      'Aircraft autopilot, cruise control, industrial process control, rocket guidance systems, temperature regulation',
    funFact:
      'The Apollo 11 moon landing used complex analysis for stability! Poles in the wrong place = mission failure.',
  },
  'quantum-mechanics': {
    name: 'Quantum Mechanics',
    field: 'Physics',
    description:
      'Quantum mechanics is fundamentally complex - wave functions, probability amplitudes, and observables all live in ℂ.',
    howComplexAnalysisIsUsed: [
      'Wave function ψ(x,t) is complex-valued: |ψ|² = probability density',
      'Schrödinger equation: iℏ·∂ψ/∂t = Ĥψ (i is essential!)',
      'Path integrals use analytic continuation to Euclidean time',
      'Feynman diagrams evaluated using residue theorem',
      'Riemann surfaces model multi-valued observables',
    ],
    keyFormulas: [
      'Probability: P = |ψ|² = ψ*·ψ',
      'Uncertainty: ΔxΔp ≥ ℏ/2',
      'Phase: e^(iθ) encodes quantum information',
    ],
    realWorldExample:
      'Transistors, lasers, MRI scanners, atomic clocks, quantum computers, LEDs, solar cells',
    funFact:
      'The "i" in the Schrödinger equation isn\'t just mathematical convenience - it\'s why matter exists! Without complex numbers, particles would collapse immediately.',
  },
  aerodynamics: {
    name: 'Aerodynamics & Fluid Dynamics',
    field: 'Aerospace Engineering',
    description:
      'Complex analysis enabled the first calculations of lift on aircraft wings and remains central to aerodynamics.',
    howComplexAnalysisIsUsed: [
      'Joukowsky transform maps circle → airfoil shape',
      'Complex potential Ω(z) = φ + iψ describes flow field',
      'Kutta-Joukowski theorem: Lift L = ρVΓ (derived using residues!)',
      'Conformal mapping solves flow around complicated shapes',
      'Blasius theorem gives forces from complex integrals',
    ],
    keyFormulas: [
      'Lift: L = ρVΓ (Kutta-Joukowski)',
      'Circulation: Γ = ∮ v⃗·ds⃗',
      'Bernoulli: p + ½ρv² = constant',
    ],
    realWorldExample:
      'Aircraft wing design, Formula 1 aerodynamics, wind turbine optimization, ship hull design',
    funFact:
      'The Boeing 747 was designed using complex analysis! Modern CFD still relies on these 100-year-old complex methods.',
  },
  cryptography: {
    name: 'Cryptography & Elliptic Curves',
    field: 'Computer Science',
    description:
      'Modern encryption relies on elliptic curves over complex (and finite) fields. Your credit card security depends on it!',
    howComplexAnalysisIsUsed: [
      'Elliptic curves y² = x³ + ax + b have rich structure over ℂ',
      'Weierstrass ℘-function is doubly periodic meromorphic function',
      'Complex torus ℂ/Λ is the "natural home" of elliptic curves',
      'Modular forms (analytic on upper half-plane) connect to crypto',
      'Cryptographic operations use group law on elliptic curve points',
    ],
    keyFormulas: [
      'y² = x³ + ax + b (Weierstrass form)',
      'Group law: P + Q = R on the curve',
      'ECDSA signature scheme',
    ],
    realWorldExample:
      'Bitcoin/cryptocurrency, HTTPS web security, digital signatures, smartphone security, VPN encryption',
    funFact:
      'Every HTTPS website you visit uses elliptic curve cryptography. Your bank account is protected by complex analysis!',
  },
  'number-theory': {
    name: 'Analytic Number Theory',
    field: 'Pure Mathematics',
    description:
      'The deepest questions about prime numbers are answered using complex analysis, especially the Riemann zeta function.',
    howComplexAnalysisIsUsed: [
      'Riemann zeta function: ζ(s) = Σ 1/n^s extends to ℂ via analytic continuation',
      'Prime number theorem proved using ζ(s) and its zeros',
      'Riemann Hypothesis: all non-trivial zeros have Re(s) = 1/2 (unsolved!)',
      'Functional equation: ζ(s) = 2^s π^(s-1) sin(πs/2) Γ(1-s) ζ(1-s)',
      'Contour integration counts primes in intervals',
    ],
    keyFormulas: [
      'ζ(s) = Π (1 - p^(-s))^(-1) (Euler product)',
      'π(x) ~ x/ln(x) (prime counting function)',
    ],
    realWorldExample:
      'Cryptography (RSA), random number generation, hash functions, understanding prime distribution',
    funFact:
      'The million-dollar Riemann Hypothesis is a problem in complex analysis! Solving it would revolutionize cryptography and number theory.',
  },
};

/**
 * Applications Showcase
 */
export function ApplicationsShowcase() {
  const [selectedApp, setSelectedApp] = useState<ApplicationArea>('signal-processing');

  const app = APPLICATIONS[selectedApp];

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Application Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose an application area:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {(Object.keys(APPLICATIONS) as ApplicationArea[]).map((key) => {
            const a = APPLICATIONS[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedApp(key)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  selectedApp === key
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950'
                    : 'border-border bg-card hover:border-emerald-300'
                }`}
              >
                <div className="font-bold text-xs text-foreground"><MathText>{a.name}</MathText></div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Application Details */}
      <div className="mb-6 p-6 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950 dark:to-teal-950 rounded-lg border-2 border-emerald-500">
        <div className="flex items-center gap-3 mb-3">
          <div>
            <div className="text-2xl font-bold text-emerald-900 dark:text-emerald-100">
              <MathText>{app.name}</MathText>
            </div>
            <div className="text-sm text-emerald-700 dark:text-emerald-300"><MathText>{app.field}</MathText></div>
          </div>
        </div>
        <div className="text-foreground/80 text-base"><MathText>{app.description}</MathText></div>
      </div>

      {/* How Complex Analysis is Used */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          How Complex Analysis is Used:
        </h4>
        <div className="bg-blue-50 dark:bg-blue-950 rounded-lg p-4 border border-blue-300 dark:border-blue-700">
          <ul className="space-y-2">
            {app.howComplexAnalysisIsUsed.map((point, idx) => (
              <li key={idx} className="flex items-start">
                <span className="text-blue-600 dark:text-blue-400 mr-2 font-bold">•</span>
                <span className="text-sm text-foreground/80"><MathText>{point}</MathText></span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Key Formulas */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Key Formulas:
        </h4>
        <div className="bg-purple-50 dark:bg-purple-950 rounded-lg p-4 border border-purple-300 dark:border-purple-700">
          <div className="space-y-2">
            {app.keyFormulas.map((formula, idx) => (
              <div
                key={idx}
                className="font-mono text-sm text-purple-900 dark:text-purple-100 p-2 bg-card rounded"
              >
                <MathText>{formula}</MathText>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Real-World Example */}
      <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-950 rounded-lg border border-yellow-300 dark:border-yellow-700">
        <h4 className="text-sm font-semibold text-yellow-900 dark:text-yellow-100 mb-2">
          Real-World Examples:
        </h4>
        <div className="text-sm text-foreground/80"><MathText>{app.realWorldExample}</MathText></div>
      </div>

      {/* Fun Fact */}
      <div className="p-4 bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-950 dark:to-rose-950 rounded-lg border-2 border-pink-400 dark:border-pink-600">
        <div className="flex items-start gap-2">
          <div>
            <div className="font-bold text-pink-900 dark:text-pink-100 mb-1">Fun Fact:</div>
            <div className="text-sm text-foreground/80"><MathText>{app.funFact}</MathText></div>
          </div>
        </div>
      </div>
    </div>
  );
}
