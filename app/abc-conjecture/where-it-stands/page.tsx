import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AbcConjecturePageLayout } from '@/components/AbcConjecture/AbcConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { StatusBoard } from '@/components/AbcConjecture/Status/StatusBoard';
import { ConsequenceMap } from '@/components/AbcConjecture/Status/ConsequenceMap';
import { ReadingTheClaim } from '@/components/AbcConjecture/Status/ReadingTheClaim';

export const metadata: Metadata = {
  title: 'Where It Stands | abc Conjecture | MathAtlas',
  description:
    'The abc conjecture is open. A dated status board as of 8 December 2026: what is proved, what abc would imply and what is known without it, the disputed IUT proof, and the unverified announcement of 7 December 2026, whose released Lean files contain statements but no proofs.',
};

const LINK = 'text-module hover:underline';

export default function WhereItStandsPage() {
  return (
    <AbcConjecturePageLayout slug="where-it-stands">
      <PageHeader title="Where It Stands" theme="violet">
        <p>
          As of 8 December 2026 the abc conjecture is open. The polynomial version is a theorem, exponential bounds are proved, every hit below 10¹⁸ is known,
          and the exceptional triples are known to be rare. Two claimed proofs stand unresolved: Mochizuki’s, published in 2021 and disputed, and one announced
          on 7 December 2026 by Levent Alpöge, working with a colleague and with Claude, for which only theorem statements are public. This page is dated; claims
          about recent work will age.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Status Board"
          theme="violet"
          description={
            <p>
              What is proved, computed, disputed and claimed, on one board. Filter by kind and select a card for the detail and the source.
            </p>
          }
        />
        <StatusBoard />
        <DeepDive title="How a claim becomes a theorem" accentColor="violet">
          <p>
            A claimed proof becomes accepted when experts other than its authors have read and checked it, usually through refereeing and then years of use. For
            IUT this has not happened on a broad scale in fourteen years, despite publication (see{' '}
            <Link href="/abc-conjecture/mochizuki-and-iut" className={LINK}>
              Mochizuki and IUT
            </Link>
            ). A proof written in a proof assistant such as Lean can short-cut much of this: once the definitions and the statement are agreed to say what they
            should, the computer checks every step. That is what happened with the Riemann hypothesis in November 2026, when a Lean proof released on the 20th
            was certified by the Lean FRO and the Mathlib Initiative on the 21st (see the{' '}
            <Link href="/riemann-hypothesis/the-state-of-play" className={LINK}>
              Riemann Hypothesis
            </Link>{' '}
            module). The same route is open to the December announcement, but only once proofs are released.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What abc Would Settle"
          theme="violet"
          description={
            <p>
              The consequences around the conjecture, coloured by what is known without it. Switch to “If abc is true” to light them all, and select one to
              compare what abc would give with what is proved.
            </p>
          }
        />
        <ConsequenceMap />
        <DeepDive title="Why one inequality reaches so far" accentColor="violet">
          <p>
            Most of these questions ask when a sum of numbers made of few primes, or of high powers, can again be made of few primes. Each can be rearranged
            into an a + b = c with a small radical. A perfect power xⁿ contributes only x to the radical, so equations among perfect powers turn into triples of
            high quality, which abc forbids. Fermat, Catalan, Pillai, Hall and Fermat–Catalan all go this way (see{' '}
            <Link href="/abc-conjecture/fermat-from-abc" className={LINK}>
              Fermat from abc
            </Link>{' '}
            and{' '}
            <Link href="/abc-conjecture/powers-side-by-side" className={LINK}>
              Powers Side by Side
            </Link>
            ).
          </p>
          <p>
            The deeper consequences need abc over number fields. Elkies (1991) showed that a Belyi map, which sends any curve onto the projective line branched
            over only 0, 1 and ∞, turns rational points of a curve of genus at least 2 into abc triples over a number field with small radicals; abc then bounds
            their heights, which gives Mordell’s conjecture, and an effective abc would make it effective. Bombieri (1994) did the same for Roth’s theorem, and
            Granville and Stark (2000) showed that a uniform abc over number fields would rule out Siegel zeros for imaginary quadratic fields.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Reading the December Claim"
          theme="violet"
          description={
            <p>
              The files released with the announcement of 7 December 2026, read one by one, and the explicit form of abc one of them states. Filter by theme,
              then slide n to see the constant.
            </p>
          }
        />
        <ReadingTheClaim />
        <DeepDive title="What was announced, and what was released" accentColor="violet">
          <p>
            <strong>The announcement.</strong> On 7 December 2026 Levent Alpöge, a mathematician at Anthropic, announced on X that he and a colleague, not yet
            named, working with Claude, had proofs of the abc conjecture over number fields and of related results, including Vojta’s conjecture, effective
            forms of Roth’s theorem and of Mordell’s conjecture, and an effective Zilber–Pink. The claim is announced and unverified.
          </p>
          <p>
            <strong>What can be read.</strong> The released archive holds 41 Lean files, 7,424 lines in all, which define the objects involved and state the
            theorems. Each states one theorem, <code>theorem statement : Statement := sorry</code>: in Lean, sorry stands in for a proof that has not been supplied, so
            nothing in the files can be checked except that the statements make sense. One file, AbcInequalityRationals, states an explicit abc for the
            rational numbers: c ≤ K · rad(abc)<sup>1+1/(n+1)</sup> with K = 2<sup>2<sup>2<sup>12n+90</sup></sup></sup>. Others state abc over number fields with
            constants depending on the degree, Szpiro’s conjecture, Vojta’s conjecture and more.
          </p>
          <p>
            <strong>The contrast with November.</strong> Alpöge’s proof of the Riemann hypothesis, released on 20 November 2026, came as about 17 million lines
            of Lean with every proof present, and was independently certified the next day. The December release proves none of its theorems. Until they appear and are
            checked, the abc conjecture over the rational numbers, which these statements would include, remains open.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>As of 8 December 2026 the abc conjecture is open.</li>
          <li>Proved: the polynomial version and exponential bounds; power-saving bounds on the exceptional set are proved in preprints (2024–2026). Computed: every hit below 10¹⁸.</li>
          <li>abc would settle or sharpen a dozen problems; Fermat and Catalan were proved other ways, Wieferich, Pillai, Hall and Szpiro remain open.</li>
          <li>Mochizuki’s claimed proof of 2012 was published in 2021 and is disputed; the 7 December 2026 announcement has released statements only, each theorem’s proof a sorry.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/abc-conjecture/almost-always-true" className={LINK}>
            Almost Always True
          </Link>{' '}
          for the newest theorems,{' '}
          <Link href="/abc-conjecture/what-is-proved" className={LINK}>
            What Is Proved
          </Link>{' '}
          for the unconditional bounds, and the{' '}
          <Link href="/birch-swinnerton-dyer/where-it-stands" className={LINK}>
            Birch and Swinnerton-Dyer
          </Link>{' '}
          module for another open problem about elliptic curves.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
