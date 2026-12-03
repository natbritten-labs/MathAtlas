'use client';

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

interface Arrow {
  id: string;
  label: string;
}

/**
 * Demo 4: Hom-Set Explorer
 * Add morphisms between objects, see Hom(A,B) as a set with cardinality counter
 */
export function HomSetExplorer() {
  const [selectedPair, setSelectedPair] = useState<[string, string]>(['A', 'B']);
  const [homSets, setHomSets] = useState<Record<string, Arrow[]>>({
    'A→B': [{ id: '1', label: 'f' }, { id: '2', label: 'g' }],
    'B→A': [{ id: '3', label: 'h' }],
    'A→C': [{ id: '4', label: 'p' }],
    'B→C': [{ id: '5', label: 'q' }],
    'C→A': [],
    'C→B': [],
    'A→A': [{ id: '6', label: 'id_A' }],
    'B→B': [{ id: '7', label: 'id_B' }],
    'C→C': [{ id: '8', label: 'id_C' }],
  });
  const objects = ['A', 'B', 'C'];
  const morphismNames = 'fghpqrstuvwxyz';
  let nextId = 100;

  const key = `${selectedPair[0]}→${selectedPair[1]}`;
  const currentHom = homSets[key] || [];

  const addMorphism = () => {
    const usedLabels = Object.values(homSets).flat().map(a => a.label);
    let label = '';
    for (const c of morphismNames) {
      if (!usedLabels.includes(c)) { label = c; break; }
    }
    if (!label) label = `m${nextId}`;
    setHomSets(prev => ({
      ...prev,
      [key]: [...(prev[key] || []), { id: String(nextId++), label }],
    }));
  };

  const removeMorphism = (id: string) => {
    setHomSets(prev => ({
      ...prev,
      [key]: (prev[key] || []).filter(a => a.id !== id),
    }));
  };


  return (
    <div>
      {/* Pair Selector */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <span className="text-sm font-medium text-foreground/80">Hom(</span>
        <select
          value={selectedPair[0]}
          onChange={e => setSelectedPair([e.target.value, selectedPair[1]])}
          className="px-3 py-1.5 rounded-lg bg-secondary text-foreground border border-border text-sm"
        >
          {objects.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <span className="text-sm font-medium text-foreground/80">,</span>
        <select
          value={selectedPair[1]}
          onChange={e => setSelectedPair([selectedPair[0], e.target.value])}
          className="px-3 py-1.5 rounded-lg bg-secondary text-foreground border border-border text-sm"
        >
          {objects.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <span className="text-sm font-medium text-foreground/80">)</span>
      </div>

      {/* Current Hom-Set Display */}
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg p-5 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-lg font-bold text-module">
            Hom({selectedPair[0]}, {selectedPair[1]}) = {'{'}
            <MathText>{currentHom.map(a => a.label).join(', ')}</MathText>
            {'}'}
          </h4>
          <span className="text-sm font-mono bg-indigo-200 dark:bg-indigo-800 text-indigo-800 dark:text-indigo-200 px-2.5 py-1 rounded-full">
            |Hom| = {currentHom.length}
          </span>
        </div>

        <div className="flex gap-2 flex-wrap mb-3">
          {currentHom.map(a => (
            <div key={a.id} className="flex items-center gap-1.5 bg-card rounded-lg px-3 py-1.5 border border-primary/30">
              <span className="text-sm font-mono text-module italic">
                <MathText>{a.label}</MathText> : {selectedPair[0]} → {selectedPair[1]}
              </span>
              <button
                onClick={() => removeMorphism(a.id)}
                className="text-red-400 hover:text-red-600 transition-colors"
                aria-label={`Remove ${a.label}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          {currentHom.length === 0 && (
            <span className="text-sm text-muted-foreground italic">
              Empty set — no morphisms from {selectedPair[0]} to {selectedPair[1]}
            </span>
          )}
        </div>

        <ActionButton primary size="default" onClick={addMorphism} className="gap-1.5">
          <Plus className="w-4 h-4" /> Add Morphism
        </ActionButton>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {objects.map(source =>
          objects.map(target => {
            const k = `${source}→${target}`;
            const count = (homSets[k] || []).length;
            const isSelected = source === selectedPair[0] && target === selectedPair[1];
            return (
              <button
                key={k}
                onClick={() => setSelectedPair([source, target])}
                className={`p-2 rounded-lg text-center text-xs transition-colors border ${
                  isSelected
                    ? 'bg-primary/10 border-indigo-400 dark:border-indigo-600'
                    : 'bg-muted/50 border-border hover:bg-muted/50'
                }`}
              >
                <div className="font-mono text-foreground/80">
                  Hom({source},{target})
                </div>
                <div className="font-bold text-module text-sm">
                  {count}
                </div>
              </button>
            );
          })
        )}
      </div>

    </div>
  );
}
