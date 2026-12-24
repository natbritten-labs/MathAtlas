import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { EvolutionaryDynamicsDemo } from '@/components/GameTheory/Evolution/EvolutionaryDynamicsDemo';
import { FlowOnATriangle } from '@/components/GameTheory/Evolution/FlowOnATriangle';
import { SpatialGameDemo } from '@/components/GameTheory/Evolution/SpatialGameDemo';
import { LuckInSmallGroups } from '@/components/GameTheory/Evolution/LuckInSmallGroups';

export const metadata: Metadata = {
  title: 'Evolutionary Game Theory: Hawks, Doves and Lizards | Game Theory | MathAtlas',
  description: 'Watch hawks and doves settle into a balance, follow lizards that play rock, paper, scissors, and see cooperators survive in clusters.',
};

export default function EvolutionaryPage() {
  return (
    <GameTheoryPageLayout slug="evolutionary">
      <Opening title="Games Without Thinking">
        A lizard has never heard of an equilibrium. It inherits a way of behaving, and if that way works it leaves more young. Replace choosing by breeding, and payoffs by offspring, and game theory describes creatures that do not think at all.
      </Opening>

      <Part
        title="Hawks and Doves"
        intro={<>Two animals want the same prize. Hawks fight until one is hurt. Doves give way. Start with a few hawks and see where the population settles.</>}
        demo={<EvolutionaryDynamicsDemo />}
        minHeight={780}
      >
        <Fact kind="Definition" name="Maynard Smith and Price, 1973">
          A strategy <em>s</em> is <strong>evolutionarily stable</strong> if for every other strategy <em>r</em> either <em>u</em>(<em>s</em>, <em>s</em>) &gt; <em>u</em>(<em>r</em>, <em>s</em>), or the two are equal and <em>u</em>(<em>s</em>, <em>r</em>) &gt; <em>u</em>(<em>r</em>, <em>r</em>).
        </Fact>
      </Part>

      <Part
        title="Round and Round"
        intro={<>Three kinds that beat each other in a ring have no reason to settle. The triangle shows where every possible population is heading.</>}
        demo={<FlowOnATriangle />}
        minHeight={820}
      >
        <Prose>
          Male side-blotched lizards in California have orange, blue or yellow throats. Orange males take over large territories, blue ones guard a small one closely, and yellow ones sneak in by looking like females. Barry Sinervo and Curtis Lively reported in 1996 that the colours rise and fall in turn.
        </Prose>
        <Fact kind="Equation" name="the replicator equation">
          The share <em>x</em><sub><em>i</em></sub> of each kind changes at the rate <em>x</em><sub><em>i</em></sub> (<em>f</em><sub><em>i</em></sub> − <em>f̄</em>), where <em>f</em><sub><em>i</em></sub> is how well it does and <em>f̄</em> is the average over the whole population.
        </Fact>
      </Part>

      <Part
        title="Neighbours"
        intro={<>In a well-mixed crowd defectors beat cooperators. Put everybody on a grid, let them play only with those nearby, and copy the most successful one.</>}
        demo={<SpatialGameDemo />}
        minHeight={820}
      >

      </Part>

      <Part
        title="When Luck Decides"
        intro={<>Real populations are finite, and a newcomer can die by accident before its advantage counts. Here are many histories of a single newcomer.</>}
        demo={<LuckInSmallGroups />}
        minHeight={720}
      >
        <Drawer title="The exact chance of taking over">
          <p>Suppose <em>i</em> of the <em>n</em> individuals are of the new kind, and let <em>r</em><sub><em>i</em></sub> be how much likelier they are to lose one than to gain one. The chance that a single newcomer ends up as the ancestor of everybody is one divided by 1 + <em>r</em><sub>1</sub> + <em>r</em><sub>1</sub><em>r</em><sub>2</sub> + … + <em>r</em><sub>1</sub>⋯<em>r</em><sub><em>n</em>−1</sub>.</p>
          <p>If payoffs make no difference every ratio is 1, and the chance is 1 ⁄ <em>n</em>. That is the yardstick: selection favours a newcomer if it does better than 1 ⁄ <em>n</em>, even though it still usually disappears. Patrick Moran introduced the process in 1958. Martin Nowak, Akira Sasaki, Christine Taylor and Drew Fudenberg used it in 2004 to ask when cooperation can take over.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Strategies that do well spread, whether or not anybody understands them.',
          'An evolutionarily stable strategy also resists small groups that behave differently, which is more than a Nash equilibrium promises.',
          'Populations need not settle. They can cycle for ever.',
          'Neighbours can shelter cooperation, and in small populations luck can carry a worse kind to success.',
        ]}
      >
        <Link href="/game-theory/repeated-games" className={LINK}>Playing Again Tomorrow</Link> for cooperation through memory, <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for flows and balances, and <ModuleLink href="/emergent-economies/sugarscape">Sugarscape</ModuleLink> for simple agents on a grid.
      </Closing>
    </GameTheoryPageLayout>
  );
}
