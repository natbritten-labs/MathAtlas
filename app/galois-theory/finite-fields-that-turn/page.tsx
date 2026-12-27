import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { FrobeniusLift } from '@/components/GaloisTheory/Finite/FrobeniusLift';
import { FrobeniusWheel } from '@/components/GaloisTheory/Finite/FrobeniusWheel';
import { SubfieldLadder } from '@/components/GaloisTheory/Finite/SubfieldLadder';

export default function FiniteFieldsThatTurnPage() {
  return (
    <GaloisTheoryPageLayout slug="finite-fields-that-turn">
      <Opening title="Finite Fields That Turn">
        There are fields with only 8 or 9 or 16 numbers, and every one of them has symmetries. You would expect a different group for each. But they are all of one kind: a single turn, repeated. And the turn is something very plain. It raises each number to the power p.
      </Opening>

      <DemoSection title="The Wheel of Powers" try="Pick a number and take its p-th power again and again. How long until you are back?" demo={<FrobeniusWheel />} minHeight={1300}>
        <Prose>
          A field with p<sup>n</sup> members contains the numbers modulo p. Its nonzero members are all powers of one of them, called γ here, so they can stand in a circle. Raising to the power p is called the <strong>Frobenius map</strong>. It keeps products, as any power does. The surprise is that it keeps sums too.
        </Prose>
        <Result
          name="on the symmetries of a finite field"
          statement={<>The field with p<sup>n</sup> members has exactly n automorphisms: the Frobenius map F, done 1, 2, …, n times.</>}
        >
          <p><strong>F is an automorphism.</strong> Multiply out (a + b)<sup>p</sup>. Every term between a<sup>p</sup> and b<sup>p</sup> has a coefficient that p divides, and p is 0 here. So (a + b)<sup>p</sup> = a<sup>p</sup> + b<sup>p</sup>. Only 0 goes to 0, so different numbers go to different numbers, and as the field is finite, all are reached.</p>
          <p><strong>It takes n rounds.</strong> The nonzero numbers form a group with p<sup>n</sup> − 1 members, so x<sup>p<sup>n</sup></sup> = x for all x. This is F done n times. If k rounds were enough, with k smaller than n, the equation x<sup>p<sup>k</sup></sup> = x would have p<sup>n</sup> solutions, more than its degree.</p>
          <p><strong>There are no others.</strong> The field has degree n over the numbers modulo p, and γ generates it. An automorphism is fixed by where it sends γ, which must be one of the at most n solutions of γ’s lowest equation.</p>
        </Result>
      </DemoSection>

      <DemoSection title="Fields Inside Fields" try="Tap a smaller field and find its numbers in the wheel. Then try the field with 64 members." demo={<SubfieldLadder />} minHeight={1300}>
        <Prose>
          The fundamental theorem holds here as well. The group is a ring of n members, and such a ring has one subgroup for each divisor of n. So the field with p<sup>n</sup> members contains one field with p<sup>d</sup> members for each divisor d of n, and no others. The field with 64 members contains those with 8 and 4, but none with 16 or 32.
        </Prose>
        <Prose>
          The members of the smaller field are the numbers that come home after d rounds. In the wheel they sit at equal distances.
        </Prose>
      </DemoSection>

      <DemoSection title="A Turn in the World of Fractions" try="Keep n and change the prime. Watch how the corners are joined, and how the polynomial breaks." demo={<FrobeniusLift />} minHeight={1400}>
        <Prose>
          The turn of a finite field is also the shadow of a symmetry in the world of ordinary numbers. Take the n-th roots of 1. The symmetry that sends each ζ to ζ<sup>p</sup> joins them in rings. Now read the same equation modulo p. It splits into pieces, one for each ring and with the same lengths.
        </Prose>
        <Result
          name="Dedekind’s theorem"
          statement={<>Take a polynomial of degree n with whole coefficients and first coefficient 1, and a prime p modulo which it has no repeated factor. If it splits modulo p into pieces of degrees d<sub>1</sub>, …, d<sub>k</sub>, then its Galois group has a member that turns the solutions in rings of these lengths.</>}
        >
          <p>Let R be everything made from the solutions with whole numbers, + and ×. Pick a largest proper ideal P of R that contains p. Then R/P is a finite field, and the n solutions leave n different remainders in it, as there is no repeated factor.</p>
          <p>Let D be the automorphisms g with g(P) = P. By the Chinese remainder theorem there is a θ in R whose remainder generates the field R/P, and which lies in every other image g(P) of P. The product of all x − g(θ) has whole coefficients. So modulo P its solutions are swapped by the Frobenius map. The remainder of θ<sup>p</sup> is one of them and is not 0, so it is the remainder of some g(θ) that lies outside P.</p>
          <p>Then θ lies outside g<sup>−1</sup>(P), so this image is P itself, and g is in D. It acts on the remainders as the Frobenius map does. That map turns the solutions of each piece in one ring. So g turns the true solutions in the same way.</p>
        </Result>
      </DemoSection>

      <Takeaways points={[
        <>In the arithmetic modulo p, raising to the power p keeps sums as well as products.</>,
        <>The field with p<sup>n</sup> members has a group that is a ring of n, made by this one map.</>,
        <>Each prime leaves a turn in the Galois group of an equation over the fractions.</>,
      ]}>
        <Link href="/galois-theory/finding-the-group" className={LINK}>Finding the Group</Link> for the detective work with primes, <ModuleLink href="/rings-and-fields/finite-fields">Finite Fields</ModuleLink> for building them, <ModuleLink href="/number-theory/powers-and-primitive-roots">Powers and Primitive Roots</ModuleLink> for the wheel modulo p, <ModuleLink href="/langlands-program/galois-representations">Galois Representations</ModuleLink> for what is made of these turns, and <ModuleLink href="/error-correcting-codes/reed-solomon">Reed–Solomon Codes</ModuleLink> for finite fields at work.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
