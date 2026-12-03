'use client';

import React, { useState, useMemo } from 'react';
import {
  entropy,
  binaryEntropy,
  informationContent,
  maxEntropy,
} from '@/lib/algorithms';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function EntropyVisualizer() {
  const [numOutcomes, setNumOutcomes] = useState(4);
  const [probabilities, setProbabilities] = useState<number[]>([0.25, 0.25, 0.25, 0.25]);
  const [binaryP, setBinaryP] = useState(0.5);

  // Ensure probabilities array matches numOutcomes
  const normalizedProbs = useMemo(() => {
    let probs = [...probabilities];

    // Adjust length
    while (probs.length < numOutcomes) {
      probs.push(0);
    }
    probs = probs.slice(0, numOutcomes);

    // Normalize to sum to 1
    const sum = probs.reduce((a, b) => a + b, 0);
    if (sum > 0) {
      probs = probs.map(p => p / sum);
    } else {
      probs = probs.map(() => 1 / numOutcomes);
    }

    return probs;
  }, [probabilities, numOutcomes]);

  const currentEntropy = useMemo(() => entropy(normalizedProbs), [normalizedProbs]);
  const maxEnt = useMemo(() => maxEntropy(numOutcomes), [numOutcomes]);
  const binaryEnt = useMemo(() => binaryEntropy(binaryP), [binaryP]);

  const updateProbability = (index: number, value: number) => {
    const newProbs = [...probabilities];
    while (newProbs.length < numOutcomes) {
      newProbs.push(0);
    }
    newProbs[index] = Math.max(0, value);
    setProbabilities(newProbs);
  };

  const setUniform = () => {
    setProbabilities(Array(numOutcomes).fill(1));
  };

  const setSkewed = () => {
    const probs = Array(numOutcomes).fill(1);
    probs[0] = numOutcomes * 2; // First outcome is much more likely
    setProbabilities(probs);
  };

  const setExtreme = () => {
    const probs = Array(numOutcomes).fill(0.01);
    probs[0] = 100;
    setProbabilities(probs);
  };

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-6">
      {/* Introduction */}
      <div className="bg-gray-800 rounded p-3 border border-gray-700">
        <h4 className="text-sm font-bold text-white mb-2">Shannon Entropy</h4>
        <p className="text-sm text-gray-300">
          <span className="font-mono text-emerald-400">H(X) = -Σ p(x) log₂ p(x)</span> measures
          the average &quot;surprise&quot; or information content. Low entropy = predictable.
          High entropy = unpredictable.
        </p>
      </div>

      {/* Binary Entropy */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-gray-300">Binary Entropy Function</h4>
        <div className="flex items-center gap-4">
          <label className="text-sm text-gray-400">p(success):</label>
          <RangeInput
            min={0}
            max={1}
            step={0.01}
            value={binaryP}
            onChange={(e) => setBinaryP(Number(e.target.value))}
            className="flex-1 max-w-xs"
          />
          <span className="text-sm font-mono text-white w-12"><MathText>{binaryP.toFixed(2)}</MathText></span>
        </div>

        <div className="flex justify-center">
          <svg width="400" height="120" className="bg-gray-950 rounded">
            {/* Axes */}
            <line x1="40" y1="100" x2="380" y2="100" stroke="#4b5563" />
            <line x1="40" y1="10" x2="40" y2="100" stroke="#4b5563" />

            {/* Axis labels */}
            <text x="210" y="115" textAnchor="middle" fill="#9ca3af" fontSize="10">p</text>
            <text x="20" y="55" textAnchor="middle" fill="#9ca3af" fontSize="10" transform="rotate(-90, 20, 55)">H(p)</text>

            {/* Binary entropy curve */}
            <path
              d={`M 40 100 ${Array.from({ length: 101 }, (_, i) => {
                const p = i / 100;
                const h = binaryEntropy(p);
                const x = 40 + p * 340;
                const y = 100 - h * 90;
                return `L ${x} ${y}`;
              }).join(' ')}`}
              fill="none"
              stroke="#10b981"
              strokeWidth="2"
            />

            {/* Current point */}
            <circle
              cx={40 + binaryP * 340}
              cy={100 - binaryEnt * 90}
              r={6}
              fill="#10b981"
              stroke="white"
              strokeWidth={2}
            />

            {/* Value labels */}
            <text x="40" y="115" textAnchor="middle" fill="#6b7280" fontSize="9">0</text>
            <text x="210" y="115" textAnchor="middle" fill="#6b7280" fontSize="9">0.5</text>
            <text x="380" y="115" textAnchor="middle" fill="#6b7280" fontSize="9">1</text>
            <text x="35" y="13" textAnchor="end" fill="#6b7280" fontSize="9">1</text>
          </svg>
        </div>

        <div className="text-center">
          <span className="text-gray-400">H(<MathText>{binaryP.toFixed(2)}</MathText>) = </span>
          <span className="text-2xl font-bold text-emerald-400"><MathText>{binaryEnt.toFixed(4)}</MathText></span>
          <span className="text-gray-400"> bits</span>
        </div>
      </div>

      {/* General Entropy */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <h4 className="text-sm font-medium text-gray-300">General Entropy</h4>
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-400">Outcomes:</label>
            <RangeInput
              min={2}
              max={8}
              value={numOutcomes}
              onChange={(e) => setNumOutcomes(Number(e.target.value))}
              className="w-20"
            />
            <span className="text-sm font-mono text-white">{numOutcomes}</span>
          </div>
        </div>

        {/* Preset buttons */}
        <div className="flex gap-2">
          <ActionButton onClick={setUniform}>
            Uniform
          </ActionButton>
          <ActionButton onClick={setSkewed}>
            Skewed
          </ActionButton>
          <ActionButton onClick={setExtreme}>
            Nearly Certain
          </ActionButton>
        </div>

        {/* Probability sliders */}
        <div className="space-y-2">
          {normalizedProbs.map((p, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="text-sm text-gray-400 w-16">p(x={i})</span>
              <RangeInput
                min={0}
                max={100}
                value={probabilities[i] * 100 || 0}
                onChange={(e) => updateProbability(i, Number(e.target.value) / 100)}
                className="flex-1"
              />
              <span className="text-sm font-mono text-white w-16"><MathText>{(p * 100).toFixed(1)}</MathText>%</span>
              <div
                className="h-4 bg-blue-600 rounded"
                style={{ width: `${p * 100}px` }}
              />
            </div>
          ))}
        </div>

        {/* Entropy visualization */}
        <div className="bg-gray-800 rounded p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-400">Current Entropy:</span>
            <span className="text-2xl font-bold text-emerald-400"><MathText>{currentEntropy.toFixed(4)}</MathText> bits</span>
          </div>

          {/* Entropy bar */}
          <div className="relative h-6 bg-gray-700 rounded overflow-hidden">
            <div
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all"
              style={{ width: `${(currentEntropy / maxEnt) * 100}%` }}
            />
            <div
              className="absolute top-0 h-full border-r-2 border-white"
              style={{ left: `${100}%` }}
            />
          </div>

          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>0 (certain)</span>
            <span>Max: <MathText>{maxEnt.toFixed(2)}</MathText> bits (uniform)</span>
          </div>

          {/* Efficiency metric */}
          <div className="mt-3 text-center">
            <span className="text-gray-400">Efficiency: </span>
            <span className="text-lg font-bold text-purple-400">
              <MathText>{((currentEntropy / maxEnt) * 100).toFixed(1)}</MathText>%
            </span>
            <span className="text-gray-500 text-sm"> of maximum</span>
          </div>
        </div>
      </div>

      {/* Information content breakdown */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Information Content per Outcome</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {normalizedProbs.map((p, i) => {
            const info = p > 0 ? informationContent(p) : Infinity;
            const contribution = p > 0 ? p * info : 0;

            return (
              <div key={i} className="bg-gray-800 rounded p-2 text-center">
                <div className="text-xs text-gray-400">x = {i}</div>
                <div className="text-sm font-mono text-blue-400">
                  I = <MathText>{info === Infinity ? '∞' : info.toFixed(2)}</MathText>
                </div>
                <div className="text-xs text-gray-500">
                  p·I = <MathText>{contribution.toFixed(3)}</MathText>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-gray-500 text-center">
          I(x) = -log₂(p(x)) = &quot;bits of surprise&quot; when x occurs
        </p>
      </div>

      {/* Connection to algorithms */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">Why This Matters for Algorithms</h4>
        <ul className="text-sm text-gray-300 space-y-1 list-disc list-inside">
          <li>Expected comparisons in search ≥ entropy of distribution</li>
          <li>Huffman coding achieves average length ≈ entropy</li>
          <li>Sorting n items needs log₂(n!) ≈ n log₂ n bits minimum</li>
        </ul>
      </div>
    </div>
  );
}
