'use client';

import { QuantumPageLayout } from '@/components/Quantum/QuantumPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SuperpositionBuilder } from '@/components/Quantum/Superposition/SuperpositionBuilder';
import { MeasurementCollapse } from '@/components/Quantum/Superposition/MeasurementCollapse';
import { QuantumVsClassical } from '@/components/Quantum/Superposition/QuantumVsClassical';
import { RepeatedMeasurement } from '@/components/Quantum/Superposition/RepeatedMeasurement';
import { ProbabilityAmplitudes } from '@/components/Quantum/Superposition/ProbabilityAmplitudes';

export default function SuperpositionPage() {
  return (
    <QuantumPageLayout slug="superposition">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Two States at Once
        </h2>
        <p className="text-foreground/80">
          A classical bit is either 0 or 1. A <strong>qubit</strong> can hold a blend of
          both at once &mdash; until you measure it.
        </p>
      </section>

      {/* Demo 1: Superposition Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Building a Qubit State
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the θ and φ sliders, or tap a preset such as |+⟩ or |−⟩. Notice that
          changing φ never changes the 0/1 probabilities.
        </p>
        <SuperpositionBuilder />
        <DeepDive title="Building a Qubit State" accentColor="cyan">
          <p>
            A classical bit is either 0 or 1. A <strong>qubit</strong> can be in a
            superposition of both — written |ψ⟩ = α|0⟩ + β|1⟩, where α and β are
            complex numbers called <strong>probability amplitudes</strong>. The probability
            of measuring |0⟩ is |α|², and |1⟩ is |β|², with |α|² + |β|² = 1.
          </p>
          <p>
            This isn&apos;t about not knowing the state — the qubit genuinely exists in
            both states simultaneously. Until you measure it.
          </p>
          <p>
            Every single-qubit state can be parameterized by two angles: θ (how much |0⟩
            vs |1⟩) and φ (the relative phase between them). Drag the sliders to explore
            the full space of qubit states. Try the preset buttons for the six cardinal
            states of the Bloch sphere.
          </p>
          <p>
            <strong>Notice:</strong> Changing φ doesn&apos;t affect the measurement
            probabilities — both |+⟩ and |−⟩ give 50/50 outcomes when measured in
            the {'{'}|0⟩, |1⟩{'}'} basis. The phase only matters when you change your
            measurement basis, or when amplitudes interfere.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Measurement Collapse */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Measurement &amp; Collapse
        </h2>
        <p className="text-foreground/80 mb-4">
          Click &quot;Measure!&quot; to collapse the state, then &quot;Prepare New State&quot; and
          try again. Each single result is random; use &quot;Rapid Fire ×20&quot; to see the pattern.
        </p>
        <MeasurementCollapse />
        <DeepDive title="Measurement & Collapse" accentColor="cyan">
          <p>
            When you measure a qubit, the superposition <strong>collapses</strong> to
            a definite state. A state with 70% |0⟩ probability will sometimes give |0⟩
            and sometimes |1⟩ — but each individual measurement is completely random.
            Click &quot;Measure&quot; to collapse the state, then prepare a new one to try again.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Quantum vs Classical */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Quantum vs. Classical Randomness
        </h2>
        <p className="text-foreground/80 mb-4">
          Click &quot;Flip Both Coins&quot; or &quot;Rapid ×50&quot; to toss a coin under a cup and a
          quantum coin side by side. Both land 50/50 &mdash; the difference is in what they are
          before you look.
        </p>
        <QuantumVsClassical />
        <DeepDive title="Quantum vs. Classical Randomness" accentColor="cyan">
          <p>
            A coin under a cup is either heads or tails — we just don&apos;t know which.
            A quantum &quot;coin&quot; is genuinely in both states at once. The statistics
            look the same (both give 50/50), but the underlying reality is profoundly
            different. This distinction has real consequences for interference and entanglement.
          </p>
          <p>
            <strong>Classical: Ignorance:</strong> The coin has a definite state; our uncertainty
            reflects lack of knowledge. No interference is possible.
          </p>
          <p>
            <strong>Quantum: Superposition:</strong> The qubit genuinely has no definite value.
            This enables interference effects that classical randomness cannot produce.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Repeated Measurement */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Born Rule in Action
        </h2>
        <p className="text-foreground/80 mb-4">
          Click &quot;Start Measuring&quot; to measure the same state again and again. Watch the
          running frequency settle onto the predicted probability |α|².
        </p>
        <RepeatedMeasurement />
        <DeepDive title="The Born Rule in Action" accentColor="cyan">
          <p>
            Max Born discovered that |α|² gives the probability of each outcome. But
            you only see this statistically — prepare the same state thousands of times,
            measure each copy, and watch the frequencies converge to the predicted
            probabilities. Watch the convergence trace approach the theoretical value.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Probability Amplitudes */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why Amplitudes, Not Probabilities?
        </h2>
        <p className="text-foreground/80 mb-4">
          Two paths lead to the same outcome. Try the Constructive, Destructive and Partial
          presets, or drag φ₁ and φ₂: with Destructive, two likely paths cancel to zero.
        </p>
        <ProbabilityAmplitudes />
        <DeepDive title="Why Amplitudes, Not Probabilities?" accentColor="cyan">
          <p>
            This is the deepest insight of quantum mechanics: nature doesn&apos;t add
            probabilities — it adds <strong>complex amplitudes</strong>, then squares.
            When two paths lead to the same outcome, their amplitudes add as vectors
            in the complex plane. Aligned phases give constructive interference (higher
            probability); opposite phases give destructive interference (lower probability).
          </p>
          <p>
            <strong>The key formula:</strong> P = |α₁ + α₂|² ≠ |α₁|² + |α₂|². The
            cross terms (interference terms) are what make quantum mechanics different
            from classical probability. Try the &quot;Destructive&quot; preset to see two
            amplitudes that perfectly cancel, giving zero probability despite both paths
            being individually likely.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-cyan-50 to-indigo-50 dark:from-cyan-900/20 dark:to-indigo-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A qubit is α|0⟩ + β|1⟩, genuinely in both states until measured.</li>
          <li>Each measurement gives one random, definite result and collapses the state.</li>
          <li>Probabilities are |amplitude|², which shows up over many measurements.</li>
          <li>Nature adds amplitudes, not probabilities &mdash; so they can interfere.</li>
        </ul>
      </section>
    </QuantumPageLayout>
  );
}
