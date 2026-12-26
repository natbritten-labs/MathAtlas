import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { DebtPairsDemo } from '@/components/NumberSystems/Pairs/DebtPairsDemo';
import { SignRuleDemo } from '@/components/NumberSystems/Pairs/SignRuleDemo';
import { SignedAreaDemo } from '@/components/NumberSystems/Pairs/SignedAreaDemo';

export const metadata: Metadata = {
  title: 'Debts and Directions | Number Systems | MathAtlas',
  description:
    'Turn pairs into negative numbers by sliding them along a line, change the rule of signs and see what breaks, and multiply areas that can turn over.',
};

export default function DebtsAndDirectionsPage() {
  return (
    <NumberSystemsPageLayout slug="debts-and-directions">
      <Opening title="Debts and Directions">
        Take 5 from 2. For a long time the answer was that you cannot. Now we say −3 without blinking, and we are taught that minus times minus is plus, usually without a reason. Where do these numbers come from, and could the rule of signs have been different?
      </Opening>

      <DemoSection title="Negative Numbers without a Minus Sign" try="Press “Another name” a few times. The dots move, and the pink line stays." demo={<DebtPairsDemo />} minHeight={1000}>
        <Prose>
          A shopkeeper who has taken in 2 coins and paid out 5 is in the same position as one who took in 6 and paid out 9. Neither needs a new kind of number for that, only a pair: what came in and what went out. Pairs that describe the same position lie on one slanting line.
        </Prose>
        <Prose>
          So let the line itself be the number. To add two numbers, pick a pair from each line and add in with in and out with out. The answer had better not depend on which pairs you picked, and it does not. That is all there is to the integers.
        </Prose>
        <Result
          name="adding pairs is safe"
          statement={<>Call (a, b) and (c, d) alike when a + d = c + b. If (a, b) is like (a′, b′) and (c, d) is like (c′, d′), then (a + c, b + d) is like (a′ + c′, b′ + d′).</>}
        >
          <p>We know that a + b′ = a′ + b and c + d′ = c′ + d. Add the two: (a + c) + (b′ + d′) = (a′ + c′) + (b + d). That is what “alike” means for the sums.</p>
        </Result>
        <Drawer title="Red rods and black rods">
          <p>In China, calculations were done with rods on a counting board. In his commentary of 263 CE on <em>The Nine Chapters</em>, Liu Hui explains that red rods stand for gains and black ones for losses, so that both can be on the board at once.</p>
          <p>In India, Brahmagupta gave rules for fortunes, debts and zero in 628: a debt taken from zero is a fortune, and the product of two debts is a fortune. European writers were still arguing a thousand years later whether numbers less than nothing made any sense.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="You Decide the Rule of Signs" try="See what breaks when minus times minus is minus. Then try 0 and 2." demo={<SignRuleDemo />} minHeight={1250}>
        <Prose>
          Nobody can prove that (−1) × (−1) is 1 from the meaning of debt alone. It is a choice. But look at what the choice has to live with. If multiplying is still to work when a sum is multiplied out, there is only one answer.
        </Prose>
        <Formula>0 = (−1) × 0 = (−1) × (1 + (−1)) = −1 + (−1) × (−1)</Formula>
        <Prose>
          So (−1) × (−1) must be what turns −1 into 0, and that is 1. With any other choice, the rows of the table for negative numbers have a kink at 0.
        </Prose>
      </DemoSection>

      <DemoSection title="Areas That Can Turn Over" try="Drag the amber handle back across the cyan one. Then turn the sheet over twice." demo={<SignedAreaDemo />} minHeight={950}>
        <Prose>
          Here is a picture in which the rule of signs looks natural. Let lengths have a direction. A rectangle whose sides point right and up shows its front. If one of them is reversed, you see the back, and its area counts as negative. If both are reversed, you see the front again.
        </Prose>
        <Prose>
          Physics is full of quantities like this: forces with a direction, flows in and out, charges that cancel. For all of them negative numbers are not a trick of bookkeeping but the most direct description there is.
        </Prose>
      </DemoSection>

      <Takeaways points={[
        <>An integer is a family of pairs with the same difference. Any member of the family may speak for it.</>,
        <>Minus times minus is plus because sums can be multiplied out. Give that up, and any rule will do.</>,
        <>Signed lengths make signed areas, and turning a sheet over twice changes nothing.</>,
      ]}>
        <Link href="/number-systems/sharing" className={LINK}>Sharing</Link> for the same trick with fractions, <ModuleLink href="/set-theory/equivalence-relations">Equivalence Relations</ModuleLink> for families in general, and <ModuleLink href="/linear-algebra/determinants">Determinants</ModuleLink> for signed areas and volumes.
      </Takeaways>
    </NumberSystemsPageLayout>
  );
}
