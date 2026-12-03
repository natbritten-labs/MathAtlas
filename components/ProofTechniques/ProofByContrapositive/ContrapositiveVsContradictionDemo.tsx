'use client';

import React, { useState } from 'react';
import { ArrowRight, X, Check, HelpCircle } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface ComparisonItem {
  aspect: string;
  contrapositive: string;
  contradiction: string;
}

const COMPARISONS: ComparisonItem[] = [
  {
    aspect: 'What you prove',
    contrapositive: 'An equivalent statement (¬Q → ¬P)',
    contradiction: 'The original statement (P) by showing ¬P is impossible',
  },
  {
    aspect: 'What you assume',
    contrapositive: '¬Q (the negation of the conclusion)',
    contradiction: '¬P (the negation of what you want to prove)',
  },
  {
    aspect: 'What you derive',
    contrapositive: '¬P (the negation of the hypothesis)',
    contradiction: 'A logical impossibility (X ∧ ¬X)',
  },
  {
    aspect: 'Type of proof',
    contrapositive: 'Direct proof of an equivalent statement',
    contradiction: 'Indirect proof via impossibility',
  },
  {
    aspect: 'Best used when',
    contrapositive: '¬Q gives useful concrete information',
    contradiction: "Direct/contrapositive seem hard, or proving existence/uniqueness",
  },
];

interface QuizQuestion {
  id: string;
  statement: string;
  bestMethod: 'contrapositive' | 'contradiction' | 'direct';
  explanation: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    statement: 'If n² is odd, then n is odd',
    bestMethod: 'contrapositive',
    explanation:
      'Contrapositive is best: "If n is even, then n² is even" is easy to prove directly since (2k)² = 4k².',
  },
  {
    id: 'q2',
    statement: '√2 is irrational',
    bestMethod: 'contradiction',
    explanation:
      'Contradiction is best: Assume √2 = a/b in lowest terms, then derive that both a and b must be even (contradiction!).',
  },
  {
    id: 'q3',
    statement: 'If n is divisible by 6, then n is divisible by 2',
    bestMethod: 'direct',
    explanation:
      'Direct proof is easiest: If 6|n, then n = 6k = 2(3k), so 2|n. No need for contrapositive here!',
  },
  {
    id: 'q4',
    statement: 'If ab is even, then a is even or b is even',
    bestMethod: 'contrapositive',
    explanation:
      'Contrapositive: "If a is odd AND b is odd, then ab is odd." This is straightforward: (2j+1)(2k+1) = 4jk+2j+2k+1 = 2(...)+1.',
  },
  {
    id: 'q5',
    statement: 'There is no largest prime number',
    bestMethod: 'contradiction',
    explanation:
      "Contradiction is natural: Assume there IS a largest prime p, then construct N = p! + 1 which must have a prime factor > p.",
  },
];

export function ContrapositiveVsContradictionDemo() {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [quizComplete, setQuizComplete] = useState(false);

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
        Contrapositive vs Contradiction
      </h3>
      <p className="text-muted-foreground mb-6">
        These two techniques are often confused! Let&apos;s clarify the differences and practice
        choosing the right approach.
      </p>

      {/* Comparison table */}
      <div className="mb-8 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-2 border-border">
              <th className="py-3 px-4 text-left text-foreground/80">Aspect</th>
              <th className="py-3 px-4 text-left text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-900/30">
                Contrapositive
              </th>
              <th className="py-3 px-4 text-left text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-900/30">
                Contradiction
              </th>
            </tr>
          </thead>
          <tbody>
            {COMPARISONS.map((item, index) => (
              <tr key={index} className="border-b border-border">
                <td className="py-3 px-4 font-medium text-foreground">
                  {item.aspect}
                </td>
                <td className="py-3 px-4 text-foreground/80 bg-green-50/50 dark:bg-green-900/10">
                  {item.contrapositive}
                </td>
                <td className="py-3 px-4 text-foreground/80 bg-red-50/50 dark:bg-red-900/10">
                  {item.contradiction}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Visual comparison */}
      <div className="grid md:grid-cols-2 gap-4 mb-8">
        <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
          <h4 className="font-bold text-green-800 dark:text-green-200 mb-3">
            Contrapositive Flow
          </h4>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-green-200 dark:bg-green-800 flex items-center justify-center text-xs font-bold">
                1
              </div>
              <span className="text-green-800 dark:text-green-200">Want to prove: P → Q</span>
            </div>
            <div className="ml-3 border-l-2 border-green-300 dark:border-green-700 h-4" />
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-green-200 dark:bg-green-800 flex items-center justify-center text-xs font-bold">
                2
              </div>
              <span className="text-green-800 dark:text-green-200">Instead prove: ¬Q → ¬P</span>
            </div>
            <div className="ml-3 border-l-2 border-green-300 dark:border-green-700 h-4" />
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-green-200 dark:bg-green-800 flex items-center justify-center text-xs font-bold">
                3
              </div>
              <span className="text-green-800 dark:text-green-200">Assume ¬Q</span>
            </div>
            <div className="ml-3 border-l-2 border-green-300 dark:border-green-700 h-4" />
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-green-200 dark:bg-green-800 flex items-center justify-center text-xs font-bold">
                4
              </div>
              <span className="text-green-800 dark:text-green-200">Derive ¬P</span>
            </div>
            <div className="ml-3 border-l-2 border-green-300 dark:border-green-700 h-4" />
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                <Check className="w-4 h-4 text-white" />
              </div>
              <span className="text-green-800 dark:text-green-200 font-bold">Done! (P → Q proven)</span>
            </div>
          </div>
        </div>

        <div className="p-4 bg-red-50 dark:bg-red-950 rounded-lg border border-red-200 dark:border-red-800">
          <h4 className="font-bold text-red-800 dark:text-red-200 mb-3">Contradiction Flow</h4>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-red-200 dark:bg-red-800 flex items-center justify-center text-xs font-bold">
                1
              </div>
              <span className="text-red-800 dark:text-red-200">Want to prove: P</span>
            </div>
            <div className="ml-3 border-l-2 border-red-300 dark:border-red-700 h-4" />
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-red-200 dark:bg-red-800 flex items-center justify-center text-xs font-bold">
                2
              </div>
              <span className="text-red-800 dark:text-red-200">Assume ¬P</span>
            </div>
            <div className="ml-3 border-l-2 border-red-300 dark:border-red-700 h-4" />
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-red-200 dark:bg-red-800 flex items-center justify-center text-xs font-bold">
                3
              </div>
              <span className="text-red-800 dark:text-red-200">Derive consequences...</span>
            </div>
            <div className="ml-3 border-l-2 border-red-300 dark:border-red-700 h-4" />
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-red-200 dark:bg-red-800 flex items-center justify-center text-xs font-bold">
                4
              </div>
              <span className="text-red-800 dark:text-red-200">Reach impossibility (X ∧ ¬X)</span>
            </div>
            <div className="ml-3 border-l-2 border-red-300 dark:border-red-700 h-4" />
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center">
                <Check className="w-4 h-4 text-white" />
              </div>
              <span className="text-red-800 dark:text-red-200 font-bold">Done! (P must be true)</span>
            </div>
          </div>
        </div>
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
                  ? 'Good job! Keep practicing to master the nuances.'
                  : 'Keep studying! The differences will become clearer with practice.'}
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
