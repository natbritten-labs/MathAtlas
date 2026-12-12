import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DiophantineApproximationPageLayout } from '@/components/DiophantineApproximation/DiophantineApproximationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { LittlewoodSweep } from '@/components/DiophantineApproximation/Littlewood/LittlewoodSweep';
import { TorusOrbit } from '@/components/DiophantineApproximation/Littlewood/TorusOrbit';
import { PadicLittlewood } from '@/components/DiophantineApproximation/Littlewood/PadicLittlewood';

export const metadata: Metadata = {
  title: 'Littlewood’s Conjecture | Diophantine Approximation | MathAtlas',
  description:
    'Does q·‖qα‖·‖qβ‖ always get arbitrarily small? Sweep it to ten million for pairs of quadratic and cubic irrationals, watch the orbit on the torus find the cross, and run the p-adic version of de Mathan and Teulié, with Einsiedler, Katok and Lindenstrauss’s theorem that the exceptions have dimension zero.',
};

const LINK = 'text-module hover:underline';

export default function LittlewoodsConjecturePage() {
  return (
    <DiophantineApproximationPageLayout slug="littlewoods-conjecture">
      <PageHeader title="Littlewood’s Conjecture" theme="teal">
        <p>
          Some numbers are badly approximable: q·‖qα‖ never falls below a fixed constant, where ‖x‖ is the distance from x to the nearest whole number.
          The golden ratio and √2 are like that. Around 1930 J. E. Littlewood asked what happens with two numbers at once, and conjectured that it cannot
          happen to a pair: for every α and β,
        </p>
        <p className="text-center font-mono">liminf q·‖qα‖·‖qβ‖ = 0 as q → ∞.</p>
        <p>
          Nearly a century later it is open, even for α = √2 and β = √3.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Sweep"
          theme="teal"
          description={
            <p>
              Compute the product for every q up to ten million and keep the record lows. Choose a pair: two quadratic irrationals, a pair from one cubic
              field, or a quadratic with π.
            </p>
          }
        />
        <ClientOnly minHeight={540}>
          <LittlewoodSweep />
        </ClientOnly>
        <DeepDive title="What is known" accentColor="teal">
          <p>
            If either α or β is not badly approximable, the conjecture holds trivially for the pair, since q‖qα‖ alone already gets arbitrarily small and
            ‖qβ‖ ≤ 1/2. So the only open cases are pairs of badly approximable numbers, a set of measure zero but of full Hausdorff dimension, as{' '}
            <Link href="/diophantine-approximation/the-golden-ratio-is-hardest" className={LINK}>
              The Golden Ratio Is Hardest
            </Link>{' '}
            explains. Patrick Gallagher (1962) showed that almost every pair does much better than the conjecture asks: q·(log q)²·‖qα‖·‖qβ‖ has liminf 0.
          </p>
          <p>
            For particular pairs, J. W. S. Cassels and Peter Swinnerton-Dyer (1955) proved the conjecture when α and β lie in the same cubic field, such as
            ∛2 and ∛4. Andrew Pollington and Sanju Velani (2000) showed that for every badly approximable α, the β that satisfy a stronger form still have
            full dimension. The decisive general result came from dynamics: Manfred Einsiedler, Anatole Katok and Elon Lindenstrauss (Annals of
            Mathematics, 2006) proved that the pairs for which the conjecture fails, if any exist, form a set of Hausdorff dimension zero. Their method,
            measure rigidity for the action of diagonal matrices on the space of lattices, was central to the work for which Lindenstrauss received a
            Fields Medal in 2010.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Orbit on the Torus"
          theme="teal"
          description={
            <p>
              Plot qα and qβ, each modulo 1, as a point in a square whose edges wrap around. The product is small when the point lands near either axis
              through the centre: inside a cross that narrows like c/q.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <TorusOrbit />
        </ClientOnly>
        <DeepDive title="Why a cross, and why it is hard" accentColor="teal">
          <p>
            For one number, q‖qα‖ &lt; c asks the point qα mod 1 to lie in an interval of length 2c/q around 0. Summing over q gives a divergent series,
            which is why almost every α succeeds (see{' '}
            <Link href="/diophantine-approximation/metric-theory" className={LINK}>
              Almost Every Number
            </Link>
            ) but a badly approximable α can still dodge every interval. For two numbers the target ‖x‖·‖y‖ &lt; c/q is a cross of area about (4c/q)·log(q/c),
            larger by a logarithm. A random orbit would hit it constantly. But the orbit of a pair is not random: both coordinates are driven by the same q, and
            turning the heuristic into a proof for every pair is the open problem.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The p-adic Version"
          theme="teal"
          description={
            <p>
              Bernard de Mathan and Olivier Teulié (2004) replaced the second number with a prime: q·|q|_p·‖qα‖, where |q|_p shrinks when q is divisible by a
              high power of p. Run it for one number and one prime.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <PadicLittlewood />
        </ClientOnly>
        <DeepDive title="The mixed conjecture and its status" accentColor="teal">
          <p>
            The p-adic Littlewood conjecture says liminf q·|q|_p·‖qα‖ = 0 for every real α and every prime p. De Mathan and Teulié proved it for quadratic
            irrationals in the paper that posed it. Manfred Einsiedler and Dmitry Kleinbock (2007) showed, by the same measure-rigidity methods, that the
            exceptions, if any, have Hausdorff dimension zero. It is open in general, including for ∛2.
          </p>
          <p>
            In 2026 Menny Aka, Alexander Gorodnik, Pankaj Vishe and Yuval Yifrach posted a proof of a fully inhomogeneous version, with shifts added to both
            factors: liminf q·|q + κ|_p·‖qα + δ‖ = 0 for every real δ and every p-adic integer κ, for almost every α and for every quadratic irrational α
            (arXiv:2609.26137, first posted 7 August 2026, version 2 of 3 October 2026; not yet refereed as of 8 December 2026). The p-adic absolute value itself is the subject of the{' '}
            <Link href="/p-adic-numbers" className={LINK}>
              p-adic Numbers
            </Link>{' '}
            module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Littlewood’s conjecture: q·‖qα‖·‖qβ‖ gets arbitrarily small for every pair α, β. Only pairs of badly approximable numbers are in doubt.</li>
          <li>Computation finds ever smaller values for every pair tried, but new records come rarely, and no computation can prove they keep coming.</li>
          <li>Cassels and Swinnerton-Dyer (1955) proved it for pairs from one cubic field; Einsiedler, Katok and Lindenstrauss (2006) proved the exceptions have dimension zero.</li>
          <li>The p-adic version, q·|q|_p·‖qα‖, is proved for quadratic α and open in general.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/diophantine-approximation/the-golden-ratio-is-hardest" className={LINK}>
            The Golden Ratio Is Hardest
          </Link>{' '}
          for badly approximable numbers,{' '}
          <Link href="/diophantine-approximation/the-subspace-theorem" className={LINK}>
            The Subspace Theorem
          </Link>{' '}
          for approximating several numbers with one denominator, and{' '}
          <Link href="/diophantine-approximation/where-it-stands" className={LINK}>
            Where It Stands
          </Link>{' '}
          for the dated status.
        </p>
      </SummaryCard>
    </DiophantineApproximationPageLayout>
  );
}
