import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SplitItYourWay } from '@/components/NumberTheory/Factorisation/SplitItYourWay';
import { WhereItFails } from '@/components/NumberTheory/Factorisation/WhereItFails';
import { DiscsCoverThePlane } from '@/components/NumberTheory/Factorisation/DiscsCoverThePlane';

export const metadata: Metadata = {
  title: 'The Fundamental Theorem of Arithmetic, and Where It Fails | Number Theory | MathAtlas',
  description: 'Factor a number in any order and always reach the same primes. Then find 6 factored in two different ways, and see the gap that allows it.',
};

export default function UniqueFactorisationPage() {
  return (
    <NumberTheoryPageLayout slug="unique-factorisation">
      <Opening title="Unique Factorisation">
        Break a number into two factors, break those, and keep going until nothing breaks. Someone else may start differently and take another route. At the end you will both be holding exactly the same primes. That is so familiar that it is easy to miss how surprising it is, and it is false for some perfectly reasonable kinds of number.
      </Opening>

      <Part
        title="Every Route Ends in the Same Place"
        intro={<>Touch a number to split it, and choose how. Undo, split it another way, and compare the primes along the bottom.</>}
        demo={<SplitItYourWay />}
        minHeight={760}
      >
        <Fact kind="Theorem" name="The fundamental theorem of arithmetic">
          Every whole number greater than 1 is a product of primes, and apart from their order there is only one such product.
        </Fact>
        <Drawer title="Why it is true">
          <p>That primes can be reached is clear: factors get smaller, so the splitting has to stop. That the result is unique needs one more fact, which Euclid knew: if a prime <em>p</em> divides <em>ab</em>, then <em>p</em> divides <em>a</em> or <em>p</em> divides <em>b</em>.</p>
          <p>Suppose <em>p</em> does not divide <em>a</em>. Then their greatest common divisor is 1, and Euclid’s algorithm finds whole numbers with <em>px</em> + <em>ay</em> = 1. Multiply by <em>b</em>: <em>pbx</em> + <em>aby</em> = <em>b</em>. The prime divides both terms on this side, so it divides <em>b</em>.</p>
          <p>Now if two products of primes are equal, the first prime of one must divide some prime of the other, so the two are the same prime. Cancel it and repeat. Gauss gave the first full statement and proof in 1801.</p>
        </Drawer>
      </Part>

      <Part
        title="Numbers That Factor Twice"
        intro={<>Add the square root of −5 to the whole numbers and allow every sum <em>x</em> + <em>y</em>√−5. Now 6 breaks up in two unrelated ways. Drag to other numbers, then change the root.</>}
        demo={<WhereItFails />}
        minHeight={820}
      >
        <Fact kind="Example">
          6 = 2 · 3 = (1 + √−5)(1 − √−5), and none of these four factors can be split any further.
        </Fact>
        <Prose>
          The norm <em>x</em>² + 5<em>y</em>² shows why. The norm of a product is the product of the norms. The numbers 2 and 3 have norms 4 and 9, and to split them you would need something of norm 2 or 3. No whole <em>x</em> and <em>y</em> give either.
        </Prose>
        <Drawer title="Mending it">
          <p>In 1847 Gabriel Lamé announced a proof of Fermat’s last theorem that assumed unique factorisation for numbers of this kind. Ernst Kummer had already shown that it fails, and he had found a repair. He added ideal numbers, which let the two factorisations be broken up further until they agree. Richard Dedekind turned them into the ideals used today.</p>
          <p>For which square roots does ordinary factorisation survive? If the fractions such as (1 + √−3) ⁄ 2 that behave like whole numbers are allowed in, exactly nine negative roots work: √−1, √−2, √−3, √−7, √−11, √−19, √−43, √−67 and √−163. Gauss had listed them. Kurt Heegner proved the list complete in 1952, but was not believed until Alan Baker and Harold Stark gave proofs in 1966 and 1967.</p>
        </Drawer>
      </Part>

      <Part
        title="A Gap in the Floor"
        intro={<>Euclid’s fact rests on division with a small remainder. Here is what that needs: discs of radius 1 around the whole points must cover the plane. Raise <em>d</em> and watch gaps open. Drag the quotient into one.</>}
        demo={<DiscsCoverThePlane />}
        minHeight={760}
      />

      <Closing
        points={[
          'Every whole number above 1 is a product of primes in exactly one way.',
          'The proof depends on this: a prime that divides a product divides one of its factors.',
          'Among the numbers x + y√−5, the number 6 has two different factorisations.',
          'When division always leaves a smaller remainder, factorisation is unique.',
        ]}
      >
        <LessonLink slug="euclidean">The Euclidean Algorithm</LessonLink> for the division behind it, <LessonLink slug="gaussian-integers">Gaussian Integers</LessonLink> for a ring where it works, <ModuleLink href="/fermats-last-theorem/when-factoring-fails">When Factoring Fails</ModuleLink> for Kummer and Fermat, <ModuleLink href="/abc-conjecture">The abc Conjecture</ModuleLink> for primes on both sides of a sum, and <ModuleLink href="/rings-and-fields/unique-factorization">Rings and Fields</ModuleLink> for the general theory.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
