import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { MapOfRules } from '@/components/CellularAutomata/Edge/MapOfRules';
import { OneDial } from '@/components/CellularAutomata/Edge/OneDial';
import { RuleInsideRule } from '@/components/CellularAutomata/Edge/RuleInsideRule';

export const metadata: Metadata = {
  title: 'The Edge of Chaos in Cellular Automata | Cellular Automata | MathAtlas',
  description: 'Turn one dial from frozen to noisy, place all 256 elementary rules on a map, and find one rule acting out another.',
};

export default function EdgePage() {
  return (
    <CellularAutomataPageLayout slug="order-chaos-and-the-edge">
      <Opening title="Order, Chaos and the Edge">
        Some rules freeze, some boil, and a few do something in between that is hard to describe. In the 1980s people began to look for a map of all rules, and for the place on it where the interesting ones live.
      </Opening>

      <Part title="One Dial" intro={<>Christopher Langton gave every rule a number λ: the share of its answers that are not “rest”. Turn it up slowly.</>} demo={<OneDial />} minHeight={900}>
        <Fact kind="Definition" name="λ">
          λ = (answers that are not the resting state) ÷ (all answers in the table)
        </Fact>
        <Drawer title="Is there an edge of chaos?">
          <p>Langton suggested in 1990 that the ability to compute is found near the transition between order and disorder. The phrase “edge of chaos” caught on, far beyond cellular automata.</p>
          <p>The transition itself is easy to see here. The claim about computing is much weaker than the phrase. When Melanie Mitchell, Peter Hraber and James Crutchfield repeated an experiment in 1993 that was said to show rules evolving towards the edge, they did not find the effect. Rules with the same λ can also behave quite differently, as another family of rules shows at once.</p>
        </Drawer>
      </Part>

      <Part title="A Map of 256 Rules" intro={<>Two measurements put every elementary rule on a map. Tap a dot to see what lives there.</>} demo={<MapOfRules />} minHeight={920}>
        <Prose>Stephen Wolfram sorted rules by eye into four classes in 1984: those that become uniform, those that repeat, those that look random, and those with structures that move and interact. It is a useful description. It is not a theorem, and the borders are blurred. Rule 110 belongs to the last class and can compute anything.</Prose>
      </Part>

      <Part title="A Rule Inside a Rule" intro={<>Write each cell as a block of several cells, and one rule can act out another.</>} demo={<RuleInsideRule />} minHeight={900}>
        <Drawer title="Large scale, new law">
          <p>If you see only blocks, you see a different law from the one underneath. Navot Israeli and Nigel Goldenfeld studied this from 2004 on. They found that some rules which are hard to predict in detail become easy when seen in blocks.</p>
          <p>Universal rules are the extreme case. A rule that can act out every other, with blocks as large as needed, can do anything any cellular automaton can do.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Turning up the share of busy answers takes a rule from frozen to noisy, often within a narrow range.</>,
          <>Classes of rules describe what we see. Their borders are not sharp.</>,
          <>Seen in blocks, one rule can follow the law of another.</>,
        ]}
      >
        <ModuleLink href="/thermodynamics/phase-changes">Phase Changes</ModuleLink>, <ModuleLink href="/theory-of-computation/tiny-universal-systems">Tiny Universal Systems</ModuleLink>, and <ModuleLink href="/cellular-automata/rule-30-and-randomness">Rule 30 and Randomness</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
