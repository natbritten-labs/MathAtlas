'use client'

import { useState, useMemo } from 'react';
import { RubiksCube } from '@/lib/solver/core/cube';
import { applyMoves } from '@/lib/solver/core/moves';
import { Cube2D } from '@/components/CubeVisualization/Cube2D';
import {
  getQuotientGroups,
  getCosetsContent,
  visualizeCosetPartition,
  explainCoset,
  getQuotientGroupTable
} from '@/lib/solver/utils/cosets';

export function CosetsVisualization() {
  const [selectedQuotient, setSelectedQuotient] = useState(0);
  const [selectedCoset, setSelectedCoset] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  const quotientGroups = useMemo(() => getQuotientGroups(), []);
  const content = useMemo(() => getCosetsContent(), []);

  const currentQuotient = quotientGroups[selectedQuotient];
  const partition = useMemo(
    () => visualizeCosetPartition(currentQuotient.cosets),
    [currentQuotient]
  );

  const multiplicationTable = useMemo(
    () => getQuotientGroupTable(currentQuotient),
    [currentQuotient]
  );

  return (
    <div className="space-y-8">
      {/* Educational Content */}
      <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-gray-800 dark:to-gray-900 rounded-lg p-6 border-2 border-indigo-200 dark:border-indigo-800">
        <h3 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">
          {content.title}
        </h3>

        <div className="space-y-4">
          <div>
            <h4 className="font-bold text-indigo-700 dark:text-indigo-400 mb-2">Definition</h4>
            <p className="text-gray-700 dark:text-gray-300">{content.definition}</p>
          </div>

          <div>
            <h4 className="font-bold text-indigo-700 dark:text-indigo-400 mb-2">Intuition</h4>
            <p className="text-gray-700 dark:text-gray-300">{content.intuition}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-bold text-indigo-700 dark:text-indigo-400 mb-2">Examples</h4>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-700 dark:text-gray-300">
                {content.examples.map((example, i) => (
                  <li key={i}>{example}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-indigo-700 dark:text-indigo-400 mb-2">Key Properties</h4>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-700 dark:text-gray-300">
                {content.properties.map((prop, i) => (
                  <li key={i}>{prop}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Quotient Group Selector */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border-2 border-gray-200 dark:border-gray-700">
        <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
          Select a Subgroup and Its Cosets
        </h3>

        <div className="grid md:grid-cols-3 gap-4">
          {quotientGroups.map((qg, index) => (
            <button
              key={index}
              onClick={() => {
                setSelectedQuotient(index);
                setSelectedCoset(null);
              }}
              className={`p-4 rounded-lg border-2 transition-all text-left ${
                selectedQuotient === index
                  ? 'bg-indigo-100 dark:bg-indigo-900/40 border-indigo-500 dark:border-indigo-600'
                  : 'bg-gray-50 dark:bg-gray-700 border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
            >
              <div className="font-bold text-lg mb-2 text-gray-900 dark:text-white">
                {qg.name}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                {qg.description}
              </div>
              <div className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                {qg.cosets.length} sample cosets shown
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Partition Visualization */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border-2 border-gray-200 dark:border-gray-700">
        <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
          Coset Partition
        </h3>

        <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-lg border border-indigo-300 dark:border-indigo-700 mb-4">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            {partition.description}
          </p>
        </div>

        <div className="grid gap-4">
          {currentQuotient.cosets.map((coset, index) => (
            <button
              key={index}
              onClick={() => setSelectedCoset(index === selectedCoset ? null : index)}
              className={`p-4 rounded-lg border-2 transition-all text-left ${
                selectedCoset === index
                  ? 'border-4'
                  : ''
              }`}
              style={{
                borderColor: selectedCoset === index ? coset.color : '#d1d5db',
                backgroundColor: selectedCoset === index
                  ? `${coset.color}20`
                  : 'transparent'
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div
                    className="w-6 h-6 rounded"
                    style={{ backgroundColor: coset.color }}
                  />
                  <div>
                    <div className="font-bold text-gray-900 dark:text-white">
                      Coset {index + 1}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-300 font-mono">
                      Representative: {coset.representative.length > 0
                        ? coset.representative.join(' ')
                        : '(identity)'}
                    </div>
                  </div>
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-300">
                  {coset.size} elements
                </div>
              </div>

              {selectedCoset === index && (
                <div className="mt-4 pt-4 border-t border-gray-300 dark:border-gray-600">
                  <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
                    {explainCoset(coset, currentQuotient.name)}
                  </p>

                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                    {coset.elements.slice(0, 8).map((element, i) => {
                      const cube = new RubiksCube();
                      applyMoves(cube, element);
                      return (
                        <div key={i} className="bg-white dark:bg-gray-700 p-2 rounded">
                          <div className="flex justify-center mb-1">
                            <div className="scale-50 origin-top">
                              <Cube2D state={cube.getState()} />
                            </div>
                          </div>
                          <div className="text-xs text-center font-mono text-gray-900 dark:text-white">
                            {element.length > 0 ? element.join(' ') : '(e)'}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {coset.elements.length > 8 && (
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center">
                      Showing 8 of {coset.size} elements
                    </div>
                  )}
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Multiplication Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border-2 border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">
            Coset Multiplication Table
          </h3>
          <button
            onClick={() => setShowTable(!showTable)}
            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors text-sm"
          >
            {showTable ? 'Hide' : 'Show'} Table
          </button>
        </div>

        {showTable && (
          <div className="overflow-x-auto">
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              The entry in row i, column j shows which coset you get when you multiply coset i by coset j.
              Coset multiplication is well-defined (and the cosets form a quotient group) only when the
              subgroup is normal — as in the Even / Odd example. A dash means the product lands in a coset
              outside the samples shown.
            </p>

            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="border border-gray-300 dark:border-gray-600 p-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white">
                    ×
                  </th>
                  {multiplicationTable.labels.map((label, i) => (
                    <th
                      key={i}
                      className="border border-gray-300 dark:border-gray-600 p-2 bg-gray-100 dark:bg-gray-700 font-mono text-sm text-gray-900 dark:text-white"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {multiplicationTable.table.map((row, i) => (
                  <tr key={i}>
                    <th className="border border-gray-300 dark:border-gray-600 p-2 bg-gray-100 dark:bg-gray-700 font-mono text-sm text-gray-900 dark:text-white">
                      {multiplicationTable.labels[i]}
                    </th>
                    {row.map((cell, j) => (
                      <td
                        key={j}
                        className="border border-gray-300 dark:border-gray-600 p-2 text-center font-mono text-sm"
                        style={{
                          backgroundColor: cell >= 0 && currentQuotient.cosets[cell]
                            ? `${currentQuotient.cosets[cell].color}30`
                            : 'transparent'
                        }}
                      >
                        <span className="text-gray-900 dark:text-white">
                          {cell >= 0 ? multiplicationTable.labels[cell] : '—'}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Why it matters */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-gray-800 dark:to-gray-900 rounded-lg p-6 border-2 border-indigo-200 dark:border-indigo-800">
        <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
          Why Quotient Groups Matter
        </h3>
        <div className="space-y-2 text-gray-700 dark:text-gray-300">
          <p>
            <strong>Simplification:</strong> Quotient groups let us ignore certain details and focus on
            the big picture. Instead of tracking all 43 quintillion cube states, we can work with just
            a few cosets!
          </p>
          <p>
            <strong>Layer-by-Layer Solving:</strong> The beginner&apos;s method uses quotient groups implicitly.
            When you solve the white cross, you&apos;re working in a quotient where &quot;anything below the white
            layer doesn&apos;t matter yet.&quot;
          </p>
          <p>
            <strong>Advanced Algorithms:</strong> Fewest moves solving and optimal algorithms heavily use
            coset representations to prune the search space.
          </p>
          <p>
            <strong>Group Theory:</strong> Quotient groups are fundamental to understanding group structure.
            They&apos;re how we build new groups from old ones!
          </p>
        </div>
      </div>
    </div>
  );
}
