'use client'

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { RubiksCube, BeginnerSolver, Solution, CubeState, applyMoves, validateCubeState, Color } from '@/lib/solver';
import { ScrambleInput } from '@/components/CubeInput/ScrambleInput';
import { Cube2D } from '@/components/CubeVisualization/Cube2D';
import { SolutionDisplay } from '@/components/SolutionDisplay/SolutionDisplay';
import { CubeValidation } from '@/components/CubeValidation/CubeValidation';
import { OrientationGuide } from '@/components/OrientationGuide';
import { BookOpen, Sparkles, ArrowRight } from 'lucide-react';

/**
 * Create an empty cube state with all colorless (X) stickers
 * This allows users to configure their cube from scratch
 */
function createEmptyCube(): CubeState {
  const emptyFace: [Color, Color, Color, Color, Color, Color, Color, Color, Color] =
    ['X', 'X', 'X', 'X', 'X', 'X', 'X', 'X', 'X'];

  return {
    U: [...emptyFace] as typeof emptyFace,
    D: [...emptyFace] as typeof emptyFace,
    L: [...emptyFace] as typeof emptyFace,
    R: [...emptyFace] as typeof emptyFace,
    F: [...emptyFace] as typeof emptyFace,
    B: [...emptyFace] as typeof emptyFace,
  };
}

export default function Home() {
  const [cubeState, setCubeState] = useState<CubeState | null>(createEmptyCube());
  const [solution, setSolution] = useState<Solution | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(-1); // -1 = initial state
  const [isEditMode, setIsEditMode] = useState(true); // Start in edit mode for better UX

  // Reset step index whenever solution changes
  useEffect(() => {
    setCurrentStepIndex(-1);
  }, [solution]);

  // Filter out empty steps once (avoid duplicate filtering in child components)
  const nonEmptySteps = useMemo(
    () => solution?.steps.filter(step => step.moves.length > 0) ?? [],
    [solution]
  );

  // Pre-calculate all intermediate cube states when solution changes
  // This avoids O(n²) complexity when stepping through the solution
  const intermediateStates = useMemo(() => {
    if (!cubeState || nonEmptySteps.length === 0) return [];

    const states: Readonly<CubeState>[] = [cubeState];
    const cube = new RubiksCube(cubeState);

    // Build array of states: [initial, afterStep1, afterStep2, ..., solved]
    nonEmptySteps.forEach(step => {
      applyMoves(cube, step.moves);
      states.push(cube.getState());
    });

    return states;
  }, [cubeState, nonEmptySteps]);

  // Get the cube state to display based on current step (O(1) lookup)
  const displayedCubeState = useMemo(() => {
    if (currentStepIndex === -1) {
      // Show the original cube state (works for both editing and viewing solution)
      return intermediateStates[0] ?? cubeState;
    }
    // Show the state after applying the current step
    return intermediateStates[currentStepIndex + 1] ?? null;
  }, [intermediateStates, currentStepIndex, cubeState]);

  // Validate cube state
  const cubeValidation = useMemo(() => {
    if (!cubeState) return null;
    return validateCubeState(cubeState);
  }, [cubeState]);

  const isCubeValid = cubeValidation?.valid ?? false;

  const handleSolve = () => {
    if (!cubeState) return;

    setIsLoading(true);
    setError(null);

    try {
      // Run solver (in browser!)
      const cube = new RubiksCube(cubeState);
      const solver = new BeginnerSolver();
      const result = solver.solve(cube);

      setSolution(result);
      setCurrentStepIndex(-1); // Reset to initial state when solving
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to solve cube');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setCubeState(createEmptyCube());
    setSolution(null);
    setError(null);
    setCurrentStepIndex(-1);
    setIsEditMode(true); // Keep edit mode enabled for easy configuration
  };

  const handleManualEdit = (newState: CubeState) => {
    setCubeState(newState);
    // Clear solution when manually editing (cube state changed)
    setSolution(null);
    setCurrentStepIndex(-1);
  };

  const handleToggleEditMode = () => {
    setIsEditMode(!isEditMode);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Cube Solver
              </h1>
              <p className="text-gray-600 dark:text-gray-300 mt-1">
                Configure your cube and get instant solutions - works offline!
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-all shadow-md hover:shadow-lg whitespace-nowrap group"
            >
              <BookOpen className="w-4 h-4" />
              <span>Learn Group Theory</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Column: Input */}
          <section className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-white">
                Input Your Cube
              </h2>
              <ScrambleInput onChange={setCubeState} />
            </div>

            {/* Validation Status */}
            {cubeState && (
              <CubeValidation state={cubeState} />
            )}

            {/* Solve Button */}
            {cubeState && (
              <div className="flex gap-4">
                <button
                  onClick={handleSolve}
                  disabled={isLoading || !isCubeValid}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-colors shadow-lg"
                  title={!isCubeValid ? 'Fix cube configuration to solve' : ''}
                >
                  {isLoading ? 'Solving...' : 'Solve Cube'}
                </button>
                <button
                  onClick={handleReset}
                  className="bg-gray-500 hover:bg-gray-600 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                >
                  Reset
                </button>
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                <p className="text-red-800 dark:text-red-200 font-medium">
                  Error: {error}
                </p>
              </div>
            )}
          </section>

          {/* Right Column: Visualization */}
          <section className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
                Cube Visualization
              </h2>
              <button
                onClick={handleToggleEditMode}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  isEditMode
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white'
                }`}
              >
                {isEditMode ? 'Editing' : 'Edit Manually'}
              </button>
            </div>

            {isEditMode && (
              <>
                <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                  <p className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-1">
                    Click any sticker to set its color
                  </p>
                  <p className="text-xs text-blue-700 dark:text-blue-300">
                    Valid cubes need exactly 9 of each color. Color counts are shown when selecting.
                  </p>
                </div>

                {/* Orientation Guide */}
                <div className="mb-4">
                  <OrientationGuide />
                </div>
              </>
            )}

            {displayedCubeState ? (
              <Cube2D
                state={displayedCubeState}
                editable={isEditMode && currentStepIndex === -1}
                onStateChange={handleManualEdit}
              />
            ) : (
              <div className="text-center py-16 text-gray-500 dark:text-gray-400">
                Loading cube...
              </div>
            )}
          </section>
        </div>

        {/* Solution Display */}
        {solution && (
          <section className="mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <SolutionDisplay
              solution={solution}
              nonEmptySteps={nonEmptySteps}
              currentStepIndex={currentStepIndex}
              onStepChange={setCurrentStepIndex}
            />
          </section>
        )}

        {/* Group Theory Learning Section */}
        <section className="mt-12 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 rounded-xl shadow-lg p-8 border border-purple-200 dark:border-purple-800">
          <div className="flex flex-col md:flex-row items-start gap-6">
            <div className="flex-shrink-0">
              <div className="w-16 h-16 bg-purple-600 dark:bg-purple-500 rounded-xl flex items-center justify-center shadow-lg">
                <BookOpen className="w-8 h-8 text-white" />
              </div>
            </div>
            <div className="flex-grow">
              <div className="flex items-center gap-2 mb-3">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Explore the Mathematics Behind the Cube
                </h2>
                <Sparkles className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <p className="text-gray-700 dark:text-gray-300 mb-4 leading-relaxed">
                Ever wonder why certain move sequences work? Discover how the Rubik&apos;s Cube is a perfect example
                of <strong>group theory</strong> - one of the most beautiful branches of mathematics. Our interactive
                learning path takes you from basic concepts to advanced topics through <strong>17 hands-on visualizations</strong>.
              </p>
              <div className="flex flex-wrap gap-3 mb-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">No prerequisites needed</span>
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Interactive demos</span>
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
                  <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">7 structured lessons</span>
                </div>
              </div>
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg transition-all shadow-md hover:shadow-lg group"
              >
                <span>Start Learning</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-16 py-8 border-t border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-4 text-center text-gray-600 dark:text-gray-400">
        </div>
      </footer>
    </div>
  );
}
