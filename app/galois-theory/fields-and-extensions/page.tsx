import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { AdjoinARoot } from '@/components/GaloisTheory/Fields/AdjoinARoot';
import { FieldCalculator } from '@/components/GaloisTheory/Fields/FieldCalculator';
import { ShadowsOfANumber } from '@/components/GaloisTheory/Fields/ShadowsOfANumber';

export default function FieldsAndExtensionsPage() {
  return (
    <GaloisTheoryPageLayout slug="fields-and-extensions">
      <Opening title="Fields and Extensions">
        Start with the fractions. You can add, subtract, multiply and divide, and you never leave them. Now let in one new number, √2. Which others have to come in with it, so that you can still do all four?
      </Opening>

      <DemoSection title="One New Number" try="Drag A and B, and multiply them. Then multiply everything by 3 + 2√2." demo={<AdjoinARoot />} minHeight={1150}>
        <Prose>
          With √2 come all numbers a + b√2, where a and b are fractions. That is already enough. Products stay in, because √2 · √2 is 2. Quotients stay in too, because 1/(a + b√2) is (a − b√2)/(a<sup>2</sup> − 2b<sup>2</sup>), and a<sup>2</sup> − 2b<sup>2</sup> is not 0 unless a and b are.
        </Prose>
        <Prose>
          A set of numbers in which you can add, subtract, multiply and divide by anything but 0 is called a <strong>field</strong>. The fractions are the field ℚ. The new one is written ℚ(√2), said “Q with root two adjoined”. Each of its numbers has a twin, with −√2 in place of √2. The picture uses the number and its twin as two coordinates.
        </Prose>
      </DemoSection>

      <DemoSection title="Calculate Exactly" try={<>Work out 1/(1 + r + r<sup>2</sup>) with r = <sup>3</sup>√2. Then type something of your own.</>} demo={<FieldCalculator />} minHeight={1450}>
        <Prose>
          With <sup>3</sup>√2 you need three parts: a + b·<sup>3</sup>√2 + c·<sup>3</sup>√4. The number of parts is the <strong>degree</strong> of the new field over the old one. So ℚ(√2) has degree 2 and ℚ(<sup>3</sup>√2) has degree 3. Every number of a field of degree n solves an equation of degree at most n with fractions as coefficients: its powers 1, x, x<sup>2</sup>, …, x<sup>n</sup> are n + 1 numbers in a space with n directions, so some combination of them is 0.
        </Prose>
        <Result
          name="on adjoining one number"
          statement={<>Let α solve an equation f(x) = 0 with fractions as coefficients, where f has degree n and does not split over the fractions. Then the numbers c<sub>0</sub> + c<sub>1</sub>α + … + c<sub>n−1</sub>α<sup>n−1</sup> with fractions c<sub>i</sub> form a field, and each of its numbers can be written so in one way only.</>}
        >
          <p><strong>Products stay in.</strong> The equation f(α) = 0 expresses α<sup>n</sup> by lower powers. Use it until no power above n − 1 is left.</p>
          <p><strong>One way only.</strong> If two such sums were equal, their difference would be a polynomial g of degree below n with g(α) = 0. If g is not 0, take the greatest common divisor of f and g. It has fractions as coefficients and is 0 at α, so it is not constant. It divides f and has lower degree. But f does not split.</p>
          <p><strong>Quotients stay in.</strong> Let g(α) be such a sum, not all of its coefficients 0. As before, f and g have no common factor. Euclid’s algorithm for polynomials then gives s and t with s·f + t·g = 1. Put in α: t(α)·g(α) = 1.</p>
        </Result>
      </DemoSection>

      <DemoSection title="Solutions That Cannot Be Told Apart" try="Make an expression that is 0 for one solution and not for another. Then try r^{3} − 9r." demo={<ShadowsOfANumber />} minHeight={1400}>
        <Prose>
          The equation x<sup>3</sup> = 2 has three solutions, one real and two complex. To the eye they are different. But arithmetic with fractions cannot tell them apart: whatever polynomial equation with fractions holds for one of them holds for all three.
        </Prose>
        <Result
          name="solutions of one equation are alike"
          statement={<>Let f be a polynomial with fractions as coefficients that does not split. If g also has fractions as coefficients and is 0 at one solution of f, then it is 0 at all of them.</>}
        >
          <p>The greatest common divisor of f and g has fractions as coefficients, since Euclid’s algorithm only adds, multiplies and divides. It is 0 at the common solution, so it is not constant. As f does not split, the common divisor is f itself, up to a constant factor. So f divides g.</p>
        </Result>
        <Prose>
          Solutions of the same unsplittable equation are called <strong>conjugate</strong>. That they are alike is where symmetry enters. If you replace one of them by another throughout, everything you had proved by arithmetic stays true.
        </Prose>
      </DemoSection>

      <Takeaways points={[
        <>Adjoining a number means letting in just enough others to keep all four operations.</>,
        <>The degree counts how many parts each number of the new field has.</>,
        <>Arithmetic with fractions cannot tell the solutions of an unsplittable equation apart.</>,
      ]}>
        <Link href="/galois-theory/towers-of-fields" className={LINK}>Towers of Fields</Link> for one extension on top of another, <Link href="/galois-theory/galois-group" className={LINK}>The Galois Group</Link> for the symmetry in full, <ModuleLink href="/rings-and-fields/quotient-rings">Quotient Rings</ModuleLink> for making a root out of nothing, <ModuleLink href="/number-theory/gaussian-integers">Gaussian Integers</ModuleLink> for prime numbers among the a + bi, and <ModuleLink href="/number-theory/continued-fractions">Continued Fractions</ModuleLink> for numbers such as 3 + 2√2.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
