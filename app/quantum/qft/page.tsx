'use client';

import { QuantumPageLayout } from '@/components/Quantum/QuantumPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FourierBasisStates } from '@/components/Quantum/QFT/FourierBasisStates';
import { QFTCircuit } from '@/components/Quantum/QFT/QFTCircuit';
import { ClassicalVsQuantumFFT } from '@/components/Quantum/QFT/ClassicalVsQuantumFFT';
import { PhaseEstimation } from '@/components/Quantum/QFT/PhaseEstimation';

export default function QFTPage() {
  return (
    <QuantumPageLayout slug="qft">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Quantum Fourier Transform
        </h2>
        <p className="text-foreground/80">
          The <strong>Quantum Fourier Transform</strong> turns a state into its frequencies,
          stored as phases. It is the engine inside Shor&apos;s algorithm.
        </p>
      </section>

      {/* Demo 1: Fourier Basis States */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Fourier Basis States
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a number of qubits and an input k. Each clock shows one amplitude&apos;s phase:
          the sizes all match, and the phases turn faster as k grows.
        </p>
        <FourierBasisStates />
        <DeepDive title="Fourier Basis States" accentColor="cyan">
          <p>
            The <strong>Quantum Fourier Transform</strong> is the quantum version of the
            discrete Fourier transform. While the classical FFT takes O(N log N) operations,
            the QFT achieves O(log² N) — an <strong>exponential speedup</strong>. It
            transforms the computational basis into a &quot;frequency&quot; basis where phases
            encode information.
          </p>
          <p>
            The QFT is the engine behind some of the most important quantum algorithms:
            Shor&apos;s factoring algorithm, quantum phase estimation, and the hidden subgroup
            problem. Understanding QFT is key to understanding quantum computational advantage.
          </p>
          <p>
            The QFT maps each computational basis state |k⟩ to a uniform superposition
            where every amplitude has the same magnitude 1/√N but different <strong>phases</strong>.
            The phases rotate faster for larger k — just like higher frequency modes in
            classical Fourier analysis. Each clock shows the phase of one amplitude component.
          </p>
          <p>
            <strong>Key insight:</strong> In the Fourier basis, all probabilities are equal
            (1/N each). The information is encoded entirely in the <em>phases</em> between
            amplitudes. This is fundamentally different from the computational basis where
            information is in the probabilities.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: QFT Circuit */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          QFT Circuit Structure
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose the number of qubits and an input state, then step through the circuit: a
          Hadamard and controlled phase rotations on each qubit, then SWAPs to finish.
        </p>
        <QFTCircuit />
        <DeepDive title="QFT Circuit Structure" accentColor="cyan">
          <p>
            The QFT circuit has an elegant recursive structure: for each qubit, apply a
            Hadamard gate followed by controlled phase rotations from all lower qubits.
            The controlled-R<sub>k</sub> gate applies a phase of e<sup>2πi/2<sup>k</sup></sup>.
            After all qubits are processed, reverse the qubit order with SWAPs. The total
            gate count is O(n²) where n = log₂N — exponentially better than classical.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Classical vs Quantum */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          DFT vs FFT vs QFT Scaling
        </h2>
        <p className="text-foreground/80 mb-4">
          Hover over the chart to compare operation counts at any size N. At about a million
          points the DFT needs ~10¹², the FFT ~20 million, the QFT ~400.
        </p>
        <ClassicalVsQuantumFFT />
        <DeepDive title="DFT vs FFT vs QFT Scaling" accentColor="cyan">
          <p>
            The naive Discrete Fourier Transform takes O(N²) operations. The Fast Fourier
            Transform (Cooley-Tukey, 1965) brought this down to O(N log N) — one of the most
            important algorithms of the 20th century. The QFT goes further to O(log² N).
            For N = 1,048,576 points: DFT needs ~10¹² operations, FFT needs ~20 million,
            QFT needs just ~400.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Phase Estimation */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Quantum Phase Estimation
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the number of counting bits and a true phase φ. Try φ = 0.25 or 0.375 with 3
          bits for a single sharp peak, then an in-between φ and add bits to tighten the peak.
        </p>
        <PhaseEstimation />
        <DeepDive title="Quantum Phase Estimation" accentColor="cyan">
          <p>
            Phase estimation is <em>the</em> killer application of QFT. Given a unitary U
            and its eigenstate |u⟩ with U|u⟩ = e<sup>2πiφ</sup>|u⟩, QPE finds φ to n bits
            of precision using n counting qubits. It works by: (1) creating superposition on
            counting qubits, (2) applying controlled-U<sup>2<sup>k</sup></sup> gates, (3) inverse QFT.
            The measurement distribution peaks sharply at the integer closest to φ·2<sup>n</sup>.
          </p>
          <p>
            <strong>Exact phases:</strong> When φ = k/2<sup>n</sup> exactly, QPE gives the correct
            answer with 100% probability. Try φ = 0.25 or 0.375 with 3 bits.
          </p>
          <p>
            <strong>Approximate phases:</strong> When φ doesn&apos;t align with the grid, you get a
            distribution peaked near the true phase. More bits → tighter peak → better estimate.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-cyan-50 to-purple-50 dark:from-cyan-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The QFT is a quantum Fourier transform using O(log² N) gates, versus O(N log N) for the FFT.</li>
          <li>Its output has equal probabilities; the information lives in the phases.</li>
          <li>You cannot read out all N Fourier coefficients; the QFT is used as a subroutine.</li>
          <li>Phase estimation, its key application, powers Shor&apos;s algorithm and quantum simulation.</li>
        </ul>
      </section>
    </QuantumPageLayout>
  );
}
