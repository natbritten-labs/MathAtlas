'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, CheckCircle, XCircle, Lightbulb } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Problem {
  id: string;
  title: string;
  statement: string;
  hint: string;
  pigeonQuestion: string;
  pigeonAnswer: string;
  holeQuestion: string;
  holeAnswer: string;
  explanation: string;
  n: number;
  nPlus1: number;
}

const PROBLEMS: Problem[] = [
  {
    id: 'socks',
    title: 'Matching Socks',

    statement: 'A drawer contains socks of 2 different colors (black and white). What is the minimum number of socks you must draw (without looking) to guarantee you have at least 2 socks of the same color?',
    hint: 'Think about what happens if you try to avoid getting a matching pair...',
    pigeonQuestion: 'What are the "pigeons" in this problem?',
    pigeonAnswer: 'socks drawn from the drawer',
    holeQuestion: 'What are the "holes" (categories)?',
    holeAnswer: 'colors (black, white) - 2 categories',
    explanation: 'With 2 colors (holes) and needing 2 of the same, we need 2+1 = 3 socks. Drawing 3 socks guarantees at least 2 will be the same color.',
    n: 2,
    nPlus1: 3,
  },
  {
    id: 'birthday',
    title: 'Birthday Paradox Setup',

    statement: 'How many people must be in a room to guarantee that at least 2 people share the same birthday? (Assume 366 possible birthdays, including Feb 29)',
    hint: 'Each person\'s birthday is placed into one of 366 "slots"...',
    pigeonQuestion: 'What are the "pigeons"?',
    pigeonAnswer: 'people in the room',
    holeQuestion: 'What are the "holes"?',
    holeAnswer: 'possible birthdays (366 days)',
    explanation: 'With 366 possible birthdays (holes), we need 366+1 = 367 people to guarantee two share a birthday. (Note: The famous "Birthday Paradox" asks a different question about probability!)',
    n: 366,
    nPlus1: 367,
  },
  {
    id: 'handshakes',
    title: 'Party Handshakes',

    statement: 'At a party with n people, everyone shakes hands with some number of other people. Prove that at least 2 people must have shaken the same number of hands.',
    hint: 'What are the possible numbers of handshakes? Can someone shake 0 hands AND someone shake n-1 hands?',
    pigeonQuestion: 'What are the "pigeons"?',
    pigeonAnswer: 'the n people at the party',
    holeQuestion: 'What are the "holes"?',
    holeAnswer: 'possible handshake counts (0 to n-1, but only n-1 possible values since 0 and n-1 are mutually exclusive)',
    explanation: 'Each person can shake between 0 and n-1 hands. But if someone shakes 0 hands (no one), then no one can shake n-1 hands (everyone). So there are at most n-1 possible values, but n people. By pigeonhole, at least 2 must have the same count!',
    n: -1, // Special case: depends on n
    nPlus1: -1,
  },
  {
    id: 'subset-sum',
    title: 'Subset Sum Pairs',

    statement: 'Choose any n+1 numbers from the set {1, 2, 3, ..., 2n}. Prove that among your chosen numbers, there must be two that sum to 2n+1.',
    hint: 'Pair up numbers that sum to 2n+1: (1, 2n), (2, 2n-1), (3, 2n-2), ...',
    pigeonQuestion: 'What are the "pigeons"?',
    pigeonAnswer: 'the n+1 numbers you chose',
    holeQuestion: 'What are the "holes"?',
    holeAnswer: 'the n pairs that sum to 2n+1: {1,2n}, {2,2n-1}, ..., {n, n+1}',
    explanation: 'The numbers 1 to 2n can be grouped into n pairs, each summing to 2n+1. If you pick n+1 numbers, by pigeonhole, at least two must come from the same pair - and those two sum to 2n+1!',
    n: -1, // Variable n
    nPlus1: -1,
  },
];

export function ApplicationExplorer() {
  const [selectedProblem, setSelectedProblem] = useState<Problem>(PROBLEMS[0]);
  const [showHint, setShowHint] = useState(false);
  const [pigeonGuess, setPigeonGuess] = useState('');
  const [holeGuess, setHoleGuess] = useState('');
  const [pigeonChecked, setPigeonChecked] = useState(false);
  const [holeChecked, setHoleChecked] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const resetProblem = (problem: Problem) => {
    setSelectedProblem(problem);
    setShowHint(false);
    setPigeonGuess('');
    setHoleGuess('');
    setPigeonChecked(false);
    setHoleChecked(false);
    setShowSolution(false);
  };

  const checkPigeonAnswer = () => {
    setPigeonChecked(true);
  };

  const checkHoleAnswer = () => {
    setHoleChecked(true);
  };

  const isPigeonCorrect = pigeonGuess.toLowerCase().includes('people') ||
    pigeonGuess.toLowerCase().includes('sock') ||
    pigeonGuess.toLowerCase().includes('number') ||
    pigeonGuess.toLowerCase().includes('chosen') ||
    pigeonGuess.toLowerCase().includes('person');

  const isHoleCorrect = holeGuess.toLowerCase().includes('color') ||
    holeGuess.toLowerCase().includes('birthday') ||
    holeGuess.toLowerCase().includes('day') ||
    holeGuess.toLowerCase().includes('handshake') ||
    holeGuess.toLowerCase().includes('pair') ||
    holeGuess.toLowerCase().includes('count');

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        Classic Applications
      </h3>
      <p className="text-muted-foreground mb-4">
        Practice identifying the &quot;pigeons&quot; and &quot;holes&quot; in famous problems. This skill is key to applying the principle!
      </p>

      {/* Problem selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        {PROBLEMS.map((problem) => (
          <ToggleButton
            pressed={selectedProblem.id === problem.id}
            onPressedChange={() => resetProblem(problem)}
            tone="rose"
            size="default"
            key={problem.id}
          >
            {problem.title}
          </ToggleButton>
        ))}
      </div>

      {/* Selected problem */}
      <div className="space-y-4">
        {/* Problem header */}
        <h4 className="text-lg font-semibold text-foreground">
          {selectedProblem.title}
        </h4>

        {/* Problem statement */}
        <div className="p-4 bg-muted/50 rounded-lg border border-border">
          <p className="text-foreground">{selectedProblem.statement}</p>
        </div>

        {/* Hint toggle */}
        <button
          onClick={() => setShowHint(!showHint)}
          className="flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300"
        >
          <Lightbulb className="w-4 h-4" />
          <span>{showHint ? 'Hide hint' : 'Show hint'}</span>
          {showHint ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showHint && (
          <div className="p-3 bg-yellow-50 dark:bg-yellow-900/30 rounded-lg border border-yellow-200 dark:border-yellow-800">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">{selectedProblem.hint}</p>
          </div>
        )}

        {/* Pigeon identification */}
        <div className="p-4 bg-blue-50 dark:bg-blue-900/30 rounded-lg border border-blue-200 dark:border-blue-800">
          <label className="block text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">
            {selectedProblem.pigeonQuestion}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={pigeonGuess}
              onChange={(e) => {
                setPigeonGuess(e.target.value);
                setPigeonChecked(false);
              }}
              placeholder="Type your answer..."
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-blue-300 dark:border-blue-700 bg-card text-foreground focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <ActionButton
              primary
              tone="blue"
              size="default"
              onClick={checkPigeonAnswer}
              disabled={!pigeonGuess.trim()}
            >
              Check
            </ActionButton>
          </div>
          {pigeonChecked && (
            <div className={`mt-2 flex items-center gap-2 text-sm ${isPigeonCorrect ? 'text-green-600 dark:text-green-400' : 'text-orange-600 dark:text-orange-400'}`}>
              {isPigeonCorrect ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  <span>Good thinking! The pigeons are: {selectedProblem.pigeonAnswer}</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4" />
                  <span>Not quite. Hint: {selectedProblem.pigeonAnswer}</span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Hole identification */}
        <div className="p-4 bg-purple-50 dark:bg-purple-900/30 rounded-lg border border-purple-200 dark:border-purple-800">
          <label className="block text-sm font-medium text-purple-800 dark:text-purple-200 mb-2">
            {selectedProblem.holeQuestion}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={holeGuess}
              onChange={(e) => {
                setHoleGuess(e.target.value);
                setHoleChecked(false);
              }}
              placeholder="Type your answer..."
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-purple-300 dark:border-purple-700 bg-card text-foreground focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <ActionButton
              primary
              tone="purple"
              size="default"
              onClick={checkHoleAnswer}
              disabled={!holeGuess.trim()}
            >
              Check
            </ActionButton>
          </div>
          {holeChecked && (
            <div className={`mt-2 flex items-center gap-2 text-sm ${isHoleCorrect ? 'text-green-600 dark:text-green-400' : 'text-orange-600 dark:text-orange-400'}`}>
              {isHoleCorrect ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  <span>Correct! The holes are: {selectedProblem.holeAnswer}</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4" />
                  <span>Not quite. Hint: {selectedProblem.holeAnswer}</span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Solution reveal */}
        <button
          onClick={() => setShowSolution(!showSolution)}
          className="w-full py-3 bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 font-medium rounded-lg hover:bg-rose-200 dark:hover:bg-rose-900 transition-colors"
        >
          {showSolution ? 'Hide Full Solution' : 'Reveal Full Solution'}
        </button>

        {showSolution && (
          <div className="p-4 bg-rose-50 dark:bg-rose-950 rounded-lg border border-rose-200 dark:border-rose-800">
            <h5 className="font-semibold text-rose-800 dark:text-rose-200 mb-2">Solution</h5>
            <p className="text-sm text-rose-700 dark:text-rose-300 mb-3">
              {selectedProblem.explanation}
            </p>
            {selectedProblem.n > 0 && (
              <div className="flex gap-4 text-sm">
                <span className="text-rose-600 dark:text-rose-400">
                  <strong>n (holes):</strong> {selectedProblem.n}
                </span>
                <span className="text-rose-600 dark:text-rose-400">
                  <strong>n+1 (pigeons needed):</strong> {selectedProblem.nPlus1}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
