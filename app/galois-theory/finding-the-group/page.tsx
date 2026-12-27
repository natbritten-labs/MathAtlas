import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { GroupFinder } from '@/components/GaloisTheory/Finder/GroupFinder';
import { SuspectsList } from '@/components/GaloisTheory/Finder/SuspectsList';
import { TrinomialMap } from '@/components/GaloisTheory/Finder/TrinomialMap';

export default function FindingTheGroupPage() {
  return (
    <GaloisTheoryPageLayout slug="finding-the-group">
      <Opening title="Finding the Group">
        You are given an equation such as x<sup>5</sup> − 5x + 12 = 0. What is its Galois group? You cannot try out all rules between the solutions, for there are infinitely many. There are two good ways: a proof with one clever expression at a time, and a hunt with prime numbers.
      </Opening>

      <DemoSection title="Any Equation You Like" try="Type a polynomial of degree up to 5. Then follow the way down from the group of all orders." demo={<GroupFinder />} minHeight={1500}>
        <Prose>
          Start with all shuffles. Ask of a smaller group H: do all permitted shuffles lie in it? To find out, take an expression in the solutions that exactly the members of H leave alone. Under all shuffles it takes several values. They are the solutions of an equation with fractions as coefficients, called a <strong>resolvent</strong>. If one of the values is itself a fraction, the group lies in H or in one of its conjugates. If none is, it does not.
        </Prose>
        <Result
          name="the test with a resolvent"
          statement={<>Let E be an expression in the solutions with whole coefficients that exactly the members of a subgroup H of S<sub>n</sub> leave alone, and suppose that its values under all shuffles are different numbers. Then the Galois group lies in H exactly when the value of E is a fraction.</>}
        >
          <p>If the Galois group lies in H, every automorphism leaves the value of E alone. By the fundamental theorem only fractions are left alone by all of them.</p>
          <p>If the value of E is a fraction, no automorphism moves it. An automorphism g outside H would turn E into a different value, as the values are all different. So there is none.</p>
        </Result>
        <Drawer title="How the computer can be sure">
          <p>For a polynomial with whole coefficients and first coefficient 1, the resolvent has whole coefficients too. The computer finds the solutions to hundreds of digits, multiplies the resolvent out, and rounds. As the true coefficients are whole numbers and the error is known to be far below one half, rounding gives them exactly. Then it tests for whole solutions with exact arithmetic.</p>
          <p>If two values of the expression happen to be equal, another expression is tried. Richard Stauduhar published this method in 1973. Computer algebra systems still use refined versions of it, for far higher degrees than five.</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="The Suspects" try="Raise the number of primes, and watch suspects drop out. Compare the bars with the white marks." demo={<SuspectsList />} minHeight={1450}>
        <Prose>
          Now look at the equation modulo a prime. Modulo 7, say, x<sup>4</sup> − 2 splits into pieces of certain degrees. Leave out the few primes at which solutions fall together. For the others, the degrees of the pieces are the lengths of the rings of some member of the group. So if you ever see the pieces 3 + 1, the group has a member that turns three solutions and leaves one in place. Any suspect without such a member is out.
        </Prose>
        <Prose>
          A theorem of Nikolai Chebotarev from 1922 says more. In the long run, each kind of splitting is as frequent among the primes as it is among the members of the group. So the primes draw a portrait of the group. The portrait never proves that the group is small, because a new kind of splitting could still turn up. But it tells you what to try to prove.
        </Prose>
      </DemoSection>

      <DemoSection title="A Map of Quintics" try="Walk to the disc or a triangle. Then see how lonely they are." demo={<TrinomialMap />} minHeight={1250}>
        <Prose>
          Here every square is an equation x<sup>5</sup> + ax + b = 0. Almost all have the full group of 120. Equations that roots can solve are rare. They can be listed by a formula, which Blair Spearman and Kenneth Williams found in 1994.
        </Prose>
        <Drawer title="Most equations have the largest group">
          <p>David Hilbert proved in 1892 that for each n there are polynomials of degree n with the full group S<sub>n</sub>, and in a precise sense they are the rule. Bartel van der Waerden asked how rare the exceptions are among all polynomials of degree n with whole coefficients up to H in size and first coefficient 1. The simplest exceptions are those that have 0 as a solution, a share of about 1/H.</p>
          <p>He conjectured in 1936 that the others do not add up to more than this order of size. Manjul Bhargava announced a proof in 2021, and it was published in the Annals of Mathematics in 2025.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>One expression that only the members of H leave alone decides whether the group lies in H.</>,
        <>Primes show which kinds of members the group has, and how common they are.</>,
        <>Most equations have every shuffle in their group. The interesting ones have to be looked for.</>,
      ]}>
        <Link href="/galois-theory/symmetry-hidden-in-coefficients" className={LINK}>Symmetry Hidden in the Coefficients</Link> for values of expressions, <Link href="/galois-theory/frontiers" className={LINK}>Inverse Galois and Frontiers</Link> for groups that are hard to hit, <ModuleLink href="/langlands-program/reciprocity">Reciprocity</ModuleLink> for primes and splitting, <ModuleLink href="/langlands-program/a-law-without-a-modulus">A Law Without a Modulus</ModuleLink> for equations whose primes follow no simple pattern, and <ModuleLink href="/number-theory/quadratic-residues">Quadratic Residues</ModuleLink> for the pattern in degree two.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
