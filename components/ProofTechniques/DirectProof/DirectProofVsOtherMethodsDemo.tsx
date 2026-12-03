'use client';

import React, { useState } from 'react';
import { ArrowRight, X, Check, HelpCircle, ArrowDown } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface ComparisonItem {
  aspect: string;
  direct: string;
  contrapositive: string;
  contradiction: string;
}

const COMPARISONS: ComparisonItem[] = [
  {
    aspect: 'Strategy',
    direct: 'Assume P, derive Q',
    contrapositive: 'Assume ¬Q, derive ¬P',
    contradiction: 'Assume ¬P, derive impossibility',
  },
  {
    aspect: 'What you start with',
    direct: 'The hypothesis P',
    contrapositive: 'Negation of conclusion (¬Q)',
    contradiction: 'Negation of statement (¬P)',
  },
  {
    aspect: 'What you derive',
    direct: 'The conclusion Q',
    contrapositive: 'Negation of hypothesis (¬P)',
    contradiction: 'A logical impossibility',
  },
  {
    aspect: 'Best used when',
    direct: 'Working forward from P is natural',
    contrapositive: '¬Q gives concrete information',
    contradiction: 'Existence/uniqueness, or all else fails',
  },
  {
    aspect: 'Typical signal',
    direct: '"Q is positive" (something exists, is even, etc.)',
    contrapositive: '"Prove if A then B" where ¬B is simpler',
    contradiction: '"There is no...", "...is unique", "...is irrational"',
  },
];

interface QuizQuestion {
  id: string;
  statement: string;
  bestMethod: 'direct' | 'contrapositive' | 'contradiction';
  explanation: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    statement: 'If n is even, then n² is even',
    bestMethod: 'direct',
    explanation:
      'Direct proof is best: n = 2k gives n² = 4k² = 2(2k²), which is clearly even. Working forward is straightforward!',
  },
  {
    id: 'q2',
    statement: 'If n² is even, then n is even',
    bestMethod: 'contrapositive',
    explanation:
      'Contrapositive is easier: "If n is odd, then n² is odd." Starting with n = 2k+1 gives n² = 4k²+4k+1 = 2(2k²+2k)+1, which is odd.',
  },
  {
    id: 'q3',
    statement: 'The sum of two odd numbers is even',
    bestMethod: 'direct',
    explanation:
      'Direct proof works well: m = 2j+1, n = 2k+1 gives m+n = 2j+2k+2 = 2(j+k+1), which is even.',
  },
  {
    id: 'q4',
    statement: '√3 is irrational',
    bestMethod: 'contradiction',
    explanation:
      'Contradiction is the standard approach: Assume √3 = a/b in lowest terms, square to get 3b² = a², derive that both a and b are divisible by 3—contradiction!',
  },
  {
    id: 'q5',
    statement: 'If ab is even, then a is even or b is even',
    bestMethod: 'contrapositive',
    explanation:
      'Contrapositive transforms this to: "If a is odd AND b is odd, then ab is odd." This is a direct computation: (2j+1)(2k+1) = 2(...)+1.',
  },
];

export function DirectProofVsOtherMethodsDemo() {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [quizComplete, setQuizComplete] = useState(false);
  const [showFlowchart, setShowFlowchart] = useState(false);

  const question = QUIZ_QUESTIONS[currentQuestion];

  const handleAnswer = (method: string) => {
    setSelectedAnswer(method);
    setShowExplanation(true);
    if (method === question.bestMethod) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentQuestion < QUIZ_QUESTIONS.length - 1) {
      setCurrentQuestion((prev) => prev + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    } else {
      setQuizComplete(true);
    }
  };

  const handleRestart = () => {
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setScore(0);
    setQuizComplete(false);
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        When is Direct Proof Best?
      </h3>
      <p className="text-muted-foreground mb-6">
        Direct proof is the most fundamental technique, but it&apos;s not always the easiest path.
        Learn to recognize when to use each method.
      </p>

      {/* Comparison table */}
      <div className="mb-8 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-2 border-border">
              <th className="py-3 px-3 text-left text-foreground/80">Aspect</th>
              <th className="py-3 px-3 text-left text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-900/30">
                Direct
              </th>
              <th className="py-3 px-3 text-left text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-900/30">
                Contrapositive
              </th>
              <th className="py-3 px-3 text-left text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/30">
                Contradiction
              </th>
            </tr>
          </thead>
          <tbody>
            {COMPARISONS.map((item, index) => (
              <tr key={index} className="border-b border-border">
                <td className="py-3 px-3 font-medium text-foreground">
                  {item.aspect}
                </td>
                <td className="py-3 px-3 text-foreground/80 bg-rose-50/50 dark:bg-rose-900/10">
                  {item.direct}
                </td>
                <td className="py-3 px-3 text-foreground/80 bg-green-50/50 dark:bg-green-900/10">
                  {item.contrapositive}
                </td>
                <td className="py-3 px-3 text-foreground/80 bg-amber-50/50 dark:bg-amber-900/10">
                  {item.contradiction}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Decision Flowchart Toggle */}
      <div className="mb-8">
        <ActionButton
          onClick={() => setShowFlowchart(!showFlowchart)}
          size="default"
          className="gap-2 mb-4"
        >
          <span>{showFlowchart ? 'Hide' : 'Show'} Decision Flowchart</span>
          <ArrowDown className={`w-4 h-4 transition-transform ${showFlowchart ? 'rotate-180' : ''}`} />
        </ActionButton>

        {showFlowchart && (
          <div className="p-4 bg-muted/50 rounded-lg border border-border">
            <h4 className="font-semibold text-foreground mb-4 text-center">
              Which Proof Method Should I Use?
            </h4>

            {/* Flowchart */}
            <div className="flex flex-col items-center space-y-3">
              {/* Start */}
              <div className="px-4 py-2 bg-blue-100 dark:bg-blue-900 rounded-lg border-2 border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-200 font-medium">
                Want to prove P → Q
              </div>
              <ArrowDown className="w-5 h-5 text-gray-400" />

              {/* First question */}
              <div className="px-4 py-2 bg-yellow-100 dark:bg-yellow-900/50 rounded-lg border-2 border-yellow-300 dark:border-yellow-700 text-yellow-800 dark:text-yellow-200 text-center max-w-xs">
                Can you work forward from P to reach Q naturally?
              </div>

              <div className="flex items-start gap-8">
                {/* Yes branch */}
                <div className="flex flex-col items-center">
                  <div className="text-green-600 dark:text-green-400 font-medium text-sm">Yes</div>
                  <ArrowDown className="w-5 h-5 text-green-500" />
                  <div className="px-4 py-2 bg-rose-100 dark:bg-rose-900 rounded-lg border-2 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 font-bold">
                    Use Direct Proof
                  </div>
                </div>

                {/* No branch */}
                <div className="flex flex-col items-center">
                  <div className="text-red-600 dark:text-red-400 font-medium text-sm">No</div>
                  <ArrowDown className="w-5 h-5 text-red-500" />
                  <div className="px-4 py-2 bg-yellow-100 dark:bg-yellow-900/50 rounded-lg border-2 border-yellow-300 dark:border-yellow-700 text-yellow-800 dark:text-yellow-200 text-center max-w-xs text-sm">
                    Does ¬Q give useful concrete info?
                  </div>

                  <div className="flex items-start gap-6 mt-3">
                    {/* Yes - contrapositive */}
                    <div className="flex flex-col items-center">
                      <div className="text-green-600 dark:text-green-400 font-medium text-xs">Yes</div>
                      <ArrowDown className="w-4 h-4 text-green-500" />
                      <div className="px-3 py-1.5 bg-green-100 dark:bg-green-900 rounded-lg border-2 border-green-300 dark:border-green-700 text-green-800 dark:text-green-200 font-bold text-sm">
                        Contrapositive
                      </div>
                    </div>

                    {/* No - contradiction */}
                    <div className="flex flex-col items-center">
                      <div className="text-red-600 dark:text-red-400 font-medium text-xs">No</div>
                      <ArrowDown className="w-4 h-4 text-red-500" />
                      <div className="px-3 py-1.5 bg-amber-100 dark:bg-amber-900 rounded-lg border-2 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 font-bold text-sm">
                        Contradiction
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <p className="mt-4 text-sm text-muted-foreground text-center">
              Tip: Always try direct proof first. It&apos;s the most straightforward when it works!
            </p>
          </div>
        )}
      </div>

      {/* Interactive quiz */}
      <div className="p-4 bg-muted/50 rounded-lg border border-border">
        <h4 className="font-bold text-foreground mb-4 flex items-center gap-2">
          <HelpCircle className="w-5 h-5" />
          Practice: Which Method is Best?
        </h4>

        {!quizComplete ? (
          <>
            <div className="mb-4">
              <div className="text-sm text-muted-foreground mb-2">
                Question {currentQuestion + 1} of {QUIZ_QUESTIONS.length}
              </div>
              <div className="p-3 bg-card rounded border border-border">
                <p className="font-medium text-foreground">
                  Prove: &quot;{question.statement}&quot;
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  What&apos;s the best proof technique?
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4">
              {['direct', 'contrapositive', 'contradiction'].map((method) => {
                const isSelected = selectedAnswer === method;
                const isCorrect = method === question.bestMethod;
                const showResult = showExplanation;

                let buttonClass =
                  'p-3 rounded-lg border-2 transition-all text-sm font-medium ';
                if (!showResult) {
                  buttonClass +=
                    'border-border hover:border-gray-300 dark:hover:border-gray-600';
                } else if (isCorrect) {
                  buttonClass +=
                    'border-green-500 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300';
                } else if (isSelected && !isCorrect) {
                  buttonClass +=
                    'border-red-500 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300';
                } else {
                  buttonClass += 'border-border opacity-50';
                }

                return (
                  <button
                    key={method}
                    onClick={() => !showExplanation && handleAnswer(method)}
                    disabled={showExplanation}
                    className={buttonClass}
                  >
                    <span className="capitalize">{method}</span>
                    {showResult && isCorrect && <Check className="w-4 h-4 inline ml-1" />}
                    {showResult && isSelected && !isCorrect && (
                      <X className="w-4 h-4 inline ml-1" />
                    )}
                  </button>
                );
              })}
            </div>

            {showExplanation && (
              <div
                className={`p-3 rounded-lg mb-4 ${
                  selectedAnswer === question.bestMethod
                    ? 'bg-green-100 dark:bg-green-900/30 border border-green-300 dark:border-green-700'
                    : 'bg-yellow-100 dark:bg-yellow-900/30 border border-yellow-300 dark:border-yellow-700'
                }`}
              >
                <p className="text-sm text-foreground/80">{question.explanation}</p>
              </div>
            )}

            {showExplanation && (
              <ActionButton
                primary
                tone="rose"
                size="default"
                onClick={handleNext}
                className="gap-2"
              >
                <span>{currentQuestion < QUIZ_QUESTIONS.length - 1 ? 'Next Question' : 'See Results'}</span>
                <ArrowRight className="w-4 h-4" />
              </ActionButton>
            )}
          </>
        ) : (
          <div className="text-center">
            <div className="text-4xl font-bold text-foreground mb-2">
              {score} / {QUIZ_QUESTIONS.length}
            </div>
            <p className="text-muted-foreground mb-4">
              {score === QUIZ_QUESTIONS.length
                ? 'Perfect! You really know your proof techniques!'
                : score >= QUIZ_QUESTIONS.length / 2
                  ? 'Good job! Keep practicing to master when to use each method.'
                  : 'Keep studying! The choice of method becomes clearer with practice.'}
            </p>
            <ActionButton primary tone="rose" size="default" onClick={handleRestart}>
              Try Again
            </ActionButton>
          </div>
        )}
      </div>
    </div>
  );
}
