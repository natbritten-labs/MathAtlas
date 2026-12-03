'use client';

import React, { useState } from 'react';
import { MathText } from '@/components/shared/MathText';

interface QuantumTopologyData {
  id: string;
  concept: string;
  knotTheoryConnection: string;
  quantumConnection: string;
  application: string;
  mathematicalDetail: string;
  example: string;
}

const QUANTUM_TOPOLOGY_DATA: QuantumTopologyData[] = [
  {
    id: 'jones',
    concept: 'Jones Polynomial',
    knotTheoryConnection: 'Knot invariant V(t) discovered by Vaughan Jones in 1984',
    quantumConnection:
      'Emerges from representation theory of quantum groups and Yang-Baxter equation',
    application: 'Computing Jones polynomial is BQP-complete - defines quantum advantage!',
    mathematicalDetail:
      'V(K) = tr(rho(braid)) where rho is a representation of the braid group into quantum operators',
    example:
      'A quantum computer can efficiently approximate Jones polynomial, classical computer cannot (unless P=BQP)',
  },
  {
    id: 'anyons',
    concept: 'Anyons & Braiding',
    knotTheoryConnection: 'Braid group describes how particles wind around each other',
    quantumConnection:
      '2D quasiparticles with non-abelian statistics - braiding implements quantum gates',
    application: 'Topological quantum gates are fault-tolerant - protected by topology!',
    mathematicalDetail:
      'Exchanging anyons corresponds to braid generators; quantum state transforms via unitary matrices',
    example:
      'Fibonacci anyons: braiding implements universal quantum computation (Freedman, Kitaev, Wang)',
  },
  {
    id: 'chern-simons',
    concept: 'Chern-Simons Theory',
    knotTheoryConnection:
      'Topological quantum field theory (TQFT) - Wilson loops compute Jones polynomial',
    quantumConnection: '3D quantum field theory with no local degrees of freedom',
    application:
      'Provides geometric interpretation of knot invariants via path integrals',
    mathematicalDetail:
      'Jones polynomial = expectation of Wilson loop = path integral over Chern-Simons action',
    example:
      "Witten's 1988 paper showed Jones polynomial comes from Chern-Simons theory (Fields Medal!)",
  },
  {
    id: 'tqc',
    concept: 'Topological Quantum Computation',
    knotTheoryConnection: 'Quantum circuits correspond to braids; measurements to closure',
    quantumConnection:
      'Quantum information encoded in topological properties of anyonic systems',
    application:
      'Fault-tolerant quantum computing - errors cannot occur locally!',
    mathematicalDetail:
      'Computational basis = different fusion outcomes; gates = braid operators',
    example:
      'Microsoft Station Q researches topological qubits using Majorana zero modes',
  },
  {
    id: 'yang-baxter',
    concept: 'Yang-Baxter Equation',
    knotTheoryConnection:
      'R-matrix satisfying YBE gives braid group representations and knot invariants',
    quantumConnection:
      'Quantum R-matrix encodes how particles scatter and maintains integrability',
    application: 'Unifies statistical mechanics, quantum groups, and knot theory',
    mathematicalDetail: 'R12 R13 R23 = R23 R13 R12 (integrability condition)',
    example:
      'Jones discovered his polynomial by finding quantum group representations solving YBE',
  },
  {
    id: 'modular',
    concept: 'Modular Tensor Categories',
    knotTheoryConnection:
      'Algebraic framework for TQFT - assigns vector spaces to surfaces',
    quantumConnection:
      'Describes possible anyon types and their fusion/braiding rules',
    application:
      'Classification of topological phases of matter and quantum computation models',
    mathematicalDetail:
      'Fusion rules and braiding matrices satisfy consistency conditions',
    example:
      'SU(2)_k modular tensor categories give universal TQC for k ≥ 3 (Freedman, Larsen, Wang)',
  },
];

export function QuantumComputingConnection() {
  const [selectedConcept, setSelectedConcept] = useState<QuantumTopologyData>(
    QUANTUM_TOPOLOGY_DATA[0]
  );

  return (
    <>
      {/* Concept Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Concept
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {QUANTUM_TOPOLOGY_DATA.map((concept) => (
            <button
              key={concept.id}
              onClick={() => setSelectedConcept(concept)}
              className={`p-3 rounded-lg border-2 transition-all text-left ${
                selectedConcept.id === concept.id
                  ? 'border-purple-500 bg-primary/10'
                  : 'border-border hover:border-purple-300'
              }`}
            >
              <div className="text-xs font-semibold text-foreground line-clamp-2">
                <MathText>{concept.concept}</MathText>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Concept Display */}
      <div className="mb-6 p-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
        <div className="text-center mb-4">
          <div className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-2">
            Quantum Topology Concept
          </div>
          <div className="text-3xl font-bold text-blue-900 dark:text-blue-100 mb-4">
            <MathText>{selectedConcept.concept}</MathText>
          </div>
        </div>
      </div>

      {/* Connection Details */}
      <div className="mb-6 grid md:grid-cols-2 gap-4">
        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <h4 className="font-semibold text-green-900 dark:text-green-200 mb-2">
            Knot Theory Connection
          </h4>
          <p className="text-sm text-green-800 dark:text-green-300">
            <MathText>{selectedConcept.knotTheoryConnection}</MathText>
          </p>
        </div>

        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">
            Quantum Connection
          </h4>
          <p className="text-sm text-blue-800 dark:text-blue-300">
            <MathText>{selectedConcept.quantumConnection}</MathText>
          </p>
        </div>
      </div>

      {/* Application */}
      <div className="mb-6 p-4 bg-primary/10 rounded-lg border border-primary/30">
        <h4 className="font-semibold text-purple-900 dark:text-purple-200 mb-2">
          Application
        </h4>
        <p className="text-sm text-purple-800 dark:text-purple-300">
          <MathText>{selectedConcept.application}</MathText>
        </p>
      </div>

      {/* Mathematical Detail */}
      <div className="mb-6 p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
        <h4 className="font-semibold text-orange-900 dark:text-orange-200 mb-3">
          Mathematical Detail
        </h4>
        <div className="p-3 bg-card rounded-lg font-mono text-xs text-foreground overflow-x-auto">
          <MathText>{selectedConcept.mathematicalDetail}</MathText>
        </div>
      </div>

      {/* Example */}
      <div className="p-4 bg-cyan-50 dark:bg-cyan-900/20 rounded-lg border border-cyan-200 dark:border-cyan-800">
        <h4 className="font-semibold text-cyan-900 dark:text-cyan-200 mb-2">
          Example
        </h4>
        <p className="text-sm text-cyan-800 dark:text-cyan-300"><MathText>{selectedConcept.example}</MathText></p>
      </div>
    </>
  );
}
