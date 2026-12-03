'use client';

import React, { useState } from 'react';
import { MathText } from '@/components/shared/MathText';

interface StatMechModelData {
  id: string;
  modelName: string;
  description: string;
  knotInvariant: string;
  connection: string;
  partitionFunction: string;
  physicalSystem: string;
  example: string;
}

const STAT_MECH_MODELS: StatMechModelData[] = [
  {
    id: 'potts',
    modelName: 'Potts Model',
    description: 'Generalization of Ising model with q states per site on a lattice',
    knotInvariant: 'Jones polynomial (q-state Potts model)',
    connection:
      'Partition function of Potts model on planar graph = Jones polynomial evaluation',
    partitionFunction: 'Z = Σ exp(−β Σ δ(σ_i, σ_j))',
    physicalSystem: 'Magnetic materials, cellular Potts model in biology',
    example:
      'Jones polynomial V(t) at t=exp(2*pi*i/q) equals Potts model partition function!',
  },
  {
    id: 'ising',
    modelName: 'Ising Model',
    description: 'Simplest model of ferromagnetism - spins up/down on lattice',
    knotInvariant: 'Kauffman bracket (special case)',
    connection:
      '2-state Potts model, partition function related to knot diagrams via transfer matrices',
    partitionFunction: 'Z = Σ exp(β Σ σ_i · σ_j)',
    physicalSystem: 'Ferromagnets, phase transitions, critical phenomena',
    example:
      'Ising model on strip with periodic boundaries gives knot polynomial contributions',
  },
  {
    id: 'vertex',
    modelName: 'Vertex Models',
    description: 'Statistical model where states live on edges, weights on vertices',
    knotInvariant: 'Jones polynomial and HOMFLY polynomial',
    connection:
      'R-matrix from Yang-Baxter equation gives both vertex model solutions and knot polynomials',
    partitionFunction: 'Z = sum product(vertices) w(local configuration)',
    physicalSystem: 'Ice-type models, integrable systems',
    example:
      'Six-vertex model with R-matrix satisfying YBE produces Jones polynomial',
  },
  {
    id: 'loop',
    modelName: 'Loop Models',
    description: 'Configurations are collections of non-intersecting loops on lattice',
    knotInvariant: 'Kauffman bracket, Jones polynomial',
    connection:
      'Kauffman bracket is directly a loop model partition function with loop fugacity',
    partitionFunction: 'Z = sum(loop configurations) d^(# of loops)',
    physicalSystem: 'Polymers, percolation, dense loop models',
    example:
      'Kauffman bracket <K> = partition function of loop model where d = -A^2 - A^(-2)',
  },
  {
    id: 'yang-baxter',
    modelName: 'Yang-Baxter Models',
    description:
      'Integrable stat mech models with R-matrix satisfying Yang-Baxter equation',
    knotInvariant: 'All polynomial invariants (Jones, HOMFLY, Kauffman)',
    connection:
      'YBE ensures integrability of stat mech model AND consistency of knot polynomial',
    partitionFunction: 'Z computed via transfer matrix T = Tr(R1 R2 ... Rn)',
    physicalSystem:
      'Exactly solvable models, Bethe ansatz, quantum integrable systems',
    example:
      'Jones discovered his polynomial by finding quantum group representations solving YBE!',
  },
  {
    id: 'partition',
    modelName: 'Partition Function / Polynomial',
    description: 'Direct correspondence between stat mech and knot theory',
    knotInvariant: 'Jones, HOMFLY, Kauffman polynomials',
    connection:
      'Knot polynomial = partition function of associated stat mech model on knot diagram',
    partitionFunction: 'V(K) = Z(stat mech model on planar graph from K)',
    physicalSystem: 'General framework connecting physics and topology',
    example:
      'Planarizing knot diagram gives lattice; stat mech on lattice gives polynomial!',
  },
];

export function StatisticalMechanicsModels() {
  const [selectedModel, setSelectedModel] = useState<StatMechModelData>(STAT_MECH_MODELS[0]);

  return (
    <>
      {/* Model Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Statistical Model
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {STAT_MECH_MODELS.map((model) => (
            <button
              key={model.id}
              onClick={() => setSelectedModel(model)}
              className={`p-3 rounded-lg border-2 transition-all text-left ${
                selectedModel.id === model.id
                  ? 'border-purple-500 bg-primary/10'
                  : 'border-border hover:border-purple-300'
              }`}
            >
              <div className="text-xs font-semibold text-foreground line-clamp-2">
                <MathText>{model.modelName}</MathText>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Model Display */}
      <div className="mb-6 p-6 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
        <div className="text-center mb-4">
          <div className="text-sm font-medium text-orange-700 dark:text-orange-300 mb-2">
            Statistical Mechanics Model
          </div>
          <div className="text-3xl font-bold text-orange-900 dark:text-orange-100 mb-2">
            <MathText>{selectedModel.modelName}</MathText>
          </div>
          <div className="text-sm text-orange-800 dark:text-orange-300">
            <MathText>{selectedModel.description}</MathText>
          </div>
        </div>
      </div>

      {/* Connection Details */}
      <div className="mb-6 grid md:grid-cols-2 gap-4">
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">
            Knot Invariant
          </h4>
          <p className="text-sm text-blue-800 dark:text-blue-300">
            <MathText>{selectedModel.knotInvariant}</MathText>
          </p>
        </div>

        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <h4 className="font-semibold text-green-900 dark:text-green-200 mb-2">
            Physical System
          </h4>
          <p className="text-sm text-green-800 dark:text-green-300">
            <MathText>{selectedModel.physicalSystem}</MathText>
          </p>
        </div>
      </div>

      {/* Partition Function */}
      <div className="mb-6 p-4 bg-primary/10 rounded-lg border border-primary/30">
        <h4 className="font-semibold text-purple-900 dark:text-purple-200 mb-3">
          Partition Function
        </h4>
        <div className="p-3 bg-card rounded-lg font-mono text-sm text-foreground overflow-x-auto">
          <MathText>{selectedModel.partitionFunction}</MathText>
        </div>
        <p className="text-sm text-purple-800 dark:text-purple-300 mt-3">
          The partition function Z encodes all thermodynamic properties of the system. For knot
          diagrams as lattices, Z gives knot polynomials.
        </p>
      </div>

      {/* Connection Explanation */}
      <div className="mb-6 p-4 bg-cyan-50 dark:bg-cyan-900/20 rounded-lg border border-cyan-200 dark:border-cyan-800">
        <h4 className="font-semibold text-cyan-900 dark:text-cyan-200 mb-2">
          The Connection
        </h4>
        <p className="text-sm text-cyan-800 dark:text-cyan-300"><MathText>{selectedModel.connection}</MathText></p>
      </div>

      {/* Comparison Table */}
      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full">
          <thead className="bg-orange-100 dark:bg-orange-900/30">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-orange-900 dark:text-orange-200">
                Model
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-orange-900 dark:text-orange-200">
                Knot Polynomial
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-orange-900 dark:text-orange-200">
                Physical System
              </th>
            </tr>
          </thead>
          <tbody>
            {STAT_MECH_MODELS.slice(0, 5).map((model, index) => (
              <tr
                key={model.id}
                className={`border-t border-border ${
                  index % 2 === 0 ? 'bg-card' : 'bg-muted'
                }`}
              >
                <td className="px-4 py-3 font-medium text-foreground">
                  <MathText>{model.modelName}</MathText>
                </td>
                <td className="px-4 py-3 text-sm text-foreground/80">
                  <MathText>{model.knotInvariant}</MathText>
                </td>
                <td className="px-4 py-3 text-sm text-foreground/80">
                  <MathText>{model.physicalSystem.split(',')[0]}</MathText>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
