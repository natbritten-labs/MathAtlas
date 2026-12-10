import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KakeyaConjecturePageLayout } from '@/components/KakeyaConjecture/KakeyaConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { CurveThroughPoints } from '@/components/KakeyaConjecture/PolynomialMethod/CurveThroughPoints';
import { Joints } from '@/components/KakeyaConjecture/PolynomialMethod/Joints';
import { CapSets } from '@/components/KakeyaConjecture/PolynomialMethod/CapSets';

export const metadata: Metadata = {
  title: 'The Polynomial Method | The Kakeya Conjecture | MathAtlas',
  description:
    'Why Dvir’s idea spread: curves through any set of points found by exact elimination, joints of lines in space counted exactly, cap sets in 𝔽₃ⁿ, and why the method does not carry straight back to ℝⁿ.',
};

const LINK = 'text-module hover:underline';

export default function ThePolynomialMethodPage() {
  return (
    <KakeyaConjecturePageLayout slug="the-polynomial-method">
      <PageHeader title="The Polynomial Method" theme="fuchsia">
        <p>
          Dvir’s proof in{' '}
          <Link href="/kakeya-conjecture/kakeya-over-finite-fields" className={LINK}>
            Kakeya over Finite Fields
          </Link>{' '}
          rests on two facts. A polynomial can be made to vanish on any small enough set, because it has more coefficients than the set has points. And a polynomial
          of low degree that vanishes at too many points of a line vanishes on the whole line. Neither fact knows anything about Kakeya sets, and within a few years
          the same pattern had solved several other problems in combinatorial geometry.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Curve Through Any Points"
          theme="fuchsia"
          description={
            <p>
              Click points on the grid. The page finds the polynomial of lowest degree that vanishes on all of them, exactly, and draws the curve. Then draw a line: the
              curve meets it in at most d points, unless it contains it.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <CurveThroughPoints />
        </ClientOnly>
        <DeepDive title="Two lemmas behind every polynomial-method proof" accentColor="fuchsia">
          <p>
            <strong>Counting.</strong> A polynomial of degree at most d in n variables has C(d + n, n) coefficients. Vanishing at a point is one linear condition on them.
            So for any set of fewer than C(d + n, n) points there is a nonzero polynomial of degree at most d vanishing on it. In the plane C(d + 2, 2) grows like d²/2,
            so N points always lie on a curve of degree about √(2N).
          </p>
          <p>
            <strong>Vanishing.</strong> Restrict a polynomial P of degree d to a line a + tv. The result is a polynomial in t of degree at most d, so it has at most d
            zeros unless it is identically zero. Either P vanishes on the whole line, or the line meets the zero set of P in at most d points. Over a finite field the
            line has only q points, which is why degree q − 1 is enough in Dvir’s proof. Over the reals the line has infinitely many points, and that difference
            matters below.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Joints"
          theme="fuchsia"
          description={
            <p>
              A joint of a family of lines in ℝ³ is a point where three of them meet with directions not all in one plane. Count the joints exactly for a grid, for the
              two rulings of a saddle, and for random lines through a lattice, and compare with N<sup>3/2</sup>.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <Joints />
        </ClientOnly>
        <DeepDive title="The joints problem and polynomial partitioning" accentColor="fuchsia">
          <p>
            How many joints can N lines in ℝ³ form? The grid gives about N<sup>3/2</sup>, and the question was whether anything could do better. Larry Guth and Nets
            Katz proved in 2008 (published 2010) that the answer is no: at most a constant times N<sup>3/2</sup>. The proof takes a nonzero polynomial of the lowest
            possible degree vanishing on the joints. If some line held more joints than the degree, the polynomial would vanish on the whole line. Pushing this through,
            at every joint the polynomial would vanish on three lines in independent directions, so its gradient would vanish there too, and the gradient’s entries
            have lower degree: a contradiction with minimality. The saddle shows why some care is needed, since many lines can lie on one low-degree surface.
          </p>
          <p>
            Guth and Katz then introduced <strong>polynomial partitioning</strong>: a polynomial of degree D whose zero set cuts space into about D<sup>n</sup>{' '}
            cells, each holding an equal share of the points or tubes. It gave their near-solution of Erdős’s distinct distances problem (Annals of Mathematics,
            2015). In the Kakeya
            problem, partitioning drives Guth and Zahl’s polynomial Wolff axioms in ℝ⁴ (2018) and the improved bounds of Hickman, Rogers and Zhang (2019) and Zahl
            (2021) in higher dimensions; see{' '}
            <Link href="/kakeya-conjecture/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Cap Sets"
          theme="fuchsia"
          description={
            <p>
              A cap set in 𝔽₃ⁿ has no three points on a line. Search for the largest caps, exactly for n ≤ 3 and heuristically for n = 4 and 5, and compare with the
              published maxima and with the 2016 bound of Ellenberg and Gijswijt.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <CapSets />
        </ClientOnly>
        <DeepDive title="Why the method does not transfer straight back to ℝⁿ" accentColor="fuchsia">
          <p>
            In 2016 Ellenberg and Gijswijt, building on Croot, Lev and Pach, showed that a cap set in 𝔽₃ⁿ has at most about 2.756ⁿ points, far below 3ⁿ. The argument is
            another counting of polynomial dimensions, a few pages long, and it settled a question that combinatorial methods had circled for decades.
          </p>
          <p>
            So why not run Dvir’s argument over the reals? The counting step has nothing to count: a Kakeya set in ℝⁿ has infinitely many points even when its measure is
            zero, so there is no polynomial to start from. The honest replacement is to thicken: a Kakeya set at scale δ is a union of δ-tubes. But a
            δ-tube is not a set of q points. A polynomial can be small on a tube without vanishing on it, and a low-degree zero set can slice through a tube while
            meeting its axis only a few times, so the vanishing lemma has nothing to grip. The finite field also has no notion of scale, and the real problem lives at
            all scales at once.
          </p>
          <p>
            Two partial substitutes have worked. Guth’s polynomial partitioning uses polynomials to divide space, not to vanish on the set, and then argues cell by
            cell. The <em>polynomial Wolff axioms</em> of Guth and Zahl require that few tubes lie near any low-degree algebraic surface, which rules out the saddle-like
            configurations that block the argument. Both give improved bounds in high dimensions, and neither reaches full dimension. The proof in ℝ³ described in{' '}
            <Link href="/kakeya-conjecture/three-dimensions" className={LINK}>
              Three Dimensions
            </Link>{' '}
            does not use polynomials in this way at all.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Any set of fewer than C(d + n, n) points lies on the zero set of a nonzero polynomial of degree at most d: there are more coefficients than conditions.</li>
          <li>A polynomial of degree d either vanishes on a whole line or meets it in at most d points. Dvir’s proof combines the two facts.</li>
          <li>Guth and Katz used the same pattern to show N lines in ℝ³ have O(N<sup>3/2</sup>) joints; the grid shows this is sharp.</li>
          <li>Ellenberg and Gijswijt (2016) bounded cap sets in 𝔽₃ⁿ by about 2.756ⁿ with a related counting argument.</li>
          <li>Over ℝⁿ a δ-tube is not a finite set of points, so the method does not carry over directly; polynomial partitioning and the polynomial Wolff axioms are partial substitutes.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/kakeya-conjecture/kakeya-over-finite-fields" className={LINK}>
            Kakeya over Finite Fields
          </Link>{' '}
          and{' '}
          <Link href="/kakeya-conjecture/three-dimensions" className={LINK}>
            Three Dimensions
          </Link>{' '}
          in this module, <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for more extremal problems, and{' '}
          <ModuleLink href="/algebraic-geometry">Algebraic Geometry</ModuleLink> for curves, surfaces and their lines.
        </p>
      </SummaryCard>
    </KakeyaConjecturePageLayout>
  );
}
