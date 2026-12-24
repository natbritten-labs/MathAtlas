import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CollatzConjecturePageLayout } from '@/components/CollatzConjecture/CollatzConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { StatusBoard } from '@/components/CollatzConjecture/WhereItStands/StatusBoard';
import { ResidueInduction } from '@/components/CollatzConjecture/WhereItStands/ResidueInduction';
import { HeuristicTooMuch } from '@/components/CollatzConjecture/WhereItStands/HeuristicTooMuch';

export const metadata: Metadata = {
  title: 'Where It Stands | The Collatz Conjecture | MathAtlas',
  description:
    'A dated status board for the Collatz conjecture in December 2026: what is proved, what is checked to 2⁷¹, what is open, the prizes and Erdős’s verdict, two natural proof strategies run until they break, and the 2026 claims read from their sources.',
};

const LINK = 'text-module hover:underline';

export default function WhereItStandsPage() {
  return (
    <CollatzConjecturePageLayout slug="where-it-stands">
      <PageHeader title="Where It Stands" theme="blue">
        <p>
          As of <strong>24 December 2026</strong> the Collatz conjecture is open. Every start below 2⁷¹ has been checked, almost every orbit is known to get almost as low as
          you like, and no proof covers every number. Paul Erdős said of it, “Mathematics is not yet ready for such problems.” This board records what is proved, checked,
          open and claimed, each with its source and date. Two demos then take natural proof strategies and run them until they break. Emerald marks what is proved,
          cyan a Lean proof that awaits referees, amber computer checks, violet what is open, and rose what has failed.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Board"
          theme="blue"
          description={<p>Filter by status or topic. The cards are sorted newest first.</p>}
        />
        <ClientOnly minHeight={1200}>
          <StatusBoard />
        </ClientOnly>
        <DeepDive title="Names, prizes and warnings" accentColor="blue">
          <p>
            Lothar Collatz wrote down questions about iterating arithmetic functions in his notebooks in the 1930s, and others say he circulated this one at the
            International Congress of Mathematicians in Cambridge, Massachusetts, in 1950. He described it to Helmut Hasse in 1952, when both were in Hamburg; Hasse’s visit
            to Syracuse University gave it the name “Syracuse problem”. It has also been called Ulam’s problem, Kakutani’s problem, Hasse’s algorithm and the Thwaites
            conjecture, after Bryan Thwaites, who says he came up with it independently in 1952. It first appeared in print in 1971, in the written version of a 1970 lecture
            by H. S. M. Coxeter, and Martin Gardner’s Scientific American column spread it widely in 1972.
          </p>
          <p>
            Prizes have been offered for a solution: $50 by Coxeter in 1970, $500 by Erdős, and £1,000 by Thwaites (all recorded by Jeffrey Lagarias in 1985). Erdős’s
            remark appears in Lagarias’s survey “The 3x + 1 problem and its generalizations” (American Mathematical Monthly 92, 1985); it is also widely quoted as “Mathematics may
            not be ready for such problems”, and Guy’s 1983 Monthly article gives it as “Mathematics is not yet ripe enough for such questions”. In conversation with Lagarias, Erdős was blunter: “Hopeless.
            Absolutely hopeless.” Guy’s 1983 Monthly article on it and similar problems is titled “Don’t try to solve these problems!”
          </p>
          <p>
            Lagarias’s annotated bibliographies list the literature: 1963 to 1999 (arXiv:math/0309224) and 2000 to 2009 (arXiv:math/0608208). His edited volume{' '}
            <em>The Ultimate Challenge: The 3x + 1 Problem</em> (American Mathematical Society, 2010) collects the survey papers and reprints the classic ones.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Strategy One: Induction on Residue Classes"
          theme="blue"
          description={
            <p>
              To prove every orbit falls below its start, it would be enough to cover every residue class mod 2ᵏ. Choose k and see how many classes the first k steps
              settle, and which ones never do. Type a number to follow its class.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <ResidueInduction />
        </ClientOnly>
        <TheoremProof
          kind="Proposition"
          accent="blue"
          statement={
            <>
              For every k ≥ 1, the residue class of 2ᵏ − 1 mod 2ᵏ is not settled by its first k shortcut steps: every member rises at each of them.
            </>
          }
        >
          <p>
            Let n = 2ᵏm + 2ᵏ − 1 = 2ᵏ(m + 1) − 1. We show Tʲ(n) = 3ʲ2<sup>k−j</sup>(m + 1) − 1 for 0 ≤ j ≤ k, by induction on j. It holds for j = 0. If it holds for some j
            &lt; k, then Tʲ(n) is odd, since 2<sup>k−j</sup> is even, so T<sup>j+1</sup>(n) = (3Tʲ(n) + 1)/2 = 3<sup>j+1</sup>2<sup>k−j−1</sup>(m + 1) − 1.
          </p>
          <p>
            So each of the first k steps is odd and multiplies by about 3/2, and no prefix has 3ᵒ &lt; 2ʲ. Raising k splits the class, but one half is again the class of
            2<sup>k+1</sup> − 1. However large k is, induction on classes mod 2ᵏ leaves a class open; Terras’s theorem says only that the open share tends to 0.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Strategy Two: The Probabilistic Argument"
          theme="blue"
          description={
            <p>
              Parities look like fair coin flips, so orbits should drift down, so every orbit should reach 1. Run the same statistics for 3n + 1, for 3n − 1 and for 5n + 1, on
              every start up to the bound you choose, and see what else each map does.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <HeuristicTooMuch />
        </ClientOnly>
        <DeepDive title="Why proofs fail, and the claims of 2025 and 2026" accentColor="blue">
          <p>
            Most failed proofs follow one of the two strategies above, or a third: a quantity that falls at every step, which would settle the question by well-ordering, as
            in <ModuleLink href="/proof-techniques/well-ordering-principle">Proof Techniques: The Well-Ordering Principle</ModuleLink>. None is known. Any argument has to use
            something that distinguishes 3n + 1 from 3n − 1, which has the same statistics and three cycles, and from the generalised maps that Conway showed can run any
            program; see{' '}
            <Link href="/collatz-conjecture/fractran-and-undecidability" className={LINK}>
              FRACTRAN and Undecidability
            </Link>{' '}
            and{' '}
            <Link href="/collatz-conjecture/other-rules" className={LINK}>
              Other Rules
            </Link>
            . Claimed proofs appear every year, mostly from outside research mathematics. None has been accepted.
          </p>
          <p>
            <em>2025.</em> David Barina’s verification passed 2⁷¹ on 15 January 2025 and was published in the Journal of Supercomputing on 2 May 2025 (volume 81, article
            810). No refereed claim of a proof appeared.
          </p>
          <p>
            <em>July 2026.</em> An AI-assisted Lean development claiming that the conjecture is <em>false</em> was published on 25 July 2026 and accepted by Lean’s kernel.
            It exploited a soundness bug in the kernel’s handling of nested inductive types (lean4 issue 14576), fixed the day it was reported, 28 July. Leo de Moura’s postmortem of 1 August 2026
            states that it is not a valid proof.
          </p>
          <p>
            <em>September and October 2026.</em> A manuscript of 6 September 2026 by Lech Mazur (posted on proofatlas.ai, a site for AI-produced mathematics), and a paper from the company Axiom Math making its constants explicit (Kenny Lau, “Explicit
            positive lower density for the Collatz Conjecture”, posted on 14 October 2026 to Hexagon, hexagonmath.org, an unrefereed repository that accepts AI-generated mathematics, as 2610.00249), argue that a fixed positive proportion of
            starts reach 1 within about 10.46 ln n steps. The proportion is astronomically small, at least 1/2<sup>2<sup>2<sup>163</sup></sup></sup> in Axiom’s version. The paper says Axiom’s
            AxiomProver system produced the mathematics and a Lean formalisation. The Palomar registry, run by the Lean Focused Research Organization and ICARM, re-runs submitted Lean proofs and has a language model compare each formal statement with its description. It accepted this one on 15 October, and in December it accepted Rahil Banthia’s Lean proof
            of a larger constant, 1/2<sup>2<sup>2<sup>116</sup></sup></sup>. Google DeepMind’s Formal Conjectures library cites both entries for this statement, and still marks the conjecture itself as open. As of 24 December 2026 none of the papers
            has appeared in a refereed journal. If it stands, the result realises a possibility Tao noted in 2019: a set of starts of positive density that provably reaches 1.
          </p>
          <p>
            No credible claim of a full proof or disproof from a research group or AI laboratory appeared in 2025 or 2026.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>Open as of 24 December 2026: no proof, no counterexample, and no credible full claim from any research group or AI laboratory.</li>
          <li>Checked: every start below 2⁷¹ (Barina, 2025). Proved: almost every orbit falls below any f(N) → ∞ (Tao, 2019), and no m-cycles for m ≤ 91 (Hercher, 2023).</li>
          <li>Prizes: $50 (Coxeter), $500 (Erdős), £1,000 (Thwaites). Erdős: “Mathematics is not yet ready for such problems.”</li>
          <li>Induction on classes mod 2ᵏ always leaves the class of 2ᵏ − 1 open; the probabilistic argument applies equally to 3n − 1, which has three cycles.</li>
          <li>A tiny positive proportion of starts reaches 1, by Lean proofs of 2026 that were re-checked independently and are not yet refereed. A Lean “disproof” in July 2026 exploited a kernel bug.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/collatz-conjecture/almost-all" className={LINK}>
            Almost All
          </Link>{' '}
          for Tao’s theorem,{' '}
          <Link href="/collatz-conjecture/checking-by-computer" className={LINK}>
            Checking by Computer
          </Link>{' '}
          for the verification,{' '}
          <Link href="/collatz-conjecture/the-hunt-for-cycles" className={LINK}>
            The Hunt for Cycles
          </Link>{' '}
          for the cycle bounds, and <ModuleLink href="/riemann-hypothesis">The Riemann Hypothesis</ModuleLink> and{' '}
          <ModuleLink href="/twin-primes">Twin Primes</ModuleLink> for other famous problems and their status boards.
        </p>
      </SummaryCard>
    </CollatzConjecturePageLayout>
  );
}
