'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface PresetStructure {
  id: string;
  name: string;
  description: string;
  domain: string[];
  constants: { symbol: string; value: string }[];
  functions: { symbol: string; arity: number; description: string }[];
  relations: { symbol: string; arity: number; tuples: string[][] }[];
}

const PRESETS: PresetStructure[] = [
  {
    id: 'group',
    name: 'Group (Z/3Z, +)',
    description: 'The integers modulo 3 under addition',
    domain: ['0', '1', '2'],
    constants: [{ symbol: 'e', value: '0' }],
    functions: [{ symbol: '+', arity: 2, description: 'addition mod 3' }],
    relations: [],
  },
  {
    id: 'order',
    name: 'Linear Order ({0,1,2}, <)',
    description: 'The natural ordering on three elements',
    domain: ['0', '1', '2'],
    constants: [],
    functions: [],
    relations: [
      {
        symbol: '<',
        arity: 2,
        tuples: [
          ['0', '1'],
          ['0', '2'],
          ['1', '2'],
        ],
      },
    ],
  },
  {
    id: 'graph',
    name: 'Graph ({0,1,2}, E)',
    description: 'A simple undirected graph (cycle)',
    domain: ['0', '1', '2'],
    constants: [],
    functions: [],
    relations: [
      {
        symbol: 'E',
        arity: 2,
        tuples: [
          ['0', '1'],
          ['1', '0'],
          ['1', '2'],
          ['2', '1'],
          ['2', '0'],
          ['0', '2'],
        ],
      },
    ],
  },
  {
    id: 'ring',
    name: 'Ring (Z/3Z, +, *, 0, 1)',
    description: 'The ring of integers modulo 3',
    domain: ['0', '1', '2'],
    constants: [
      { symbol: '0', value: '0' },
      { symbol: '1', value: '1' },
    ],
    functions: [
      { symbol: '+', arity: 2, description: 'addition mod 3' },
      { symbol: '*', arity: 2, description: 'multiplication mod 3' },
    ],
    relations: [],
  },
  {
    id: 'boolean',
    name: 'Boolean Algebra ({0,1}, AND, OR, NOT)',
    description: 'Two-element Boolean algebra',
    domain: ['0', '1'],
    constants: [
      { symbol: '0 (bottom)', value: '0' },
      { symbol: '1 (top)', value: '1' },
    ],
    functions: [
      { symbol: 'AND', arity: 2, description: 'conjunction' },
      { symbol: 'OR', arity: 2, description: 'disjunction' },
      { symbol: 'NOT', arity: 1, description: 'negation' },
    ],
    relations: [],
  },
  {
    id: 'poset',
    name: 'Poset (Divisors of 6, |)',
    description: 'Divisors of 6 ordered by divisibility',
    domain: ['1', '2', '3', '6'],
    constants: [],
    functions: [],
    relations: [
      {
        symbol: '|',
        arity: 2,
        tuples: [
          ['1', '2'],
          ['1', '3'],
          ['1', '6'],
          ['2', '6'],
          ['3', '6'],
        ],
      },
    ],
  },
];

const COLORS = [
  'bg-primary/10 border-primary/30',
  'bg-cyan-100 dark:bg-cyan-900/30 border-cyan-300 dark:border-cyan-700',
  'bg-violet-100 dark:bg-violet-900/30 border-violet-300 dark:border-violet-700',
];

export function SignatureComparison() {
  const [selected, setSelected] = useState<string[]>(['group', 'order', 'graph']);

  const handleReset = () => {
    setSelected(['group', 'order', 'graph']);
  };

  const togglePreset = (id: string) => {
    if (selected.includes(id)) {
      if (selected.length > 1) {
        setSelected(selected.filter((s) => s !== id));
      }
    } else if (selected.length < 3) {
      setSelected([...selected, id]);
    }
  };

  const selectedPresets = selected
    .map((id) => PRESETS.find((p) => p.id === id)!)
    .filter(Boolean);

  // Find shared domain elements across selected structures
  const allDomains = selectedPresets.map((p) => new Set(p.domain));
  const sharedElements =
    allDomains.length > 0
      ? [...allDomains[0]].filter((el) => allDomains.every((d) => d.has(el)))
      : [];

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Signature Comparison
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
        The same underlying set can carry completely different mathematical structures depending
        on which signature we impose. Select up to three structures to compare side by side.
      </p>

      {/* Preset selector */}
      <div className="mb-6">
        <label className="block text-xs font-medium text-muted-foreground mb-2">
          Choose structures to compare (select up to 3)
        </label>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <ToggleButton
              pressed={selected.includes(preset.id)}
              onPressedChange={() => togglePreset(preset.id)}
              size="default"
              key={preset.id}
            >
              {preset.name.split('(')[0].trim()}
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* Side-by-side cards */}
      <div className={`grid gap-4 ${selectedPresets.length === 1 ? 'grid-cols-1' : selectedPresets.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-3'}`}>
        {selectedPresets.map((preset, idx) => (
          <div
            key={preset.id}
            className={`rounded-lg border-2 p-4 ${COLORS[idx % COLORS.length]}`}
          >
            <h4 className="font-semibold text-foreground text-sm mb-1">
              {preset.name}
            </h4>
            <p className="text-xs text-muted-foreground mb-3">
              {preset.description}
            </p>

            {/* Domain */}
            <div className="mb-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Domain
              </div>
              <div className="flex flex-wrap gap-1">
                {preset.domain.map((el) => (
                  <span
                    key={el}
                    className={`px-2 py-0.5 rounded text-xs font-mono font-semibold ${
                      sharedElements.includes(el)
                        ? 'bg-emerald-200 dark:bg-emerald-800 text-emerald-800 dark:text-emerald-200 ring-2 ring-emerald-400'
                        : 'bg-white dark:bg-gray-600 text-foreground'
                    }`}
                  >
                    {el}
                  </span>
                ))}
              </div>
            </div>

            {/* Constants */}
            <div className="mb-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Constants
              </div>
              {preset.constants.length > 0 ? (
                <div className="space-y-0.5">
                  {preset.constants.map((c) => (
                    <div key={c.symbol} className="text-xs font-mono text-foreground/80">
                      {c.symbol} = {c.value}
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-gray-400 italic">none</span>
              )}
            </div>

            {/* Functions */}
            <div className="mb-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Function Symbols
              </div>
              {preset.functions.length > 0 ? (
                <div className="space-y-0.5">
                  {preset.functions.map((f) => (
                    <div key={f.symbol} className="text-xs text-foreground/80">
                      <span className="font-mono font-semibold">{f.symbol}</span>{' '}
                      <span className="text-gray-400">(arity {f.arity})</span>{' '}
                      <span className="text-gray-500">-- {f.description}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-gray-400 italic">none</span>
              )}
            </div>

            {/* Relations */}
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Relation Symbols
              </div>
              {preset.relations.length > 0 ? (
                <div className="space-y-1">
                  {preset.relations.map((r) => (
                    <div key={r.symbol}>
                      <div className="text-xs text-foreground/80">
                        <span className="font-mono font-semibold">{r.symbol}</span>{' '}
                        <span className="text-gray-400">(arity {r.arity})</span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {r.tuples.map((t, ti) => (
                          <span
                            key={ti}
                            className="text-[10px] font-mono bg-white/60 dark:bg-gray-600/60 px-1 py-0.5 rounded text-foreground/80"
                          >
                            ({t.join(',')})
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-gray-400 italic">none</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Shared elements note */}
      {sharedElements.length > 0 && selectedPresets.length > 1 && (
        <div className="mt-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
          <p className="text-xs text-foreground/80">
            <span className="font-semibold text-module">
              Shared domain elements:
            </span>{' '}
            {'{'}
            {sharedElements.join(', ')}
            {'}'} -- the same set, but the mathematical structure is entirely
            determined by which symbols we interpret on it.
          </p>
        </div>
      )}

      {/* Signature summary */}
      <div className="mt-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
        <div className="text-xs font-medium text-muted-foreground mb-1">
          Signature Summary
        </div>
        <div className="space-y-1">
          {selectedPresets.map((p) => (
            <p key={p.id} className="font-mono text-xs text-foreground/80">
              <span className="text-module font-semibold">
                {p.name.split('(')[0].trim()}:
              </span>{' '}
              sigma = ({p.constants.length > 0 ? `{${p.constants.map((c) => c.symbol).join(', ')}}` : 'empty'},{' '}
              {p.functions.length > 0 ? `{${p.functions.map((f) => f.symbol).join(', ')}}` : 'empty'},{' '}
              {p.relations.length > 0 ? `{${p.relations.map((r) => r.symbol).join(', ')}}` : 'empty'})
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
