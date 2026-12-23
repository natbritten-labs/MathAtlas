import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FermatPageLayout } from '@/components/Fermat/FermatPageLayout';
import { LINK, Part, Prose } from '@/components/Fermat/shared/Part';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { PointCounter } from '@/components/Fermat/TwoWorlds/PointCounter';
import { EtaExpander } from '@/components/Fermat/TwoWorlds/EtaExpander';
import { BlindMatch } from '@/components/Fermat/TwoWorlds/BlindMatch';

export const metadata: Metadata = {
  title: 'Two Worlds That Match | Fermat’s Last Theorem | MathAtlas',
  description: 'Elliptic curves and modular forms, from scratch: count points mod p, multiply out an eta product, and watch the same numbers come from two unrelated computations.',
};

export default function TwoWorldsPage() {
  return (
    <FermatPageLayout slug="two-worlds-that-match">
      <PageHeader title="Two Worlds That Match" theme="emerald">
        <p>
          Fermat’s Last Theorem was proved by way of a statement that does not mention it. The statement says that two kinds of object, studied for different reasons by different people, are secretly the same. One kind is a cubic
          equation. The other is a function with an extraordinary amount of symmetry. Here you can compute both and compare.
        </p>
      </PageHeader>

      <Part
        title="The First World: Counting Points"
        intro="Take a cubic equation and solve it on a clock with p hours. The number of solutions is close to p. Record how far off it is, call that aₚ, and do it for every prime."
        demo={<PointCounter />}
        minHeight={860}
      >
        <Prose>
          These equations are elliptic curves. A finite number, the <strong>conductor</strong>, records the bad primes at which the curve degenerates and how badly. The list a₂, a₃, a₅, a₇, … holds an endless amount of information about the curve, and nothing
          in the equation suggests a formula for it.
        </Prose>
      </Part>

      <Part
        title="The Second World: A Product of Powers"
        intro="Now forget curves. Multiply out an infinite product in a variable q, one factor at a time. Amber bars are the coefficients of q², q³, q⁵ and so on, where the exponent is prime. Compare them with the curve below."
        demo={<EtaExpander />}
        minHeight={880}
      >
        <Theorem accent="emerald" name="Eichler, 1954, for level 11">
          If q∏(1 − qᵐ)²(1 − q¹¹ᵐ)² = q + b₂q² + b₃q³ + …, then for every prime p other than 11, the curve y² + y = x³ − x² has exactly p + 1 − bₚ points modulo p.
        </Theorem>
        <DeepDive title="What makes the product a modular form" accentColor="emerald">
          <p>
            Set q = e<sup>2πiz</sup>, with z in the upper half of the complex plane. The product becomes a function f(z). It repeats when z moves by 1, which is no surprise. The surprise is a second kind of symmetry:
          </p>
          <Formula>f((az + b)/(cz + d)) = (cz + d)² f(z)</Formula>
          <p>
            for all whole numbers with ad − bc = 1 and c divisible by N. Here N is the <strong>level</strong> and the 2 is the <strong>weight</strong>. A function with so many symmetries has almost no freedom. For each level there is only a finite number of independent ones that also vanish at the edges of their domain,
            the <em>cusp forms</em>, and they can be listed.
          </p>
          <p>
            The coefficients of the best of them, the newforms, have structure too: they multiply as point counts do, so b₆ = b₂b₃. For more about these functions, see{' '}
            <ModuleLink href="/langlands-program/modular-forms">The Langlands Program: Modular Forms</ModuleLink>.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="Match a Curve of Your Own"
        intro="Type a cubic. The demo counts points on it and compares the numbers with eight modular forms. It is told nothing else about the curve."
        demo={<BlindMatch />}
        minHeight={840}
      >
        <Theorem accent="emerald" name="the modularity theorem; Wiles, Taylor–Wiles 1995, and Breuil, Conrad, Diamond and Taylor 2001">
          For every elliptic curve over the rational numbers there is a cusp form of weight 2, with level equal to the conductor of the curve, whose coefficients are the numbers aₚ of the curve.
        </Theorem>
        <DeepDive title="Taniyama, Shimura and Weil" accentColor="emerald">
          <p>
            In September 1955, at a symposium in Tokyo and Nikko, Yutaka Taniyama handed round a list of problems. Two of them asked, in a tentative form, whether the numbers attached to elliptic curves might come from modular forms. Goro Shimura, his
            friend, developed the idea into a precise conjecture in the years that followed. Taniyama died in 1958.
          </p>
          <p>
            In 1967 André Weil gave the strongest reason to believe it. He showed that a curve must be modular if certain functions built from its aₚ behave as expected, and his work explained why the level should equal the
            conductor. That made the conjecture testable: a curve of conductor 37 has to match a form of level 37 and nowhere else. It passed every test, and for a long time nobody had an idea how to prove it.
          </p>
        </DeepDive>
      </Part>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>An elliptic curve gives a number aₚ for each prime p, by counting points modulo p.</li>
          <li>A modular form of weight 2 gives a sequence of coefficients, from a function with a great deal of symmetry.</li>
          <li>For the curve of conductor 11 the two lists agree at every prime but 11.</li>
          <li>The modularity theorem says that every elliptic curve over the rationals has such a partner, with level equal to its conductor.</li>
          <li>Agreement at many primes is evidence. The theorem took until 1995 for a large class of curves and 2001 for all.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/langlands-program/modularity">The Langlands Program: Modularity</ModuleLink> for recovering a curve from its form, and{' '}
          <Link href="/fermats-last-theorem/the-frey-curve" className={LINK}>
            The Frey Curve
          </Link>{' '}
          for the link to Fermat.
        </p>
      </SummaryCard>
    </FermatPageLayout>
  );
}
