import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { LemoinesComet } from '@/components/Goldbach/Cousins/LemoinesComet';
import { GaussianSplit } from '@/components/Goldbach/Cousins/GaussianSplit';
import { SplitAnyPolynomial } from '@/components/Goldbach/Cousins/SplitAnyPolynomial';
import { PolynomialsModP } from '@/components/Goldbach/Cousins/PolynomialsModP';

export const metadata: Metadata = {
  title: 'Goldbach’s Cousins: Lemoine, Gaussian Integers and Polynomials | Goldbach’s Conjecture | MathAtlas',
  description: 'Ask Goldbach’s question for p + 2q, for Gaussian integers and for polynomials, where one version has a short proof you can carry out.',
};

export default function CousinsOfTheConjecturePage() {
  return (
    <GoldbachConjecturePageLayout slug="cousins-of-the-conjecture">
      <Opening title="Cousins of the Conjecture">
        Change the numbers and Goldbach’s question changes character. For odd numbers and for the complex plane it stays open. For polynomials it can be easy, or hard, or finished, depending on the coefficients you allow.
      </Opening>

      <Part
        title="Lemoine: a Prime Plus Twice a Prime"
        intro={<>Odd numbers above 5 are sums of three primes. Ask for two of the three to be equal and you have a much harder question.</>}
        demo={<LemoinesComet />}
        minHeight={800}
      />

      <Part
        title="Goldbach in the Plane"
        intro={<>The numbers a + bi, with a and b whole, have primes of their own. Pick an even target and split it. Two primes and their sum make a parallelogram.</>}
        demo={<GaussianSplit />}
        minHeight={900}
      >
        <Drawer title="Which Gaussian integers are prime, and which are even?">
          <p>If neither a nor b is zero, a + bi is prime exactly when a² + b² is an ordinary prime. On the axes, only primes with remainder 3 mod 4 survive. For instance 5 = (2 + i)(2 − i) falls apart.</p>
          <p>The part of 2 is played by 1 + i. A Gaussian integer is even when 1 + i divides it, which happens exactly when a + b is an ordinary even number.</p>
        </Drawer>
      </Part>

      <Part
        title="Polynomials, Where It Is Easy"
        intro={<>A polynomial is prime, or irreducible, when it cannot be factored into smaller ones. With whole-number coefficients, Goldbach’s question has a proof short enough to run. Choose any polynomial.</>}
        demo={<SplitAnyPolynomial />}
        minHeight={760}
      >
        <Fact kind="Theorem" name="Hayes, 1965">
          Every polynomial of degree 1 or more with whole-number coefficients is a sum of two irreducible polynomials of the same degree.
        </Fact>
      </Part>

      <Part
        title="Polynomials, Where It Is Hard"
        intro={<>Do arithmetic with coefficients mod a prime and there are only finitely many polynomials of each degree. That brings back the competition for primes, and with it the real difficulty.</>}
        demo={<PolynomialsModP />}
        minHeight={800}
      >
        <Prose>
          For three irreducible polynomials, Gove Effinger and David Hayes settled every case in 1991, over every finite field, with a short list of exceptions. For two, Will Sawin and Mark Shusterman’s work of 2022 covers all large degrees when the number of coefficients is a large enough power of an odd prime. They were after twin primes, and note that the same proof handles Goldbach. <ModuleLink href="/twin-primes/twins-in-other-worlds">Twins in Other Worlds</ModuleLink> tells that story. For coefficients mod 2, a preprint of December 2026 by the “Our Goldbach” project claims every large degree, for targets that pass the test in the demo. We have not found a check of it by a named outsider.
        </Prose>
      </Part>

      <Closing
        points={[
          'Lemoine’s conjecture, an odd number as p + 2q, is open and implies the three-primes theorem.',
          'Gaussian integers have their own even numbers, primes and Goldbach conjecture. It is open too.',
          'With whole-number coefficients, every polynomial is a sum of two irreducible ones, by Eisenstein’s criterion.',
          'Over certain finite fields the two-prime question is settled, by getting round the parity barrier with geometry.',
        ]}
      >
        <Link href="/goldbach-conjecture/goldbachs-comet" className={LINK}>Goldbach’s Comet</Link> for the original, <ModuleLink href="/rings-and-fields/polynomial-rings">Polynomial Rings</ModuleLink> for factoring polynomials, and <Link href="/goldbach-conjecture/the-parity-barrier" className={LINK}>The Parity Barrier</Link> for the obstacle that was overcome.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
