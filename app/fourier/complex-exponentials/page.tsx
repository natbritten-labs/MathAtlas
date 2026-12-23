import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { EulerSeries } from '@/components/Fourier/ComplexExponentials/EulerSeries';
import { Phasors } from '@/components/Fourier/ComplexExponentials/Phasors';
import { WindingMachine } from '@/components/Fourier/ComplexExponentials/WindingMachine';

export const metadata: Metadata = {
  title: 'Complex Exponentials | Fourier | MathAtlas',
  description:
    'Build Euler’s formula term by term from the exponential series, watch e to the iθ turn round the circle and a real sine split into two counter-rotating arrows, and wind a signal round the origin to find its frequencies.',
};

const LINK = 'text-module hover:underline';

export default function ComplexExponentialsPage() {
  return (
    <FourierPageLayout slug="complex-exponentials">
      <PageHeader title="Complex Exponentials" theme="purple">
        <p>
          Sines and cosines are awkward to multiply and shift, but turning arrows are easy: to turn an arrow by an angle, multiply it by a complex number of
          size 1. Euler’s formula, e<sup>iθ</sup> = cos θ + i sin θ, says that the exponential function with an imaginary argument is exactly such an arrow,
          and that its shadows are the cosine and the sine. Fourier analysis is written in complex exponentials because, with them, a wave is one arrow, a
          shift in time is a turn, and finding the frequencies in a signal comes down to an average.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Euler’s Formula, Term by Term"
          theme="purple"
          description={
            <p>
              The exponential series 1 + z + z²/2! + z³/3! + … works for complex z as well as real. Put z = iθ and draw the terms head to tail: each is a
              quarter-turn from the last and a factor θ/k longer or shorter. However large θ is, the path spirals in to a point on the unit circle at angle θ.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <EulerSeries />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Euler, 1748"
          statement={
            <>
              For every real θ, e<sup>iθ</sup> = cos θ + i sin θ.
            </>
          }
        >
          <p>
            The powers of i repeat with period four: 1, i, −1, −i. So in Σ (iθ)<sup>k</sup>/k! the even terms are real, with signs +, −, +, …, and the odd
            terms are imaginary with the same alternation:
          </p>
          <Formula>
            e<sup>iθ</sup> = (1 − θ²/2! + θ⁴/4! − …) + i(θ − θ³/3! + θ⁵/5! − …)
          </Formula>
          <p>
            The two brackets are the Taylor series of cos θ and sin θ, which converge for every θ. The series converges absolutely, so splitting it into real
            and imaginary parts is allowed.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Sine Is Two Turning Arrows"
          theme="purple"
          description={
            <p>
              An arrow e<sup>iωt</sup> turns steadily round the circle; its shadow on the horizontal axis is a cosine and on the vertical axis a sine. Switch to
              two arrows: one turning each way, half as long. Their vertical parts cancel, and what is left is a real sine wave.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <Phasors />
        </ClientOnly>
        <Formula>
          cos ωt = (e<sup>iωt</sup> + e<sup>−iωt</sup>)/2,   sin ωt = (e<sup>iωt</sup> − e<sup>−iωt</sup>)/2i
        </Formula>
        <DeepDive title="Why the complex form makes the algebra easy" accentColor="purple">
          <p>
            The exponential turns adding angles into multiplying: e<sup>ia</sup>e<sup>ib</sup> = e<sup>i(a+b)</sup>. Expanding both sides with Euler’s formula
            and comparing real and imaginary parts gives the addition formulas for cos(a + b) and sin(a + b) in one line, with nothing to memorise. Delaying a
            wave e<sup>iωt</sup> by τ multiplies it by the constant e<sup>−iωτ</sup>; differentiating it multiplies it by iω. So a linear system that
            differentiates, delays and adds, such as a circuit, a spring or a filter, sends e<sup>iωt</sup> to a constant multiple of itself. That constant, a
            complex number, records how much the system amplifies the frequency ω (its size) and how far it shifts it (its angle).
          </p>
          <p>
            The electrical engineer Charles Steinmetz made this a working method in 1893, calculating alternating currents with complex numbers rather than
            differential equations. Engineers still call the arrows <em>phasors</em>. The picture of complex numbers as points of a plane, which makes the
            arrows possible, was published by Caspar Wessel in 1799 and by Jean-Robert Argand in 1806.
          </p>
          <p>
            The real sine needs both a +ω and a −ω arrow. That is why the spectrum of a real signal, computed with complex exponentials, is symmetric, with
            a mirror image at negative frequencies; the two halves carry the same information. See{' '}
            <ModuleLink href="/complex-analysis/basics">Complex Analysis: Numbers That Turn</ModuleLink> for the arithmetic of the plane.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Winding a Signal Round the Origin"
          theme="purple"
          description={
            <p>
              Multiply a signal by e<sup>−2πiνt</sup> and it is wound round the origin, ν turns a second, with its distance from the origin set by the signal.
              For most ν the loops balance out and the centre of mass, in sky blue, stays near 0. When ν matches a frequency in the signal, the peaks all land
              on one side and the centre is pulled away. Sweep ν and the distance draws the spectrum.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <WindingMachine />
        </ClientOnly>
        <Formula>
          ĝ(ν) = (1/T) ∫<sub>0</sub>
          <sup>T</sup> g(t) e<sup>−2πiνt</sup> dt
        </Formula>
        <p className="text-sm text-muted-foreground">
          This average is the whole of Fourier analysis in miniature. For a signal that repeats every T it gives the Fourier coefficients (see{' '}
          <Link href="/fourier/fourier-series" className={LINK}>Fourier Series</Link>); for a signal that never repeats, with T taken to infinity, it gives
          the Fourier transform (see <Link href="/fourier/fourier-transform" className={LINK}>The Fourier Transform</Link>). It works because e
          <sup>2πimt/T</sup> and e<sup>2πint/T</sup> average to zero against each other over a period unless m = n: they are orthogonal.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Euler’s formula e<sup>iθ</sup> = cos θ + i sin θ falls out of the exponential series: the even terms make the cosine and the odd terms the sine.</li>
          <li>e<sup>iωt</sup> is an arrow turning at ω radians a second; multiplying by it turns, and its shadows are the cosine and the sine.</li>
          <li>A real sine is two arrows turning opposite ways, at +ω and −ω, which is why real signals have spectra mirrored at negative frequencies.</li>
          <li>Winding a signal by e<sup>−2πiνt</sup> and averaging picks out the part of it at frequency ν: that average is a Fourier coefficient.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link href="/fourier/waves" className={LINK}>Waves</Link> for sines on their own, <Link href="/fourier/epicycles" className={LINK}>Epicycles</Link>{' '}
          for drawings made of turning arrows, <ModuleLink href="/geometry/the-unit-circle">The Unit Circle</ModuleLink>,{' '}
          <ModuleLink href="/integral-calculus/taylor-series">Taylor Series</ModuleLink> and <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink>.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
