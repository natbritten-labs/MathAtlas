import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FloatExplorerDemo } from '@/components/HowComputersWork/FloatingPoint/FloatExplorerDemo';
import { PointOnePlusPointTwoDemo } from '@/components/HowComputersWork/FloatingPoint/PointOnePlusPointTwoDemo';
import { SpacingDemo } from '@/components/HowComputersWork/FloatingPoint/SpacingDemo';
import { FailuresDemo } from '@/components/HowComputersWork/FloatingPoint/FailuresDemo';

export const metadata: Metadata = {
  title: 'Floating Point | How Computers Work | MathAtlas',
  description:
    'Flip the bits of an IEEE 754 number, add 0.1 and 0.2 bit by bit, watch the gaps between floats grow, and work through the Patriot missile clock drift and Ariane 5’s first flight.',
};

const LINK = 'text-module hover:underline';

export default function FloatingPointPage() {
  return (
    <HowComputersWorkPageLayout slug="floating-point">
      <PageHeader title="Floating Point" theme="purple">
        <p>
          Integers in a computer are exact until they overflow (see{' '}
          <Link href="/how-computers-work/bits-and-binary" className={LINK}>
            Bits and Binary
          </Link>
          ). Real numbers cannot be: most have infinitely many digits. Floating point keeps a fixed number of significant bits and a separate exponent, like scientific notation in
          base 2, so one format covers both the width of an atom and the distance to a star with the same relative precision. The rules are the IEEE 754 standard, first published
          in 1985 and shaped above all by William Kahan, and every number on this page is computed bit-exactly to them.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Inside a Float"
          theme="purple"
          description={<p>Tap any bit to flip it, or type a value. Try the buttons for the special cases at the edges of the format.</p>}
        />
        <ClientOnly minHeight={640}>
          <FloatExplorerDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A float has three fields. The sign bit says + or −. The exponent field holds e, an unsigned number, and the true exponent is e minus a fixed bias (15, 127 or 1023), so
          that small and large exponents can be compared like integers. The fraction field holds the bits after the binary point of a significand 1.f; the leading 1 is implied. An
          exponent field of all zeros means a subnormal number (0.f, no hidden 1) or zero; all ones means infinity or NaN. binary32 has 24 significant bits, about 7 decimal digits;
          binary64 has 53, about 16.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Why 0.1 + 0.2 Is Not 0.3"
          theme="purple"
          description={
            <p>
              Each input is rounded when it is stored, and the sum is rounded once more. The number line shows the result, its neighbouring floats, the exact sum of the stored
              inputs (amber) and the true answer (green). Change the format, the operation and the rounding mode.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <PointOnePlusPointTwoDemo />
        </ClientOnly>
        <TheoremProof
          kind="Rule"
          name="IEEE 754 correct rounding"
          accent="purple"
          statement={
            <>
              The result of +, −, × and ÷ (and square root) is the exact result rounded to the format. With round to nearest and p significant bits, if no overflow or underflow
              occurs, fl(a ∘ b) = (a ∘ b)(1 + δ) with |δ| ≤ 2<sup>−p</sup>.
            </>
          }
        >
          <p>
            Let x = a ∘ b be the exact result, with 2<sup>E</sup> ≤ |x| &lt; 2<sup>E+1</sup>. In that range the floats are evenly spaced, 2<sup>E−p+1</sup> apart, so the nearest
            one is at most half a gap away:
          </p>
          <Formula>
            |fl(x) − x| ≤ 2<sup>E−p</sup> ≤ 2<sup>−p</sup> |x|.
          </Formula>
          <p>
            Dividing by |x| gives the bound. For binary64, p = 53 and 2<sup>−53</sup> ≈ 1.1 × 10<sup>−16</sup>. Each operation is nearly perfect; errors come from the inputs not
            being representable, as with 0.1, and from long chains of operations whose small errors add up or get magnified.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Gaps Grow"
          theme="purple"
          description={
            <p>
              The first view plots the gap between neighbouring floats against their size: a staircase that doubles at every power of two. The second subtracts 1 from 1 + 10
              <sup>−k</sup> and measures what survives.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <SpacingDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The gap is called one unit in the last place, an ulp. Relative to the number it is always between 2<sup>−p</sup> and 2<sup>−p+1</sup>, so floats are like decimal numbers
          written to a fixed count of significant figures. Subtracting two nearly equal numbers keeps every digit they disagree in and none of the digits they shared, so an error
          that was tiny relative to the inputs can be huge relative to the difference. This is catastrophic cancellation, and the usual cure is to rearrange the formula so the
          subtraction never happens: for example, computing (1 − cos x) as 2 sin²(x/2).
        </p>
        <DeepDive title="Sterbenz’s lemma, and why subnormals exist" accentColor="purple">
          <p>
            If y/2 ≤ x ≤ 2y, then x − y is exactly representable, so floating-point subtraction of nearby numbers is exact (Pat Sterbenz, 1974). The cancellation demo shows that
            this exactness is no comfort: the subtraction is perfect, but it is perfectly faithful to inputs that were already rounded.
          </p>
          <p>
            Without subnormals, the gap between 0 and the smallest normal number would be far wider than the gaps just above it, and x − y could round to 0 when x ≠ y. IEEE 754’s
            gradual underflow, championed by Kahan against strong opposition, fills that gap evenly, so x − y = 0 exactly when x = y. Kahan received the Turing Award in 1989 for
            his work on floating-point computation.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Two Real Failures"
          theme="purple"
          description={<p>Choose a story. The Patriot clock errors are recomputed from the binary expansion of 1/10 and checked against the GAO report’s table; the range-gate shifts are quoted from that table.</p>}
        />
        <ClientOnly minHeight={620}>
          <FailuresDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          On 25 February 1991, during the Gulf War, a Patriot missile battery at Dhahran, Saudi Arabia, failed to track an incoming Scud missile, which struck an Army barracks and
          killed 28 American soldiers. The US General Accounting Office (report GAO/IMTEC-92-26, February 1992) traced it to the system’s clock. Time was counted in tenths of a
          second as an integer and converted to seconds in 24-bit registers, and the binary value of 1/10 used for the conversion was chopped. Robert Skeel’s analysis (SIAM News,
          July 1992) shows the stored value kept 23 bits after the binary point, about 0.000000095 too small. That is a relative error of about one part in a million, but the
          battery had run for about 100 hours, 3.6 million ticks, and the error had grown to a third of a second. Skeel also explains why it mattered: the tracking software
          subtracted two times, one converted the old way and one by a corrected routine that had been added to only some places in the code, so the errors did not cancel.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          On 4 June 1996 the first Ariane 5 rocket lost its guidance about 37 seconds after main engine ignition (about 30 seconds after lift-off) and broke up two seconds later. The Inquiry Board chaired by Jacques-Louis Lions (report of 19 July
          1996) found that the inertial reference software, reused from Ariane 4, converted a 64-bit floating-point value related to the horizontal velocity, the horizontal bias
          BH, to a 16-bit signed integer. Of seven such conversions at risk, four had been protected; BH was left unprotected because on Ariane 4’s trajectory it could not grow
          that large. Ariane 5 built up horizontal velocity about five times faster. The conversion raised an Operand Error, the computers shut down, and the function that failed
          served no purpose after lift-off at all.
        </p>
        <DeepDive title="What the two failures have in common" accentColor="purple">
          <p>
            Neither was a bug in the arithmetic: the hardware did exactly what it was told. Both were assumptions about range and precision that were true when the code was written
            and false where it was used: a battery designed to be moved every few hours that ran for days, and software designed for one rocket that flew on another. The remedies
            are the habits this lesson teaches: know which values your format can hold and how far apart they are, keep error bounds next to the code that relies on them, and
            re-check them when the circumstances change.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>
            A float is a sign, an exponent and a fraction: ±1.f × 2<sup>e − bias</sup>. Most decimals, 0.1 included, cannot be stored exactly.
          </li>
          <li>Each IEEE 754 operation is correctly rounded, with relative error at most 2⁻ᵖ, so 0.1 + 0.2 is off by a single unit in the last place.</li>
          <li>The gaps between floats grow with their size; relative precision stays fixed. Subtracting close numbers exposes earlier errors.</li>
          <li>Real failures come from assumptions about range and precision that stop being true, as at Dhahran in 1991 and on Ariane 5’s first flight in 1996.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/the-alu" className={LINK}>
            The ALU
          </Link>{' '}
          for integer arithmetic and overflow, <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for computations where rounding errors compound, and{' '}
          <ModuleLink href="/algorithms">Algorithms</ModuleLink> for numerical algorithms designed around them.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
