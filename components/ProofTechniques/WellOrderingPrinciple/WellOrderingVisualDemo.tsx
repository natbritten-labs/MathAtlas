'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Play, RotateCcw, Plus, Trash2 } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface SetElement {
  value: number;
  isHighlighted: boolean;
  isMinimum: boolean;
  isChecked: boolean;
}

interface PresetSet {
  id: string;
  name: string;
  values: number[];
  description: string;
}

const PRESET_SETS: PresetSet[] = [
  {
    id: 'random',
    name: 'Random Set',
    values: [3, 7, 2, 9, 5],
    description: 'A random collection of positive integers',
  },
  {
    id: 'duplicates',
    name: 'Repeated Listing',
    values: [5, 5, 5, 3, 3],
    description: 'Repeats don’t change a set: {5, 5, 5, 3, 3} = {3, 5}',
  },
  {
    id: 'sequential',
    name: 'Sequential',
    values: [1, 2, 3, 4, 5],
    description: 'Numbers 1 through 5 in order',
  },
  {
    id: 'odds',
    name: 'Odd Numbers',
    values: [1, 3, 5, 7, 9],
    description: 'First five odd positive integers',
  },
  {
    id: 'squares',
    name: 'Perfect Squares',
    values: [1, 4, 9, 16, 25],
    description: 'First five perfect squares',
  },
];

export function WellOrderingVisualDemo() {
  const [elements, setElements] = useState<SetElement[]>([]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentCheckIndex, setCurrentCheckIndex] = useState(-1);
  const [foundMinimum, setFoundMinimum] = useState(false);
  const [newValue, setNewValue] = useState('');
  const [animationSpeed, setAnimationSpeed] = useState(500);

  const initializeFromValues = useCallback((values: number[]) => {
    const newElements: SetElement[] = values.map((value) => ({
      value,
      isHighlighted: false,
      isMinimum: false,
      isChecked: false,
    }));
    setElements(newElements);
    setCurrentCheckIndex(-1);
    setFoundMinimum(false);
    setIsAnimating(false);
  }, []);

  useEffect(() => {
    initializeFromValues(PRESET_SETS[0].values);
  }, [initializeFromValues]);

  const findMinimum = () => {
    if (elements.length === 0 || isAnimating) return;

    setIsAnimating(true);
    setFoundMinimum(false);
    setCurrentCheckIndex(0);

    // Reset all elements
    setElements((prev) =>
      prev.map((el) => ({
        ...el,
        isHighlighted: false,
        isMinimum: false,
        isChecked: false,
      }))
    );
  };

  useEffect(() => {
    if (!isAnimating || currentCheckIndex < 0) return;

    const timer = setTimeout(() => {
      if (currentCheckIndex < elements.length) {
        setElements((prev) => {
          const newElements = [...prev];
          // Mark current as being checked
          newElements[currentCheckIndex] = {
            ...newElements[currentCheckIndex],
            isHighlighted: true,
            isChecked: true,
          };
          // Un-highlight previous
          if (currentCheckIndex > 0) {
            newElements[currentCheckIndex - 1] = {
              ...newElements[currentCheckIndex - 1],
              isHighlighted: false,
            };
          }
          return newElements;
        });
        setCurrentCheckIndex((prev) => prev + 1);
      } else {
        // Find and mark the minimum
        const minValue = Math.min(...elements.map((el) => el.value));
        setElements((prev) =>
          prev.map((el) => ({
            ...el,
            isHighlighted: false,
            isMinimum: el.value === minValue,
          }))
        );
        setFoundMinimum(true);
        setIsAnimating(false);
        setCurrentCheckIndex(-1);
      }
    }, animationSpeed);

    return () => clearTimeout(timer);
  }, [isAnimating, currentCheckIndex, elements.length, animationSpeed, elements]);

  const handleAddElement = () => {
    const value = parseInt(newValue);
    if (isNaN(value) || value < 1) return;

    setElements((prev) => [
      ...prev,
      { value, isHighlighted: false, isMinimum: false, isChecked: false },
    ]);
    setNewValue('');
    setFoundMinimum(false);
  };

  const handleRemoveElement = (index: number) => {
    setElements((prev) => prev.filter((_, i) => i !== index));
    setFoundMinimum(false);
  };

  const handlePresetSelect = (preset: PresetSet) => {
    initializeFromValues(preset.values);
  };

  const handleReset = () => {
    setElements((prev) =>
      prev.map((el) => ({
        ...el,
        isHighlighted: false,
        isMinimum: false,
        isChecked: false,
      }))
    );
    setCurrentCheckIndex(-1);
    setFoundMinimum(false);
    setIsAnimating(false);
  };

  const minimumValue = elements.length > 0 ? Math.min(...elements.map((el) => el.value)) : null;

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        Visualizing the Well-Ordering Principle
      </h3>
      <p className="text-muted-foreground mb-4">
        Every non-empty set of positive integers has a smallest element. Watch as we find it!
      </p>

      {/* Preset selector */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a preset set:
        </label>
        <div className="flex flex-wrap gap-2">
          {PRESET_SETS.map((preset) => (
            <ActionButton
              onClick={() => handlePresetSelect(preset)}
              size="default"
              key={preset.id}
              disabled={isAnimating}
            >
              {preset.name}
            </ActionButton>
          ))}
        </div>
      </div>

      {/* Speed control */}
      <div className="flex items-center gap-4 mb-4">
        <label className="text-sm font-medium text-foreground/80">Speed:</label>
        <select
          value={animationSpeed}
          onChange={(e) => setAnimationSpeed(Number(e.target.value))}
          disabled={isAnimating}
          className="text-sm px-2 py-1 rounded border border-border bg-white dark:bg-gray-700 text-foreground"
        >
          <option value={800}>Slow</option>
          <option value={500}>Medium</option>
          <option value={250}>Fast</option>
        </select>
      </div>

      {/* Set display */}
      <div className="mb-4">
        <div className="text-sm text-muted-foreground mb-2">
          S = {'{'} {elements.map((el) => el.value).join(', ')} {'}'}
        </div>
        <div className="flex flex-wrap gap-3 p-4 bg-muted/50 rounded-lg border border-border min-h-[80px]">
          {elements.length === 0 ? (
            <div className="text-muted-foreground italic">
              Empty set - add some positive integers!
            </div>
          ) : (
            elements.map((el, index) => (
              <div
                key={index}
                className={`relative flex items-center justify-center w-14 h-14 rounded-xl text-xl font-bold transition-all duration-300 ${
                  el.isMinimum
                    ? 'bg-green-500 text-white scale-110 shadow-lg ring-4 ring-green-300 dark:ring-green-700'
                    : el.isHighlighted
                      ? 'bg-yellow-400 text-gray-900 scale-105 shadow-md'
                      : el.isChecked
                        ? 'bg-blue-200 dark:bg-blue-800 text-blue-900 dark:text-blue-100'
                        : 'bg-muted text-foreground'
                }`}
              >
                {el.value}
                {!isAnimating && !foundMinimum && (
                  <button
                    onClick={() => handleRemoveElement(index)}
                    className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add element */}
      <div className="flex gap-2 mb-4">
        <input
          type="number"
          min="1"
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddElement()}
          placeholder="Add positive integer..."
          disabled={isAnimating}
          className="flex-1 px-3 py-2 rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground placeholder-gray-400 disabled:opacity-50"
        />
        <ActionButton
          primary
          tone="blue"
          size="default"
          onClick={handleAddElement}
          disabled={isAnimating || !newValue}
          className="gap-2"
        >
          <Plus className="w-4 h-4" />
          Add
        </ActionButton>
      </div>

      {/* Controls */}
      <div className="flex gap-2 mb-4">
        <ActionButton
          primary
          tone="rose"
          size="default"
          onClick={findMinimum}
          disabled={isAnimating || elements.length === 0}
          className="gap-2"
        >
          <Play className="w-4 h-4" />
          Find Minimum
        </ActionButton>
        <ActionButton onClick={handleReset} size="default" disabled={isAnimating} className="gap-2">
          <RotateCcw className="w-4 h-4" />
          Reset
        </ActionButton>
      </div>

      {/* Result */}
      {foundMinimum && minimumValue !== null && (
        <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
          <h4 className="font-semibold text-green-800 dark:text-green-200 mb-1">
            Minimum Found: {minimumValue}
          </h4>
          <p className="text-sm text-green-700 dark:text-green-300">
            By the Well-Ordering Principle, every non-empty subset of positive integers has a
            smallest element. For S = {'{'} {elements.map((el) => el.value).join(', ')} {'}'}, the
            minimum is <strong>{minimumValue}</strong>.
          </p>
        </div>
      )}

      {elements.length === 0 && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950 rounded-lg border border-amber-200 dark:border-amber-800">
          <h4 className="font-semibold text-amber-800 dark:text-amber-200 mb-1">
            Important: Non-Empty Sets Only!
          </h4>
          <p className="text-sm text-amber-700 dark:text-amber-300">
            The Well-Ordering Principle only applies to <em>non-empty</em> sets. An empty set has no
            elements, so it cannot have a smallest element.
          </p>
        </div>
      )}

      {/* Key insight */}
      <div className="mt-4 p-4 bg-rose-50 dark:bg-rose-950 rounded-lg border border-rose-200 dark:border-rose-800">
        <h4 className="font-semibold text-rose-800 dark:text-rose-200 mb-1">Key Insight</h4>
        <p className="text-sm text-rose-700 dark:text-rose-300">
          This principle seems obvious for finite sets, but it&apos;s actually quite powerful. It
          applies to ANY non-empty subset of positive integers, even infinite ones like &quot;all
          prime numbers&quot; (minimum = 2) or &quot;all perfect squares&quot; (minimum = 1).
        </p>
      </div>
    </div>
  );
}
