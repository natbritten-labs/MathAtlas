'use client';

import React, { useState } from 'react';
import { ArrowLeftRight, Check, X, RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface ProofComparison {
  id: string;
  title: string;
  statement: string;
  wopProof: string[];
  inductionProof: string[];
}

const COMPARISONS: ProofComparison[] = [
  {
    id: 'sum-formula',
    title: '1 + 2 + ... + n = n(n+1)/2',
    statement: 'For all positive integers n: 1 + 2 + 3 + ... + n = n(n+1)/2',
    wopProof: [
      'Suppose the statement fails for some n. Let S = {n : statement fails}.',
      'By WOP, S has a smallest element m. So the statement fails at m but succeeds for all k < m.',
      'If m = 1: LHS = 1, RHS = 1(2)/2 = 1. They match! Contradiction.',
      'If m > 1: Since m-1 works, we have 1+...+(m-1) = (m-1)m/2.',
      'Adding m to both sides: 1+...+m = (m-1)m/2 + m = (m-1)m/2 + 2m/2 = m(m+1)/2.',
      'So the statement holds for m. Contradiction! Therefore S = ∅. ∎',
    ],
    inductionProof: [
      'Base case (n=1): LHS = 1, RHS = 1(2)/2 = 1. ✓',
      'Inductive hypothesis: Assume 1+2+...+k = k(k+1)/2 for some k ≥ 1.',
      'Inductive step: We must show 1+2+...+k+(k+1) = (k+1)(k+2)/2.',
      'LHS = [1+2+...+k] + (k+1) = k(k+1)/2 + (k+1) (by IH)',
      '     = k(k+1)/2 + 2(k+1)/2 = (k+1)(k+2)/2 = RHS ✓',
      'By induction, the statement holds for all n ≥ 1. ∎',
    ],
  },
  {
    id: 'divisibility',
    title: 'n³ - n is divisible by 3',
    statement: 'For all positive integers n: 3 divides n³ - n',
    wopProof: [
      'Suppose 3 does not divide n³ - n for some n. Let S = {n : 3 ∤ n³ - n}.',
      'By WOP, let m = min(S). The statement fails at m but holds for k < m.',
      'If m = 1: 1³ - 1 = 0, and 3 | 0. Contradiction.',
      'If m > 1: We have m³ - m = [(m-1)³ - (m-1)] + 3(m-1)² + 3(m-1).',
      'Since 3 | [(m-1)³ - (m-1)] by hypothesis, and 3 divides the rest, 3 | m³ - m.',
      'Contradiction! So S = ∅ and 3 | n³ - n for all n. ∎',
    ],
    inductionProof: [
      'Base case (n=1): 1³ - 1 = 0, and 3 | 0. ✓',
      'Inductive hypothesis: Assume 3 | k³ - k for some k ≥ 1.',
      'Inductive step: Show 3 | (k+1)³ - (k+1).',
      '(k+1)³ - (k+1) = k³ + 3k² + 3k + 1 - k - 1 = (k³ - k) + 3k² + 3k',
      '= (k³ - k) + 3(k² + k)',
      'Since 3 | (k³ - k) by IH and 3 | 3(k² + k), we have 3 | (k+1)³ - (k+1). ✓',
      'By induction, 3 | n³ - n for all n ≥ 1. ∎',
    ],
  },
];

interface QuizQuestion {
  id: number;
  proofSnippet: string;
  correctAnswer: 'wop' | 'induction';
  explanation: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    proofSnippet:
      '"Let S be the set of all n where P(n) fails. By the Well-Ordering Principle, S has a smallest element m..."',
    correctAnswer: 'wop',
    explanation:
      'This is WOP! The key phrase is "smallest element" - WOP proofs always work with a minimum counterexample.',
  },
  {
    id: 2,
    proofSnippet:
      '"Base case: P(1) is true. Inductive step: Assume P(k) is true. We show P(k+1)..."',
    correctAnswer: 'induction',
    explanation:
      'This is Induction! The structure of "base case" followed by "P(k) → P(k+1)" is the classic induction pattern.',
  },
  {
    id: 3,
    proofSnippet:
      '"Since m is the smallest counterexample and m-1 < m, the statement must hold for m-1..."',
    correctAnswer: 'wop',
    explanation:
      'This is WOP! Using "smallest counterexample" and arguing about what happens for smaller values is characteristic of WOP proofs.',
  },
  {
    id: 4,
    proofSnippet: '"By the inductive hypothesis, we have 1 + 2 + ... + k = k(k+1)/2..."',
    correctAnswer: 'induction',
    explanation:
      'This is Induction! The phrase "inductive hypothesis" refers to assuming P(k) is true in the inductive step.',
  },
  {
    id: 5,
    proofSnippet:
      '"Both cases lead to contradictions, so the set S of counterexamples must be empty..."',
    correctAnswer: 'wop',
    explanation:
      'This is WOP! Concluding that the "set of counterexamples is empty" after deriving contradictions is how WOP proofs end.',
  },
];

export function WOPvsInductionDemo() {
  const [selectedComparison, setSelectedComparison] = useState<ProofComparison>(COMPARISONS[0]);
  const [viewMode, setViewMode] = useState<'wop' | 'induction' | 'side-by-side'>('side-by-side');
  const [quizMode, setQuizMode] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [userAnswer, setUserAnswer] = useState<'wop' | 'induction' | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);

  const handleQuizAnswer = (answer: 'wop' | 'induction') => {
    setUserAnswer(answer);
    setShowResult(true);
    if (answer === QUIZ_QUESTIONS[currentQuestion].correctAnswer) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestion < QUIZ_QUESTIONS.length - 1) {
      setCurrentQuestion((prev) => prev + 1);
      setUserAnswer(null);
      setShowResult(false);
    }
  };

  const handleResetQuiz = () => {
    setCurrentQuestion(0);
    setUserAnswer(null);
    setShowResult(false);
    setScore(0);
  };

  const question = QUIZ_QUESTIONS[currentQuestion];
  const isQuizComplete = currentQuestion === QUIZ_QUESTIONS.length - 1 && showResult;

  if (quizMode) {
    return (
      <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-foreground">
            Quiz: WOP or Induction?
          </h3>
          <button
            onClick={() => setQuizMode(false)}
            className="text-sm text-rose-600 dark:text-rose-400 hover:underline"
          >
            Back to Comparison
          </button>
        </div>

        <div className="mb-4 text-sm text-muted-foreground">
          Question {currentQuestion + 1} of {QUIZ_QUESTIONS.length} | Score: {score}/
          {QUIZ_QUESTIONS.length}
        </div>

        <div className="p-4 bg-muted/50 rounded-lg border border-border mb-4">
          <p className="text-foreground italic">{question.proofSnippet}</p>
        </div>

        <p className="text-foreground/80 mb-4">
          Which proof technique does this snippet come from?
        </p>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <button
            onClick={() => handleQuizAnswer('wop')}
            disabled={showResult}
            className={`p-4 rounded-lg border-2 transition-all ${
              showResult
                ? question.correctAnswer === 'wop'
                  ? 'border-green-500 bg-green-50 dark:bg-green-950'
                  : userAnswer === 'wop'
                    ? 'border-red-500 bg-red-50 dark:bg-red-950'
                    : 'border-border'
                : 'border-border hover:border-rose-500'
            } disabled:cursor-not-allowed`}
          >
            <div className="font-bold text-foreground">Well-Ordering Principle</div>
            <div className="text-sm text-muted-foreground">Minimum counterexample</div>
          </button>
          <button
            onClick={() => handleQuizAnswer('induction')}
            disabled={showResult}
            className={`p-4 rounded-lg border-2 transition-all ${
              showResult
                ? question.correctAnswer === 'induction'
                  ? 'border-green-500 bg-green-50 dark:bg-green-950'
                  : userAnswer === 'induction'
                    ? 'border-red-500 bg-red-50 dark:bg-red-950'
                    : 'border-border'
                : 'border-border hover:border-rose-500'
            } disabled:cursor-not-allowed`}
          >
            <div className="font-bold text-foreground">Mathematical Induction</div>
            <div className="text-sm text-muted-foreground">Base case + inductive step</div>
          </button>
        </div>

        {showResult && (
          <div
            className={`p-4 rounded-lg border mb-4 ${
              userAnswer === question.correctAnswer
                ? 'bg-green-50 dark:bg-green-950 border-green-300 dark:border-green-700'
                : 'bg-red-50 dark:bg-red-950 border-red-300 dark:border-red-700'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              {userAnswer === question.correctAnswer ? (
                <>
                  <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
                  <span className="font-bold text-green-800 dark:text-green-200">Correct!</span>
                </>
              ) : (
                <>
                  <X className="w-5 h-5 text-red-600 dark:text-red-400" />
                  <span className="font-bold text-red-800 dark:text-red-200">Incorrect</span>
                </>
              )}
            </div>
            <p
              className={`text-sm ${
                userAnswer === question.correctAnswer
                  ? 'text-green-700 dark:text-green-300'
                  : 'text-red-700 dark:text-red-300'
              }`}
            >
              {question.explanation}
            </p>
          </div>
        )}

        {isQuizComplete ? (
          <div className="flex gap-2">
            <ActionButton
              primary
              tone="rose"
              size="default"
              onClick={handleResetQuiz}
              className="gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Retake Quiz
            </ActionButton>
            <ActionButton onClick={() => setQuizMode(false)} size="default">
              Back to Comparison
            </ActionButton>
          </div>
        ) : showResult ? (
          <ActionButton primary tone="rose" size="default" onClick={handleNextQuestion}>
            Next Question
          </ActionButton>
        ) : null}
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xl font-bold text-foreground">WOP vs Induction</h3>
        <ActionButton
          primary
          tone="rose"
          size="default"
          onClick={() => {
            setQuizMode(true);
            handleResetQuiz();
          }}
        >
          Take Quiz
        </ActionButton>
      </div>
      <p className="text-muted-foreground mb-4">
        The Well-Ordering Principle and Mathematical Induction are logically equivalent. See the
        same proof done both ways!
      </p>

      {/* Equivalence diagram */}
      <div className="mb-6 p-4 bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg border border-rose-200 dark:border-rose-800">
        <div className="flex items-center justify-center gap-4">
          <div className="text-center">
            <div className="font-bold text-rose-800 dark:text-rose-200">Well-Ordering</div>
            <div className="text-sm text-rose-600 dark:text-rose-400">Principle</div>
          </div>
          <ArrowLeftRight className="w-8 h-8 text-rose-500" />
          <div className="text-center">
            <div className="font-bold text-rose-800 dark:text-rose-200">Mathematical</div>
            <div className="text-sm text-rose-600 dark:text-rose-400">Induction</div>
          </div>
        </div>
        <p className="text-center text-sm text-rose-700 dark:text-rose-300 mt-2">
          Each principle can be used to prove the other!
        </p>
      </div>

      {/* Comparison selector */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a statement:
        </label>
        <div className="flex flex-wrap gap-2">
          {COMPARISONS.map((comp) => (
            <ToggleButton
              pressed={selectedComparison.id === comp.id}
              onPressedChange={() => setSelectedComparison(comp)}
              tone="rose"
              size="default"
              key={comp.id}
            >
              {comp.title}
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* View mode toggle */}
      <div className="mb-4 flex gap-2">
        <ToggleButton
          pressed={viewMode === 'side-by-side'}
          onPressedChange={() => setViewMode('side-by-side')}
          tone="rose"
          size="default"
        >
          Side by Side
        </ToggleButton>
        <ToggleButton
          pressed={viewMode === 'wop'}
          onPressedChange={() => setViewMode('wop')}
          tone="rose"
          size="default"
        >
          WOP Only
        </ToggleButton>
        <ToggleButton
          pressed={viewMode === 'induction'}
          onPressedChange={() => setViewMode('induction')}
          tone="rose"
          size="default"
        >
          Induction Only
        </ToggleButton>
      </div>

      {/* Statement */}
      <div className="p-3 bg-gray-100 dark:bg-gray-900 rounded-lg border border-border mb-4">
        <div className="text-xs text-muted-foreground mb-1">Statement:</div>
        <div className="font-medium text-foreground">
          {selectedComparison.statement}
        </div>
      </div>

      {/* Proofs comparison */}
      <div
        className={`grid gap-4 ${viewMode === 'side-by-side' ? 'md:grid-cols-2' : 'grid-cols-1'}`}
      >
        {(viewMode === 'wop' || viewMode === 'side-by-side') && (
          <div className="p-4 bg-indigo-50 dark:bg-indigo-950 rounded-lg border border-indigo-200 dark:border-indigo-800">
            <h4 className="font-bold text-indigo-800 dark:text-indigo-200 mb-3">
              WOP Proof (Minimum Counterexample)
            </h4>
            <ol className="space-y-2 text-sm text-indigo-700 dark:text-indigo-300">
              {selectedComparison.wopProof.map((step, index) => (
                <li key={index} className="flex gap-2">
                  <span className="font-bold text-indigo-500">{index + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {(viewMode === 'induction' || viewMode === 'side-by-side') && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950 rounded-lg border border-emerald-200 dark:border-emerald-800">
            <h4 className="font-bold text-emerald-800 dark:text-emerald-200 mb-3">
              Induction Proof
            </h4>
            <ol className="space-y-2 text-sm text-emerald-700 dark:text-emerald-300">
              {selectedComparison.inductionProof.map((step, index) => (
                <li key={index} className="flex gap-2">
                  <span className="font-bold text-emerald-500">{index + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {/* Key insight */}
      <div className="mt-4 p-4 bg-rose-50 dark:bg-rose-950 rounded-lg border border-rose-200 dark:border-rose-800">
        <h4 className="font-semibold text-rose-800 dark:text-rose-200 mb-1">When to Use Which?</h4>
        <ul className="text-sm text-rose-700 dark:text-rose-300 space-y-1">
          <li>
            <strong>Induction:</strong> When P(k) → P(k+1) is easy to show directly
          </li>
          <li>
            <strong>WOP:</strong> When proving P(k) → P(k+1) is awkward, or when &quot;smallest
            counterexample&quot; gives a cleaner contradiction
          </li>
          <li>
            <strong>Either:</strong> They&apos;re logically equivalent, so use whichever feels more
            natural!
          </li>
        </ul>
      </div>
    </div>
  );
}
