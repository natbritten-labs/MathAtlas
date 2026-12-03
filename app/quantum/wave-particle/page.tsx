'use client';

import { QuantumPageLayout } from '@/components/Quantum/QuantumPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DoubleSlitExperiment } from '@/components/Quantum/WaveParticle/DoubleSlitExperiment';
import { WhichPathDetector } from '@/components/Quantum/WaveParticle/WhichPathDetector';
import { WaveFunctionVisualizer } from '@/components/Quantum/WaveParticle/WaveFunctionVisualizer';
import { UncertaintyExplorer } from '@/components/Quantum/WaveParticle/UncertaintyExplorer';
import { PhotonInterference } from '@/components/Quantum/WaveParticle/PhotonInterference';

export default function WaveParticlePage() {
  return (
    <QuantumPageLayout slug="wave-particle">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Quantum Mystery
        </h2>
        <p className="text-foreground/80">
          Is light a wave or a particle? Quantum mechanics answers: <strong>both</strong>.
          Fire a few particles and see for yourself.
        </p>
      </section>

      {/* Demo 1: Double-Slit */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Double-Slit Experiment
        </h2>
        <p className="text-foreground/80 mb-4">
          Click &quot;Fire Particles&quot; and watch single dots build up interference bands. Then
          switch to 1 slit, and drag Slit Width and Slit Separation to change the fringe spacing.
        </p>
        <DoubleSlitExperiment />
        <DeepDive title="The Double-Slit Experiment" accentColor="cyan">
          <p>
            Is light a wave or a particle? Quantum mechanics answers: <strong>both</strong>.
            Photons and electrons behave as waves when unobserved, producing interference
            patterns. But the moment you measure them, they appear as discrete particles
            at definite positions.
          </p>
          <p>
            This wave-particle duality isn&apos;t just a strange fact — it&apos;s the
            gateway to understanding all of quantum mechanics.
          </p>
          <p>
            Richard Feynman called this &quot;the only mystery&quot; of quantum mechanics.
            Fire particles one at a time through two slits and watch — each particle
            lands at a single point, yet over thousands of particles, an interference
            pattern emerges. Each particle interferes <em>with itself</em>.
          </p>
          <p>
            <strong>Try it:</strong> Start with 2 slits and watch the interference
            bands emerge. Then switch to 1 slit — the pattern becomes a simple
            diffraction envelope. Adjust slit width and separation to see how they
            affect the fringe spacing.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Which-Path Detector */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Observer Effect
        </h2>
        <p className="text-foreground/80 mb-4">
          Click &quot;Run&quot;, then toggle the which-path detector on and off. With the detector
          on, the interference pattern <strong>vanishes</strong> into two plain bumps.
        </p>
        <WhichPathDetector />
        <DeepDive title="The Observer Effect" accentColor="cyan">
          <p>
            What happens if we try to figure out which slit each particle goes through?
            Place a detector near the slits and the interference pattern <strong>vanishes</strong>.
            The very act of gaining which-path information destroys the quantum
            superposition that created the interference.
          </p>
          <p>
            <strong>Key insight:</strong> This isn&apos;t about physically disturbing
            the particle. Even the <em>possibility</em> of knowing which path was taken
            is enough to collapse the interference. Information and physics are deeply
            connected in quantum mechanics.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Wave Function */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Wave Function ψ
        </h2>
        <p className="text-foreground/80 mb-4">
          Start with Particle in Box and step up the energy level to count the nodes. Then
          switch to Wave Packet and turn on Time Evolution to watch the complex phase rotate.
        </p>
        <WaveFunctionVisualizer />
        <DeepDive title="The Wave Function ψ" accentColor="cyan">
          <p>
            Quantum mechanics describes particles using a <strong>wave function</strong> ψ(x,t)
            — a complex-valued function whose squared magnitude |ψ|² gives the
            probability density of finding the particle at position x. The real and
            imaginary parts oscillate, but the probability density tells us what we&apos;ll
            actually measure.
          </p>
          <p>
            <strong>Particle in a Box:</strong> Energy is quantized — only certain standing waves
            fit between the walls. Higher energy levels n have more nodes (zero crossings). The
            probability |ψ|² shows where you&apos;re most likely to find the particle.
          </p>
          <p>
            <strong>Wave Packet:</strong> A Gaussian wave packet is a more realistic
            &quot;localized&quot; particle. Turn on time evolution to see the complex phase rotate.
            Higher momentum k means faster oscillation — the de Broglie relation λ = h/p.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Uncertainty Principle */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Heisenberg&apos;s Uncertainty Principle
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide from &quot;very precise position&quot; to &quot;very uncertain position&quot;. As the
          position spread narrows, the momentum spread grows.
        </p>
        <UncertaintyExplorer />
        <DeepDive title="Heisenberg's Uncertainty Principle" accentColor="cyan">
          <p>
            You cannot simultaneously know a particle&apos;s exact position and exact
            momentum. This isn&apos;t a limitation of our instruments — it&apos;s a
            fundamental property of nature encoded in the wave function. A narrow
            position distribution (well-localized particle) requires many momentum
            components, making momentum uncertain.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Photon Interference */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Mach-Zehnder Interferometer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click &quot;Send Photons&quot; and change the phase between the two arms. At φ = 0 every
          photon reaches D₁; at φ = π every photon reaches D₂.
        </p>
        <PhotonInterference />
        <DeepDive title="Mach-Zehnder Interferometer" accentColor="cyan">
          <p>
            A single photon enters a beam splitter and takes <strong>both paths at once</strong>.
            After recombining at a second beam splitter, the photon&apos;s probability of
            reaching each detector depends on the phase difference between the two arms.
            This is quantum interference with a single particle.
          </p>
          <p>
            <strong>The punchline:</strong> At φ = 0, the photon always goes to D₁ — the
            amplitudes for reaching D₂ perfectly cancel. At φ = π, it always goes to D₂.
            This happens even though only <em>one photon</em> is in the interferometer.
            The photon interferes with itself.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-cyan-50 to-blue-50 dark:from-cyan-900/20 dark:to-blue-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Quantum objects act as waves or particles depending on the experiment.</li>
          <li>A single particle can take several paths at once and interfere with itself.</li>
          <li>Gaining which-path information destroys the interference.</li>
          <li>Δx · Δp ≥ ℏ/2 is a property of nature, not of our instruments.</li>
        </ul>
      </section>
    </QuantumPageLayout>
  );
}
