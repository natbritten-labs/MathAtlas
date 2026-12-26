import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { LandscapeDemo } from '@/components/NumberSystems/Roots/LandscapeDemo';
import { RootDanceDemo } from '@/components/NumberSystems/Roots/RootDanceDemo';
import { WindingDemo } from '@/components/NumberSystems/Roots/WindingDemo';

export const metadata: Metadata = {
  title: 'Every Polynomial Has a Root | Number Systems | MathAtlas',
  description:
    'Lead a coefficient round a loop and watch the roots change places, trap a root by winding, and roll a ball over a landscape without false bottoms.',
};

export default function EveryPolynomialHasARootPage() {
  return (
    <NumberSystemsPageLayout slug="every-polynomial-has-a-root">
            <Opening title="Every Polynomial Has a Root">
              We added i so that z<sup>2</sup> + 1 = 0 would have a solution. You might fear that the next equation needs another new number, and so on without end. It does not. With i, every polynomial equation of every degree is solved at one stroke. Why should that be?
            </Opening>

            <DemoSection title="The Roots Change Places" try="Press “Round the nearest cross”. The equation returns to where it was. Do its solutions?" demo={<RootDanceDemo />} minHeight={1150}>
              <Prose>
                An equation of degree 5 has five solutions, and they move when you move a coefficient. Bring the coefficient back, and the five points are filled again. But each solution may now stand where another one was.
              </Prose>
              <Prose>
                The crosses mark the values of the coefficient at which two solutions fall together. A small loop round one of them makes just those two change places. No loop that leaves all crosses outside does anything. This is why a formula for the solutions must contain roots, with their choice of sign, and it is where Galois theory begins.
              </Prose>
              <Drawer title="From here to the fifth degree">
                <p>For z<sup>5</sup> − z + c, loops can bring about every one of the 120 rearrangements of the five solutions. A formula made from the coefficients with + − × ÷ and roots can only follow rearrangements that are built up in a tame way, and those of five things are not. So there is no general formula of that kind for the fifth degree. Paolo Ruffini and Niels Henrik Abel found this around 1800 and in 1824, by other arguments.</p>
                <p>The solutions still exist. <ModuleLink href="/galois-theory/quest-for-formulas">The Quest for Formulas</ModuleLink> tells the whole story.</p>
              </Drawer>
            </DemoSection>

            <DemoSection title="Trapped by Going Round" try="Shrink the circle until the path no longer goes round 0. What did the edge of the circle just cross?" demo={<WindingDemo />} minHeight={1250}>
              <Prose>
                Let z go once round a circle and watch p(z). It comes back to where it started, and on the way it goes some whole number of times round 0. Change the circle a little, and the path changes a little. The number of turns cannot change a little. It can only jump when the path runs through 0, that is, when a solution lies on the circle.
              </Prose>
              <Result
                name="the fundamental theorem of algebra"
                statement={<>Let p(z) = z<sup>n</sup> + c<sub>n−1</sub>z<sup>n−1</sup> + … + c<sub>0</sub> with n ≥ 1 and complex coefficients. Then p(z) = 0 for some complex number z. Counted with repetition there are exactly n solutions.</>}
              >
                <p>On a very large circle the term z<sup>n</sup> is larger than all the others together. Then p(z) stays so close to z<sup>n</sup> that it goes round 0 as often as z<sup>n</sup> does, and that is n times. Now shrink the circle to a point. At the end p(z) stands still, so the number of turns is 0. It went from n to 0, so somewhere on the way the path met 0. There p has a solution.</p>
                <p>If z<sub>1</sub> is a solution, p(z) can be divided by z − z<sub>1</sub>, which leaves a polynomial of degree n − 1. Go on until the degree is 0.</p>
              </Result>
              <Prose>
                The squares use the same idea as a machine. Count the turns round the edge of a square, cut it in four, keep the quarters where the count is not 0. That finds all solutions to any accuracy, with no formula.
              </Prose>
            </DemoSection>

            <DemoSection title="A Landscape without False Bottoms" try="Let the ball settle. Then drop it somewhere else, and last of all try the ordinary hills." demo={<LandscapeDemo />} minHeight={1000}>
              <Prose>
                Take the size |p(z)| as a height over the plane. Solutions are the places at height 0. A ball that rolls downhill in real mountains is often caught in a hollow half-way up. Here that cannot happen.
              </Prose>
              <Drawer title="Why there is always a way down">
                <p>Stand at a point z<sub>0</sub> where p(z<sub>0</sub>) is not 0. Close by, p(z<sub>0</sub> + h) is p(z<sub>0</sub>) + ah<sup>k</sup> plus terms that are far smaller, where a ≠ 0 and k is at least 1. As h goes round a small circle, ah<sup>k</sup> points in every direction, k times over. So there is a direction in which it points straight against p(z<sub>0</sub>) and makes it shorter. That is a step down.</p>
                <p>And there is a lowest point, for |p(z)| grows without limit far out. The lowest point has no way down, so it must be at height 0. This is a second proof of the theorem, close to one by Jean-Robert Argand from 1806 and 1814.</p>
              </Drawer>
              <Drawer title="Who proved it first?">
                <p>Jean le Rond d’Alembert tried in 1746 and Carl Friedrich Gauss in his thesis of 1799. By later standards both proofs have gaps, though both can be mended. Gauss came back to the theorem and gave three more proofs. It is a theorem about polynomials that leans on the real numbers having no holes, so some step in every proof is about continuity.</p>
              </Drawer>
            </DemoSection>

            <Takeaways points={[
              <>Every polynomial of degree n with complex coefficients has exactly n complex roots, counted with repetition.</>,
              <>The number of times p(z) goes round 0 counts the roots inside a loop, and that number cannot change without meeting a root.</>,
              <>After i, algebra asks for no more new numbers. To go further, you have to give something up.</>,
            ]}>
              <Link href="/number-systems/numbers-that-turn-space" className={LINK}>Numbers That Turn Space</Link> for what lies beyond the plane, <ModuleLink href="/complex-analysis/counting-zeros">Counting Zeros</ModuleLink> for the winding argument in full strength, <ModuleLink href="/topology/winding-numbers">Winding Numbers</ModuleLink> for loops as such, and <ModuleLink href="/fractals/newtons-method">Newton’s Method</ModuleLink> for another way to hunt a root.
            </Takeaways>
    </NumberSystemsPageLayout>
  );
}
