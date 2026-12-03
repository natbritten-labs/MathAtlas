'use client';

import { QuantumPageLayout } from '@/components/Quantum/QuantumPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { GateCatalog } from '@/components/Quantum/Gates/GateCatalog';
import { SingleQubitExplorer } from '@/components/Quantum/Gates/SingleQubitExplorer';
import { TwoQubitGates } from '@/components/Quantum/Gates/TwoQubitGates';
import { GateDecomposition } from '@/components/Quantum/Gates/GateDecomposition';
import { GateAlgebra } from '@/components/Quantum/Gates/GateAlgebra';

export default function GatesPage() {
  return (
    <QuantumPageLayout slug="gates">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Building Blocks of Quantum Computation
        </h2>
        <p className="text-foreground/80">
          Quantum gates are the moves of a quantum computer. Click through them, chain them
          together, and see what each one does to a qubit.
        </p>
      </section>

      {/* Demo 1: Gate Catalog */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Gate Catalog
        </h2>
        <p className="text-foreground/80 mb-4">
          Click any gate to see its circuit symbol, its matrix and what it does to a qubit.
          Compare the 2×2 single-qubit gates with the larger two-qubit ones.
        </p>
        <GateCatalog />
        <DeepDive title="Gate Catalog" accentColor="cyan">
          <p>
            Quantum gates are reversible operations on qubits — the quantum analogs of
            classical logic gates (AND, OR, NOT). Every quantum computation is a sequence
            of gates applied to qubits. Unlike classical gates, quantum gates are
            represented by <strong>unitary matrices</strong>, which preserve the total
            probability of quantum states.
          </p>
          <p>
            A small set of gates (like H, T, and CNOT) is <strong>universal</strong> —
            any quantum algorithm can be decomposed into these primitive operations.
            This is the quantum analog of how NAND gates can build any classical circuit.
          </p>
          <p>
            Browse the essential quantum gates. Each gate has a circuit symbol, a unitary
            matrix, and a description of what it does to qubit states. Single-qubit gates
            are 2×2 matrices; multi-qubit gates operate on larger state spaces.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Single-Qubit Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Single-Qubit Gate Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Apply gates one at a time and watch the probability bars and phase circles. Try H,
          then Z, then H again &mdash; you end up exactly where X would put you.
        </p>
        <SingleQubitExplorer />
        <DeepDive title="Single-Qubit Gate Explorer" accentColor="cyan">
          <p>
            Apply gates one at a time and watch the qubit state evolve. The probability
            bars show how likely each measurement outcome is, and the complex amplitude
            circles show the full quantum state including phase. Try applying H to create
            superposition, then Z to flip the phase, then H again — you get X!
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Two-Qubit Gates */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Two-Qubit Gates
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose CNOT, CZ or SWAP, then pick an input state. Watch which inputs each gate
          changes and which it leaves alone.
        </p>
        <TwoQubitGates />
        <DeepDive title="Two-Qubit Gates" accentColor="cyan">
          <p>
            Two-qubit gates create correlations between qubits. <strong>CNOT</strong> flips
            the target if the control is |1⟩ — it&apos;s the workhorse of quantum computing.
            <strong> CZ</strong> applies a phase when both qubits are |1⟩.
            <strong> SWAP</strong> exchanges two qubits. Select different input states to see
            how each gate transforms the two-qubit system.
          </p>
          <p>
            <strong>Entangling gates</strong> — Two-qubit gates like CNOT can create
            entanglement, which is essential for quantum advantage
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Gate Decomposition */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Gate Decomposition
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a decomposition, such as SWAP from 3 CNOTs, and step through it. The simple
          gates add up to the same effect as the complex one.
        </p>
        <GateDecomposition />
        <DeepDive title="Gate Decomposition" accentColor="cyan">
          <p>
            Complex gates can be broken down into simpler primitives. SWAP decomposes into
            three CNOTs. CNOT can be built from CZ and Hadamards. Even the 3-qubit Toffoli
            gate has a decomposition into single-qubit and two-qubit gates. This is how
            quantum compilers translate high-level operations into hardware-native gate sets.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Gate Algebra */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Gate Algebra
        </h2>
        <p className="text-foreground/80 mb-4">
          Add gates to build a sequence and read off the resulting matrix, or try a preset like
          HZH = X. Then compare XZ with ZX: <strong>order matters</strong>.
        </p>
        <GateAlgebra />
        <DeepDive title="Gate Algebra" accentColor="cyan">
          <p>
            Quantum gates follow algebraic rules — but <strong>order matters</strong>!
            Gate multiplication is <em>non-commutative</em>: XZ ≠ ZX. Build gate sequences
            and see the resulting matrix. Discover identities like HZH = X, SS = Z, and
            XX = I. The matrix view shows exactly how the arithmetic works.
          </p>
          <p>
            <strong>Involutions:</strong> X, Y, Z, and H are all their own inverses: applying them
            twice gives the identity. This makes them easy to undo.
          </p>
          <p>
            <strong>Non-commutativity:</strong> XZ = −iY but ZX = iY. The sign difference matters!
            This is fundamentally different from classical gates where AND(a,b) = AND(b,a).
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-cyan-50 to-blue-50 dark:from-cyan-900/20 dark:to-blue-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Gates are unitary matrices: they preserve probability and can always be undone.</li>
          <li>{'{'}H, T, CNOT{'}'} can approximate any gate to any precision (Solovay-Kitaev theorem).</li>
          <li>Complex gates break down into sequences of simple ones.</li>
          <li>Gate order matters: in general AB ≠ BA.</li>
        </ul>
      </section>
    </QuantumPageLayout>
  );
}
