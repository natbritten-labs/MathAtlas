'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface ProofVersion {
  id: string;
  year: number;
  title: string;
  authors: string;
  configurations: number;
  verificationMethod: string;
  trustLevel: number; // 0-100
  trustLabel: string;
  description: string;
  highlights: string[];
}

const PROOF_VERSIONS: ProofVersion[] = [
  {
    id: 'appel-haken',
    year: 1976,
    title: 'Appel-Haken',
    authors: 'Kenneth Appel & Wolfgang Haken',
    configurations: 1936,
    verificationMethod: 'IBM 370 mainframe, custom programs in assembly and Fortran',
    trustLevel: 55,
    trustLabel: 'Controversial',
    description:
      'The original proof was announced in 1976 after four years of work. Appel and Haken used a combination of hand-derived discharging rules and computer verification of 1,936 reducible configurations. The computer ran for approximately 1,200 hours on an IBM 370 mainframe. The proof was met with significant skepticism: the computer code was not publicly available, the output could not be checked by hand, and some mathematicians questioned whether it constituted a "real" proof.',
    highlights: [
      '~1,200 hours of computation',
      '487 discharging rules (hand-verified)',
      'First major theorem proved with essential computer assistance',
    ],
  },
  {
    id: 'rsst',
    year: 1997,
    title: 'Robertson-Sanders-Seymour-Thomas',
    authors: 'Neil Robertson, Daniel Sanders, Paul Seymour & Robin Thomas',
    configurations: 633,
    verificationMethod: 'Modern computers with published, verifiable C code',
    trustLevel: 78,
    trustLabel: 'Widely accepted',
    description:
      'This independent verification used the same overall strategy but with significant improvements. The unavoidable set was reduced to just 633 configurations (down from 1,936), and the discharging rules were simplified to 32 (down from 487). The computer code was published and could be run by anyone. The verification took only a few hours on a modern workstation. This proof addressed many of the criticisms of the original by being more transparent and independently checkable.',
    highlights: [
      'Only 633 configurations (vs. 1,936)',
      '32 discharging rules (vs. 487)',
      'Publicly available, readable source code',
    ],
  },
  {
    id: 'gonthier',
    year: 2005,
    title: 'Gonthier (Coq Formalization)',
    authors: 'Georges Gonthier',
    configurations: 633,
    verificationMethod: 'Coq proof assistant -- every logical step machine-verified',
    trustLevel: 95,
    trustLabel: 'Formally verified',
    description:
      'Gonthier formalized the entire proof in the Coq proof assistant, a system where every logical step is checked by a small, trusted kernel. The formalization covers both the discharging argument and the reducibility computations. The only remaining trust assumption is the correctness of the Coq kernel itself -- a much smaller and more thoroughly tested piece of software than any ad hoc verification program. This represents the gold standard for mathematical certainty.',
    highlights: [
      'Every step checked by Coq proof kernel',
      'Trust reduced to ~10,000 lines of Coq kernel code',
      '~60,000 lines of Coq proof scripts',
    ],
  },
];

interface PhilosophyArgument {
  position: string;
  points: string[];
}

const PHILOSOPHY: { pro: PhilosophyArgument; con: PhilosophyArgument } = {
  pro: {
    position: 'Yes, computer-checked proofs are real proofs',
    points: [
      'Mathematics has always relied on tools -- from notation to calculators. Computers are simply the latest tool in a long tradition.',
      'A formally verified proof in Coq is arguably more trustworthy than a 200-page hand proof, which depends on hundreds of referees making no mistakes.',
      'The proof establishes truth; the method of verification is secondary. What matters is logical validity, not human comprehension.',
    ],
  },
  con: {
    position: 'Computer proofs raise legitimate concerns',
    points: [
      'A proof should provide understanding, not just certainty. If no human can survey the entire argument, have we really "understood" why the theorem is true?',
      'Computer hardware and software can have bugs. The 1976 proof ran on a specific machine with specific code -- how do we know it was correct?',
      'Mathematical culture values elegance and insight. A brute-force case analysis, even if correct, may not satisfy the deeper goal of proof.',
    ],
  },
};

export function FormalVerificationTimeline() {
  const [activeProof, setActiveProof] = useState<string>('appel-haken');
  const [showPhilosophy, setShowPhilosophy] = useState(false);

  const current = PROOF_VERSIONS.find((p) => p.id === activeProof)!;

  const getTrustColor = (level: number): string => {
    if (level >= 85) return 'bg-green-500';
    if (level >= 70) return 'bg-blue-500';
    return 'bg-yellow-500';
  };

  const getTrustTextColor = (level: number): string => {
    if (level >= 85) return 'text-green-600 dark:text-green-400';
    if (level >= 70) return 'text-module';
    return 'text-yellow-600 dark:text-yellow-400';
  };

  return (
    <div className="bg-card rounded-xl shadow-md p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">
        Three Generations of Proof
      </h3>

      {/* Toggle between proofs */}
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        {PROOF_VERSIONS.map((proof) => (
          <ToggleButton
            pressed={activeProof === proof.id}
            onPressedChange={() => setActiveProof(proof.id)}
            size="default"
            key={proof.id}
          >
            {proof.title} ({proof.year})
          </ToggleButton>
        ))}
      </div>

      {/* Proof details card */}
      <div className="border border-border rounded-lg p-5 mb-4">
        <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
          <div>
            <h4 className="text-xl font-bold text-foreground">
              {current.title}
            </h4>
            <p className="text-sm text-muted-foreground">{current.authors}</p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-module">
              {current.year}
            </div>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div className="text-2xl font-bold text-module">
              {current.configurations.toLocaleString()}
            </div>
            <div className="text-xs text-muted-foreground">Configurations</div>
          </div>
          <div className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg col-span-1 md:col-span-2">
            <div className="text-sm font-medium text-foreground/80">
              {current.verificationMethod}
            </div>
            <div className="text-xs text-muted-foreground">Verification Method</div>
          </div>
        </div>

        {/* Trust level */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm text-muted-foreground">Trust Level</span>
            <span className={`text-sm font-semibold ${getTrustTextColor(current.trustLevel)}`}>
              {current.trustLabel} ({current.trustLevel}%)
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all duration-500 ${getTrustColor(current.trustLevel)}`}
              style={{ width: `${current.trustLevel}%` }}
            />
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-foreground/80 mb-4">{current.description}</p>

        {/* Highlights */}
        <div className="space-y-1">
          {current.highlights.map((h, idx) => (
            <div key={idx} className="flex items-start gap-2 text-sm">
              <span className="text-blue-500 mt-0.5 shrink-0">&#x2022;</span>
              <span className="text-foreground/80">{h}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Comparison timeline bar */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground/80 mb-2">
          Timeline Comparison
        </h4>
        <div className="w-full overflow-hidden rounded-lg border border-border">
          <svg
            viewBox="0 0 600 100"
            className="w-full h-auto bg-card"
            role="img"
            aria-label="Timeline of proof versions"
          >
            {/* Timeline line */}
            <line x1="60" y1="50" x2="540" y2="50" stroke="#d1d5db" strokeWidth="2" className="dark:stroke-gray-600" />

            {/* Year markers */}
            {PROOF_VERSIONS.map((proof, idx) => {
              const x = 60 + (idx / (PROOF_VERSIONS.length - 1)) * 480;
              const isActive = proof.id === activeProof;
              return (
                <g
                  key={proof.id}
                  onClick={() => setActiveProof(proof.id)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={x}
                    cy={50}
                    r={isActive ? 14 : 10}
                    fill={isActive ? '#3b82f6' : '#e5e7eb'}
                    stroke={isActive ? '#1d4ed8' : '#9ca3af'}
                    strokeWidth={2}
                    className={isActive ? '' : 'dark:fill-gray-600 dark:stroke-gray-500'}
                  />
                  <text
                    x={x}
                    y={50}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={`text-[9px] font-bold pointer-events-none select-none ${
                      isActive ? 'fill-white' : 'fill-gray-500 dark:fill-gray-400'
                    }`}
                  >
                    {proof.year}
                  </text>
                  <text
                    x={x}
                    y={80}
                    textAnchor="middle"
                    className={`text-[10px] pointer-events-none select-none ${
                      isActive
                        ? 'fill-blue-600 dark:fill-blue-400 font-semibold'
                        : 'fill-gray-500 dark:fill-gray-400'
                    }`}
                  >
                    {proof.title}
                  </text>
                  <text
                    x={x}
                    y={25}
                    textAnchor="middle"
                    className={`text-[9px] pointer-events-none select-none ${
                      isActive
                        ? 'fill-blue-600 dark:fill-blue-400'
                        : 'fill-gray-400 dark:fill-gray-500'
                    }`}
                  >
                    {proof.configurations} configs
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Philosophy discussion */}
      <div className="border border-border rounded-lg overflow-hidden">
        <button
          onClick={() => setShowPhilosophy(!showPhilosophy)}
          className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 hover:bg-muted/50 transition-colors text-left"
        >
          <span className="text-sm font-semibold text-foreground/80">
            Discussion: Is a computer-checked proof a real proof?
          </span>
          <span className="text-gray-400 text-lg">
            {showPhilosophy ? '\u2212' : '+'}
          </span>
        </button>

        {showPhilosophy && (
          <div className="p-4 space-y-4">
            {/* Pro arguments */}
            <div className="p-3 bg-green-50 dark:bg-green-900/15 border border-green-200 dark:border-green-800 rounded-lg">
              <h5 className="text-sm font-semibold text-green-700 dark:text-green-300 mb-2">
                {PHILOSOPHY.pro.position}
              </h5>
              <ul className="space-y-2">
                {PHILOSOPHY.pro.points.map((point, idx) => (
                  <li
                    key={idx}
                    className="text-sm text-foreground/80 flex items-start gap-2"
                  >
                    <span className="text-green-500 mt-0.5 shrink-0">&#x2022;</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Con arguments */}
            <div className="p-3 bg-amber-50 dark:bg-amber-900/15 border border-amber-200 dark:border-amber-800 rounded-lg">
              <h5 className="text-sm font-semibold text-amber-700 dark:text-amber-300 mb-2">
                {PHILOSOPHY.con.position}
              </h5>
              <ul className="space-y-2">
                {PHILOSOPHY.con.points.map((point, idx) => (
                  <li
                    key={idx}
                    className="text-sm text-foreground/80 flex items-start gap-2"
                  >
                    <span className="text-amber-500 mt-0.5 shrink-0">&#x2022;</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-xs text-muted-foreground italic">
              This debate continues today and touches fundamental questions about the nature of
              mathematical knowledge, the role of human understanding, and the future of
              mathematics in an age of powerful computation.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
