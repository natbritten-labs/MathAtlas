'use client';

import React, { useState } from 'react';
import { getAllSymmetries } from '@/lib/group-theory/geometry';
import { identity as idPerm, permEqual, compose } from '@/lib/galois/groups';
import { MathText } from '@/components/shared/MathText';

export function IdentityInverseFinder() {
  const n = 3;
  const symmetries = getAllSymmetries(n, 100);
  const id = idPerm(n);

  const [phase, setPhase] = useState<'find-identity' | 'find-inverses' | 'done'>('find-identity');
  const [foundIdentity, setFoundIdentity] = useState(false);
  const [foundInverses, setFoundInverses] = useState<Set<number>>(new Set());
  const [selectedElement, setSelectedElement] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');

  const handleIdentityGuess = (idx: number) => {
    if (permEqual(symmetries[idx].permutation, id)) {
      setFoundIdentity(true);
      setFeedback(`Correct! "${symmetries[idx].label}" is the identity -- it leaves everything unchanged.`);
      setTimeout(() => {
        setPhase('find-inverses');
        setFeedback('Now find the inverse of each element. Click an element, then click its inverse.');
      }, 1500);
    } else {
      setFeedback(`Not quite. Try composing ${symmetries[idx].label} with another element -- does it leave the other unchanged?`);
    }
  };

  const handleInverseClick = (idx: number) => {
    if (phase !== 'find-inverses') return;

    if (selectedElement === null) {
      setSelectedElement(idx);
      setFeedback(`Selected ${symmetries[idx].label}. Now click its inverse.`);
    } else {
      const product = compose(symmetries[selectedElement].permutation, symmetries[idx].permutation);
      if (permEqual(product, id)) {
        const newFound = new Set(foundInverses);
        newFound.add(selectedElement);
        newFound.add(idx);
        setFoundInverses(newFound);
        setFeedback(`${symmetries[selectedElement].label} * ${symmetries[idx].label} = e. They are inverses!`);
        setSelectedElement(null);
        if (newFound.size === symmetries.length) {
          setPhase('done');
          setFeedback('All inverses found! Every element has an inverse.');
        }
      } else {
        setFeedback(`${symmetries[selectedElement].label} * ${symmetries[idx].label} ≠ e. Try again.`);
        setSelectedElement(null);
      }
    }
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <p className="text-sm text-muted-foreground mb-4">
        {phase === 'find-identity'
          ? 'Which symmetry is the identity? Click the "do nothing" element.'
          : phase === 'find-inverses'
          ? 'Click an element, then click its inverse (the element that undoes it).'
          : 'All inverses found!'}
      </p>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
        {symmetries.map((s, i) => (
          <button
            key={i}
            onClick={() => phase === 'find-identity' ? handleIdentityGuess(i) : handleInverseClick(i)}
            className={`px-3 py-3 rounded-lg text-center text-sm font-mono transition-all duration-200 ${
              phase === 'done' || (phase === 'find-inverses' && foundInverses.has(i))
                ? 'bg-primary/10 text-teal-800 dark:text-teal-200 border-2 border-teal-400'
                : i === selectedElement
                ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 border-2 border-amber-400 scale-105'
                : foundIdentity && i === 0
                ? 'bg-primary/10 text-teal-800 dark:text-teal-200 border border-primary/30'
                : 'bg-gray-50 dark:bg-gray-700 text-foreground/80 border border-border hover:bg-gray-100 dark:hover:bg-gray-600'
            }`}
          >
            <MathText>{s.label}</MathText>
          </button>
        ))}
      </div>

      {feedback && (
        <div className={`text-sm p-3 rounded-lg ${
          feedback.includes('Correct') || feedback.includes('inverses!')
            ? 'bg-primary/10 text-module'
            : feedback.includes('Not quite')
            ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300'
            : 'bg-muted/50 text-muted-foreground'
        }`}>
          <MathText>{feedback}</MathText>
        </div>
      )}
    </div>
  );
}
