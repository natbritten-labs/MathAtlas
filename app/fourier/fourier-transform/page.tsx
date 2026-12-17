import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { SeriesToTransform } from '@/components/Fourier/Transform/SeriesToTransform';
import { TransformPairs } from '@/components/Fourier/Transform/TransformPairs';
import { TransformRules } from '@/components/Fourier/Transform/TransformRules';

export const metadata: Metadata = {
  title: 'The Fourier Transform | Fourier | MathAtlas',
  description:
    'Stretch the period of a repeating pulse until its Fourier series becomes the Fourier transform, compute transform pairs numerically against their closed forms, and test the shift, modulation and scaling rules.',
};

const LINK = 'text-module hover:underline';

export default function FourierTransformPage() {
  return (
    <FourierPageLayout slug="fourier-transform">
      <PageHeader title="The Fourier Transform" theme="purple">
        <p>
          A Fourier series breaks a <em>repeating</em> signal into harmonics: whole multiples of one base frequency. Most signals never repeat: a single
          drumbeat, a flash of light, a word. The <strong>Fourier transform</strong> handles them by letting the period grow without limit. The harmonics crowd
          together until every frequency is allowed, and the list of coefficients becomes a function F(ω) of a continuous frequency. Its rules turn
          calculus into algebra: delays become phase turns, squeezing becomes stretching, and differentiation becomes multiplication by iω.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="From Series to Transform"
          theme="purple"
          description={
            <p>
              Repeat a single pulse with period T and compute its Fourier coefficients. Multiplied by T, they lie on one fixed curve, at frequencies 2π/T apart.
              Stretch the period and they fill the curve in.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <SeriesToTransform />
        </ClientOnly>
        <Formula>
          F(ω) = ∫<sub>−∞</sub>
          <sup>∞</sup> f(t) e<sup>−iωt</sup> dt, &nbsp; f(t) = (1/2π) ∫<sub>−∞</sub>
          <sup>∞</sup> F(ω) e<sup>iωt</sup> dω
        </Formula>
        <DeepDive title="Why the coefficients land exactly on the curve" accentColor="purple">
          <p>
            Let f<sub>T</sub>(t) = Σ<sub>m</sub> f(t + mT) be the pulse repeated with period T. Its n-th coefficient is c<sub>n</sub> = (1/T)∫ f<sub>T</sub>(t)e
            <sup>−2πint/T</sup> dt over one period. Each copy f(t + mT) contributes the integral of f over a different stretch of length T, and together the
            stretches cover the whole line once. So T·c<sub>n</sub> = ∫ f(t)e<sup>−iω<sub>n</sub>t</sup> dt = F(ω<sub>n</sub>) with ω<sub>n</sub> = 2πn/T,
            exactly, even when the copies overlap. This is the Poisson summation formula in disguise.
          </p>
          <p>
            Now write the series for f<sub>T</sub> as f<sub>T</sub>(t) = Σ<sub>n</sub> c<sub>n</sub>e<sup>iω<sub>n</sub>t</sup> = (1/2π)Σ<sub>n</sub> F(ω
            <sub>n</sub>)e<sup>iω<sub>n</sub>t</sup>·Δω, with Δω = 2π/T. As T → ∞ the copies move away, f<sub>T</sub> → f, and the sum is a Riemann sum for
            (1/2π)∫F(ω)e<sup>iωt</sup> dω: the inverse transform. Making this rigorous takes care (f must decay fast enough); Plancherel’s theorem of 1910
            settles it for every square-integrable f.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Transform Pairs"
          theme="purple"
          description={
            <p>
              A handful of pairs come up again and again. Each is computed here by numerical integration and compared with its formula. Change the width and
              watch the transform respond the opposite way.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <TransformPairs />
        </ClientOnly>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Shift, Modulation and Scaling"
          theme="purple"
          description={
            <p>
              Change a signal in a simple way and its transform changes in a simple way too. Delay it and the transform picks up a phase twist; multiply it by a
              cosine and the spectrum splits and moves; squeeze it and the spectrum stretches.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <TransformRules />
        </ClientOnly>
        <DeepDive title="The rules, and a word on conventions" accentColor="purple">
          <p>Each rule follows from substituting into the integral. Writing f ↔ F for a transform pair:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              shift: f(t − t<sub>0</sub>) ↔ e<sup>−iωt<sub>0</sub></sup>F(ω) (substitute s = t − t<sub>0</sub>);
            </li>
            <li>
              modulation: f(t)e<sup>iω<sub>0</sub>t</sup> ↔ F(ω − ω<sub>0</sub>), and so f(t)cos ω<sub>0</sub>t ↔ ½[F(ω − ω<sub>0</sub>) + F(ω + ω<sub>0</sub>)];
            </li>
            <li>scaling: f(at) ↔ F(ω/a)/|a| (substitute s = at);</li>
            <li>derivative: f′(t) ↔ iωF(ω) (integrate by parts), which turns linear differential equations into algebra;</li>
            <li>
              convolution: f ∗ g ↔ F·G, the subject of{' '}
              <Link href="/fourier/convolution" className={LINK}>
                Convolution
              </Link>
              .
            </li>
          </ul>
          <p>
            Books disagree on where to put the 2π. This module uses angular frequency ω, with 1/2π on the inverse. Engineers often use ordinary frequency ν
            and write F(ν) = ∫f(t)e<sup>−2πiνt</sup> dt, which puts no constant on either side; physicists sometimes split it as 1/√(2π) on each. The rules
            above change only by constants.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The Fourier transform is the limit of Fourier series as the period grows: T times the coefficients sample F(ω) at spacing 2π/T.</li>
          <li>Box ↔ sinc, Gaussian ↔ Gaussian, two-sided exponential ↔ Lorentzian: jumps and corners in time mean slowly decaying tails in frequency.</li>
          <li>Narrow in time means wide in frequency: f(at) ↔ F(ω/a)/|a|.</li>
          <li>A delay only twists the phase; a cosine carrier copies the spectrum to ±ω<sub>0</sub>.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fourier/fourier-series" className={LINK}>
            Fourier Series
          </Link>{' '}
          for the periodic case,{' '}
          <Link href="/fourier/uncertainty-principle" className={LINK}>
            The Uncertainty Principle
          </Link>{' '}
          for exactly how narrow both sides can be, <ModuleLink href="/integral-calculus/improper-integrals">Improper Integrals</ModuleLink> for integrals over
          the whole line, and <ModuleLink href="/complex-analysis/contour">Contour Integration</ModuleLink> for computing transforms in closed form.
        </p>
      </SummaryCard>
    </FourierPageLayout>
  );
}
