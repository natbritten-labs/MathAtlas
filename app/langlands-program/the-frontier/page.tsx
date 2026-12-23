import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LanglandsPageLayout } from '@/components/Langlands/LanglandsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { StatusMap } from '@/components/Langlands/Frontier/StatusMap';
import { GenusTwo } from '@/components/Langlands/Frontier/GenusTwo';
import { SixtyYears } from '@/components/Langlands/Frontier/SixtyYears';

export const metadata: Metadata = {
  title: 'The Frontier | The Langlands Program | MathAtlas',
  description:
    'What is proved in the Langlands program, what is not, and what was settled recently. An interactive map of statements with their status and sources, the 4 × 4 Euler factors of a genus 2 curve computed prime by prime, and a timeline from Gauss to 2026.',
};

export default function TheFrontierPage() {
  return (
    <LanglandsPageLayout slug="the-frontier">
      <PageHeader title="The Frontier" theme="violet">
        <p>
          The Langlands program is not a theorem waiting for a proof. It is a map: some regions surveyed in detail,
          some reached only in the last few years, and large parts still blank. This lesson is the map as it stood in
          late 2026, with a source for every claim, and one computation at its edge.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Map"
          theme="violet"
          description={
            <p>
              Select a statement to read what it says, who proved it and when, and what it rests on. Then switch off
              “Proved” to see what is left, or pick a decade to see when each region was settled.
            </p>
          }
        />
        <StatusMap />
        <DeepDive title="How to Read the Map, and What It Leaves Out" accentColor="violet">
          <p>
            Langlands’s conjectures come in two kinds. <em>Reciprocity</em> says that an object from arithmetic, a
            Galois representation or the point counts of a variety, is matched by an automorphic form with the same
            L-function. <em>Functoriality</em> says that automorphic forms on one group transfer to another whenever
            there is a map between the dual groups. Both are stated for every reductive group over every number field,
            and both have twins in three other settings: at a single prime (local), for function fields of curves over
            finite fields, and for Riemann surfaces (geometric). A theorem in one setting is not a theorem in another.
            The geometric Langlands conjecture proved in 2024 is an equivalence of categories on a Riemann surface; it
            does not prove modularity of anything over the rational numbers.
          </p>
          <p>
            The map uses four grades of status, and the difference between them matters. Proved means the proof is
            published or accepted. A proof not yet refereed is complete according to its authors, but no journal has
            accepted it yet. Among papers that is the five-paper proof of geometric Langlands by Gaitsgory,
            Raskin and seven co-authors (2024), and the modularity theorem for abelian surfaces of Boxer, Calegari, Gee
            and Pilloni (2025). Three more boxes rest on proofs written in Lean, where a computer checks every step: the
            Riemann hypothesis, the Artin conjecture and the Birch and Swinnerton-Dyer conjecture, all from November and
            December 2026. Independent checks agree that Lean accepts them, and people have still to read and referee the
            arguments. Partial covers special cases, one direction of a correspondence, or a result that still
            waits on an input. Arthur’s classification for symplectic and orthogonal groups is in that last position:
            a 2024 paper by Atobe, Gan, Ichino, Kaletha, Mínguez and Shin supplied the local arguments the 2013 book
            had deferred, and states that the classification is now conditional only on the twisted weighted
            fundamental lemma.
          </p>
          <p>
            What the number field column shows is how narrow the proved region is. Reciprocity is complete for GL
            <sub>1</sub>, which is class field theory. For GL<sub>2</sub> it is known for elliptic curves over Q, over
            real quadratic fields and over some imaginary quadratic fields, for odd two-dimensional representations,
            and little else; the even two-dimensional case, where the matching objects are Maass forms, is open.
            Beyond GL<sub>2</sub> the first general modularity result is the 2025 preprint on abelian surfaces. For
            function fields the picture is far better: the correspondence for GL<sub>n</sub> is a theorem in both
            directions, and for every group in one direction.
          </p>
          <p>
            This is a selection, not a census. It omits whole areas: the trace formula and its stabilisation, the
            p-adic and mod p local correspondences, the relative program around periods of automorphic forms, and
            Langlands’s own later proposal, “beyond endoscopy”. Where a lesson of this module computes an instance of
            a statement, its card links to it. See also{' '}
            <Link href="/langlands-program/the-dual-group" className="underline underline-offset-2">
              The Dual Group and Functoriality
            </Link>{' '}
            and{' '}
            <Link href="/langlands-program/the-rosetta-stone" className="underline underline-offset-2">
              The Rosetta Stone
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Next Case: Genus 2"
          theme="violet"
          description={
            <p>
              Step through the primes and watch four roots land on the circle where an elliptic curve had two. Then
              press Play and compare the histogram with the dashed prediction, and try the third curve, which follows
              a different law.
            </p>
          }
        />
        <GenusTwo />
        <DeepDive title="Abelian Surfaces, USp(4), and What Was Proved in 2025" accentColor="violet">
          <p>
            An elliptic curve has genus 1, and its L-function has one 2 × 2 factor per prime, 1 − a<sub>p</sub>T + pT
            <sup>2</sup>. A curve y<sup>2</sup> = f(x) with f of degree 5 has genus 2. Its Jacobian is an abelian
            surface, a two-dimensional relative of an elliptic curve, and its L-function has a 4 × 4 factor: L
            <sub>p</sub>(T) = 1 + c<sub>1</sub>T + c<sub>2</sub>T<sup>2</sup> + pc<sub>1</sub>T<sup>3</sup> + p
            <sup>2</sup>T<sup>4</sup>. Two point counts determine it: c<sub>1</sub> = N<sub>1</sub> − p − 1 and c
            <sub>2</sub> = (N<sub>2</sub> − p<sup>2</sup> − 1 + c<sub>1</sub>
            <sup>2</sup>)/2, where N<sub>1</sub> and N<sub>2</sub> count points over the fields with p and p
            <sup>2</sup> elements. By Weil’s theorem the four roots have absolute value p<sup>−1/2</sup>, so they are
            fixed by two angles, and a pair of angles is exactly a conjugacy class in the compact symplectic group
            USp(4), as a single angle is a class in SU(2).
          </p>
          <p>
            The generalised Sato–Tate conjecture says that as p varies these classes are equidistributed in a compact
            group attached to the curve, its Sato–Tate group. Fité, Kedlaya, Rotger and Sutherland (2012) showed that
            for an abelian surface this group is one of a list of 55, that at most 52 of these occur and each of those
            is realised by an explicit genus 2 curve, and that 34 occur over Q. A curve with no extra endomorphisms
            gets the whole of USp(4), where the Weyl integration formula gives the density (8/π<sup>2</sup>)(cos θ
            <sub>1</sub> − cos θ<sub>2</sub>)<sup>2</sup> sin<sup>2</sup> θ<sub>1</sub> sin<sup>2</sup> θ<sub>2</sub>{' '}
            for the two angles; the trace then has even moments 1, 3, 14, 84. For such a curve equidistribution is{' '}
            <strong>not proved</strong>. What the demo shows for the first two curves is numerical evidence, in the
            same form as the semicircle in{' '}
            <Link href="/langlands-program/sato-tate" className="underline underline-offset-2">
              The Sato–Tate Law
            </Link>{' '}
            before 2008.
          </p>
          <p>
            The third curve belongs to a family found by Tautz, Top and Verberkmoes (1991), y<sup>2</sup> = x
            <sup>5</sup> − 5x<sup>3</sup> + 5x + t, whose Jacobians have real multiplication by (1 + √5)/2. The extra
            endomorphism is defined over Q(√5), and the group shrinks to the normaliser of SU(2) × SU(2): at primes
            that stay prime in Q(√5), those with p ≡ ±2 mod 5, the trace is exactly zero, and the moments become 1, 5,
            35. The demo’s reference curves are computed from these two densities by numerical integration.
          </p>
          <p>
            On the automorphic side the matching objects are Siegel modular forms of weight 2 on the group GSp
            <sub>4</sub>. Brumer and Kramer made the expected correspondence precise as the paramodular conjecture.
            Weight 2 is the hard weight: these forms do not appear in the cohomology that the Taylor–Wiles method
            uses. Boxer, Calegari, Gee and Pilloni proved in a 2018 preprint (published 2021) that abelian surfaces
            over totally real fields are <em>potentially</em> modular, that is, modular after enlarging the field. In
            February 2025 they posted a proof that a positive proportion of abelian surfaces over Q are modular
            outright: those that are ordinary at 3 and “3-distinguished”, subject to assumptions on the 3-torsion
            representation, including a big image hypothesis and a technical condition at the prime 2. As of November
            2026 that paper is a 230-page preprint. Whether it covers any particular curve in this demo is not
            something this page checks, and the paramodular conjecture in general is open.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Sixty Years"
          theme="violet"
          description={
            <p>
              Drag across the timeline, or press Play, and watch the small map fill in as the years pass. Tap any mark
              to read what happened and follow its source.
            </p>
          }
        />
        <SixtyYears />
        <DeepDive title="The Letter, the Slogan, and How to Read the News" accentColor="violet">
          <p>
            In January 1967 Robert Langlands, thirty years old and at Princeton, wrote out seventeen pages by hand for
            André Weil, who had invited him to come and talk. The pages introduced what is now called the L-group and
            sketched the conjectures that became the program. His covering note said that after writing the letter he
            had realised there was hardly a statement in it of which he was certain, and went on: “If you are willing
            to read it as pure speculation I would appreciate that; if not—I am sure you have a waste basket handy.”
            Weil had the letter typed, and the typescript circulated among specialists for years.
          </p>
          <p>
            The program is often called a “grand unified theory of mathematics”, a phrase associated with Edward
            Frenkel and repeated in many headlines since. It is apt in one way: the conjectures tie together number
            theory, representation theory and geometry, and methods cross between them. It misleads if it suggests a
            single statement that could one day be proved, after which the matter would be closed. The program is a
            family of conjectures indexed by a group, a field and a direction, and the map above has open boxes that
            no present method reaches.
          </p>
          <p>
            So when a headline announces a proof of “the Langlands conjecture”, three questions sort it out. Which
            column of the Rosetta stone: number fields, function fields, or Riemann surfaces? Which group: GL
            <sub>2</sub>, GL<sub>n</sub>, GSp<sub>4</sub>, or all of them? And which field or which objects: all
            elliptic curves over Q, a positive proportion of abelian surfaces, unramified local systems in
            characteristic zero? Each answer is on the card of the corresponding box. A fourth question is whether the
            proof has been refereed, which for very long papers can take years and says nothing against them.
          </p>
          <p>
            The timeline’s prizes are those most directly tied to the program: Fields Medals to Drinfeld (1990),
            Laurent Lafforgue (2002), Ngô (2010) and Scholze (2018), and Abel Prizes to Wiles (2016) and Langlands
            (2018). The most recent entries are a 2025 Breakthrough Prize for the geometric proof, a 2026 preprint
            of Hansen and Mann that sets out a programme, not yet a proof, for the categorical form of the local
            correspondence, and the Lean proofs of December 2026.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>The Langlands program is a family of conjectures, sorted by group, field and setting, not one statement.</li>
          <li>Over function fields and Riemann surfaces much is proved; over number fields the proved region is narrow.</li>
          <li>Genus 2 curves have 4 × 4 Euler factors, and their modularity was claimed for a positive proportion in a 2025 preprint by Boxer, Calegari, Gee and Pilloni.</li>
          <li>The Artin conjecture and Birch and Swinnerton-Dyer have Lean proofs from December 2026, checked by computer and not yet refereed.</li>
          <li>Functoriality and reciprocity in general, and the Ramanujan and Selberg conjectures, remain open.</li>
        </ul>
      </SummaryCard>
    </LanglandsPageLayout>
  );
}
