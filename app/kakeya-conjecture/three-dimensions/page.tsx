import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { KakeyaConjecturePageLayout } from '@/components/KakeyaConjecture/KakeyaConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TwoScaleCount } from '@/components/KakeyaConjecture/ThreeDimensions/TwoScaleCount';
import { StickyScales, PlaninessGrains, WolffAxioms } from '@/components/KakeyaConjecture/lazyDemos';

export const metadata: Metadata = {
  title: 'Three Dimensions | The Kakeya Conjecture | MathAtlas',
  description:
    'The 2025 Wang–Zahl proof that Kakeya sets in ℝ³ have dimension 3, made concrete: sticky and non-sticky tube families measured at many scales, planiness and grains, and the Convex Wolff Axioms checked live.',
};

const LINK = 'text-module hover:underline';

export default function ThreeDimensionsPage() {
  return (
    <KakeyaConjecturePageLayout slug="three-dimensions">
      <PageHeader title="Three Dimensions" theme="fuchsia">
        <p>
          On 24 February 2025 Hong Wang and Joshua Zahl posted “Volume estimates for unions of convex sets, and the Kakeya set conjecture in three dimensions”
          (arXiv:2502.17655, 127 pages). It proves that every Kakeya set in ℝ³ has Hausdorff and Minkowski dimension 3, a question open since Davies settled the plane
          in 1971. It was the last of three papers, after a proof for <em>sticky</em> Kakeya sets (2022) and a paper on their Assouad dimension.
        </p>
        <p>
          The proof is long and this page does not reproduce it. What it does is compute, on small families of tubes, the structures the proof is about: stickiness
          and self-similarity across scales, the way overlaps multiply across two scales, planiness and grains, and the non-concentration condition that replaces
          “one tube per direction”. The account follows Joshua Zahl’s survey of December 2025 (arXiv:2512.09397).
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Sticky and Not Sticky"
          theme="fuchsia"
          description={
            <p>
              Two families with the same directions: in one, tubes with nearby directions also sit close together, inside a common fat tube. Measure each union at
              many scales, and zoom into one fat tube.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <StickyScales />
        </ClientOnly>
        <DeepDive title="Stickiness, and the near misses" accentColor="fuchsia">
          <p>
            A family of about δ<sup>−2</sup> δ-tubes in ℝ³ is <strong>sticky</strong> if at every scale ρ between δ and 1 it can be covered by ρ-tubes that themselves
            behave like a Kakeya family (they satisfy the Convex Wolff Axioms below), each containing about (ρ/δ)² of the thin tubes. Katz, Łaba and Tao introduced the
            idea in 2000: they showed that a Besicovitch set of Minkowski dimension exactly 5/2 would give tubes that are sticky, plany and grainy, and then used
            Bourgain’s sums-and-differences theorem to rule that out, proving upper Minkowski dimension at least 5/2 + c for a tiny constant c. See{' '}
            <Link href="/kakeya-conjecture/hairbrushes-and-arithmetic" className={LINK}>
              Hairbrushes and Arithmetic
            </Link>
            .
          </p>
          <p>
            Two <em>near misses</em> show what any proof must use. The <strong>Heisenberg group example</strong> (Katz, Łaba and Tao) is a set in ℂ³, not ℝ³, containing
            a large family of complex lines that satisfy the Convex Wolff Axioms, yet it has the size of a set of dimension 5/2. A proof that works equally over the
            complex numbers cannot get past 5/2, so it must use something special about the reals. The <strong>SL₂ example</strong> (Katz and Zahl, 2019) is built over
            the ring 𝔽<sub>p</sub>[t]/(t²), which models two scales at once: it looks like a set of Hausdorff dimension 5/2 but Minkowski dimension 3, and it is very far from
            sticky. Katz and Zahl overcame both to prove Hausdorff dimension at least 5/2 + c, and Zahl’s survey reports that no other near misses to the set
            conjecture in ℝ³ appear to exist.
          </p>
          <p>
            <strong>The sticky case (Wang and Zahl, arXiv October 2022; J. Amer. Math. Soc. 2026).</strong> Suppose a sticky family were a counterexample, and take
            the worst one, with typical overlap δ<sup>−σ</sup>. Stickiness and the inequality μ<sub>T</sub> ≤ μ<sub>coarse</sub>·μ<sub>fine</sub> of the next demo force
            the coarse family and the rescaled family inside every fat tube to be worst counterexamples too: the set is statistically self-similar at every scale and
            place. Self-similarity plus multilinear Kakeya makes it grainy; comparing grains at two scales produces arithmetic relations that a projection theorem in
            the plane forbids unless the set is nearly a product, and a product structure is handled by a variant of Wolff’s circular maximal function estimate. The
            step that uses projection theory is the one that fails over ℂ, which is how the Heisenberg example is avoided.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Counting Overlaps at Two Scales"
          theme="fuchsia"
          description={
            <p>
              At a point, the thin tubes through it come from a few fat tubes, and inside each fat tube they overlap a certain amount. Measure μ<sub>T</sub>, μ
              <sub>coarse</sub> and μ<sub>fine</sub> on a two-scale family and compare the products.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <TwoScaleCount />
        </ClientOnly>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Planiness and Grains"
          theme="fuchsia"
          description={
            <p>
              Take the tubes through one point. Fit the plane their directions lie closest to, and look at their union inside a ball of radius √δ/2: when the tubes
              are plany, it is a thin slab, a grain of size about δ × √δ × √δ.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <PlaninessGrains />
        </ClientOnly>
        <DeepDive title="Why overlapping tubes become plany and grainy" accentColor="fuchsia">
          <p>
            <strong>Planiness</strong> says that at a typical point of the union, most of the tubes through it make a small angle with one plane. It follows from the
            multilinear Kakeya theorem whenever the union is much smaller than the sum of the tube volumes: tubes crossing from three well-spread directions
            cannot overlap much, so heavy overlap must come from tubes that are nearly coplanar locally. <strong>Graininess</strong> says that the union breaks into
            mostly disjoint slabs of size δ × δ<sup>1/2</sup> × δ<sup>1/2</sup>, the grains, with nearby grains having nearly parallel normals. Katz, Łaba and Tao
            proved both for their hypothetical extremal sets; Guth later proved a version of graininess for general tube families with small unions. In the Wang–Zahl
            argument, grains in a rescaled fat tube become slabs of size δ × ρc × c, and the way these slabs from different fat tubes meet is the coarse-scale
            problem.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Convex Wolff Axioms"
          theme="fuchsia"
          description={
            <p>
              A family of δ-tubes satisfies the Convex Wolff Axioms if no convex set W contains more than C·|W|·δ<sup>−2</sup> of them. Choose a family and a shape
              for W, and let the page hunt for the box that contains the most tubes.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <WolffAxioms />
        </ClientOnly>
        <DeepDive title="What the theorem says, and how the induction runs" accentColor="fuchsia">
          <p>
            <strong>Main theorem (Wang and Zahl, 2025).</strong> If a family of δ-tubes in ℝ³ satisfies the Convex Wolff Axioms, then the volume of its union is at
            least about the sum of the tube volumes, up to a factor δ<sup>ε</sup> for every ε &gt; 0. Tubes in δ-separated directions satisfy the axioms, so the
            discretised Kakeya sets have nearly full volume, and every Kakeya set in ℝ³ has Minkowski and Hausdorff dimension 3.
          </p>
          <p>
            Why the axioms and not “one tube per direction”? Because the proof works by induction on scale, cutting and rescaling families, and separated directions
            are not preserved by those operations, while the axioms (and their Frostman variant, which asks that each convex set holds no more than its share of the
            tubes) are. In the demo, the slab-packed family violates them badly and has a small union; the direction-separated and sticky families satisfy them.
          </p>
          <p>
            <strong>The induction, in words.</strong> Following Guth’s introduction to the proof (arXiv, May 2025), Assertion D(σ) says: any family satisfying the Convex Wolff
            Axioms has union at least (number of tubes)<sup>−σ</sup> times Σ|T|. Assertion E(σ) is a companion statement, with a loss of δ<sup>2σ</sup>, for families
            satisfying the Frostman version. D(1) is trivial. Two propositions drive it down: D(σ) implies E(σ), and D(σ) together with E(σ) implies D(g(σ))
            for a continuous g with g(σ) &lt; σ. Iterating pushes σ towards 0, which is the theorem.
          </p>
          <p>
            The hard step splits a family into coarse ρ-tubes and fine tubes inside them, counts overlaps with μ<sub>T</sub> ≤ μ<sub>fine</sub>·μ<sub>coarse</sub>,
            bounds μ<sub>fine</sub> by the induction hypothesis inside each rescaled fat tube, and bounds μ<sub>coarse</sub> by studying how the grains from different fat
            tubes meet. If they meet at real angles, an L² argument gives extra density at an intermediate scale. If they meet tangentially, rescaling a stack of
            grains turns them into a new family of tubes, and the induction hypothesis applies again. A structure theorem handles families that fail the axioms at
            the coarse scale.
          </p>
          <p>
            <strong>What the proof leaves out.</strong> It does not give the Kakeya maximal function conjecture in ℝ³: in the maximal problem each tube carries only a fraction λ of
            its volume (a shading), and the Córdoba-type steps in the induction turn a λ-density shading into a λ²-density one, losses that compound over many scales.
            It does not reach higher dimensions either. OpenAI’s Lean proof of October 2026, by a different route, covers both; it has been re-checked independently and
            not yet refereed. See{' '}
            <Link href="/kakeya-conjecture/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Wang and Zahl (arXiv, 24 February 2025): every Kakeya set in ℝ³ has Hausdorff and Minkowski dimension 3.</li>
          <li>The core is a volume estimate: δ-tubes satisfying the Convex Wolff Axioms have a union of volume at least about Σ|T|.</li>
          <li>Sticky families look the same at every scale; Wang and Zahl proved the sticky case first (2022), then removed stickiness by induction on scales.</li>
          <li>Overlaps multiply across two scales: μ<sub>T</sub> ≤ μ<sub>coarse</sub>·μ<sub>fine</sub>, an efficient count that the survey calls a key new ingredient.</li>
          <li>Heavily overlapping tubes are plany and grainy; the Heisenberg and SL₂ near misses show the proof must use the real numbers and handle non-sticky sets.</li>
          <li>The proof does not give the Kakeya maximal function conjecture in ℝ³, which rests on a later Lean proof (October 2026), re-checked independently and not yet refereed.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/kakeya-conjecture/tubes-and-the-maximal-function" className={LINK}>
            Tubes and the Maximal Function
          </Link>
          ,{' '}
          <Link href="/kakeya-conjecture/hairbrushes-and-arithmetic" className={LINK}>
            Hairbrushes and Arithmetic
          </Link>{' '}
          and{' '}
          <Link href="/kakeya-conjecture/where-it-stands" className={LINK}>
            Where It Stands
          </Link>{' '}
          in this module, and <ModuleLink href="/fractals">Fractals</ModuleLink> for self-similarity and dimension.
        </p>
      </SummaryCard>
    </KakeyaConjecturePageLayout>
  );
}
