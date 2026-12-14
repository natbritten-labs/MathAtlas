import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CollatzConjecturePageLayout } from '@/components/CollatzConjecture/CollatzConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { CycleEquation } from '@/components/CollatzConjecture/HuntForCycles/CycleEquation';
import { ContinuedFraction } from '@/components/CollatzConjecture/HuntForCycles/ContinuedFraction';
import { CycleLengthBound } from '@/components/CollatzConjecture/HuntForCycles/CycleLengthBound';
import { CycleSearch } from '@/components/CollatzConjecture/HuntForCycles/CycleSearch';

export const metadata: Metadata = {
  title: 'The Hunt for Cycles | The Collatz Conjecture | MathAtlas',
  description:
    'A Collatz cycle needs 2ᴺ just above 3ᴷ, which ties it to the continued fraction of log₂ 3. The cycle equation solved live, log₂ 3 to thousands of bits, the minimum cycle length from each verification bound, and a live cycle search in your own map.',
};

const LINK = 'text-module hover:underline';

export default function TheHuntForCyclesPage() {
  return (
    <CollatzConjecturePageLayout slug="the-hunt-for-cycles">
      <PageHeader title="The Hunt for Cycles" theme="blue">
        <p>
          The conjecture can fail in two ways: an orbit that climbs for ever, or a <strong>cycle</strong> that never visits 1. Cycles are the better understood of the
          two, because a cycle is an equation. Going round it multiplies by 3 at each odd step and divides by 2 at each step, and the total must come out as exactly 1. So
          a power of 2 must sit just above a power of 3, and how closely 2ᴺ can approach 3ᴷ is a question about the continued fraction of log₂ 3. Combined with the
          computer checks, that question rules out every cycle shorter than hundreds of billions of steps.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Cycle Equation"
          theme="blue"
          description={
            <p>
              Choose a pattern of odd and even steps for the shortcut map T(n) = n/2 or (3n + 1)/2. Exactly one number repeats that pattern for ever, and the page solves
              for it. Usually it is a fraction; the few whole-number answers are the cycles we know.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <CycleEquation />
        </ClientOnly>
        <TheoremProof
          accent="blue"
          kind="Theorem"
          name="the cycle equation"
          statement={
            <>
              Let a pattern of N steps of T have K odd steps, at positions j₁ &lt; j₂ &lt; … &lt; j<sub>K</sub>. The orbit of n follows the pattern and returns to n exactly when
              n·(2ᴺ − 3ᴷ) = S, where S = Σᵢ 3<sup>K−i</sup>·2<sup>jᵢ</sup>. In particular a cycle of positive integers needs 2ᴺ &gt; 3ᴷ.
            </>
          }
        >
          <p>
            One step multiplies by 1/2 or 3/2 and, on an odd step, adds 1/2. After j steps the value is therefore (3<sup>f</sup>·n + S<sub>j</sub>)/2ʲ, where f counts the odd steps so far
            and S<sub>j</sub> is a whole number: an even step leaves S<sub>j</sub> alone, and an odd step at position j replaces S<sub>j</sub> by 3·S<sub>j</sub> + 2ʲ. After all N steps,
          </p>
          <Formula>Tᴺ(n) = (3ᴷ·n + S)/2ᴺ.</Formula>
          <p>
            Setting this equal to n and multiplying by 2ᴺ gives n·(2ᴺ − 3ᴷ) = S. Since 3ᴷ is odd, 2ᴺ − 3ᴷ is odd and non-zero, so there is exactly one solution, a rational
            number with odd denominator. S is positive whenever K ≥ 1, so a positive n needs 2ᴺ &gt; 3ᴷ.
          </p>
        </TheoremProof>
        <DeepDive title="Why 2ᴺ can only just beat 3ᴷ" accentColor="blue">
          <p>
            Multiply the ratios T(x)/x round a cycle. Even steps contribute 1/2 each and an odd step from x contributes (3x + 1)/(2x) = (3 + 1/x)/2. The product is 1, so
          </p>
          <Formula>2ᴺ = ∏ over odd x in the cycle of (3 + 1/x).</Formula>
          <p>
            Each factor lies between 3 and 3 + 1/x<sub>min</sub>, where x<sub>min</sub> is the smallest number in the cycle. Taking logarithms base 2 and dividing by K,
          </p>
          <Formula>log₂ 3 &lt; N/K &lt; log₂ 3 + log₂(1 + 1/(3·x<sub>min</sub>)).</Formula>
          <p>
            If every start up to X₀ is known to reach 1, a cycle avoiding 1 has x<sub>min</sub> &gt; X₀, so N/K is a fraction in a window of width about 1/(3·X₀·ln 2) just above log₂
            3. Fractions with small denominators cannot get that close to an irrational number, so K must be large. Richard Crandall used this in 1978, and Shalom
            Eliahou made it precise in 1993 (Discrete Mathematics 118): with the checks then reaching 2⁴⁰, any non-trivial cycle has at least 17,087,915 elements under T,
            and its size must have the form 301994a + 17087915b + 85137581c with whole numbers a, b, c, b ≥ 1 and ac = 0. Those three numbers are numerators of convergents of log₂
            3.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="log₂ 3 and Its Continued Fraction"
          theme="blue"
          description={
            <p>
              The best fractions p/q for log₂ 3 are its convergents, read from the continued fraction. Each one is a pair of powers 2ᵖ and 3<sup>q</sup> closer than any with a
              smaller q. Raise the precision and the page computes more of them, exactly.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <ContinuedFraction />
        </ClientOnly>
        <p className="text-sm text-muted-foreground">
          Continued fractions, convergents and why they are the best approximations are the subject of{' '}
          <ModuleLink href="/diophantine-approximation/continued-fractions">Diophantine Approximation: Continued Fractions</ModuleLink>. How well log₂ 3 can be approximated
          at all is controlled by Baker’s theory of linear forms in logarithms, which bounds |N log 2 − K log 3| from below; see{' '}
          <ModuleLink href="/diophantine-approximation/linear-forms-in-logarithms">Linear Forms in Logarithms</ModuleLink>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="How Long Must a Cycle Be?"
          theme="blue"
          description={
            <p>
              Slide the verification bound and the page finds the simplest fraction in the window above log₂ 3: the shortest cycle that the checks have not yet ruled out.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <CycleLengthBound />
        </ClientOnly>
        <Theorem accent="blue" kind="Theorem" name="Steiner 1977; Simons and de Weger 2005; Hercher 2023">
          Call a cycle an m-cycle if it rises and falls m times: m runs of odd steps, each followed by a run of even steps. Then 1 → 2 is the only 1-cycle (Steiner), there
          are no non-trivial m-cycles with m ≤ 68 (Simons and de Weger), and none with m ≤ 91 (Hercher).
        </Theorem>
        <DeepDive title="From Steiner’s 1-cycles to Hercher’s 91" accentColor="blue">
          <p>
            Ray Steiner showed in 1977 (Proceedings of the 7th Manitoba Conference on Numerical Mathematics, published in 1978) that the only cycle made of one run of odd steps followed by one
            run of even steps is 1 → 2. For such a cycle the window above is so narrow that N/K must be a convergent of log₂ 3, and Alan Baker’s bounds on linear forms in
            two logarithms cap K from above; checking the convergents in between leaves only the trivial cycle.
          </p>
          <p>
            John Simons proved the same for 2-cycles (Mathematics of Computation, 2005), and Simons and Benne de Weger extended the method to every m ≤ 68 (Acta Arithmetica 117, 2005), then to m ≤
            75 in a 2010 revision using newer verification bounds. Christian Hercher, in “There are no Collatz m-cycles with m ≤ 91” (Journal of Integer Sequences 26,
            2023, article 23.3.5), sharpened the estimates of how much the 1/x terms can add up to and reached m ≤ 91. The same paper shows that once every start up to 3 ×
            2⁶⁹ is checked, a non-trivial cycle needs more than 1.375 × 10¹¹ odd steps. David Barina’s check passed 3 × 2⁶⁹ (that is 1.5 × 2⁷⁰) in November 2023 and reached
            2⁷¹ in January 2025, and his paper records the consequence: a non-trivial cycle would have at least 355,504,839,929 steps of the Collatz map: at least 137,528,045,312 odd steps and 217,976,794,617 halvings.
          </p>
          <p>
            None of this rules out cycles altogether: the window never closes, it only narrows as the checks grow. A proof that there are no non-trivial cycles is still
            open. How far the checks have got is the subject of{' '}
            <Link href="/collatz-conjecture/checking-by-computer" className={LINK}>
              Checking by Computer
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Search Your Own Map"
          theme="blue"
          description={
            <p>
              Change 3n + 1 to an + b and search every start from −R to R for cycles. Negative starts already show that the cycle equation has more whole-number solutions
              than 1 → 2, and other multipliers show how quickly the picture changes.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <CycleSearch />
        </ClientOnly>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>Every pattern of N steps with K odd ones is followed for ever by exactly one number, n = S/(2ᴺ − 3ᴷ), almost always a fraction with an odd denominator.</li>
          <li>A cycle of positive integers needs 2ᴺ just above 3ᴷ, so N/K must be an unusually good approximation to log₂ 3 from above.</li>
          <li>
            The continued fraction of log₂ 3 = [1; 1, 1, 2, 2, 3, 1, 5, 2, 23, 2, 2, 1, 1, 55, …] lists those approximations; it can be computed exactly to any precision.
          </li>
          <li>Each computer check raises the floor: with every start below 2⁷¹ known to reach 1, any other cycle has at least 355,504,839,929 steps.</li>
          <li>There are no non-trivial cycles with up to 91 rises and falls (Hercher 2023), but no proof yet rules out cycles of every shape.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/collatz-conjecture/checking-by-computer" className={LINK}>
            Checking by Computer
          </Link>{' '}
          for the bounds these results depend on,{' '}
          <Link href="/collatz-conjecture/parity-vectors" className={LINK}>
            Parity Vectors
          </Link>{' '}
          for patterns of odd and even steps,{' '}
          <Link href="/collatz-conjecture/beyond-the-integers" className={LINK}>
            Beyond the Integers
          </Link>{' '}
          for the negative and rational cycles, and <ModuleLink href="/diophantine-approximation">Diophantine Approximation</ModuleLink> for how well numbers like log₂ 3 can
          be approximated.
        </p>
      </SummaryCard>
    </CollatzConjecturePageLayout>
  );
}
