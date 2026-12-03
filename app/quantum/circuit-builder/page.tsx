'use client';

import { QuantumPageLayout } from '@/components/Quantum/QuantumPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DragDropCircuit } from '@/components/Quantum/Circuits/DragDropCircuit';
import { CircuitSimulator } from '@/components/Quantum/Circuits/CircuitSimulator';
import { CommonCircuits } from '@/components/Quantum/Circuits/CommonCircuits';

export default function CircuitBuilderPage() {
  return (
    <QuantumPageLayout slug="circuit-builder">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Build Your Own Quantum Circuits
        </h2>
        <p className="text-foreground/80">
          A quantum circuit is the program of a quantum computer: gates placed on qubit
          wires, read left to right. Build one and run it.
        </p>
      </section>

      {/* Demo 1: Drag-Drop Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Interactive Circuit Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a gate from the palette and click the grid to place it; click a placed gate to
          remove it. Put H on q₀, then a CNOT, and watch the entanglement indicator light up.
        </p>
        <DragDropCircuit />
        <DeepDive title="Interactive Circuit Builder" accentColor="cyan">
          <p>
            A quantum circuit is a sequence of gates applied to qubits — it&apos;s the
            &quot;program&quot; of a quantum computer. Unlike classical circuits that carry
            electrical signals, quantum circuits manipulate <strong>probability amplitudes</strong>.
            Every quantum algorithm — from Grover&apos;s search to Shor&apos;s factoring — is
            expressed as a circuit.
          </p>
          <p>
            Build circuits by placing gates on qubit wires, step through execution to see the
            state evolve, and explore famous circuits that demonstrate the power of quantum
            computation.
          </p>
          <p>
            Select a gate from the palette and click on the circuit grid to place it. The
            state vector updates in real-time as you build. Try placing H on q₀ then CNOT
            to create a Bell state — watch the entanglement indicator light up! Click any
            placed gate to remove it.
          </p>
          <p>
            <strong>Building Intuition:</strong> Start with H to create superposition, then use CNOT
            to entangle. Notice how single-qubit gates never create entanglement — you need
            two-qubit gates.
          </p>
          <p>
            <strong>Circuit Order:</strong> Gates execute left-to-right (t0, t1, t2...). Each column
            is one time step. The output state depends on the order of gates — quantum operations
            don&apos;t commute!
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Step-Through Simulator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Step-Through Simulator
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a pre-built circuit and step forward one gate at a time. Watch the amplitudes
          shift and interfere at each step.
        </p>
        <CircuitSimulator />
        <DeepDive title="Step-Through Simulator" accentColor="cyan">
          <p>
            Watch the quantum state evolve <strong>one gate at a time</strong>. Select a
            pre-built circuit and step forward to see exactly how each gate transforms the
            state vector. This is how quantum computation actually works — amplitudes flow
            and interfere at each step.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Famous Circuits */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Famous Quantum Circuits
        </h2>
        <p className="text-foreground/80 mb-4">
          Click through the Bell state, GHZ, superdense coding, teleportation and phase
          kickback circuits, and compare the states each one produces.
        </p>
        <CommonCircuits />
        <DeepDive title="Famous Quantum Circuits" accentColor="cyan">
          <p>
            These circuits are the building blocks of quantum information science. The
            Bell state circuit creates entanglement. The GHZ circuit entangles three qubits.
            Superdense coding sends two classical bits using one qubit. Quantum teleportation
            transfers a state without moving a qubit. Phase kickback is the engine behind
            every quantum algorithm.
          </p>
          <p>
            <strong>Phase kickback</strong> — The mechanism behind quantum speedups:
            eigenvalues of unitaries kick back as phases on control qubits
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-cyan-50 to-indigo-50 dark:from-cyan-900/20 dark:to-indigo-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A quantum algorithm is a circuit: gates on qubit wires, read left to right.</li>
          <li>Each gate transforms the whole state vector, so order matters.</li>
          <li>Single-qubit gates alone never create entanglement; you need gates like CNOT.</li>
          <li>Bell pairs, GHZ states, teleportation and phase kickback are the standard building blocks.</li>
        </ul>
      </section>
    </QuantumPageLayout>
  );
}
