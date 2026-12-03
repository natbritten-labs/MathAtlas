'use client'

import { useState, useMemo } from 'react';
import { parseNotation } from '@/lib/solver/core/moves';
import { RubiksCube } from '@/lib/solver/core/cube';
import { applyMoves } from '@/lib/solver/core/moves';
import { Cube2D } from '@/components/CubeVisualization/Cube2D';
import {
  demonstrateConjugation,
  getKnownSubgroups,
  getNormalSubgroupContent
} from '@/lib/solver/utils/normalSubgroups';

export function NormalSubgroupsDemo() {
  const [selectedSubgroup, setSelectedSubgroup] = useState(0);
  const [sequenceInput, setSequenceInput] = useState('R U R\' U\'');
  const [conjugatorInput, setConjugatorInput] = useState('F');
  const [currentStep, setCurrentStep] = useState(0);

  const subgroups = useMemo(() => getKnownSubgroups(), []);
  const content = useMemo(() => getNormalSubgroupContent(), []);

  // Parse sequences
  const sequence = useMemo(() => {
    try {
      return parseNotation(sequenceInput);
    } catch {
      return parseNotation('R U R\' U\'');
    }
  }, [sequenceInput]);

  const conjugator = useMemo(() => {
    try {
      return parseNotation(conjugatorInput);
    } catch {
      return parseNotation('F');
    }
  }, [conjugatorInput]);

  // Generate conjugation demonstration
  const demo = useMemo(
    () => demonstrateConjugation(sequence, conjugator),
    [sequence, conjugator]
  );

  // Get cube states for visualization
  const originalCube = useMemo(() => {
    const cube = new RubiksCube();
    applyMoves(cube, sequence);
    return cube.getState();
  }, [sequence]);

  const conjugatedCube = useMemo(() => {
    const cube = new RubiksCube();
    applyMoves(cube, demo.result.result);
    return cube.getState();
  }, [demo.result]);

  const stepCube = useMemo(() => {
    if (currentStep < demo.result.visualSteps.length) {
      return demo.result.visualSteps[currentStep].state;
    }
    return conjugatedCube;
  }, [currentStep, demo.result.visualSteps, conjugatedCube]);

  return (
    <div className="space-y-8">
      {/* Educational Content */}
      <div className="bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-gray-800 dark:to-gray-900 rounded-lg p-6 border-2 border-teal-200 dark:border-teal-800">
        <h3 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">
          {content.title}
        </h3>

        <div className="space-y-4">
          <div>
            <h4 className="font-bold text-teal-700 dark:text-teal-400 mb-2">Definition</h4>
            <p className="text-gray-700 dark:text-gray-300">{content.definition}</p>
          </div>

          <div>
            <h4 className="font-bold text-teal-700 dark:text-teal-400 mb-2">Intuition</h4>
            <p className="text-gray-700 dark:text-gray-300">{content.intuition}</p>
          </div>

          <div>
            <h4 className="font-bold text-teal-700 dark:text-teal-400 mb-2">Examples</h4>
            <ul className="list-disc list-inside space-y-1 text-gray-700 dark:text-gray-300">
              {content.examples.map((example, i) => (
                <li key={i}>{example}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-teal-700 dark:text-teal-400 mb-2">Key Properties</h4>
            <ul className="list-disc list-inside space-y-1 text-gray-700 dark:text-gray-300">
              {content.properties.map((prop, i) => (
                <li key={i}>{prop}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Subgroups Explorer */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border-2 border-gray-200 dark:border-gray-700">
        <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
          Well-Known Subgroups
        </h3>

        <div className="grid md:grid-cols-2 gap-4 mb-4">
          {subgroups.map((subgroup, index) => (
            <button
              key={index}
              onClick={() => setSelectedSubgroup(index)}
              className={`p-4 rounded-lg border-2 transition-all text-left ${
                selectedSubgroup === index
                  ? 'bg-teal-100 dark:bg-teal-900/40 border-teal-500 dark:border-teal-600'
                  : 'bg-gray-50 dark:bg-gray-700 border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="font-bold text-gray-900 dark:text-white">{subgroup.name}</div>
                <div className="flex gap-1">
                  {subgroup.isNormal && (
                    <span className="px-2 py-1 bg-green-500 text-white text-xs rounded">
                      Normal
                    </span>
                  )}
                </div>
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-300">
                {subgroup.description}
              </div>
              {subgroup.order && (
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  Order: {subgroup.order.toLocaleString()}
                </div>
              )}
            </button>
          ))}
        </div>

        {selectedSubgroup !== null && (
          <div className="bg-teal-50 dark:bg-teal-900/20 p-4 rounded-lg border border-teal-300 dark:border-teal-700">
            <h4 className="font-bold mb-2 text-gray-900 dark:text-white">
              Example Elements
            </h4>
            <div className="space-y-2">
              {subgroups[selectedSubgroup].examples.map((example, i) => (
                <div key={i} className="font-mono text-sm bg-white dark:bg-gray-800 p-2 rounded text-gray-900 dark:text-white">
                  {example.length > 0 ? example.join(' ') : '(identity)'}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Conjugation Visualizer */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border-2 border-gray-200 dark:border-gray-700">
        <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
          Conjugation Visualizer
        </h3>

        <div className="mb-6">
          <p className="text-gray-700 dark:text-gray-300 mb-4">
            Conjugation transforms a sequence by &quot;moving it&quot; to a different context.
            Enter a sequence and a conjugator to see how g·h·g⁻¹ works:
          </p>

          <div className="grid md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                Original Sequence (h):
              </label>
              <input
                type="text"
                value={sequenceInput}
                onChange={(e) => setSequenceInput(e.target.value)}
                placeholder="R U R' U'"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Try: R U R&apos; U&apos; (Sexy Move)
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                Conjugator (g):
              </label>
              <input
                type="text"
                value={conjugatorInput}
                onChange={(e) => setConjugatorInput(e.target.value)}
                placeholder="F"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Try: F, R, U, etc.
              </div>
            </div>
          </div>

          <div className="bg-teal-50 dark:bg-teal-900/20 p-4 rounded-lg border border-teal-300 dark:border-teal-700 mb-4">
            <div className="font-bold mb-2 text-gray-900 dark:text-white">Formula:</div>
            <div className="font-mono text-lg text-gray-900 dark:text-white">
              {demo.formula}
            </div>
          </div>

          {/* Step-by-step visualization */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-gray-900 dark:text-white">Step-by-Step:</h4>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                  disabled={currentStep === 0}
                  className="px-3 py-1 bg-gray-300 dark:bg-gray-600 text-gray-900 dark:text-white rounded hover:bg-gray-400 dark:hover:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  ← Prev
                </button>
                <button
                  onClick={() => setCurrentStep(Math.min(demo.result.visualSteps.length - 1, currentStep + 1))}
                  disabled={currentStep === demo.result.visualSteps.length - 1}
                  className="px-3 py-1 bg-gray-300 dark:bg-gray-600 text-gray-900 dark:text-white rounded hover:bg-gray-400 dark:hover:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  Next →
                </button>
                <button
                  onClick={() => setCurrentStep(0)}
                  className="px-3 py-1 bg-teal-600 text-white rounded hover:bg-teal-700 text-sm"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
              <div className="font-medium mb-2 text-gray-900 dark:text-white">
                Step {currentStep + 1} of {demo.result.visualSteps.length}
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-300">
                {demo.steps[currentStep]}
              </div>
            </div>

            {/* Cube visualization */}
            <div className="flex justify-center">
              <Cube2D state={stepCube} />
            </div>
          </div>

          <div className="mt-4 bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <h4 className="font-bold mb-2 text-gray-900 dark:text-white">Explanation:</h4>
            <p className="text-sm text-gray-700 dark:text-gray-300">
              {demo.explanation}
            </p>
          </div>
        </div>

        {/* Comparison */}
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <h4 className="font-bold mb-2 text-gray-900 dark:text-white">Original Effect:</h4>
            <div className="flex justify-center mb-2">
              <Cube2D state={originalCube} />
            </div>
            <div className="text-sm text-center font-mono bg-gray-50 dark:bg-gray-700 p-2 rounded text-gray-900 dark:text-white">
              {sequence.join(' ')}
            </div>
          </div>

          <div>
            <h4 className="font-bold mb-2 text-gray-900 dark:text-white">Conjugated Effect:</h4>
            <div className="flex justify-center mb-2">
              <Cube2D state={conjugatedCube} />
            </div>
            <div className="text-sm text-center font-mono bg-gray-50 dark:bg-gray-700 p-2 rounded text-gray-900 dark:text-white">
              {demo.result.result.join(' ')}
            </div>
          </div>
        </div>
      </div>

      {/* Why it matters */}
      <div className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-gray-800 dark:to-gray-900 rounded-lg p-6 border-2 border-teal-200 dark:border-teal-800">
        <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
          Why Normal Subgroups Matter
        </h3>
        <div className="space-y-2 text-gray-700 dark:text-gray-300">
          <p>
            <strong>Quotient Groups:</strong> Normal subgroups let us create quotient groups G/H,
            which are simpler groups that capture the &quot;essence&quot; of G while ignoring details from H.
          </p>
          <p>
            <strong>Solving Strategy:</strong> Advanced solving methods use quotient groups to solve
            the cube in stages - first getting close (quotient), then fixing the details (normal subgroup).
          </p>
          <p>
            <strong>Group Theory:</strong> Normal subgroups are to groups what ideals are to rings -
            they&apos;re the key to understanding group structure!
          </p>
        </div>
      </div>
    </div>
  );
}
