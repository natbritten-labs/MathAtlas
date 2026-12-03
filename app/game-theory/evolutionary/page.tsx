'use client';

import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { EvolutionaryDynamicsDemo, SpatialGameDemo } from '@/components/GameTheory/EvolutionaryDynamicsDemo';

export default function EvolutionaryPage() {
  return (
    <GameTheoryPageLayout slug="evolutionary">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Evolution as a Game
        </h2>
        <p className="text-foreground/80">
          No one chooses a strategy here. Winning strategies reproduce, losing ones die out, and
          the population finds its own balance.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Replicator Dynamics
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a game and drag the initial fraction slider, then watch each strategy&apos;s share
          of the population evolve. Compare Hawk-Dove, the Prisoner&apos;s Dilemma, and
          Coordination.
        </p>
        <EvolutionaryDynamicsDemo />
        <DeepDive title="Evolution as a Game" accentColor="emerald">
          <p>
            Evolutionary game theory asks: what happens when a <em>population</em> of
            agents play a game repeatedly, and the more successful strategies reproduce
            faster? Instead of rational players choosing strategies, natural selection
            does the choosing.
          </p>
          <p>
            The <strong>replicator equation</strong> describes how strategy frequencies
            change over time: strategies with above-average fitness grow, below-average
            ones shrink. The fixed points of this equation correspond to evolutionary
            stable states.
          </p>
          <p>
            <strong>Try this:</strong> In the Hawk-Dove game, notice how the population
            converges to an interior equilibrium — a mix of hawks and doves. In the
            Prisoner&apos;s Dilemma, cooperators always go extinct. In the Coordination
            game, the outcome depends entirely on the initial condition.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Spatial Competition
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Play and watch cooperators and defectors play their neighbors on a grid. Notice
          the clusters of cooperators that hold out.
        </p>
        <SpatialGameDemo />
        <DeepDive title="Spatial Competition" accentColor="emerald">
          <p>
            When agents only interact with their neighbors on a grid, spatial structure
            can sustain cooperation even in the Prisoner&apos;s Dilemma. Cooperators form
            clusters that protect their interior members from exploitation.
          </p>
          <p>
            <strong>Key insight:</strong> Spatial structure fundamentally changes the
            dynamics. In a well-mixed population, defectors always win the Prisoner&apos;s
            Dilemma. On a grid, cooperators can survive by forming protective clusters —
            the geometry of interaction matters.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Replicator dynamics</strong> — fitter strategies grow, less fit ones shrink</li>
          <li><strong>ESS</strong> — an evolutionarily stable strategy resists invasion by mutants</li>
          <li><strong>Spatial structure</strong> — local interaction can sustain cooperation</li>
        </ul>
      </section>
    </GameTheoryPageLayout>
  );
}
