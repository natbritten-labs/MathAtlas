import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { HenonWordsDemo } from '@/components/Chaos/Fold/HenonWordsDemo';
import { HorseshoeDemo } from '@/components/Chaos/Fold/HorseshoeDemo';
import { KneadDemo } from '@/components/Chaos/Fold/KneadDemo';

export const metadata: Metadata = {
  title: 'Stretch and Fold | Chaos | MathAtlas',
  description:
    'Knead a picture until it is gone and get it back, spell any word with an orbit of Smale’s horseshoe, and ask which words Hénon’s map can say.',
};

export default function StretchAndFoldPage() {
  return (
    <ChaosPageLayout slug="stretch-and-fold">
      <PageHeader title="Stretch and Fold" theme="fuchsia">
        <p>How can a rule drive neighbours apart for ever and yet keep everything in one place? A baker knows. Roll the dough out, fold it over, and start again. Every chaotic system in this module does something of the kind.</p>
      </PageHeader>

      <DemoSection title="Kneading" try="Knead the cat a few times, dab yellow paint on the mess, and undo it again." demo={<KneadDemo />} minHeight={1250}>
        <Prose>
          Stretching makes nearby grains part. Folding brings them back into the square, next to grains that came from somewhere else. After ten kneadings the dough has more than a thousand layers, and a smudge the size of a fingertip is everywhere.
        </Prose>
        <Prose>
          Yet nothing has been lost. The rule can be run backwards exactly, and the cat returns. What you need for it is digits. Unrolling the dough magnifies every rounding error, just as rolling it out magnified every small difference before. So a system can be reversible on paper and irreversible for anyone who writes down only so many digits.
        </Prose>
      </DemoSection>

      <DemoSection title="Smale’s Horseshoe" try="Type a word of your own, such as LLRLR, and turn. Then tap the square and see how long your point stays." demo={<HorseshoeDemo />} minHeight={1250}>
        <Prose>
          Stephen Smale found this map in 1960, on the beaches of Rio de Janeiro, as the story goes. Shortly before, Smale had published a guess that lasting chaos was a rare exception. A letter from Norman Levinson pointed to a counterexample from the 1940s, in the work of Mary Cartwright and John Littlewood on radio circuits. Smale turned their hard calculations into one picture: a square, stretched to three times its length, squeezed, bent and laid across itself.
        </Prose>
        <TheoremProof
          accent="fuchsia"
          name="Every word is spoken"
          statement="Write down any endless series of the letters L and R, forwards and backwards in time. Exactly one point of the square visits the left and right strips in that order."
        >
          <p>The starts that are in L now form one upright strip. Those that are in L now and in R one turn later form a strip within it, a third as wide. Each further letter picks out one strip inside the last, again a third as wide. Endlessly many nested strips, shrinking to nothing, close in on a single value of x.</p>
          <p>Past letters do the same with flat strips, since one turn backwards squeezes in the other direction. They fix y. So the whole series fixes one point, and by its construction this point visits the strips in the given order.</p>
        </TheoremProof>
        <DeepDive title="Why one horseshoe is enough" accentColor="fuchsia">
          <p>If you find a horseshoe anywhere in a system, you have found closed orbits of every length, orbits that never repeat, and orbits as irregular as any series of coin tosses. Better still, a horseshoe survives small changes of the rule: strips that cross cleanly go on crossing cleanly. So it can be found in a system that is only known roughly.</p>
          <p>A warning belongs to it. Almost every start leaves the square. A horseshoe proves that chaotic orbits exist. It does not say that a typical start will follow one for long. Finding out whether typical starts do is much harder, and the last lesson, <Link href="/chaos/what-we-dont-know" className={LINK}>What We Don’t Know</Link>, comes back to it.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Which Words Can It Say?" try="Turn the dial from 1 up to 6 and watch the words come in. Then type one that is missing at 1.4 and find where it appears." demo={<HenonWordsDemo />} minHeight={1250}>
        <Prose>
          Michel Hénon proposed this rule in 1976 as the simplest one that stretches, folds and squeezes as Lorenz’s equations do. Its fold is not finished. At Hénon’s own setting many words are never spoken, and which ones are missing determines the shape of the cloud.
        </Prose>
        <Prose>
          The closed orbits you see are all unstable, so no computed path ever stays on one. Still, they are the skeleton of the motion. A chaotic path follows one of them for a while, slips off and follows another. Averages over the whole cloud can be worked out from the closed orbits alone, and laboratories have used them to tell one chaotic system from another.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Chaos in a limited space needs both: stretching to part neighbours, and folding to keep them in.</li>
          <li>The horseshoe contains an orbit for every series of two letters, so an exact rule can behave like any run of coin tosses.</li>
          <li>Naming orbits by words turns questions about motion into questions about language.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/fractals/attractors">Strange Attractors</ModuleLink> for more shapes that folding makes, and <Link href="/chaos/mixing" className={LINK}>Mixing by Stirring</Link> for the same trick with a spoon.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
