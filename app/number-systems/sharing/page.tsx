import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { BrokenRuleDemo } from '@/components/NumberSystems/Pairs/BrokenRuleDemo';
import { FractionPairsDemo } from '@/components/NumberSystems/Pairs/FractionPairsDemo';
import { LoavesDemo } from '@/components/NumberSystems/Pairs/LoavesDemo';

export const metadata: Metadata = {
  title: 'Sharing | Number Systems | MathAtlas',
  description:
    'See every fraction as a line through a grid, type a rule for fractions and have it caught out, and share loaves as the Egyptians did.',
};

export default function SharingPage() {
  return (
    <NumberSystemsPageLayout slug="sharing">
      <Opening title="Sharing">
        Two loaves for five people. No whole number says how much each one gets, so we write 2/5. But 4/10 is the same share, and so is 20/50. If one number has endlessly many names, can we be sure that a sum done with one set of names agrees with a sum done with another?
      </Opening>

      <DemoSection title="A Fraction Is a Line" try="Give the two fractions other names. The dots walk outwards, and the pink line does not move." demo={<FractionPairsDemo />} minHeight={1000}>
        <Prose>
          Put a dot at 2 up and 5 across. All other ways to write the same share lie on the line through that dot and the corner. So a fraction is a direction, and its size is how steep the line is. Lowest terms are the first dot on the line.
        </Prose>
        <Formula>a/b = c/d&nbsp;&nbsp;exactly when&nbsp;&nbsp;a × d = c × b</Formula>
      </DemoSection>

      <DemoSection title="Break a Rule" try="Look at how adding tops and bottoms gets caught. Then invent a rule that survives." demo={<BrokenRuleDemo />} minHeight={1250}>
        <Prose>
          Why not add fractions by adding the tops and the bottoms? It would be so much easier. The trouble is not that somebody forbade it. The trouble is that 1/2 and 2/4 are the same number, and the rule treats them differently. It answers one question in two ways.
        </Prose>
        <Result
          name="the school rule is safe"
          statement={<>If a/b = a′/b′ and c/d = c′/d′, then (ad + bc)/bd = (a′d′ + b′c′)/b′d′.</>}
        >
          <p>We are given ab′ = a′b and cd′ = c′d. We need (ad + bc) b′d′ = (a′d′ + b′c′) bd.</p>
          <p>The first side is ab′ · dd′ + cd′ · bb′. Replace ab′ by a′b and cd′ by c′d, and it becomes a′b · dd′ + c′d · bb′, which is the second side.</p>
        </Result>
        <Drawer title="When adding tops and bottoms is right">
          <p>A cricketer who hits 1 ball of 2 in the first match and 2 of 3 in the second has hit 3 of 5 altogether. That is not 1/2 + 2/3, which would be more than 1. It is a rule for scores, where 1 of 2 and 2 of 4 are different records, and there it is quite correct.</p>
          <p>With fractions in lowest terms, (a + c)/(b + d) is called the mediant. It always lies between the two, and it is how <Link href="/number-systems/the-holes-in-the-line" className={LINK}>The Holes in the Line</Link> finds the next fraction to ask about.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Loaves in Egypt" try="Share 2 loaves among 13. Then see what happens to 5 among 121." demo={<LoavesDemo />} minHeight={950}>
        <Prose>
          Egyptian scribes wrote a share as a sum of different pieces: a third of a loaf and a fifteenth, not two fifths. The Rhind papyrus, copied about 1550 BCE, starts with a table that does this for 2 divided by every odd number from 5 to 101. For 2/13 it has 1/8 + 1/52 + 1/104.
        </Prose>
        <Prose>
          Every fraction can be written like that. Take away the largest piece that fits, and do it again with what is left. Leonardo of Pisa, known as Fibonacci, described the method in 1202, and it never fails. It can be dreadfully wasteful, though.
        </Prose>
        <Drawer title="A question that is still open">
          <p>Can 4/n always be written with three unit fractions, for every n from 2 on? Paul Erdős and Ernst Straus asked this in 1948, allowing the same piece to be used twice. A computer search reported in 2025 found no exception up to 10<sup>18</sup>. Nobody has a proof.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>A fraction is a family of pairs, a line through the corner of the grid.</>,
        <>A rule for fractions must give the same answer for every choice of names. Adding tops and bottoms does not.</>,
        <>Every positive fraction is a sum of different unit fractions, in many ways.</>,
      ]}>
        <Link href="/number-systems/debts-and-directions" className={LINK}>Debts and Directions</Link> for integers made of pairs, <ModuleLink href="/number-theory/continued-fractions">Continued Fractions</ModuleLink> for the best small fractions, and <ModuleLink href="/rings-and-fields/quotient-rings">Quotient Rings</ModuleLink> for the same care with names elsewhere.
      </Takeaways>
    </NumberSystemsPageLayout>
  );
}
