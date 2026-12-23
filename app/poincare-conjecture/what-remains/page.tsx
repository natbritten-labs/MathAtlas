import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PoincarePageLayout } from '@/components/Poincare/PoincarePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HowManySpheres } from '@/components/Poincare/Remains/HowManySpheres';
import { SpheresFromEquations } from '@/components/Poincare/Remains/SpheresFromEquations';
import { WhereEachVersionStands } from '@/components/Poincare/Remains/WhereEachVersionStands';

export const metadata: Metadata = {
  title: 'What Remains | Poincaré Conjecture | MathAtlas',
  description:
    'Count the smooth spheres in every dimension up to 20, find all 28 smooth 7-spheres as solutions of polynomial equations, and see where each version of the Poincaré conjecture stands, including the December 2026 Lean proofs that exotic 4-spheres exist.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function WhatRemainsPage() {
  return (
    <PoincarePageLayout slug="what-remains">
      <PageHeader title="What Remains" theme="rose">
        <p>
          As a statement about shape, the Poincaré conjecture is now proved in every dimension. Ask instead for smoothness, a sphere you can do calculus on, and the
          answer changes: some dimensions carry exotic spheres, shaped like the sphere but not smoothly the same. Dimension 4 held out longest: in December 2026 two Lean proofs, checked by computer and not yet refereed, showed that exotic 4-spheres exist.
          Below, the counts are computed live.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="How many smooth spheres?"
          theme="rose"
          description={
            <p>
              Tap a bar to see how many smooth n-spheres there are and where the count comes from; dimension 4 is a question mark, because its count is unknown. Then drag the slider to watch the
              count of one family of exotic spheres explode.
            </p>
          }
        />
        <HowManySpheres />
        <DeepDive title="Smooth versus topological: Milnor, Kervaire and Brieskorn" accentColor="rose">
          <p>
            <strong>Smooth structures.</strong> A topological manifold is covered by charts that are only continuous; a smooth structure is a choice of charts whose
            changes of coordinates are infinitely differentiable, so that calculus makes sense. Two smooth manifolds are the same smoothly when a diffeomorphism, a smooth
            homeomorphism with smooth inverse, joins them. An <em>exotic sphere</em> is a smooth manifold homeomorphic to Sⁿ but not diffeomorphic to it. The smooth
            Poincaré conjecture in dimension n asks whether every smooth homotopy n-sphere is diffeomorphic to the standard one.
          </p>
          <p>
            <strong>Milnor, 1956.</strong> In “On manifolds homeomorphic to the 7-sphere” (Annals of Mathematics, 1956) John Milnor studied bundles over S⁴ whose fibres
            are 3-spheres. For some of them he found a smooth function with just two critical points, which by a theorem of Reeb makes the total space a topological
            7-sphere. To tell them apart smoothly he used an invariant built from a smooth 8-manifold W that the 7-manifold bounds: λ = 2p<sub>1</sub>(W)² − σ(W) mod 7,
            where p<sub>1</sub> is the first Pontryagin class and σ the signature. Hirzebruch’s signature theorem forces λ = 0 for the standard sphere, and Milnor’s
            examples have λ ≠ 0.
          </p>
          <p>
            <strong>Kervaire and Milnor, 1963.</strong> In “Groups of homotopy spheres I” Michel Kervaire and Milnor showed that homotopy n-spheres form an abelian
            group Θ<sub>n</sub> under connected sum, finite for every n ≠ 3; for n ≥ 5 its elements are the smooth structures on Sⁿ up to orientation-preserving
            diffeomorphism. Inside it sits bP<sub>n+1</sub>, the
            spheres that bound parallelisable manifolds; it is trivial for n + 1 odd, has order 1 or 2 for n + 1 ≡ 2 mod 4, and for n + 1 = 4k has order
            2<sup>2k−2</sup>(2<sup>2k−1</sup> − 1) times the numerator of 4|B<sub>2k</sub>|/k, with B<sub>2k</sub> a Bernoulli number: 28, 992, 8128, 261 632, … The
            quotient Θ<sub>n</sub>/bP<sub>n+1</sub> embeds in the cokernel of the J-homomorphism in the stable homotopy groups of spheres, with index 2 exactly in the
            dimensions where a framed manifold of Kervaire invariant one exists (6 and 14 among those charted). That is why the counts above need Bernoulli numbers and a
            table of stable homotopy groups (Toda, 1962). Counted without orientation, the 28 oriented 7-spheres give 15 distinct manifolds.
          </p>
          <p>
            <strong>Brieskorn, 1966.</strong> Egbert Brieskorn found exotic spheres in algebra: the solutions of z<sub>1</sub><sup>6k−1</sup> + z<sub>2</sub>
            <sup>3</sup> + z<sub>3</sub>
            <sup>2</sup> + z<sub>4</sub>
            <sup>2</sup> + z<sub>5</sub>
            <sup>2</sup> = 0 on a small sphere around the origin in ℂ⁵ form, for k = 1, …, 28, all 28 smooth 7-spheres. The second demo computes exactly this.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Spheres from equations"
          theme="rose"
          description={
            <p>
              Drag the k slider to walk through all 28 smooth 7-spheres, or set your own exponents and see whether the graph test passes. Switch to three exponents to meet
              Poincaré’s homology sphere as x² + y³ + z⁵ = 0.
            </p>
          }
        />
        <SpheresFromEquations />
        <DeepDive title="Links of singularities, the graph test and the signature" accentColor="rose">
          <p>
            <strong>Links.</strong> The equation z<sub>1</sub>
            <sup>a₁</sup> + … + z<sub>m</sub>
            <sup>aₘ</sup> = 0 in ℂ<sup>m</sup> has a singular point at the origin. Cutting it with a small sphere S<sup>2m−1</sup> gives a smooth manifold Σ(a
            <sub>1</sub>, …, a<sub>m</sub>) of dimension 2m − 3, its link. Milnor showed in “Singular Points of Complex Hypersurfaces” (1968) that the link is
            (m − 3)-connected and that the nearby smooth level set {'{'}Σ z<sub>j</sub>
            <sup>aⱼ</sup> = ε{'}'}, the Milnor fibre, is a smooth manifold bounded by the link, built from (a<sub>1</sub> − 1)⋯(a<sub>m</sub> − 1) spheres of the middle
            dimension. It is parallelisable, so when the link is a sphere it lies in bP.
          </p>
          <p>
            <strong>The graph test.</strong> The link is a homology sphere exactly when the Alexander polynomial Δ(t) = ∏ (t − ω<sub>1</sub>
            <sup>i₁</sup>⋯ω<sub>m</sub>
            <sup>iₘ</sup>), over 0 &lt; i<sub>j</sub> &lt; a<sub>j</sub> with ω<sub>j</sub> = e<sup>2πi/aⱼ</sup>, has Δ(1) = ±1. Brieskorn turned this into a test on a
            graph: join a<sub>i</sub> and a<sub>j</sub> when they share a factor; the link is a homology sphere exactly when the graph has at least two isolated points,
            or one isolated point and a component with an odd number of vertices in which every pair has greatest common factor 2. The demo applies this test and, as a
            check, also computes Δ(1) by grouping the roots of unity by order: the product of 1 − ζ over the primitive d-th roots is p when d is a power of a prime p and 1
            otherwise. For four or more variables the link is simply connected, so by Smale’s theorem a homology sphere is a topological sphere.
          </p>
          <p>
            <strong>Which smooth sphere.</strong> Θ<sub>7</sub> = bP<sub>8</sub> ≅ ℤ/28, and a 7-sphere bounding a parallelisable 8-manifold W is class σ(W)/8 mod 28.
            Brieskorn computed the signature of the Milnor fibre by counting lattice points: σ = σ⁺ − σ⁻, where σ⁺ counts the tuples with 0 &lt; Σ i<sub>j</sub>/a
            <sub>j</sub> &lt; 1 mod 2 and σ⁻ those with 1 &lt; Σ i<sub>j</sub>/a<sub>j</sub> &lt; 2 mod 2. For (6k − 1, 3, 2, 2, 2) the count gives σ = 8k, class k
            mod 28, with the orientation in which x² + y³ + z⁵ has σ = −8. With three variables the link is a 3-manifold; it is a homology sphere when the exponents are
            pairwise coprime, and Milnor (1975) showed its π₁ is ⟨x, y, z | x<sup>p</sup> = y<sup>q</sup> = z<sup>r</sup> = xyz⟩, finite only for (2, 3, 5), the
            Poincaré homology sphere of{' '}
            <Link href="/poincare-conjecture/poincares-homology-sphere" className={LINK}>
              Poincaré’s Homology Sphere
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Where each version stands"
          theme="rose"
          description={
            <p>
              Tap any cell to see who settled that version in that dimension, and when. The violet cells in dimension 4 are the newest, from December 2026; below the grid, open what Ricci
              flow did next.
            </p>
          }
        />
        <WhereEachVersionStands />
        <DeepDive title="Dimension 4, and what the proof taught" accentColor="rose">
          <p>
            <strong>Freedman and Donaldson.</strong> In 1982 Michael Freedman classified simply connected closed topological 4-manifolds by their intersection forms,
            which settles the topological Poincaré conjecture in dimension 4. A year later Simon Donaldson, using gauge theory from physics, proved that the
            intersection form of a smooth simply connected closed 4-manifold, if definite, must be diagonal (1983). Together they show that many topological 4-manifolds
            have no smooth structure at all, and that smooth and topological 4-manifolds behave very differently.
          </p>
          <p>
            <strong>Exotic ℝ⁴.</strong> Every ℝⁿ with n ≠ 4 has exactly one smooth structure. ℝ⁴ has exotic ones, which came out of the work of Freedman and Donaldson,
            and Clifford Taubes showed in 1987 that there are uncountably many. Whether S⁴ has even one exotic twin is the question of the smooth 4-dimensional
            Poincaré conjecture, for decades one of the central open problems of topology. Candidates came and went: Selman Akbulut showed in 2010 that an infinite family of
            Cappell–Shaneson homotopy 4-spheres are standard. See also{' '}
            <Link href="/poincare-conjecture/higher-dimensions-first" className={LINK}>
              Higher Dimensions First
            </Link>{' '}
            for why dimensions 5 and up were easier.
          </p>
          <p>
            <strong>December 2026: exotic 4-spheres.</strong> On 4 December 2026 OpenAI posted a{' '}
            <a href="https://github.com/openai/math/blob/main/history.md#december-4-2026" target="_blank" rel="noreferrer" className={LINK}>
              proof written in Lean
            </a>{' '}
            that some smooth 4-manifold is homeomorphic to S⁴ but not diffeomorphic to it, so the smooth conjecture is false. Three days later Ciprian Manolescu posted a{' '}
            <a href="https://github.com/manolesc/ExoticFourSphere" target="_blank" rel="noreferrer" className={LINK}>
              second Lean proof
            </a>
            , produced by Levent Alpöge at Anthropic, which shares no code with the first. Andrew Sutherland of MIT{' '}
            <a href="https://math.mit.edu/~drew/exotic4sphere/" target="_blank" rel="noreferrer" className={LINK}>
              checked both independently
            </a>{' '}
            and every check passed. OpenAI’s six accompanying papers claim more, including infinitely many exotic 4-spheres; the Lean proofs do not cover that, and the papers are
            not yet refereed.
          </p>
          <p>
            <strong>What the proof taught.</strong> Perelman’s proof made geometric flows a working tool: Ricci flow has since proved the differentiable sphere theorem
            (Brendle and Schoen, 2009), and geometrisation, proved along the way, frames work such as Agol’s 2012 proof of the virtual Haken conjecture. Perelman was
            awarded the Fields Medal in 2006 and declined it; in 2010 the Clay Mathematics Institute awarded him the Millennium Prize for the Poincaré conjecture, and he
            declined that too. The status facts on this page are as of 23 December 2026. See also{' '}
            <Link href="/geometric-flows/ricci-flow" className={LINK}>
              Ricci flow in Geometric Flows
            </Link>
            ,{' '}
            <Link href="/algebraic-topology/higher-homotopy" className={LINK}>
              higher homotopy groups
            </Link>
            , the{' '}
            <Link href="/topology" className={LINK}>
              Topology
            </Link>{' '}
            module, and the{' '}
            <Link href="/hopf-fibration" className={LINK}>
              Hopf Fibration
            </Link>
            : Milnor’s 7-manifolds are 3-sphere bundles over S⁴, cousins of the quaternionic Hopf fibration S⁷ → S⁴.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-2 pl-5">
          <li>The topological Poincaré conjecture is true in every dimension: Smale for 5 and up, Freedman for 4, Perelman for 3.</li>
          <li>The smooth version fails in many dimensions: S⁷ carries 28 smooth structures, first found by Milnor in 1956.</li>
          <li>Brieskorn found all 28 smooth 7-spheres as solutions of simple polynomial equations, told apart by a signature mod 28.</li>
          <li>In dimension 4 the smooth Poincaré conjecture is false, by two independent Lean proofs of December 2026: exotic 4-spheres exist. The papers are not yet refereed, and the count is unknown.</li>
        </ul>
      </SummaryCard>
    </PoincarePageLayout>
  );
}
