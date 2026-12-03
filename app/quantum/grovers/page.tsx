'use client';

import { QuantumPageLayout } from '@/components/Quantum/QuantumPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { OracleVisualizer } from '@/components/Quantum/Grovers/OracleVisualizer';
import { AmplitudeAmplification } from '@/components/Quantum/Grovers/AmplitudeAmplification';
import { GroverCircuit } from '@/components/Quantum/Grovers/GroverCircuit';
import { SpeedupComparison } from '@/components/Quantum/Grovers/SpeedupComparison';

export default function GroversPage() {
  return (
    <QuantumPageLayout slug="grovers">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Finding Needles in Quantum Haystacks
        </h2>
        <p className="text-foreground/80">
          Searching N unsorted items one by one takes about N/2 checks.
          <strong> Grover&apos;s algorithm</strong> finds the target in about √N.
        </p>
      </section>

      {/* Demo 1: Oracle Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Oracle: Marking the Target
        </h2>
        <p className="text-foreground/80 mb-4">
          Click &quot;Apply Oracle&quot; and watch the target&apos;s amplitude flip below zero. Notice that
          every probability stays exactly the same.
        </p>
        <OracleVisualizer />
        <DeepDive title="The Oracle: Marking the Target" accentColor="cyan">
          <p>
            Imagine searching an unsorted database of N items for one specific entry.
            Classically, you must check items one by one — on average N/2 checks.
            <strong> Grover&apos;s algorithm</strong> finds it in just ~√N steps, a
            <strong> quadratic speedup</strong> that applies to any search problem.
          </p>
          <p>
            The magic is <strong>amplitude amplification</strong>: start in uniform
            superposition, then repeatedly apply an oracle (which marks the target)
            followed by a diffusion operator (which amplifies marked amplitudes). After
            ~π/4·√N iterations, measuring gives the target with near certainty.
          </p>
          <p>
            The oracle is a black box that recognizes the target: it flips the amplitude
            of |target⟩ from positive to negative while leaving all other states unchanged.
            Crucially, this doesn&apos;t change any <em>probabilities</em> — every state still has
            probability 1/N. The sign flip is invisible to measurement but creates a phase
            difference that enables constructive interference.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Amplitude Amplification */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Amplitude Amplification
        </h2>
        <p className="text-foreground/80 mb-4">
          Click &quot;Iterate →&quot; to rotate the state toward the target, or &quot;Jump to Optimal&quot;.
          Keep iterating past the peak and you <em>overshoot</em>.
        </p>
        <AmplitudeAmplification />
        <DeepDive title="Amplitude Amplification" accentColor="cyan">
          <p>
            Each Grover iteration consists of: (1) oracle marks the target, then (2) the
            diffusion operator &quot;reflects about the mean&quot;. Geometrically, this is a
            rotation by angle θ = 2·arcsin(1/√N) toward the target state |w⟩. After ~π/4·√N
            rotations, the state vector points almost directly at |w⟩, giving near-100%
            probability of measuring the target. Go past the optimal point and you <em>overshoot</em>!
          </p>
          <p>
            <strong>Why √N?</strong> Each iteration rotates by θ ≈ 2/√N radians. To reach π/2 (100%
            probability), you need π/(2θ) ≈ π√N/4 ≈ O(√N) iterations.
          </p>
          <p>
            <strong>Overshooting:</strong> Too many iterations rotate <em>past</em> the target. The
            probability oscillates! You must know approximately when to stop (or use fixed-point
            variants).
          </p>
          <p>
            <strong>Geometric picture</strong> — The algorithm is a rotation in 2D: the
            |target⟩ and |non-target⟩ plane. Each iteration rotates by 2·arcsin(1/√N).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Full Circuit */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Full Grover Circuit
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the circuit: Hadamards, then oracle and diffusion in turn. Watch the
          target bar grow while the others shrink.
        </p>
        <GroverCircuit />
        <DeepDive title="The Full Grover Circuit" accentColor="cyan">
          <p>
            Step through the complete algorithm: (1) initialize with Hadamards to create
            uniform superposition, then repeat: (2) apply the oracle U<sub>f</sub> to flip
            the target, (3) apply the diffusion operator D = 2|s⟩⟨s| − I to amplify. After
            the optimal number of iterations, measure. Watch the target amplitude grow while
            non-target amplitudes shrink — constructive vs destructive interference in action.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Speedup Comparison */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Classical vs Quantum: The Race
        </h2>
        <p className="text-foreground/80 mb-4">
          Click &quot;Start Race!&quot; to pit a one-by-one classical search against Grover. For 256
          items it is about 128 steps against about 12.
        </p>
        <SpeedupComparison />
        <DeepDive title="Classical vs Quantum: The Race" accentColor="cyan">
          <p>
            Watch a classical and quantum search race head-to-head. The classical algorithm
            checks items one by one (O(N) steps). Grover&apos;s algorithm uses O(√N) quantum
            iterations. For N = 256 items, classical needs ~128 steps but quantum needs only
            ~12. For a million items: ~500,000 vs ~785. The advantage grows with the
            database size.
          </p>
          <p>
            <strong>Universal applicability</strong> — Any problem reducible to
            &quot;search&quot; benefits: optimization, SAT solving, cryptographic attacks
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-cyan-50 to-amber-50 dark:from-cyan-900/20 dark:to-amber-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Grover finds a marked item in O(√N) steps instead of O(N), and no quantum search does better.</li>
          <li>The oracle flips the target&apos;s sign; the diffusion step reflects about the mean.</li>
          <li>Together they rotate the state toward the answer, a little each iteration.</li>
          <li>Too many iterations overshoot the target, so timing matters.</li>
        </ul>
      </section>
    </QuantumPageLayout>
  );
}
