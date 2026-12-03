'use client';

import React, { useState, useMemo } from 'react';

interface RingExample {
  id: string;
  name: string;
  notation: string;
  description: string;
  example: string;
  commutative: boolean;
  hasUnity: boolean;
  integralDomain: boolean;
  field: boolean;
  details: string;
}

const RINGS: RingExample[] = [
  {
    id: 'Z', name: 'Integers', notation: '\u2124',
    description: 'The ring of integers under standard addition and multiplication.',
    example: '3 \u00d7 (-4) = -12',
    commutative: true, hasUnity: true, integralDomain: true, field: false,
    details: 'The integers form the prototypical integral domain. Every nonzero element has no zero divisors, but only \u00b11 are units. The quotient field is \u211a.',
  },
  {
    id: 'Q', name: 'Rationals', notation: '\u211a',
    description: 'The field of rational numbers.',
    example: '2/3 \u00d7 3/2 = 1',
    commutative: true, hasUnity: true, integralDomain: true, field: true,
    details: 'Every nonzero rational has a multiplicative inverse, making \u211a a field. It is the fraction field of \u2124 and is the smallest field of characteristic 0.',
  },
  {
    id: 'Z6', name: 'Integers mod 6', notation: '\u2124/6\u2124',
    description: 'Modular arithmetic with 6 elements.',
    example: '2 \u00d7 3 \u2261 0 (mod 6)',
    commutative: true, hasUnity: true, integralDomain: false, field: false,
    details: 'Since 6 is composite, \u2124/6\u2124 has zero divisors: 2\u00d73=0 and 3\u00d74=0. By CRT, \u2124/6\u2124 \u2245 \u2124/2\u2124 \u00d7 \u2124/3\u2124.',
  },
  {
    id: 'Zi', name: 'Gaussian Integers', notation: '\u2124[i]',
    description: 'Complex numbers a+bi with integer a, b.',
    example: '(1+i)(1\u2212i) = 2',
    commutative: true, hasUnity: true, integralDomain: true, field: false,
    details: 'The Gaussian integers form a Euclidean domain with norm N(a+bi) = a\u00b2+b\u00b2. Units are {1, -1, i, -i}. Primes include 1+i and 2+i.',
  },
  {
    id: 'Zx', name: 'Polynomials over \u2124', notation: '\u2124[x]',
    description: 'Polynomials with integer coefficients.',
    example: '(x+1)(x\u22121) = x\u00b2\u22121',
    commutative: true, hasUnity: true, integralDomain: true, field: false,
    details: '\u2124[x] is an integral domain but not a PID: the ideal (2, x) is not principal. Its units are just \u00b11.',
  },
];

function Badge({ label, value }: { label: string; value: boolean }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
      value ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
        : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-500'
    }`}>
      {label}: {value ? 'Yes' : 'No'}
    </span>
  );
}

function PropertySummary({ rings }: { rings: RingExample[] }) {
  const counts = useMemo(() => ({
    commutative: rings.filter((r) => r.commutative).length,
    unity: rings.filter((r) => r.hasUnity).length,
    domain: rings.filter((r) => r.integralDomain).length,
    field: rings.filter((r) => r.field).length,
  }), [rings]);

  return (
    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
      <span>Commutative: {counts.commutative}/{rings.length}</span>
      <span>Has Unity: {counts.unity}/{rings.length}</span>
      <span>Integral Domain: {counts.domain}/{rings.length}</span>
      <span>Field: {counts.field}/{rings.length}</span>
    </div>
  );
}

export function RingExamplesDemo() {
  const [expanded, setExpanded] = useState<string | null>(null);

  const cards = useMemo(() => RINGS, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="p-4 overflow-x-auto">
        <div className="flex gap-3 min-w-max">
          {cards.map((ring) => {
            const isExpanded = expanded === ring.id;
            return (
              <button key={ring.id} onClick={() => setExpanded(isExpanded ? null : ring.id)}
                className={`flex-shrink-0 w-52 text-left rounded-lg border transition-all p-3 ${
                  isExpanded
                    ? 'border-emerald-500 bg-primary/10 ring-1 ring-emerald-500/30'
                    : 'border-border bg-muted/50 hover:border-emerald-400'
                }`}>
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="text-lg font-bold text-module">{ring.notation}</span>
                  <span className="text-xs text-muted-foreground">{ring.name}</span>
                </div>
                <p className="text-xs text-foreground/80 mb-2">{ring.description}</p>
                <p className="text-xs font-mono text-muted-foreground mb-2 bg-gray-100 dark:bg-gray-900 rounded px-1.5 py-0.5">
                  {ring.example}
                </p>
                <div className="flex flex-wrap gap-1">
                  <Badge label="Comm" value={ring.commutative} />
                  <Badge label="Unity" value={ring.hasUnity} />
                  <Badge label="Domain" value={ring.integralDomain} />
                  <Badge label="Field" value={ring.field} />
                </div>
                {isExpanded && (
                  <div className="mt-3 pt-2 border-t border-primary/30">
                    <p className="text-xs text-foreground/80 leading-relaxed">{ring.details}</p>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="p-3 border-t border-border bg-muted/50 space-y-2">
        <PropertySummary rings={cards} />
        <p className="text-xs text-muted-foreground">
          Click a card to expand details. Scroll horizontally to see all examples.
          Fields are always integral domains, and integral domains are always commutative rings with unity.
        </p>
      </div>
    </div>
  );
}
