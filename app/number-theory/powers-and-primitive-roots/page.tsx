import React from 'react';
import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/NumberTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PowerOrbits } from '@/components/NumberTheory/Powers/PowerOrbits';
import { FermatLittleTheoremVerifier } from '@/components/NumberTheory/Powers/FermatLittleTheoremVerifier';
import { RepeatingDecimalWheel } from '@/components/NumberTheory/Powers/RepeatingDecimalWheel';
import { ModularExponentiationDemo } from '@/components/NumberTheory/Powers/ModularExponentiationDemo';

export const metadata: Metadata = {
  title: 'Fermat’s Little Theorem, Primitive Roots and Repeating Decimals | Number Theory | MathAtlas',
  description: 'Watch powers run in equal loops, prove Fermat’s little theorem with necklaces, turn a ring of decimal digits and find the last digits of enormous powers.',
};

export default function PowersPage() {
  return (
    <NumberTheoryPageLayout slug="powers-and-primitive-roots">
      <Opening title="Powers and Primitive Roots">
        Start at 1 on a clock and keep multiplying by the same number. There are only so many hours, so sooner or later you come back. The length of that loop is one of the most useful quantities in number theory. It explains why 1 / 7 is 0.142857 repeating, and it finds the last digits of numbers far too long to write down.
      </Opening>

      <Part
        title="Everything Runs in Loops"
        intro={<>Every number is multiplied at the same moment, and each runs round its own loop. Change the multiplier and the clock, and compare the loops with one another.</>}
        demo={<PowerOrbits />}
        minHeight={860}
      >
        <Fact kind="Theorem" name="Fermat 1640, Euler 1763">
          If <em>a</em> and <em>m</em> have no common factor, then <em>a</em><sup>φ(<em>m</em>)</sup> ≡ 1 (mod <em>m</em>), where φ(<em>m</em>) counts the numbers from 1 to <em>m</em> with no factor in common with <em>m</em>. For a prime <em>p</em> this says <em>a</em><sup><em>p</em>−1</sup> ≡ 1 (mod <em>p</em>).
        </Fact>
        <Prose>
          All the loops have the same length, because each one is the loop through 1 multiplied by a fixed number. A primitive root puts everything in a single loop. Gauss proved in 1801 that every prime has one.
        </Prose>
      </Part>

      <Part
        title="A Proof Made of Beads"
        intro={<>Make every string of <em>p</em> beads in a few colours and join the ends. Turning a necklace gives <em>p</em> different strings, unless it is all one colour. Count them, and try a number of beads that is not prime.</>}
        demo={<FermatLittleTheoremVerifier />}
        minHeight={860}
      />

      <Part
        title="Why Decimals Repeat"
        intro={<>The digits of 1 / <em>n</em> sit on the ring. Inside are the remainders of the long division. Drag the ring to read 2 / <em>n</em>, 3 / <em>n</em> and others from the same digits.</>}
        demo={<RepeatingDecimalWheel />}
        minHeight={1060}
      >
        <Drawer title="How often is the block as long as possible?">
          <p>In 1927 Emil Artin guessed that 10 is a primitive root for a fixed share of all primes, about 37.4%. The same share holds for most other bases. For some, such as 5 and 13, a correction found later is needed.</p>
          <p>In 1967 Christopher Hooley proved it on the assumption that a version of the Riemann hypothesis holds for certain number fields. Without assuming that, Roger Heath-Brown showed in 1986 that at least one of 2, 3 and 5 is a primitive root for infinitely many primes, though his proof does not say which.</p>
          <p>On 12 December 2026 OpenAI released a proof, written in Lean, of the Riemann hypothesis for the Dedekind zeta functions of all number fields. That includes the ones Hooley needed, so if the proof stands, Artin’s guess, with its correction, follows from his theorem.</p>
          <p>Status on 25 December 2026: Lean proof, re-checked independently, not yet refereed. Andrew Sutherland of MIT, who had no part in the work, ran it again and compared its statement with the one in the public Formal Conjectures collection. He leaves open whether the accompanying papers say the same.</p>
        </Drawer>
      </Part>

      <Part
        title="The Last Digits of Enormous Powers"
        intro={<>To reach the hundredth power you do not need a hundred multiplications. Square, square again, and multiply once more where the binary digits say so. Here are the last twelve digits of a number with 41 million.</>}
        demo={<ModularExponentiationDemo />}
        minHeight={860}
      />

      <Closing
        points={[
          'On a clock of m hours, multiplying by a number that shares no factor with m splits the hours into loops of equal length.',
          'For a prime p, raising to the power p − 1 always gives 1, except for multiples of p.',
          'The decimal of 1 / p repeats after a number of digits that divides p − 1.',
          'Repeated squaring reaches a power with a million-digit exponent in a few million steps.',
        ]}
      >
        <LessonLink slug="testing-and-factoring">Primality and Factoring</LessonLink> for Fermat’s theorem as a test, <ModuleLink href="/group-theory/subgroups-and-cosets">Subgroups and Cosets</ModuleLink> for why the loops are equal, <ModuleLink href="/cryptography/agreeing-in-public">Agreeing in Public</ModuleLink> for secrets built on powers, and <ModuleLink href="/riemann-hypothesis/the-family">The Family</ModuleLink> for the wider Riemann hypothesis.
      </Closing>
    </NumberTheoryPageLayout>
  );
}
