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
    'Two Lean proofs of the abc conjecture were released in December 2026 and passed independent checks; neither is refereed yet. A dated status board as of 23 December 2026: what is proved, what abc implies and what is known without it, the disputed IUT proof, and how to read the new proofs.',
};

const LINK = 'text-module hover:underline';

export default function WhereItStandsPage() {
  return (
    <AbcConjecturePageLayout slug="where-it-stands">
      <PageHeader title="Where It Stands" theme="violet">
        <p>
          In December 2026 two groups released proofs of the abc conjecture written in Lean, where a computer checks every step: OpenAI, and Levent Alpöge working
          with a colleague and with Claude. An independent check confirmed that Lean accepts both. Mathematicians have not yet refereed either one. Mochizuki’s
          earlier claimed proof, published in 2021, is still disputed. This is the state as of 23 December 2026, and it will age.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Status Board"
          theme="violet"
          description={
            <p>
              What is proved, checked by computer, computed, disputed and claimed, on one board. Filter by kind and select a card for the detail and the source.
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
            module). In December the two proofs of abc took the same route. Andrew Sutherland of MIT ran independent checks of{' '}
            <a href="https://math.mit.edu/~drew/abc/" target="_blank" rel="noreferrer" className={LINK}>
              OpenAI’s proof
            </a>{' '}
            and of{' '}
            <a href="https://math.mit.edu/~drew/alpoge-anon-claude/" target="_blank" rel="noreferrer" className={LINK}>
              Alpöge’s proofs
            </a>
            , and all of them passed. He notes that whether the formal statements say what is intended is a separate question, which only people can settle.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What abc Settles"
          theme="violet"
          description={
            <p>
              The consequences around the conjecture, coloured by what is known without it. Switch to “With abc” to light them all, and select one to
              compare what abc gives with what was proved another way.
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
          title="Reading the December Proofs"
          theme="violet"
          description={
            <p>
              The 41 statements Alpöge announced on 7 December 2026, read one by one, and the explicit form of abc in one of them. Switch between the first release and
              the proofs that followed, filter by theme, then slide n to see the constant.
            </p>
          }
        />
        <ReadingTheClaim />
        <DeepDive title="What was announced, and what was released" accentColor="violet">
          <p>
            <strong>The announcement.</strong> On 7 December 2026 Levent Alpöge, a mathematician at Anthropic, announced on X that he and a colleague, not yet
            named, working with Claude, had proofs of the abc conjecture over number fields and of related results, including Vojta’s conjecture, effective
            forms of Roth’s theorem and of Mordell’s conjecture, and an effective Zilber–Pink.
          </p>
          <p>
            <strong>The first release.</strong> The first archive held 41 Lean files, 7,424 lines in all, which define the objects involved and state the
            theorems. Each stated one theorem, <code>theorem statement : Statement := sorry</code>: in Lean, sorry stands in for a proof that has not been supplied, so
            at that point there was nothing to check. One file, AbcInequalityRationals, states an explicit abc for the
            rational numbers: c ≤ K · rad(abc)<sup>1+1/(n+1)</sup> with K = 2<sup>2<sup>2<sup>12n+90</sup></sup></sup>. Others state abc over number fields with
            constants depending on the degree, Szpiro’s conjecture, Vojta’s conjecture and more.
          </p>
          <p>
            <strong>The proofs.</strong> They followed on 12 December: about 14.6 million lines of Lean, proving all 41 statements. Sutherland’s 448 checks all passed
            by 16 December. On the same day, 12 December, OpenAI released its own proof of abc, in about 248,000 lines, and that passed too. Its classical statement matches the one in Formal Conjectures, a public collection written by other people.
          </p>
          <p>
            <strong>What is left.</strong> Neither proof has been refereed. The papers and the Lean code have to be read, and the definitions confirmed, before
            mathematicians will call abc a theorem in the usual sense. The same goes for OpenAI’s Lean proof of Beal’s
            conjecture, released on 14 December and also checked.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Two separate Lean proofs of abc were released in December 2026, and both passed independent checks. As of 23 December neither has been refereed.</li>
          <li>Proved in published or posted papers: the polynomial version and exponential bounds; power-saving bounds on the exceptional set are proved in preprints (2024–2026). Computed: every hit below 10¹⁸.</li>
          <li>abc settles or sharpens a dozen problems. Fermat and Catalan were proved other ways; Wieferich, Pillai, Hall and Szpiro have no other proof.</li>
          <li>Mochizuki’s claimed proof of 2012 was published in 2021 and is still disputed. The December proofs do not settle whether his argument works.</li>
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
          module for another famous problem with a Lean proof waiting to be refereed.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
