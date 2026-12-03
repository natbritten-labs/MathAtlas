'use client';

import React, { useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

interface Polynomial {
  name: string;
  label: string;
  eval: (x: number, mod: number) => number;
  derivEval: (x: number, mod: number) => number;
}

function posmod(a: number, m: number): number {
  return ((a % m) + m) % m;
}

const POLYNOMIALS: Polynomial[] = [
  {
    name: 'x^2 - 2',
    label: 'x\u00B2 \u2212 2',
    eval: (x, mod) => posmod(x * x - 2, mod),
    derivEval: (x, mod) => posmod(2 * x, mod),
  },
  {
    name: 'x^2 - 6',
    label: 'x\u00B2 \u2212 6',
    eval: (x, mod) => posmod(x * x - 6, mod),
    derivEval: (x, mod) => posmod(2 * x, mod),
  },
  {
    name: 'x^2 + 1',
    label: 'x\u00B2 + 1',
    eval: (x, mod) => posmod(x * x + 1, mod),
    derivEval: (x, mod) => posmod(2 * x, mod),
  },
  {
    name: 'x^3 - 1',
    label: 'x\u00B3 \u2212 1',
    eval: (x, mod) => posmod(x * x * x - 1, mod),
    derivEval: (x, mod) => posmod(3 * x * x, mod),
  },
];

const PRIMES = [3, 5, 7, 11, 13];

function modInverse(a: number, mod: number): number | null {
  a = posmod(a, mod);
  if (a === 0) return null;
  let [old_r, r] = [a, mod];
  let [old_s, s] = [1, 0];
  while (r !== 0) {
    const q = Math.floor(old_r / r);
    [old_r, r] = [r, old_r - q * r];
    [old_s, s] = [s, old_s - q * s];
  }
  if (old_r !== 1) return null;
  return posmod(old_s, mod);
}

function intPow(base: number, exp: number): number {
  let result = 1;
  for (let i = 0; i < exp; i++) result *= base;
  return result;
}

interface LiftNode {
  value: number;
  level: number;
  fValue: number;
  children: LiftNode[];
  singular: boolean;
}

export function HenselLifting() {
  const [polyIdx, setPolyIdx] = useState(0);
  const [prime, setPrime] = useState(7);
  const [liftLevel, setLiftLevel] = useState(0);
  const [, setSelectedPath] = useState<number[]>([]);

  const poly = POLYNOMIALS[polyIdx];

  // Find roots mod p
  const rootsModP: number[] = [];
  for (let i = 0; i < prime; i++) {
    if (poly.eval(i, prime) === 0) {
      rootsModP.push(i);
    }
  }

  // Build lifting tree
  const buildTree = useCallback((): LiftNode[] => {
    if (rootsModP.length === 0) return [];

    const trees: LiftNode[] = rootsModP.map((r) => {
      const fDeriv = poly.derivEval(r, prime);
      const isSingular = fDeriv % prime === 0;
      return {
        value: r,
        level: 0,
        fValue: poly.eval(r, prime),
        children: [],
        singular: isSingular,
      };
    });

    function liftNode(node: LiftNode, maxLevel: number) {
      if (node.level >= maxLevel) return;
      if (node.singular) return;

      const nextLevel = node.level + 1;
      const nextMod = intPow(prime, nextLevel + 1);
      const pPower = intPow(prime, nextLevel);

      const fVal = poly.eval(node.value, nextMod);
      const fDeriv = poly.derivEval(node.value, prime);
      const inv = modInverse(fDeriv, prime);

      if (inv === null) {
        node.singular = true;
        return;
      }

      const fDivPower = Math.round(fVal / pPower);
      const d = posmod(-fDivPower * inv, prime);
      const newValue = posmod(node.value + d * pPower, nextMod);
      const newFVal = poly.eval(newValue, nextMod);

      const childNode: LiftNode = {
        value: newValue,
        level: nextLevel,
        fValue: newFVal,
        children: [],
        singular: false,
      };

      node.children = [childNode];
      liftNode(childNode, maxLevel);
    }

    trees.forEach((tree) => liftNode(tree, liftLevel));
    return trees;
  }, [rootsModP.length, liftLevel, polyIdx, prime]);

  const trees = buildTree();

  const handleReset = () => {
    setPolyIdx(0);
    setPrime(7);
    setLiftLevel(0);
    setSelectedPath([]);
  };

  const handleLift = () => {
    if (liftLevel < 7) setLiftLevel((l) => l + 1);
  };

  function renderTree(nodes: LiftNode[], depth: number = 0): React.ReactNode[] {
    const rows: React.ReactNode[] = [];
    nodes.forEach((node, idx) => {
      const pPower = intPow(prime, node.level + 1);
      const digits = getDigits(node.value, prime, node.level + 1);
      rows.push(
        <div
          key={`${depth}-${idx}-${node.level}`}
          className="flex items-center gap-3 py-2"
          style={{ paddingLeft: `${node.level * 24}px` }}
        >
          {node.level > 0 && (
            <svg width="20" height="20" className="flex-shrink-0">
              <path
                d="M10 0 L10 10 L20 10"
                stroke="currentColor"
                className="text-amber-400 dark:text-amber-500"
                strokeWidth="2"
                fill="none"
              />
            </svg>
          )}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex gap-0.5">
              {digits.map((d, i) => (
                <span
                  key={i}
                  className={`w-7 h-8 flex items-center justify-center rounded text-sm font-mono font-bold border ${
                    i === digits.length - 1 && node.level > 0
                      ? 'border-amber-400 bg-primary/10 text-module'
                      : 'border-border bg-gray-50 dark:bg-gray-700 text-foreground/80'
                  }`}
                >
                  {d}
                </span>
              ))}
            </div>
            <span className="text-sm text-muted-foreground">
              = {node.value}
            </span>
            <span className="text-xs text-muted-foreground">
              (mod {pPower})
            </span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                node.fValue === 0
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                  : 'bg-primary/10 text-module'
              }`}
            >
              f(x) {'\u2261'} {node.fValue} (mod {pPower})
            </span>
            {node.singular && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
                f&apos;(x) {'\u2261'} 0 -- singular, cannot lift
              </span>
            )}
          </div>
        </div>
      );
      if (node.children.length > 0) {
        rows.push(...renderTree(node.children, depth + 1));
      }
    });
    return rows;
  }

  function getDigits(value: number, p: number, count: number): number[] {
    const digits: number[] = [];
    let v = value;
    for (let i = 0; i < count; i++) {
      digits.push(posmod(v, p));
      v = Math.floor(v / p);
    }
    return digits.reverse();
  }

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Hensel Lifting
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-4">
        Pick a polynomial and a prime. If a root exists mod p with non-zero derivative,
        Hensel&apos;s Lemma lifts it uniquely to higher p-adic precision, one digit at a time --
        just like Newton&apos;s method.
      </p>

      {/* Controls */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Polynomial f(x)
          </label>
          <div className="flex gap-1.5 flex-wrap">
            {POLYNOMIALS.map((pol, idx) => (
              <ToggleButton
                pressed={polyIdx === idx}
                onPressedChange={() => {
                  setPolyIdx(idx);
                  setLiftLevel(0);
                  setSelectedPath([]);
                }}
                size="default"
                key={idx}
              >
                <MathText>{pol.label}</MathText>
              </ToggleButton>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Prime p
          </label>
          <div className="flex gap-1.5">
            {PRIMES.map((pr) => (
              <button
                key={pr}
                onClick={() => {
                  setPrime(pr);
                  setLiftLevel(0);
                  setSelectedPath([]);
                }}
                className={`w-10 h-10 rounded-lg text-sm font-semibold transition-all ${
                  prime === pr
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-secondary text-foreground/80 hover:bg-amber-100 dark:hover:bg-amber-900/30'
                }`}
              >
                {pr}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Root status */}
      <div className="mb-4">
        {rootsModP.length === 0 ? (
          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
            <p className="text-sm text-red-700 dark:text-red-400">
              <strong>No roots mod {prime}.</strong> The polynomial <MathText>{poly.label}</MathText> has no solution
              modulo {prime}, so Hensel&apos;s Lemma does not apply. There is no {prime}-adic root.
            </p>
          </div>
        ) : (
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 mb-4">
            <p className="text-sm text-green-700 dark:text-green-400">
              <strong>
                {rootsModP.length} root{rootsModP.length > 1 ? 's' : ''} found mod {prime}:
              </strong>{' '}
              x {'\u2261'}{' '}
              {rootsModP.map((r, i) => (
                <span key={i}>
                  {i > 0 ? ', ' : ''}
                  <span className="font-mono font-bold">{r}</span>
                </span>
              ))}{' '}
              (mod {prime})
            </p>
          </div>
        )}
      </div>

      {/* Lift button */}
      {rootsModP.length > 0 && (
        <div className="mb-4 flex items-center gap-3">
          <ActionButton primary size="default" onClick={handleLift} disabled={liftLevel >= 7}>
            Lift to mod {prime}
            <sup>{liftLevel + 2}</sup> = {intPow(prime, liftLevel + 2)}
          </ActionButton>
          <span className="text-sm text-muted-foreground">
            Current precision: mod {prime}<sup>{liftLevel + 1}</sup> ={' '}
            {intPow(prime, liftLevel + 1)}
          </span>
        </div>
      )}

      {/* Lifting tree */}
      {trees.length > 0 && (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 overflow-x-auto">
          <p className="text-xs font-medium text-muted-foreground mb-3">
            Lifting tree -- each level adds one {prime}-adic digit (shown left-to-right,
            most significant first):
          </p>
          <div className="space-y-0">{renderTree(trees)}</div>
        </div>
      )}

      {/* Formula reference */}
      {rootsModP.length > 0 && (
        <div className="mt-4 bg-primary/10 rounded-lg p-4">
          <p className="text-sm text-foreground/80">
            <strong>Hensel&apos;s lifting formula:</strong>{' '}
            <span className="font-mono text-module">
              x<sub>n+1</sub> = x<sub>n</sub> - f(x<sub>n</sub>) / f&apos;(x<sub>n</sub>) mod p<sup>n+1</sup>
            </span>
            . This is exactly Newton&apos;s method, but convergence in the p-adic metric is
            guaranteed when f&apos;(x<sub>0</sub>) {'\u2262'} 0 (mod p).
          </p>
        </div>
      )}
    </div>
  );
}
