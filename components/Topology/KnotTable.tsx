'use client';

import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface KnotEntry {
  notation: string;
  name: string;
  crossings: number;
  components: number;
  alternating: boolean;
  chirality: 'achiral' | 'chiral';
  description: string;
}

const KNOT_TABLE: KnotEntry[] = [
  {
    notation: '0₁',
    name: 'Unknot',
    crossings: 0,
    components: 1,
    alternating: true,
    chirality: 'achiral',
    description: 'The trivial knot - a simple closed loop.',
  },
  {
    notation: '3₁',
    name: 'Trefoil',
    crossings: 3,
    components: 1,
    alternating: true,
    chirality: 'chiral',
    description: 'The simplest nontrivial knot. Also called the overhand knot.',
  },
  {
    notation: '4₁',
    name: 'Figure-Eight',
    crossings: 4,
    components: 1,
    alternating: true,
    chirality: 'achiral',
    description: 'The unique 4-crossing knot. Symmetric and achiral.',
  },
  {
    notation: '5₁',
    name: 'Cinquefoil',
    crossings: 5,
    components: 1,
    alternating: true,
    chirality: 'chiral',
    description: 'A (5,2) torus knot with 5 crossings.',
  },
  {
    notation: '5₂',
    name: 'Three-Twist',
    crossings: 5,
    components: 1,
    alternating: true,
    chirality: 'chiral',
    description: 'The second simplest 5-crossing knot.',
  },
  {
    notation: '6₁',
    name: 'Stevedore',
    crossings: 6,
    components: 1,
    alternating: true,
    chirality: 'chiral',
    description: 'A 6-crossing twist knot named after a longshoreman\'s knot.',
  },
  {
    notation: '6₂',
    name: 'Miller Institute',
    crossings: 6,
    components: 1,
    alternating: true,
    chirality: 'chiral',
    description: 'A chiral 6-crossing knot.',
  },
  {
    notation: '6₃',
    name: 'Six-Three',
    crossings: 6,
    components: 1,
    alternating: true,
    chirality: 'achiral',
    description: 'The amphichiral 6-crossing knot — equivalent to its mirror image.',
  },
  {
    notation: '7₁',
    name: 'Septafoil',
    crossings: 7,
    components: 1,
    alternating: true,
    chirality: 'chiral',
    description: 'A (7,2) torus knot.',
  },
  {
    notation: '2₁²',
    name: 'Hopf Link',
    crossings: 2,
    components: 2,
    alternating: true,
    chirality: 'chiral',
    description: 'Two circles linked together - the simplest link.',
  },
  {
    notation: '4₁²',
    name: 'Solomon\'s Link',
    crossings: 4,
    components: 2,
    alternating: true,
    chirality: 'chiral',
    description: 'Two circles with 4 crossings — the (2,4) torus link, chiral.',
  },
  {
    notation: '6₂³',
    name: 'Borromean Rings',
    crossings: 6,
    components: 3,
    alternating: true,
    chirality: 'achiral',
    description: 'Three circles where no two are linked, but all three are inseparable.',
  },
];

/**
 * Demo 4: Knot Table
 * Browse a table of famous knots and their properties
 */
export function KnotTable() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'knots' | 'links'>('all');

  const filteredKnots = KNOT_TABLE.filter((knot) => {
    const matchesSearch =
      knot.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      knot.notation.toLowerCase().includes(searchQuery.toLowerCase()) ||
      knot.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFilter =
      filterType === 'all' ||
      (filterType === 'knots' && knot.components === 1) ||
      (filterType === 'links' && knot.components > 1);

    return matchesSearch && matchesFilter;
  });

  return (
    <div>
      {/* Search and Filters */}
      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search knots..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Filter */}
        <div className="flex gap-2">
          <ToggleButton
            pressed={filterType === 'all'}
            onPressedChange={() => setFilterType('all')}
            size="default"
          >
            All
          </ToggleButton>
          <ToggleButton
            pressed={filterType === 'knots'}
            onPressedChange={() => setFilterType('knots')}
            size="default"
          >
            Knots
          </ToggleButton>
          <ToggleButton
            pressed={filterType === 'links'}
            onPressedChange={() => setFilterType('links')}
            size="default"
          >
            Links
          </ToggleButton>
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-4 text-sm text-muted-foreground">
        Showing {filteredKnots.length} of {KNOT_TABLE.length} knots
      </div>

      {/* Knot Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-primary/10 border-b-2 border-primary/30">
              <th className="px-4 py-3 text-left font-semibold text-purple-900 dark:text-purple-200">
                Notation
              </th>
              <th className="px-4 py-3 text-left font-semibold text-purple-900 dark:text-purple-200">
                Name
              </th>
              <th className="px-4 py-3 text-center font-semibold text-purple-900 dark:text-purple-200">
                Crossings
              </th>
              <th className="px-4 py-3 text-center font-semibold text-purple-900 dark:text-purple-200">
                Components
              </th>
              <th className="px-4 py-3 text-center font-semibold text-purple-900 dark:text-purple-200">
                Chirality
              </th>
              <th className="px-4 py-3 text-left font-semibold text-purple-900 dark:text-purple-200">
                Description
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredKnots.map((knot, index) => (
              <tr
                key={knot.notation}
                className={`border-b border-border hover:bg-purple-50 dark:hover:bg-purple-900/10 transition-colors ${
                  index % 2 === 0 ? 'bg-card' : 'bg-muted'
                }`}
              >
                <td className="px-4 py-3 font-mono font-bold text-module">
                  {knot.notation}
                </td>
                <td className="px-4 py-3 font-medium text-foreground">
                  {knot.name}
                </td>
                <td className="px-4 py-3 text-center text-foreground/80">
                  {knot.crossings}
                </td>
                <td className="px-4 py-3 text-center text-foreground/80">
                  {knot.components}
                </td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                      knot.chirality === 'achiral'
                        ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300'
                        : 'bg-pink-100 dark:bg-pink-900/30 text-pink-800 dark:text-pink-300'
                    }`}
                  >
                    {knot.chirality}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-foreground/80">
                  {knot.description}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Empty State */}
      {filteredKnots.length === 0 && (
        <div className="text-center py-12">
          <div className="text-muted-foreground mb-2">
            <Search className="w-12 h-12 mx-auto" />
          </div>
          <p className="text-muted-foreground">No knots found matching your search.</p>
        </div>
      )}

    </div>
  );
}
