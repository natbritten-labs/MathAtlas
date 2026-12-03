'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Element {
  id: number;
  label: string;
  x: number;
  y: number;
  inHull: boolean;
  isSeed: boolean;
  addedAtStep: number;
  witnessFor: string;
}

const INITIAL_ELEMENTS: Omit<Element, 'inHull' | 'isSeed' | 'addedAtStep' | 'witnessFor'>[] = [
  { id: 0, label: 'a', x: 50, y: 30 },
  { id: 1, label: 'b', x: 150, y: 30 },
  { id: 2, label: 'c', x: 250, y: 30 },
  { id: 3, label: 'd', x: 350, y: 30 },
  { id: 4, label: 'e', x: 100, y: 100 },
  { id: 5, label: 'f', x: 200, y: 100 },
  { id: 6, label: 'g', x: 300, y: 100 },
  { id: 7, label: 'h', x: 400, y: 100 },
  { id: 8, label: 'i', x: 50, y: 170 },
  { id: 9, label: 'j', x: 150, y: 170 },
  { id: 10, label: 'k', x: 250, y: 170 },
  { id: 11, label: 'l', x: 350, y: 170 },
  { id: 12, label: 'm', x: 100, y: 240 },
  { id: 13, label: 'n', x: 200, y: 240 },
  { id: 14, label: 'o', x: 300, y: 240 },
  { id: 15, label: 'p', x: 400, y: 240 },
  { id: 16, label: 'q', x: 50, y: 310 },
  { id: 17, label: 'r', x: 150, y: 310 },
  { id: 18, label: 's', x: 250, y: 310 },
  { id: 19, label: 't', x: 350, y: 310 },
];

const WITNESS_CHAINS: { needed: number; reason: string; requires: number[] }[] = [
  { needed: 4, reason: '\u2203y R(a,y)', requires: [0] },
  { needed: 9, reason: '\u2203y R(b,y)', requires: [1] },
  { needed: 12, reason: '\u2203y R(e,y)', requires: [4] },
  { needed: 5, reason: '\u2203y S(j,y)', requires: [9] },
  { needed: 13, reason: '\u2203y R(m,y)', requires: [12] },
  { needed: 17, reason: '\u2203y S(f,y)', requires: [5] },
  { needed: 8, reason: '\u2203y T(n,y)', requires: [13] },
];

export function DownwardLS() {
  const [elements, setElements] = useState<Element[]>(
    INITIAL_ELEMENTS.map((e) => ({
      ...e,
      inHull: false,
      isSeed: false,
      addedAtStep: -1,
      witnessFor: '',
    }))
  );
  const [buildStep, setBuildStep] = useState(-1);
  const [isBuilding, setIsBuilding] = useState(false);
  const [complete, setComplete] = useState(false);

  const toggleSeed = (id: number) => {
    if (isBuilding || complete) return;
    setElements((prev) =>
      prev.map((e) =>
        e.id === id
          ? { ...e, isSeed: !e.isSeed, inHull: !e.isSeed, addedAtStep: !e.isSeed ? 0 : -1 }
          : e
      )
    );
  };

  const buildSkolemHull = () => {
    const seeds = elements.filter((e) => e.isSeed);
    if (seeds.length === 0) return;
    setIsBuilding(true);
    let step = 0;
    const currentIds = new Set(seeds.map((e) => e.id));
    const pending = [...WITNESS_CHAINS];

    const addNext = () => {
      const toAdd = pending.findIndex((w) => w.requires.every((r) => currentIds.has(r)));
      if (toAdd === -1) {
        setComplete(true);
        setIsBuilding(false);
        return;
      }
      step++;
      const witness = pending.splice(toAdd, 1)[0];
      currentIds.add(witness.needed);
      setBuildStep(step);
      setElements((prev) =>
        prev.map((e) =>
          e.id === witness.needed
            ? { ...e, inHull: true, addedAtStep: step, witnessFor: witness.reason }
            : e
        )
      );
      setTimeout(addNext, 800);
    };

    setTimeout(addNext, 400);
  };

  const handleReset = () => {
    setElements(
      INITIAL_ELEMENTS.map((e) => ({
        ...e,
        inHull: false,
        isSeed: false,
        addedAtStep: -1,
        witnessFor: '',
      }))
    );
    setBuildStep(-1);
    setIsBuilding(false);
    setComplete(false);
  };

  const seedCount = elements.filter((e) => e.isSeed).length;
  const hullCount = elements.filter((e) => e.inHull).length;

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Downward Löwenheim-Skolem
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-4">
        Click elements in the structure to select seed elements, then build the Skolem hull.
        For each existential sentence witnessed in the big structure, the hull adds the witness
        element until it closes under the Tarski-Vaught test.
      </p>

      <div className="flex gap-3 mb-4">
        <ActionButton
          primary
          size="default"
          onClick={buildSkolemHull}
          disabled={seedCount === 0 || isBuilding || complete}
        >
          Build Skolem Hull
        </ActionButton>
        <span className="text-sm text-muted-foreground self-center">
          Seeds: {seedCount} | Hull size: {hullCount} / {elements.length}
        </span>
      </div>

      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4 relative" style={{ height: 360 }}>
        <svg width="100%" height="100%" viewBox="0 0 460 350">
          {elements.map((el) => {
            const fill = el.inHull
              ? el.isSeed
                ? 'fill-emerald-500 dark:fill-emerald-400'
                : 'fill-emerald-300 dark:fill-emerald-600'
              : 'fill-gray-200 dark:fill-gray-600';
            const stroke = el.inHull
              ? 'stroke-emerald-600 dark:stroke-emerald-300'
              : 'stroke-gray-400 dark:stroke-gray-500';
            return (
              <g key={el.id} onClick={() => toggleSeed(el.id)} className="cursor-pointer">
                <circle
                  cx={el.x}
                  cy={el.y}
                  r={16}
                  className={`${fill} ${stroke} transition-all duration-500`}
                  strokeWidth={el.inHull ? 3 : 1.5}
                />
                <text
                  x={el.x}
                  y={el.y + 5}
                  textAnchor="middle"
                  className={`text-sm font-mono font-bold ${
                    el.inHull ? 'fill-white dark:fill-gray-900' : 'fill-gray-600 dark:fill-gray-300'
                  }`}
                >
                  {el.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {buildStep > 0 && (
        <div className="space-y-1 mb-4">
          <p className="text-xs font-medium text-muted-foreground">
            Witness additions:
          </p>
          {elements
            .filter((e) => e.addedAtStep > 0)
            .sort((a, b) => a.addedAtStep - b.addedAtStep)
            .map((e) => (
              <div key={e.id} className="text-sm text-foreground/80">
                Step {e.addedAtStep}: added <span className="font-mono font-bold text-module">{e.label}</span> as
                witness for <span className="font-mono">{e.witnessFor}</span>
              </div>
            ))}
        </div>
      )}

      {complete && (
        <div className="bg-primary/10 rounded-lg p-4">
          <p className="text-sm text-module font-medium">
            The Skolem hull is closed -- it is an elementary substructure of size {hullCount},
            built from {seedCount} seed element{seedCount !== 1 ? 's' : ''}.
          </p>
        </div>
      )}
    </div>
  );
}
