import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HodgePageLayout } from '@/components/Hodge/HodgePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WhatIsKnown } from '@/components/Hodge/Status/WhatIsKnown';
import { Timeline } from '@/components/Hodge/Status/Timeline';
import { WhatAProofWouldBring } from '@/components/Hodge/Status/WhatAProofWouldBring';
import { AS_OF, formatDate } from '@/lib/hodge/status';

export const metadata: Metadata = {
  title: 'Where It Stands | Hodge Conjecture | MathAtlas',
  description:
    'The Hodge conjecture is proved for divisors, curves, every variety of dimension at most three and some important families, and open in general. Slide through a century of results, sort what is proved from what is preprinted, claimed or withdrawn, and map what a proof would bring.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function WhereItStandsPage() {
  return (
    <HodgePageLayout slug="where-it-stands">
      <PageHeader title="Where It Stands" theme="cyan">
        <p>
          Three quarters of a century after Hodge stated it, the conjecture is proved for divisors, for curves, for every variety of
          dimension three or less, and for some important families, and it is open in general. The claims
          of 2026, the largest of them a proof from an AI system for abelian varieties with complex multiplication, are still being checked. This lesson sorts what is proved from what is claimed, and shows what a proof would
          bring.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="What Is Known"
          theme="cyan"
          description={
            <p>
              Drag the date from 1924 to today, or press Play, and watch cells and special families appear as they were proved or claimed,
              and one claim turn grey when it was withdrawn. Click a family for its precise claim and source.
            </p>
          }
        />
        <WhatIsKnown />
        <DeepDive title="Proved, preprinted, claimed, withdrawn" accentColor="cyan">
          <p>
            <strong>What “proved for a family” means.</strong> The conjecture is a statement about every rational class of type (p, p) on
            every smooth projective variety. A result for a family can mean all of that for every member (Markman’s theorem covers every
            rational Hodge class on every abelian fourfold), or only the particular classes in question (the Weil classes on Weil-type
            abelian fourfolds, which were the last missing piece). The grid counts a cell as known only when every variety of that
            dimension is covered in that codimension; a family, however large, earns a dot, not the cell.
          </p>
          <p>
            <strong>Four kinds of status.</strong> A refereed proof has been checked by experts for a journal and has stood up. A preprint
            is posted openly, usually on arXiv, and is read and discussed, but not yet refereed; many become theorems, some acquire
            corrections. A claim that has not been independently verified is one that no identified outsider has reported checking in full, even if a Lean proof comes with it. A withdrawn
            claim is one its authors have taken back; withdrawal says the argument is broken, not that the statement is false, and the
            notice for the K3 claim says exactly that.
          </p>
          <p>
            <strong>Formalised is not the same as verified.</strong> A proof in the Lean proof assistant is checked line by line by a
            computer against the formal statement written down. That is a strong guarantee about the argument, but it is only as good as
            the statement: if the definitions in the formal statement differ from the mathematicians’ ones, the check proves something
            else. Experts still have to compare the formal statement with the intended theorem. For CM abelian varieties only the main
            statement is formalised, not its consequences. MathVet, an independent reviewer, found that the formal
            statement matches the claim, but did not re-run the proof, and we found no completed re-run by an identified outsider. So it stays
            a claim here, with a Lean proof. Two things speak for it: Pol van Hoften and Jack Sempliner
            wrote out their own version of the proof, and James Milne’s survey of December 2026 states the result as a theorem.
          </p>
          <p>
            <strong>Why dates.</strong> Status changes: preprints are revised, refereed, corrected or withdrawn, and claims are confirmed or
            refuted. Every recent entry here carries its date and source, and the whole list was checked against the sources on{' '}
            {formatDate(AS_OF)}. Treat it as a snapshot of that day. See also{' '}
            <Link href="/hodge-conjecture/algebraic-cycles" className={LINK}>
              Cycles Cut Out by Equations
            </Link>{' '}
            for the statement itself, and{' '}
            <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
              the Riemann Hypothesis module
            </Link>{' '}
            for another Millennium problem’s state of play.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Timeline"
          theme="cyan"
          description={
            <p>
              Press Play to walk through a century of results in order, or click any dot for what happened, why it matters and the source.
              Expand 2025–2026 to pull apart the crowded recent months.
            </p>
          }
        />
        <Timeline />
        <DeepDive title="A century in six paragraphs" accentColor="cyan">
          <p>
            <strong>Before the conjecture.</strong> In 1924 Lefschetz proved that on an algebraic surface every integral class of the
            right type is the class of a curve, the (1,1) theorem. Hodge’s theory of harmonic integrals, published as a book in 1941, gave
            every class a unique harmonic representative and split cohomology into types (p, q), and at the 1950 International Congress in
            Cambridge, Massachusetts, Hodge asked whether every class of type (p, p) comes from subvarieties. Kodaira and Spencer gave the
            modern proof of the Lefschetz theorem in 1953.
          </p>
          <p>
            <strong>Repairs to the statement.</strong> Hodge asked for integer coefficients. Atiyah and Hirzebruch showed in 1962 that some
            torsion classes are not algebraic, and Kollár’s examples of 1992 showed failure even without torsion, so the conjecture is
            stated with rational coefficients. Grothendieck pointed out in 1969 that Hodge’s generalised conjecture was false as stated
            and corrected it. Zucker’s complex tori (1977) and Voisin’s work on Kähler manifolds (2002) showed that the word “projective”
            cannot be dropped: a proof has to use that the variety is algebraic.
          </p>
          <p>
            <strong>Motives and absolute Hodge classes.</strong> In the 1960s Grothendieck made the conjecture part of a larger picture:
            his standard conjectures and the theory of motives, a universal cohomology built from algebraic cycles. Weil found in 1977 the
            Hodge classes on certain abelian varieties that no divisor explains, and these Weil classes became the standard test case.
            Deligne proved in 1982 that every Hodge class on an abelian variety is absolute Hodge, a property algebraic classes have, and
            Cattani, Deligne and Kaplan proved in 1995 that Hodge loci are algebraic, exactly as the conjecture predicts.
          </p>
          <p>
            <strong>The prize.</strong> On 24 May 2000 in Paris the Clay Mathematics Institute named the Hodge conjecture one of seven
            Millennium Prize problems. It remains unclaimed, and the institute lists the problem as unsolved.
          </p>
          <p>
            <strong>2025–2026.</strong> Markman’s proof that Weil classes are algebraic on all Weil-type abelian fourfolds (February 2025)
            settled every abelian fourfold, and Floccari and Fu gave a second route for discriminant 1 through hyper-Kähler varieties.
            Voisin’s survey of September 2026 calls Markman’s result major progress and explains why the two classical approaches have
            stalled. In October OpenAI claimed a proof for CM abelian varieties in every codimension, and van Hoften and Sempliner then
            wrote their own version of it. The same week it withdrew three other papers, on products of K3 surfaces, Weil classes on split
            abelian eightfolds and Kuga–Satake correspondences, because of a sign error in an argument they rely on. By December preprints by Floccari and
            Fu and by Wen and Wen together covered every hyper-Kähler variety of generalised Kummer type.
          </p>
          <p>
            <strong>Neighbouring conjectures.</strong> Two OpenAI preprints of December 2026 concern relatives of the Hodge conjecture,
            not the conjecture itself. One claims the Mumford–Tate conjecture for abelian varieties over number fields, which compares the
            symmetries seen by Hodge theory with those seen by Galois theory. The other claims the Tate conjecture for divisors in positive
            characteristic. Its Lean proof covers varieties of dimension at most two over finite fields, and Andrew Sutherland has re-run
            the checks on that part. Neither settles any new case of the Hodge conjecture over ℂ.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What a Proof Would Bring"
          theme="cyan"
          description={
            <p>
              Click the boxes to see what the conjecture would imply and which relatives are proved, open or claimed. Then switch to the
              second view to see how a counterexample might look, beside a Hodge locus you can compute.
            </p>
          }
        />
        <WhatAProofWouldBring />
        <DeepDive title="Standard conjectures, motives and the Tate conjecture" accentColor="cyan">
          <p>
            <strong>The standard conjectures.</strong> In the 1960s Grothendieck proposed a short list of statements about algebraic cycles
            that would let cohomology be built from geometry. The Lefschetz standard conjecture asks that the inverse of the hard Lefschetz
            isomorphism be induced by an algebraic cycle on X × X; the Künneth standard conjecture asks that the projectors onto each
            H<sup>i</sup> in the decomposition of the diagonal be algebraic. In characteristic zero both are classes of type (p, p) on
            X × X, rational and Hodge, so the Hodge conjecture on X × X implies them: they are special cases, as Voisin’s survey stresses.
          </p>
          <p>
            <strong>Motives.</strong> Grothendieck’s motives are meant to be the common core of every cohomology theory, built from
            varieties with algebraic correspondences as maps. With the standard conjectures the category of pure motives over ℂ becomes a
            good one: semisimple, with ordinary cohomology a faithful realisation. Without them, much of the theory stays conditional, which
            is one reason the Hodge conjecture matters beyond itself.
          </p>
          <p>
            <strong>The Tate conjecture.</strong> Over finite fields there is no Hodge decomposition, but there is the Galois action on
            ℓ-adic cohomology. Tate’s conjecture says the classes fixed by Galois (suitably twisted) are spanned by algebraic cycles: the
            same shape of statement, with symmetry under Galois in place of type (p, p). It is open too. Milne had
            shown that the Hodge conjecture for CM abelian varieties would imply the Tate conjecture for abelian varieties over finite
            fields, so the CM claim of October 2026 would give that case as well. The consequence is not part of the Lean formalisation.
          </p>
          <p>
            <strong>What would settle it.</strong> The Clay prize rules ask, in general terms, for a solution published in a refereed
            journal and then accepted by the mathematical community for some time. A preprint, a
            formalised statement or a press release does not meet that bar on its own. A counterexample would settle it too: Voisin
            suggests looking for a Hodge locus not defined over a number field, which the conjecture forbids. See also{' '}
            <Link href="/hodge-conjecture/the-lefschetz-theorem" className={LINK}>
              The Lefschetz Theorem
            </Link>{' '}
            for more special points, and{' '}
            <Link href="/algebraic-topology/cohomology" className={LINK}>
              cohomology in the Algebraic Topology module
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>The Hodge conjecture is open: the Clay prize is unclaimed and the problem is listed as unsolved.</li>
          <li>It is proved for divisors, for curves, in every dimension up to three, and for families such as all abelian fourfolds.</li>
          <li>In October 2026 OpenAI claimed a proof for abelian varieties with complex multiplication, with a Lean version. It is not refereed, and no outside re-run was found.</li>
          <li>Other 2026 preprints cover generalised Kummer varieties, and three OpenAI papers were withdrawn after a sign error.</li>
          <li>A proof would give the Lefschetz and Künneth standard conjectures over ℂ, and Hodge loci defined over number fields.</li>
        </ul>
      </SummaryCard>
    </HodgePageLayout>
  );
}
