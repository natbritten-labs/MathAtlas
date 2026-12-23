import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AbcConjecturePageLayout } from '@/components/AbcConjecture/AbcConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { IutTimeline } from '@/components/AbcConjecture/Iut/IutTimeline';
import { IdentifyTheCopies } from '@/components/AbcConjecture/Iut/IdentifyTheCopies';
import { ProofChain } from '@/components/AbcConjecture/Iut/ProofChain';

export const metadata: Metadata = {
  title: 'Mochizuki and IUT | abc Conjecture | MathAtlas',
  description:
    'Shinichi Mochizuki’s 2012 claim to prove abc through inter-universal Teichmüller theory, its 2021 publication in PRIMS, the 2018 objection of Peter Scholze and Jakob Stix to Corollary 3.12, Kirti Joshi’s preprints, and Project LANA’s July 2026 interim report, presented as each side states it.',
};

const LINK = 'text-module hover:underline';

export default function MochizukiAndIutPage() {
  return (
    <AbcConjecturePageLayout slug="mochizuki-and-iut">
      <PageHeader title="Mochizuki and IUT" theme="violet">
        <p>
          In August 2012 Shinichi Mochizuki, of the Research Institute for Mathematical Sciences in Kyoto, released four papers developing what he called
          inter-universal Teichmüller theory, IUT for short, and claimed that they prove the abc conjecture. In 2018 Peter Scholze and Jakob Stix argued that one
          step fails. In 2021 the papers were published in Kyoto’s own journal. In 2026 a team working with the Lean proof assistant narrowed the disagreement to
          a single question it could not yet answer. Frank Calegari’s remark of 2017, that abc had become “a theorem in Kyoto but a conjecture everywhere else”, is often quoted. This lesson sets out the record and
          what each side says, as of December 2026.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Fourteen Years"
          theme="violet"
          description={
            <p>
              The main events from the preprints to Project LANA’s interim report. Select an event to read it and its source, and switch the parties on and off.
            </p>
          }
        />
        <IutTimeline />
        <DeepDive title="What the theory sets out to do" accentColor="violet">
          <p>
            <strong>From Szpiro to abc.</strong> IUT aims at Szpiro’s inequality, which bounds the discriminant of an elliptic curve by a power of its conductor;
            applied to the Frey curve of a triple it gives abc (see{' '}
            <Link href="/abc-conjecture/szpiro-and-the-frey-curve" className={LINK}>
              Szpiro and the Frey Curve
            </Link>
            ). For an elliptic curve over a number field, the discriminant is measured by a parameter q at the primes of bad reduction. The theory wants to show
            that q cannot be too large.
          </p>
          <p>
            <strong>Two copies of arithmetic.</strong> Mochizuki’s idea is to take two copies of the arithmetic of the number field, called Hodge theaters, and
            join them by the Θ-link, which matches the values q<sup>j²</sup> of a theta function on one side with q on the other, for j = 1, …, (ℓ − 1)/2 and a
            chosen prime ℓ. No ring map can do this, because it would square some numbers and not others, so the link carries only multiplicative structure.
            Anabelian geometry, which reconstructs a curve from its fundamental group, is then used to describe one side in terms the other can read, up to
            controlled indeterminacies. Theorem 3.11 of the third paper is this description; Corollary 3.12 turns it into an inequality between log-volumes, and
            the fourth paper turns that inequality into Szpiro’s.
          </p>
          <p>
            <strong>Why checking is hard.</strong> The papers run to more than 500 pages and depend on a long series of earlier papers. The terms are new, and
            ordinary intuition about schemes is said not to apply. Project LANA’s report notes that early on many outside experts could not find where the key
            point of the argument lay, so the debate was about whether the proof could be read as much as whether it was right.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Identifying the Copies"
          theme="violet"
          description={
            <p>
              A cartoon of the Scholze–Stix objection. Each j contributes a copy of q scaled by j². If the real lines on the two sides of the Θ-link are taken
              to be the same line, the two routes around their diagram differ by the average of the j², which grows like ℓ². Change ℓ and switch between the
              readings.
            </p>
          }
        />
        <IdentifyTheCopies />
        <DeepDive title="The objection, the reply, and LANA’s reading" accentColor="violet">
          <p>
            <strong>Scholze and Stix (2018).</strong> In “Why abc is still a conjecture” they simplify the setting until the relevant objects are copies of the
            real line, the place where log-volumes live. They argue that nothing stops those copies being identified with one another, and that once they are,
            a diagram that the argument needs does not commute: one way round scales by 1, the other by (1/ℓ*)(1² + 2² + … + ℓ*²), where ℓ* = (ℓ − 1)/2. Forcing
            it to commute costs a factor of order ℓ², and an inequality weakened by that much no longer gives abc. They concluded that the gap is so severe that
            small modifications will not rescue the proof strategy.
          </p>
          <p>
            <strong>Mochizuki’s reply.</strong> Mochizuki answered that the simplification is the mistake. The theory keeps objects, labels and Hodge theaters
            apart on purpose, and identifying them changes it into a different theory, for which the objection is correct but irrelevant. He agrees that
            the diagram does not commute in a single ring structure. In his reading, Corollary 3.12 is not obtained by comparing numbers across the Θ-link at
            all.
          </p>
          <p>
            <strong>Project LANA (July 2026).</strong> LANA’s interim report translates the Scholze–Stix diagram into its own terms and confirms it does not
            commute. It agrees with Mochizuki that his derivation does not factor through that diagram: the final inequality comes from comparing two
            constructions of the same object on one side of the link. But the argument then needs those two constructions to agree, a compatibility the report
            numbers (9-1), and LANA has not been able to prove it. The report makes no claim about whether the gap can be filled, and records that many of its
            members believe the original papers contain no proof that could be formalised, without full agreement.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Where the Chain Is Disputed"
          theme="violet"
          description={
            <p>
              The argument runs from IUT’s construction to abc in five links. Choose whose reading to show and select a link: only one is in dispute.
            </p>
          }
        />
        <ProofChain />
        <DeepDive title="Publication, prizes, alternatives and Lean" accentColor="violet">
          <p>
            <strong>Publication.</strong> On 3 April 2020 RIMS announced that the papers had been accepted by Publications of the Research Institute for
            Mathematical Sciences, whose chief editor is Mochizuki; he recused himself from the review. They appeared in volume 57 in March 2021. Kiran Kedlaya
            and Edward Frenkel were among those who questioned the decision. Publication did not change the view of most number theorists that the step to
            Corollary 3.12 is unresolved.
          </p>
          <p>
            <strong>Other attempts.</strong> Kirti Joshi of the University of Arizona has posted a series of preprints building arithmetic Teichmüller spaces by
            different means, the fourth titled a proof of the abc conjecture (arXiv 2403.10430, March 2024), and in April 2025 a “Final report” (arXiv 2505.10568)
            arguing that the Scholze–Stix objections are mistaken and that Mochizuki’s proof is also incomplete. His work has not won acceptance from either camp. In 2023 Nobuo Kawakami offered a million-dollar prize for a peer-reviewed paper showing an essential defect in IUT.
          </p>
          <p>
            <strong>Project LANA.</strong> Lean for ANAbelian geometry, announced by ZEN University’s ZEN Mathematics Center on 31 March 2026, is led by
            Fumiharu Kato with Johan Commelin, Kiran Kedlaya, Yuichiro Hoshi and Adam Topaz. It aims to formalise anabelian geometry in Lean and to test IUT by
            formalising it. Mochizuki’s group, working separately, has begun its own Lean code, and the two sides now discuss the disputed step through it. The
            interim report of 17 July 2026 says the Lean code built so far still contains many black boxes and is not a complete formal proof. Formal verification can settle a proof,
            but only once someone writes the missing part.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Mochizuki claimed a proof of abc in 2012 through inter-universal Teichmüller theory; it was published in PRIMS in 2021.</li>
          <li>Scholze and Stix (2018) argue that the step from Theorem 3.11 to Corollary 3.12 fails: identifying copies of the real line loses a factor of order ℓ².</li>
          <li>Mochizuki replies that the copies must not be identified and that Corollary 3.12 does not compare the two sides directly.</li>
          <li>Project LANA (July 2026) narrowed the question to one compatibility it cannot yet prove, and gave no verdict. The Lean proofs of abc released in December 2026 are separate work and do not settle whether IUT is correct.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/abc-conjecture/szpiro-and-the-frey-curve" className={LINK}>
            Szpiro and the Frey Curve
          </Link>{' '}
          for the inequality IUT aims at,{' '}
          <Link href="/abc-conjecture/where-it-stands" className={LINK}>
            Where It Stands
          </Link>{' '}
          for the Lean proofs of December 2026, and the{' '}
          <Link href="/p-adic-numbers" className={LINK}>
            p-adic Numbers
          </Link>{' '}
          module for the local fields the theory works over.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
