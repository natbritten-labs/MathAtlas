'use client';

import React, { useState, useCallback } from 'react';
import {
  galeShapley,
  randomMatchingInstance,
  DEFAULT_PROPOSERS,
  DEFAULT_ACCEPTERS,
  type MatchingInstance,
  type MatchingResult,
} from '@/lib/game-theory/matching';
import { Play, SkipForward, RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

export function GaleShapleyDemo({ className = '' }: { className?: string }) {
  const [instance, setInstance] = useState<MatchingInstance>(() =>
    randomMatchingInstance(DEFAULT_PROPOSERS, DEFAULT_ACCEPTERS)
  );
  const [result, setResult] = useState<MatchingResult | null>(null);
  const [currentStep, setCurrentStep] = useState(-1);

  const runAlgorithm = useCallback(() => {
    const res = galeShapley(instance);
    setResult(res);
    setCurrentStep(-1);
  }, [instance]);

  const nextStep = useCallback(() => {
    if (!result) {
      runAlgorithm();
      setCurrentStep(0);
      return;
    }
    if (currentStep < result.steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  }, [result, currentStep, runAlgorithm]);

  const runAll = useCallback(() => {
    if (!result) runAlgorithm();
    if (result) setCurrentStep(result.steps.length - 1);
  }, [result, runAlgorithm]);

  const reset = useCallback(() => {
    setInstance(randomMatchingInstance(DEFAULT_PROPOSERS, DEFAULT_ACCEPTERS));
    setResult(null);
    setCurrentStep(-1);
  }, []);

  const step = result && currentStep >= 0 ? result.steps[currentStep] : null;
  const currentMatching = step?.currentMatching || new Map<number, number>();

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Preference tables */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <h4 className="text-sm font-medium text-emerald-400 mb-2">Proposer Preferences</h4>
          <div className="bg-gray-800/50 rounded-lg p-3 space-y-1">
            {instance.proposerNames.map((name, i) => (
              <div key={i} className="flex items-center gap-2 text-xs">
                <span className={`font-medium w-14 ${currentMatching.has(i) ? 'text-emerald-300' : 'text-gray-300'}`}>
                  {name}
                </span>
                <span className="text-gray-500">:</span>
                {instance.proposerPrefs[i].map((pref, rank) => (
                  <span
                    key={rank}
                    className={`px-1.5 py-0.5 rounded text-[10px] ${
                      currentMatching.get(i) === pref
                        ? 'bg-emerald-700 text-emerald-200'
                        : step && result && result.steps.slice(0, currentStep + 1).some(s => s.proposer === i && s.proposedTo === pref && !s.accepted)
                          ? 'bg-red-900/50 text-red-400 line-through'
                          : 'bg-gray-700 text-gray-400'
                    }`}
                  >
                    {instance.accepterNames[pref]}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div>
          <h4 className="text-sm font-medium text-blue-400 mb-2">Accepter Preferences</h4>
          <div className="bg-gray-800/50 rounded-lg p-3 space-y-1">
            {instance.accepterNames.map((name, i) => {
              const matchedWith = [...currentMatching.entries()].find(([, a]) => a === i)?.[0];
              return (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span className={`font-medium w-16 ${matchedWith !== undefined ? 'text-blue-300' : 'text-gray-300'}`}>
                    {name}
                  </span>
                  <span className="text-gray-500">:</span>
                  {instance.accepterPrefs[i].map((pref, rank) => (
                    <span
                      key={rank}
                      className={`px-1.5 py-0.5 rounded text-[10px] ${
                        matchedWith === pref
                          ? 'bg-blue-700 text-blue-200'
                          : 'bg-gray-700 text-gray-400'
                      }`}
                    >
                      {instance.proposerNames[pref]}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3">
        <ActionButton primary size="default" onClick={nextStep} className="gap-1.5">
          <Play size={14} />
          Step
        </ActionButton>
        <ActionButton onClick={runAll} size="default" className="gap-1.5">
          <SkipForward size={14} />
          Run All
        </ActionButton>
        <ActionButton onClick={reset} size="default" className="gap-1.5">
          <RotateCcw size={14} />
          New Instance
        </ActionButton>
        {result && (
          <span className="text-xs text-gray-500 ml-auto">
            Step {Math.max(0, currentStep + 1)} / {result.steps.length}
          </span>
        )}
      </div>

      {/* Step description */}
      {step && (
        <div className={`rounded-lg p-3 text-sm ${step.accepted ? 'bg-emerald-900/30 text-emerald-300 border border-emerald-800' : 'bg-red-900/30 text-red-300 border border-red-800'}`}>
          <span className="font-mono text-xs text-gray-500 mr-2">Round {step.round}:</span>
          {step.description}
        </div>
      )}

      {/* Final matching */}
      {result && currentStep === result.steps.length - 1 && (
        <div className="bg-emerald-900/20 border border-emerald-800 rounded-lg p-4">
          <h4 className="text-sm font-medium text-emerald-400 mb-2">Stable Matching Found!</h4>
          <div className="flex flex-wrap gap-3">
            {[...result.matching.entries()].map(([p, a]) => (
              <div key={p} className="px-3 py-1.5 bg-gray-800 rounded-lg text-sm">
                <span className="text-emerald-300">{instance.proposerNames[p]}</span>
                <span className="text-gray-500 mx-1.5">&harr;</span>
                <span className="text-blue-300">{instance.accepterNames[a]}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
