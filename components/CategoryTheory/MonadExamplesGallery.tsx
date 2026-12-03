'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

type ViewMode = 'math' | 'code';

interface MonadExample {
  name: string;
  subtitle: string;
  math: {
    endofunctor: string;
    unit: string;
    multiplication: string;
    description: string;
  };
  code: {
    language: string;
    type: string;
    returnOp: string;
    bindOp: string;
    example: string;
  };
}

const MONAD_EXAMPLES: MonadExample[] = [
  {
    name: 'List',
    subtitle: 'The free monoid monad',
    math: {
      endofunctor: 'T(X) = List(X) = \u2210\u2099 X\u207F (finite sequences of elements from X)',
      unit: '\u03B7_X : X \u2192 List(X),  \u03B7(x) = [x]  (singleton list)',
      multiplication: '\u03BC_X : List(List(X)) \u2192 List(X),  \u03BC = concat  (flatten nested lists)',
      description: 'The List monad captures nondeterminism. T(X) is the free monoid on X. The unit wraps a value in a singleton list, and multiplication flattens a list of lists into a single list.',
    },
    code: {
      language: 'Haskell',
      type: 'type T a = [a]',
      returnOp: 'return x = [x]',
      bindOp: 'xs >>= f = concatMap f xs',
      example: '[1,2,3] >>= (\\x -> [x, x*10])\n-- Result: [1,10,2,20,3,30]',
    },
  },
  {
    name: 'Maybe',
    subtitle: 'Partial computations',
    math: {
      endofunctor: 'T(X) = X + 1 = X \u228E {*}  (X with an extra "nothing" point)',
      unit: '\u03B7_X : X \u2192 X + 1,  \u03B7(x) = Just(x)  (inject into left summand)',
      multiplication: '\u03BC_X : (X+1)+1 \u2192 X+1,  \u03BC(Just(Just(x))) = Just(x), else Nothing',
      description: 'The Maybe monad models computations that may fail. The endofunctor adds a "failure" point. Unit wraps a value as a success, and multiplication collapses nested Maybe\'s: any level of Nothing propagates.',
    },
    code: {
      language: 'Haskell',
      type: 'data Maybe a = Nothing | Just a',
      returnOp: 'return x = Just x',
      bindOp: 'Nothing >>= f = Nothing\nJust x  >>= f = f x',
      example: 'Just 5 >>= (\\x -> if x > 3 then Just (x*2) else Nothing)\n-- Result: Just 10',
    },
  },
  {
    name: 'Power Set',
    subtitle: 'The nondeterminism monad on Set',
    math: {
      endofunctor: 'T(X) = P(X) = {S | S \u2286 X}  (set of all subsets)',
      unit: '\u03B7_X : X \u2192 P(X),  \u03B7(x) = {x}  (singleton set)',
      multiplication: '\u03BC_X : P(P(X)) \u2192 P(X),  \u03BC(\u0053) = \u22C3\u0053  (union of all sets in the collection)',
      description: 'The powerset monad on Set. The endofunctor sends X to its power set. Unit creates singletons. Multiplication takes a set of sets and returns their union. This is the "canonical" nondeterminism monad.',
    },
    code: {
      language: 'Python (conceptual)',
      type: 'T = lambda X: powerset(X)',
      returnOp: 'def return_(x): return {x}',
      bindOp: 'def bind(s, f): return union(f(x) for x in s)',
      example: 'bind({1,2,3}, lambda x: {x, x+10})\n# Result: {1,11,2,12,3,13}',
    },
  },
  {
    name: 'Reader',
    subtitle: 'Environment passing',
    math: {
      endofunctor: 'T(X) = X^E = Hom(E, X)  (functions from environment E to X)',
      unit: '\u03B7_X : X \u2192 X^E,  \u03B7(x) = (\u03BB e. x)  (constant function)',
      multiplication: '\u03BC_X : (X^E)^E \u2192 X^E,  \u03BC(f) = (\u03BB e. f(e)(e))  (diagonal)',
      description: 'The Reader monad represents computations that depend on a shared environment E. The endofunctor is (-)\u1D31 (exponentiation). Unit ignores the environment, and multiplication passes the same environment to both layers.',
    },
    code: {
      language: 'Haskell',
      type: 'type Reader e a = e -> a',
      returnOp: 'return x = \\_ -> x',
      bindOp: 'r >>= f = \\e -> f (r e) e',
      example: 'let greet = (\\e -> "Hello, " ++ e)\nin  greet >>= (\\s -> \\e -> s ++ "!") $ "World"\n-- Result: "Hello, World!"',
    },
  },
  {
    name: 'State',
    subtitle: 'Stateful computations',
    math: {
      endofunctor: 'T(X) = (X \u00D7 S)^S  (functions S \u2192 X \u00D7 S)',
      unit: '\u03B7_X : X \u2192 (X\u00D7S)^S,  \u03B7(x) = (\u03BB s. (x,s))  (pass state through)',
      multiplication: '\u03BC_X : ((X\u00D7S)^S \u00D7 S)^S \u2192 (X\u00D7S)^S,  \u03BC(f) = (\u03BB s. let (g,s\u2032) = f(s) in g(s\u2032))',
      description: 'The State monad threads mutable state S through a computation. Unit returns a value without changing state. Multiplication sequences two stateful computations, feeding the output state of the first into the second.',
    },
    code: {
      language: 'Haskell',
      type: 'type State s a = s -> (a, s)',
      returnOp: 'return x = \\s -> (x, s)',
      bindOp: 'm >>= f = \\s -> let (a, s\') = m s in f a s\'',
      example: 'let inc = \\s -> (s, s+1)\nin  inc >>= (\\x -> \\s -> (x*10, s)) $ 0\n-- Result: (0, 1)',
    },
  },
];

/**
 * Demo 4: Monad Examples Gallery
 * Gallery of famous monads with toggleable "Math view" and "Code view"
 */
export function MonadExamplesGallery() {
  const [selected, setSelected] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>('math');

  const example = MONAD_EXAMPLES[selected];

  return (
    <>
      {/* Monad selector cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 mb-4">
        {MONAD_EXAMPLES.map((ex, i) => (
          <button
            key={i}
            onClick={() => setSelected(i)}
            className={`p-3 rounded-lg text-left transition-colors border ${
              selected === i
                ? 'bg-primary/10 border-indigo-400 dark:border-indigo-600'
                : 'bg-muted/50 border-border hover:bg-muted/50'
            }`}
          >
            <div className="font-semibold text-sm text-foreground">{ex.name}</div>
            <div className="text-[10px] text-muted-foreground mt-1">{ex.subtitle}</div>
          </button>
        ))}
      </div>

      {/* View toggle */}
      <div className="flex gap-2 mb-4">
        <ToggleButton
          pressed={viewMode === 'math'}
          onPressedChange={() => setViewMode('math')}
          size="default"
        >
          Math View
        </ToggleButton>
        <ToggleButton
          pressed={viewMode === 'code'}
          onPressedChange={() => setViewMode('code')}
          tone="violet"
          size="default"
        >
          Code View
        </ToggleButton>
      </div>

      {/* Content area */}
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg p-5 mb-4">
        <h4 className="font-bold text-lg text-module mb-1">
          {example.name} Monad
        </h4>
        <div className="text-xs text-muted-foreground mb-4 italic">
          {example.subtitle}
        </div>

        {viewMode === 'math' ? (
          <div className="space-y-3">
            <div className="p-3 bg-card rounded-lg border border-border">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1 font-bold">Endofunctor T</div>
              <div className="text-sm text-foreground font-mono"><MathText>{example.math.endofunctor}</MathText></div>
            </div>
            <div className="p-3 bg-card rounded-lg border border-border">
              <div className="text-[10px] uppercase tracking-wider text-amber-500 dark:text-amber-400 mb-1 font-bold">Unit &#951;</div>
              <div className="text-sm text-foreground font-mono"><MathText>{example.math.unit}</MathText></div>
            </div>
            <div className="p-3 bg-card rounded-lg border border-border">
              <div className="text-[10px] uppercase tracking-wider text-violet-500 dark:text-violet-400 mb-1 font-bold">Multiplication &#956;</div>
              <div className="text-sm text-foreground font-mono"><MathText>{example.math.multiplication}</MathText></div>
            </div>
            <p className="text-sm text-muted-foreground mt-3">{example.math.description}</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="p-3 bg-gray-900 rounded-lg border border-gray-700">
              <div className="text-[10px] uppercase tracking-wider text-gray-400 mb-1 font-bold">
                Type ({example.code.language})
              </div>
              <pre className="text-sm text-green-400 font-mono whitespace-pre-wrap">{example.code.type}</pre>
            </div>
            <div className="p-3 bg-gray-900 rounded-lg border border-gray-700">
              <div className="text-[10px] uppercase tracking-wider text-amber-400 mb-1 font-bold">return (unit)</div>
              <pre className="text-sm text-green-400 font-mono whitespace-pre-wrap">{example.code.returnOp}</pre>
            </div>
            <div className="p-3 bg-gray-900 rounded-lg border border-gray-700">
              <div className="text-[10px] uppercase tracking-wider text-violet-400 mb-1 font-bold">bind / (&gt;&gt;=)</div>
              <pre className="text-sm text-green-400 font-mono whitespace-pre-wrap">{example.code.bindOp}</pre>
            </div>
            <div className="p-3 bg-gray-900 rounded-lg border border-gray-700">
              <div className="text-[10px] uppercase tracking-wider text-indigo-400 mb-1 font-bold">Example</div>
              <pre className="text-sm text-cyan-400 font-mono whitespace-pre-wrap">{example.code.example}</pre>
            </div>
          </div>
        )}
      </div>

      {/* Mini string diagram for the selected monad */}
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 400 100" className="w-full h-auto">
          {/* T endofunctor string */}
          <line x1={60} y1={10} x2={60} y2={90} className="stroke-violet-500" strokeWidth="2.5" strokeLinecap="round" />
          <text x={50} y={55} textAnchor="middle" className="fill-violet-600 dark:fill-violet-400 text-[9px] font-bold italic">T</text>
          <text x={60} y={8} textAnchor="middle" className="fill-gray-400 text-[7px]">{example.name}</text>

          {/* eta node */}
          <circle cx={160} cy={30} r={10} className="fill-amber-400 stroke-amber-600" strokeWidth="1.5" />
          <text x={160} y={34} textAnchor="middle" className="fill-amber-900 text-[9px] font-bold">&#951;</text>
          <line x1={160} y1={40} x2={160} y2={90} className="stroke-violet-500" strokeWidth="2.5" strokeLinecap="round" />
          <text x={160} y={8} textAnchor="middle" className="fill-gray-400 text-[7px]">unit</text>

          {/* mu node */}
          <line x1={250} y1={10} x2={270} y2={45} className="stroke-violet-500" strokeWidth="2.5" strokeLinecap="round" />
          <line x1={290} y1={10} x2={270} y2={45} className="stroke-violet-500" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx={270} cy={50} r={10} className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
          <text x={270} y={54} textAnchor="middle" className="fill-white text-[9px] font-bold">&#956;</text>
          <line x1={270} y1={60} x2={270} y2={90} className="stroke-violet-500" strokeWidth="2.5" strokeLinecap="round" />
          <text x={270} y={8} textAnchor="middle" className="fill-gray-400 text-[7px]">multiply</text>

          {/* Labels */}
          <text x={370} y={55} textAnchor="middle" className="fill-gray-400 dark:fill-gray-500 text-[8px]">
            String diagram
          </text>
        </svg>
      </div>

    </>
  );
}
