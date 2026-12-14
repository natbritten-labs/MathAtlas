import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CollatzConjecturePageLayout } from '@/components/CollatzConjecture/CollatzConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { OtherStarts } from '@/components/CollatzConjecture/BeyondTheIntegers/OtherStarts';
import { TwoAdic } from '@/components/CollatzConjecture/BeyondTheIntegers/TwoAdic';
import { CollatzFractal } from '@/components/CollatzConjecture/BeyondTheIntegers/CollatzFractal';

export const metadata: Metadata = {
  title: 'Beyond the Integers | The Collatz Conjecture | MathAtlas',
  description:
    'The Collatz map on negative numbers, fractions with odd denominators, the 2-adic integers (where it becomes a shift) and the complex plane, with the Collatz fractal drawn live.',
};

const LINK = 'text-module hover:underline';

export default function BeyondTheIntegersPage() {
  return (
    <CollatzConjecturePageLayout slug="beyond-the-integers">
      <PageHeader title="Beyond the Integers" theme="blue">
        <p>
          The rule “halve an even number, send an odd n to (3n + 1)/2” makes sense well beyond the positive integers. On negative numbers it has more cycles than one. On fractions
          with odd denominators it has cycles of every length. On the 2-adic integers, infinite binary expansions, it turns into the simplest map there is: deleting the last digit.
          And a smooth version of it, run on complex numbers, draws a fractal. None of these settle the conjecture, but each shows which features of it are special to the
          positive integers.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Negative Numbers and Fractions"
          theme="blue"
          description={
            <p>
              Start at a negative number, or at a fraction whose denominator is odd, and follow the same rule. Then take a census of every start with a given denominator.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <OtherStarts />
        </ClientOnly>
        <p className="text-sm text-muted-foreground">
          On the negative integers T has three known cycles: −1 on its own, −5 → −7 → −10, and an eleven-step cycle through −17 whose lowest point is −136. Writing n = −m turns
          T(n) = (3n + 1)/2 into −(3m − 1)/2, so the negative integers under 3n + 1 are the positive integers under 3n − 1, met in{' '}
          <Link href="/collatz-conjecture/other-rules" className={LINK}>
            Other Rules
          </Link>
          . Whether every negative start ends in one of these three cycles is open, just as the original question is.
        </p>
        <Theorem accent="blue" kind="Theorem" name="every parity pattern has a rational cycle">
          For every finite pattern of parities, with N steps of which K are odd, exactly one rational number x repeats that pattern for ever: x = S/(2ᴺ − 3ᴷ), where S depends
          only on the pattern. Its denominator is odd, so x lies among the numbers T acts on.
        </Theorem>
        <DeepDive title="Lagarias and the rational cycles" accentColor="blue">
          <p>
            The formula is the cycle equation from{' '}
            <Link href="/collatz-conjecture/the-hunt-for-cycles" className={LINK}>
              The Hunt for Cycles
            </Link>
            , read the other way round: instead of asking which patterns give a whole number, accept every answer. A fraction p/q stays a fraction with the same denominator
            under T, because T(p/q) = T<sub>q</sub>(p)/q with T<sub>q</sub>(p) = p/2 or (3p + q)/2. So the cycles with denominator q are the integer cycles of the map T<sub>q</sub>, the census above.
          </p>
          <p>
            Jeffrey Lagarias studied these maps in “The set of rational cycles for the 3x + 1 problem” (<em>Acta Arithmetica</em> 56, 1990). He conjectured that every T<sub>q</sub>, for q
            coprime to 6, has a cycle of numerators sharing no factor with q, which is a genuinely new rational cycle. He proved that infinitely many q have at least q<sup>1 − ε</sup>{' '}
            such cycles of period at most log q, and that infinitely many q have none of period shorter than q<sup>1/3</sup>. Rational cycles are plentiful, and the positive
            integers, with their single known cycle, are the exception.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The 2-adic Integers"
          theme="blue"
          description={
            <p>
              Every number above has a binary expansion that runs off to the left: −1 is …1111 and 1/3 is …101011. Its last k digits decide its first k parities. Change the
              precision, pick a number, and test on every residue at once that the parities form a bijection that turns T into a shift.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <TwoAdic />
        </ClientOnly>
        <Theorem accent="blue" kind="Theorem" name="Terras 1976; Lagarias 1985">
          Let Q send a 2-adic integer x to its parity vector Q(x) = v₀ + 2v₁ + 4v₂ + …, where vⱼ is the parity of Tʲ(x). Then Q is a bijection on each level mod 2ᵏ, and on the
          2-adic integers it is a measure-preserving homeomorphism with Q(T(x)) = σ(Q(x)), where σ is the shift, deleting the last binary digit.
        </Theorem>
        <p className="text-sm text-muted-foreground">
          So on the 2-adic integers T is the shift in disguise, and inherits its properties: Lagarias showed in “The 3x + 1 problem and its generalizations” (<em>American
          Mathematical Monthly</em> 92, 1985) that T is measure-preserving and strongly mixing, hence ergodic. Daniel Bernstein (1994) gave an explicit formula for the inverse
          map Φ = Q⁻¹, and Bernstein and Lagarias (1996) showed that Φ, reduced mod 2ᵏ, is a permutation of order 2ᵏ⁻⁴ for k ≥ 6; the demo measures that order directly.
        </p>
        <DeepDive title="Why the shift says nothing about whole numbers" accentColor="blue">
          <p>
            The positive integers have measure zero among the 2-adic integers, so statements that hold for almost every 2-adic integer, like mixing, say nothing about them.
            What the conjugacy does give is a translation of the problem. If n reaches 1, its parity vector ends in 1, 0, 1, 0, … for ever, and Q(n) is a rational with
            denominator 3, like the fixed point 1/3. If n entered another cycle, Q(n) would be some other rational. And if the orbit of n grew for ever, its parity vector
            could never become periodic, because a periodic tail would make a later term the unique rational of that pattern, a cycle. So Q(n) would be a 2-adic integer that
            is not rational. The conjecture becomes a question about which 2-adic integers Q sends the positive integers to, and that question is as hard as the original.
          </p>
          <p>
            For the 2-adic numbers themselves, their absolute value and why −1 = …1111, see <ModuleLink href="/p-adic-numbers/what-are-p-adic-numbers">p-adic Numbers</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Collatz Fractal"
          theme="blue"
          description={
            <p>
              Replace “is n even” with a cosine, and the map makes sense for every real and complex number. Colour each point by how quickly its orbit escapes; zoom by clicking.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <CollatzFractal />
        </ClientOnly>
        <Formula>f(z) = z + ¼ − ((2z + 1)/4)·cos πz</Formula>
        <p className="text-sm text-muted-foreground">
          Since cos πn is 1 for even n and −1 for odd n, f(n) is n/2 or (3n + 1)/2: f agrees with T on every integer. Marc Chamberland studied f on the real line in “A continuous
          extension of the 3x + 1 problem to the real line” (<em>Dynamics of Continuous, Discrete and Impulsive Dynamical Systems</em> 2, 1996). On an interval from about 0.278
          to 2.446 almost every point is attracted to one of two cycles, the familiar 1 ↔ 2 and a second one near 1.193 ↔ 2.139, and he showed that any other cycle of 3n + 1 on
          the positive integers would be an attracting cycle of f.
        </p>
        <DeepDive title="Letherman, Schleicher and Wood: every integer a critical point" accentColor="blue">
          <p>
            Simon Letherman, Dierk Schleicher and Reg Wood took the complex route in “On the 3x + 1 problem and holomorphic dynamics” (<em>Experimental Mathematics</em> 8,
            1999). They studied a family of entire functions agreeing with T on the integers and having every integer as a critical point; the simplest is
          </p>
          <Formula>f₀(z) = z/2 + (z + ½)·(1 − cos πz)/2 + (1/π)·(½ − cos πz)·sin πz,</Formula>
          <p>
            the second map in the demo. Because the integers are critical, each sits inside a Fatou component, a region where the dynamics is tame. They showed that no two
            integers share a component, except possibly −1 and −2, and that 3n + 1 has a divergent orbit exactly when f₀ has a wandering domain, a component whose forward
            images never repeat, containing an integer. In the theory of holomorphic dynamics, wandering domains are what a famous theorem of Sullivan rules out for
            polynomials and rational maps; for entire functions like f₀ they can exist, and the question of whether this one has any is again the conjecture. For Julia sets
            and escape-time pictures in general, see <ModuleLink href="/fractals/julia">Fractals: Julia Sets</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>On the negative integers T has three known cycles, through −1, −5 and −17; this is the 3n − 1 problem with the signs flipped.</li>
          <li>Every parity pattern is repeated by exactly one rational with odd denominator, so rational cycles exist of every length (Lagarias 1990).</li>
          <li>On the 2-adic integers, the parity vector map Q is a bijection that turns T into the shift; T is measure-preserving and strongly mixing (Lagarias 1985).</li>
          <li>The positive integers have 2-adic measure zero, so none of this decides the conjecture, but it restates it: a divergent orbit means an irrational Q(n).</li>
          <li>Smooth extensions to the real line and the complex plane (Chamberland 1996; Letherman, Schleicher and Wood 1999) turn the question into one about attracting cycles and wandering domains.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/collatz-conjecture/parity-vectors" className={LINK}>
            Parity Vectors
          </Link>{' '}
          for Terras’s theorem on the integers,{' '}
          <Link href="/collatz-conjecture/the-hunt-for-cycles" className={LINK}>
            The Hunt for Cycles
          </Link>{' '}
          for the cycle equation, <ModuleLink href="/p-adic-numbers">p-adic Numbers</ModuleLink> for the 2-adic integers, and{' '}
          <ModuleLink href="/fractals">Fractals</ModuleLink> for escape-time pictures.
        </p>
      </SummaryCard>
    </CollatzConjecturePageLayout>
  );
}
