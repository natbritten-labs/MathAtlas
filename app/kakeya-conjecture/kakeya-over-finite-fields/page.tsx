import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KakeyaConjecturePageLayout } from '@/components/KakeyaConjecture/KakeyaConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { LinesAndKakeya } from '@/components/KakeyaConjecture/FiniteFields/LinesAndKakeya';
import { SmallestKakeya } from '@/components/KakeyaConjecture/FiniteFields/SmallestKakeya';
import { DvirProof } from '@/components/KakeyaConjecture/FiniteFields/DvirProof';

export const metadata: Metadata = {
  title: 'Kakeya over Finite Fields | The Kakeya Conjecture | MathAtlas',
  description:
    'Lines over finite fields, the smallest Kakeya sets in a finite plane found by exhaustive search, and Dvir’s 2008 polynomial proof run step by step on a set you choose.',
};

const LINK = 'text-module hover:underline';

export default function KakeyaOverFiniteFieldsPage() {
  return (
    <KakeyaConjecturePageLayout slug="kakeya-over-finite-fields">
      <PageHeader title="Kakeya over Finite Fields" theme="fuchsia">
        <p>
          Replace the real numbers by a finite field 𝔽<sub>q</sub>, the integers mod a prime q. There are no lengths and no thin tubes, only points, lines and directions, each
          finite in number. A <strong>Kakeya set</strong> in 𝔽<sub>q</sub>ⁿ is a set of points containing a whole line in every direction. Thomas Wolff proposed this version in
          1999 as a model of the real problem: how small can such a set be?
        </p>
        <p>
          The expected answer was “at least a constant times qⁿ”, the finite-field cousin of full dimension. In March 2008 Zeev Dvir proved it with an argument about
          two pages long, using polynomials. This page uses prime fields only (q = 2, 3, 5, 7, 11, 13), where arithmetic is ordinary arithmetic mod q.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Lines in Every Direction"
          theme="fuchsia"
          description={
            <p>
              Pick a direction, then click a point to choose the line through it. Build a Kakeya set one direction at a time and watch its size against Dvir’s bound
              and the bound of Bukh and Chao.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <LinesAndKakeya />
        </ClientOnly>
        <DeepDive title="Points, lines and directions in 𝔽_qⁿ" accentColor="fuchsia">
          <p>
            A line in 𝔽<sub>q</sub>ⁿ is a set {'{'}b + t·v : t ∈ 𝔽<sub>q</sub>{'}'} with v ≠ 0. It has exactly q points. Two vectors give the same direction when one is a multiple of
            the other, so there are (qⁿ − 1)/(q − 1) directions: q + 1 in the plane (q slopes and the vertical) and q² + q + 1 in space. The lines in one direction are
            parallel and split the space into qⁿ⁻¹ disjoint lines.
          </p>
          <p>
            Two lines in different directions share at most one point. So in the plane the first line of a Kakeya set adds q points, the second at least q − 1, the
            third at least q − 2, and so on, giving at least q(q + 1)/2 points: about half the plane. In higher dimensions this simple count still only gives about
            q²/2, far below qⁿ. Dvir’s theorem is what closes the gap.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Smallest Kakeya Sets"
          theme="fuchsia"
          description={
            <p>
              An exhaustive search finds the smallest Kakeya sets in 𝔽<sub>q</sub>² for q ≤ 7 and compares them with the published answer. In 𝔽<sub>q</sub>³ a local search finds small
              Kakeya sets, which give upper bounds only.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <SmallestKakeya />
        </ClientOnly>
        <DeepDive title="What is known exactly" accentColor="fuchsia">
          <p>
            In the plane the problem is solved. For odd q the smallest Kakeya set has q(q + 1)/2 + (q − 1)/2 points: Faber conjectured this in 2006, and Blokhuis
            and Mazzocca proved it (2008), also characterising the sets that attain it. For even q the minimum is q(q + 1)/2. The search on this page
            recomputes the odd cases q = 3, 5, 7 and the case q = 2 from scratch.
          </p>
          <p>
            In higher dimensions exact minima are not known, which is why the 𝔽<sub>q</sub>³ search reports what it finds as an upper bound. The best general constructions,
            due to Dvir, Kopparty, Saraf and Sudan, have about qⁿ/2ⁿ⁻¹ points, and in 2021 Bukh and Chao proved that no Kakeya set can have smaller
            density than 1/2ⁿ⁻¹: the constant is now known.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Dvir’s Proof, Run Live"
          theme="fuchsia"
          description={
            <p>
              Choose a set S in 𝔽<sub>q</sub>² with fewer than C(q + 1, 2) points. The page finds a nonzero polynomial of degree at most q − 1 that vanishes on S, takes its
              top-degree part, and shows why S cannot contain a line in most directions.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <DvirProof />
        </ClientOnly>
        <DeepDive title="The whole proof, and what came after" accentColor="fuchsia">
          <p>
            <strong>Theorem (Dvir, 2008).</strong> A Kakeya set K in 𝔽<sub>q</sub>ⁿ has at least C(q + n − 1, n) points, which is at least qⁿ/n!.
          </p>
          <p>
            <strong>Step 1: a polynomial through K.</strong> Polynomials in n variables of degree at most d have C(d + n, n) coefficients. Asking one to vanish at a
            point is one linear equation in those coefficients. If |K| &lt; C(q + n − 1, n), take d = q − 1: there are more unknowns than equations, so a nonzero
            polynomial P of degree at most q − 1 vanishes on K.
          </p>
          <p>
            <strong>Step 2: it vanishes on every line.</strong> Fix a direction v and a line {'{'}b + tv{'}'} inside K. Then p(t) = P(b + tv) is a polynomial in one
            variable of degree at most q − 1 with q zeros, one for each t ∈ 𝔽<sub>q</sub>. A nonzero polynomial of degree below q has fewer than q zeros, so p is zero, and in
            particular its coefficient of t<sup>deg P</sup> is zero. That coefficient is P<sub>top</sub>(v), the top-degree homogeneous part of P evaluated at v.
          </p>
          <p>
            <strong>Step 3: a contradiction.</strong> K has a line in every direction, so P<sub>top</sub>(v) = 0 for every nonzero v (and P<sub>top</sub>(0) = 0 as it is
            homogeneous of positive degree; a constant P could not vanish on a nonempty K). So P<sub>top</sub> vanishes on all of 𝔽<sub>q</sub>ⁿ. But it has degree below q in each
            variable, and such a polynomial vanishing everywhere is the zero polynomial. That contradicts its being the nonzero top part of P.
          </p>
          <p>
            The bound C(q + n − 1, n) in the published paper uses an observation that Dvir credits to Alon and Tao. Saraf and Sudan improved the constant in 2008, and
            in 2009 Dvir, Kopparty, Saraf and Sudan used the <em>method of multiplicities</em>: ask P
            to vanish at each point of K to high order, not just once. Counting with multiplicity gives |K| ≥ qⁿ/(2 − 1/q)ⁿ, close to qⁿ/2ⁿ. Bukh and Chao’s 2021 bound
            of qⁿ/2ⁿ⁻¹ matches the best construction. Why the same idea does not settle the real problem is the subject of{' '}
            <Link href="/kakeya-conjecture/the-polynomial-method" className={LINK}>
              The Polynomial Method
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Over 𝔽<sub>q</sub> a Kakeya set contains a full line, q points, in each of the (qⁿ − 1)/(q − 1) directions.</li>
          <li>In the plane the smallest Kakeya sets are known exactly: about half the plane, q(q + 1)/2 + (q − 1)/2 points for odd q.</li>
          <li>Dvir (2008): every Kakeya set in 𝔽<sub>q</sub>ⁿ has at least C(q + n − 1, n) ≥ qⁿ/n! points. The proof counts coefficients and uses that a polynomial of degree below q cannot vanish on a whole line without vanishing identically there.</li>
          <li>The method of multiplicities and Bukh–Chao (2021) pinned down the constant: density at least 1/2ⁿ⁻¹, and this is sharp.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/kakeya-conjecture/the-polynomial-method" className={LINK}>
            The Polynomial Method
          </Link>{' '}
          and{' '}
          <Link href="/kakeya-conjecture/where-it-stands" className={LINK}>
            Where It Stands
          </Link>{' '}
          in this module, and <ModuleLink href="/rings-and-fields">Rings and Fields</ModuleLink> for finite fields and polynomials over them.
        </p>
      </SummaryCard>
    </KakeyaConjecturePageLayout>
  );
}
