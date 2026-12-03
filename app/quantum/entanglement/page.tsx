'use client';

import { QuantumPageLayout } from '@/components/Quantum/QuantumPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { EntangledPair } from '@/components/Quantum/Entanglement/EntangledPair';
import { BellStateSelector } from '@/components/Quantum/Entanglement/BellStateSelector';
import { CHSHGame } from '@/components/Quantum/Entanglement/CHSHGame';
import { CorrelationHeatmap } from '@/components/Quantum/Entanglement/CorrelationHeatmap';
import { TeleportationProtocol } from '@/components/Quantum/Entanglement/TeleportationProtocol';

export default function EntanglementPage() {
  return (
    <QuantumPageLayout slug="entanglement">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Spooky Action at a Distance
        </h2>
        <p className="text-foreground/80">
          Two <strong>entangled</strong> qubits behave as one system, however far apart they
          are. Measure one and the other answers.
        </p>
      </section>

      {/* Demo 1: Entangled Pair */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Measuring an Entangled Pair
        </h2>
        <p className="text-foreground/80 mb-4">
          Measure Alice&apos;s or Bob&apos;s qubit and watch the other collapse with it. Use
          &quot;Rapid ×30&quot; on different Bell states: |Φ⁺⟩ always agrees, |Ψ⁺⟩ always disagrees.
        </p>
        <EntangledPair />
        <DeepDive title="Measuring an Entangled Pair" accentColor="cyan">
          <p>
            When two qubits are <strong>entangled</strong>, measuring one instantly
            determines the state of the other — no matter how far apart they are.
            Einstein called this &quot;spooky action at a distance&quot; and believed
            it meant quantum mechanics was incomplete. He was wrong.
          </p>
          <p>
            Entanglement is not just a curiosity — it&apos;s a <em>resource</em> that
            powers quantum teleportation, superdense coding, quantum key distribution,
            and every quantum algorithm that outperforms classical computers.
          </p>
          <p>
            Alice and Bob each hold one qubit from an entangled pair. Neither qubit
            has a definite value — but the moment either person measures, <em>both</em> qubits
            collapse. In the |Φ⁺⟩ state, they always get the same result. In |Ψ⁺⟩,
            they always get opposite results. Try different Bell states and watch the
            correlations build up.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Bell States */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Four Bell States
        </h2>
        <p className="text-foreground/80 mb-4">
          Click through the four Bell states. Each is made by the same small circuit, a
          Hadamard then a CNOT; watch which outcomes agree and which disagree.
        </p>
        <BellStateSelector />
        <DeepDive title="The Four Bell States" accentColor="cyan">
          <p>
            There are exactly four maximally entangled two-qubit states, called the
            <strong> Bell basis</strong>. Each is created by a simple circuit: Hadamard
            on one qubit followed by CNOT. They form a complete basis for the 4D
            two-qubit Hilbert space — any two-qubit state can be written as a
            combination of Bell states.
          </p>
          <p>
            <strong>|Φ⁺⟩ and |Φ⁻⟩:</strong> Same-outcome states. Both qubits always agree in the Z
            basis. The minus sign changes correlations in other measurement bases.
          </p>
          <p>
            <strong>|Ψ⁺⟩ and |Ψ⁻⟩:</strong> Opposite-outcome states. Qubits always disagree. |Ψ⁻⟩
            (the singlet) is special: anti-correlated in <em>every</em> measurement basis.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: CHSH Game */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The CHSH Game: Proving Entanglement is Real
        </h2>
        <p className="text-foreground/80 mb-4">
          Play 100+ rounds (or Auto-Play) with the Classical strategy, then with Quantum.
          Classical tops out at <strong>75%</strong>; entangled qubits win about <strong>85%</strong>.
        </p>
        <CHSHGame />
        <DeepDive title="The CHSH Game: Proving Entanglement is Real" accentColor="cyan">
          <p>
            Could entanglement just be a pre-arranged classical agreement? The CHSH game
            proves it can&apos;t be. With the best classical strategy, Alice and Bob can
            win at most <strong>75%</strong> of rounds. But with entangled qubits, they
            win <strong>~85%</strong>. No amount of shared classical information can
            replicate quantum correlations. This is Bell&apos;s theorem in action.
          </p>
          <p>
            <strong>What this proves:</strong> Run 100+ rounds and compare classical vs
            quantum win rates. The quantum strategy consistently exceeds 75%. This
            means entanglement cannot be explained by hidden variables — quantum
            correlations are genuinely non-classical. This was experimentally confirmed
            and won the 2022 Nobel Prize in Physics.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Correlation Heatmap */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Correlation Heatmap
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag Alice&apos;s and Bob&apos;s measurement angles, or use the presets. The chance of
          matching results follows a smooth <strong>cos² law</strong> in the angle between them.
        </p>
        <CorrelationHeatmap />
        <DeepDive title="Correlation Heatmap" accentColor="cyan">
          <p>
            When Alice and Bob measure their entangled qubits at different angles, the
            probability of getting the same result follows a smooth <strong>cos² law</strong>.
            The heatmap shows P(same outcome) for all combinations of measurement angles.
            This sinusoidal dependence is the fingerprint of quantum entanglement —
            no classical model can reproduce it for all angle choices simultaneously.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Teleportation */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Quantum Teleportation
        </h2>
        <p className="text-foreground/80 mb-4">
          Click &quot;Next Step →&quot; to walk through teleportation. Alice&apos;s qubit state ends up
          with Bob, but only after her two classical bits arrive.
        </p>
        <TeleportationProtocol />
        <DeepDive title="Quantum Teleportation" accentColor="cyan">
          <p>
            Using one entangled pair and two classical bits, Alice can
            &quot;teleport&quot; an arbitrary qubit state to Bob — without
            physically sending the qubit. The original is destroyed in the
            process (no-cloning theorem), and Bob needs Alice&apos;s classical
            message to reconstruct the state. Step through the protocol below.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-cyan-50 to-green-50 dark:from-cyan-900/20 dark:to-green-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Entangled qubits share correlations stronger than any classical system allows.</li>
          <li>Bell&apos;s theorem: no local hidden-variable theory can reproduce them.</li>
          <li>Entanglement cannot send information faster than light.</li>
          <li>Teleportation moves a quantum state using entanglement plus two classical bits.</li>
        </ul>
      </section>
    </QuantumPageLayout>
  );
}
