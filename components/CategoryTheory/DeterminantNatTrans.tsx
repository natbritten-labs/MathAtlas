'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * Demo 2: Determinant Natural Transformation
 * det: GL_n → k*, verify naturality with 2x2 matrices
 */
export function DeterminantNatTrans() {
  const [matA, setMatA] = useState([[2, 1], [0, 3]]);
  const [matB, setMatB] = useState([[1, 0], [1, 1]]);

  const det = (m: number[][]) => m[0][0] * m[1][1] - m[0][1] * m[1][0];
  const matMul = (a: number[][], b: number[][]) => [
    [a[0][0]*b[0][0] + a[0][1]*b[1][0], a[0][0]*b[0][1] + a[0][1]*b[1][1]],
    [a[1][0]*b[0][0] + a[1][1]*b[1][0], a[1][0]*b[0][1] + a[1][1]*b[1][1]],
  ];

  const product = matMul(matA, matB);
  const detA = det(matA);
  const detB = det(matB);
  const detProduct = det(product);
  const productOfDets = detA * detB;

  const presets: { name: string; a: number[][]; b: number[][] }[] = [
    { name: 'Example 1', a: [[2, 1], [0, 3]], b: [[1, 0], [1, 1]] },
    { name: 'Example 2', a: [[0, -1], [1, 0]], b: [[2, 0], [0, 2]] },
    { name: 'Example 3', a: [[1, 2], [3, 4]], b: [[5, 6], [7, 8]] },
  ];

  const renderMatrix = (m: number[][], label: string) => (
    <div className="text-center">
      <div className="text-xs font-bold text-muted-foreground mb-1">{label}</div>
      <div className="font-mono text-sm bg-card rounded px-3 py-1.5 border border-border inline-block">
        <div>[ {m[0][0]} &nbsp; {m[0][1]} ]</div>
        <div>[ {m[1][0]} &nbsp; {m[1][1]} ]</div>
      </div>
    </div>
  );

  return (
    <>
      <div className="flex gap-2 mb-4 flex-wrap">
        {presets.map((p, i) => (
          <ActionButton onClick={() => { setMatA(p.a); setMatB(p.b); }} size="default" key={i}>
            {p.name}
          </ActionButton>
        ))}
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg p-4 mb-4">
        {/* Path 1: det(A·B) */}
        <div className="mb-4">
          <div className="text-xs font-bold text-green-600 dark:text-green-400 mb-2">Path 1: Multiply first, then take det</div>
          <div className="flex items-center gap-3 flex-wrap justify-center">
            {renderMatrix(matA, 'A')}
            <span className="text-lg">×</span>
            {renderMatrix(matB, 'B')}
            <span className="text-lg">=</span>
            {renderMatrix(product, 'A·B')}
            <span className="text-lg">→</span>
            <div className="text-center">
              <div className="text-xs font-bold text-muted-foreground mb-1">det(A·B)</div>
              <div className="text-xl font-bold text-green-600 dark:text-green-400">{detProduct}</div>
            </div>
          </div>
        </div>

        {/* Path 2: det(A) · det(B) */}
        <div>
          <div className="text-xs font-bold text-amber-600 dark:text-amber-400 mb-2">Path 2: Take dets first, then multiply</div>
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <div className="text-center">
              <div className="text-xs text-gray-500">det(A)</div>
              <div className="text-lg font-bold text-module">{detA}</div>
            </div>
            <span className="text-lg">×</span>
            <div className="text-center">
              <div className="text-xs text-gray-500">det(B)</div>
              <div className="text-lg font-bold text-module">{detB}</div>
            </div>
            <span className="text-lg">=</span>
            <div className="text-xl font-bold text-amber-600 dark:text-amber-400">{productOfDets}</div>
          </div>
        </div>
      </div>

      <div className={`text-center p-3 rounded-lg border mb-4 ${
        detProduct === productOfDets
          ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
          : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
      }`}>
        <span className={`font-mono font-semibold ${
          detProduct === productOfDets ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'
        }`}>
          det(A·B) = {detProduct} {detProduct === productOfDets ? '=' : '≠'} {productOfDets} = det(A)·det(B)
          {detProduct === productOfDets && ' — det is a group homomorphism!'}
        </span>
      </div>

    </>
  );
}
