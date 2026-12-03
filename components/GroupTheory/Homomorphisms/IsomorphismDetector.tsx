'use client';

import React, { useState } from 'react';
import { cyclicGroup, klein4, dihedralGroup, symmetricGroup3, buildCayleyTable, type Permutation } from '@/lib/galois/groups';
import { checkIsomorphism } from '@/lib/group-theory/homomorphisms';
import { MathText } from '@/components/shared/MathText';

const GROUPS: { label: string; getElements: () => Permutation[] }[] = [
  { label: 'Z2', getElements: () => cyclicGroup(2) },
  { label: 'Z3', getElements: () => cyclicGroup(3) },
  { label: 'Z4', getElements: () => cyclicGroup(4) },
  { label: 'V4', getElements: () => klein4() },
  { label: 'Z6', getElements: () => cyclicGroup(6) },
  { label: 'S3 (D3)', getElements: symmetricGroup3 },
  { label: 'D4', getElements: () => dihedralGroup(4) },
];

export function IsomorphismDetector() {
  const [aIdx, setAIdx] = useState(4); // Z6
  const [bIdx, setBIdx] = useState(5); // S3

  const elemA = GROUPS[aIdx].getElements();
  const elemB = GROUPS[bIdx].getElements();
  const tableA = buildCayleyTable(elemA);
  const tableB = buildCayleyTable(elemB);

  const sameOrder = elemA.length === elemB.length;
  const isIso = sameOrder ? checkIsomorphism(tableA, tableB) : false;

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <p className="text-sm text-muted-foreground mb-4">
        Select two groups and check if they are isomorphic (have the same structure).
      </p>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <select value={aIdx} onChange={e => setAIdx(Number(e.target.value))} className="px-3 py-2 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {GROUPS.map((g, i) => <option key={i} value={i}>{g.label} (order {g.getElements().length})</option>)}
        </select>
        <span className="text-muted-foreground font-mono text-lg">=?</span>
        <select value={bIdx} onChange={e => setBIdx(Number(e.target.value))} className="px-3 py-2 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {GROUPS.map((g, i) => <option key={i} value={i}>{g.label} (order {g.getElements().length})</option>)}
        </select>
      </div>

      <div className={`p-4 rounded-lg text-center ${
        !sameOrder
          ? 'bg-red-50 dark:bg-red-900/20'
          : isIso
          ? 'bg-primary/10'
          : 'bg-amber-50 dark:bg-amber-900/20'
      }`}>
        {!sameOrder ? (
          <p className="text-red-700 dark:text-red-300">
            Different orders ({elemA.length} vs {elemB.length}). <strong>Not isomorphic.</strong>
          </p>
        ) : isIso ? (
          <p className="text-module">
            <strong><MathText>{GROUPS[aIdx].label}</MathText></strong> and <strong><MathText>{GROUPS[bIdx].label}</MathText></strong> are <strong className="text-module">isomorphic!</strong> They have identical structure.
          </p>
        ) : (
          <p className="text-amber-700 dark:text-amber-300">
            Same order ({elemA.length}) but <strong className="text-amber-600">not isomorphic</strong>. Different structure!
          </p>
        )}
      </div>
    </div>
  );
}
