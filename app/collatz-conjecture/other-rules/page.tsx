import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CollatzConjecturePageLayout } from '@/components/CollatzConjecture/CollatzConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RuleExplorer } from '@/components/CollatzConjecture/OtherRules/RuleExplorer';
import { MultiplierDrift } from '@/components/CollatzConjecture/OtherRules/MultiplierDrift';
import { WhereStartsGo } from '@/components/CollatzConjecture/OtherRules/WhereStartsGo';

export const metadata: Metadata = {
  title: 'Other Rules | The Collatz Conjecture | MathAtlas',
  description:
    '5n + 1 with its cycles through 13 and 17 and orbits that seem to escape, 3n − 1 with three cycles, and qn + 1 for other odd q: the q/4 heuristic measured on real orbits, and why 3 is the multiplier on the edge.',
};

const LINK = 'text-module hover:underline';

export default function OtherRulesPage() {
  return (
    <CollatzConjecturePageLayout slug="other-rules">
      <PageHeader title="Other Rules" theme="blue">
        <p>
          Change one number in the rule and the behaviour changes completely. Replace 3n + 1 by 5n + 1 and most orbits seem to climb for ever, while a few fall into
          cycles that never reach 1. Replace it by 3n − 1 and there are three separate cycles. Looking at the neighbours shows what is special about 3: it is the only odd
          multiplier other than 1 that makes orbits shrink on average, and only just.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="5n + 1 and 3n − 1"
          theme="blue"
          description={
            <p>
              Run any start under 3n + 1, 5n + 1 or 3n − 1. Under 5n + 1, 13 and 17 lead to cycles of ten numbers that miss 1, and 7 climbs past every bound the page
              allows.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <RuleExplorer />
        </ClientOnly>
        <TheoremProof
          accent="blue"
          kind="Proposition"
          statement={
            <>
              Let g(n) = n/2 for even n and 3n − 1 for odd n, and C(n) = n/2 or 3n + 1. Then C(−n) = −g(n) for every integer n. So the orbits of 3n − 1 on the positive integers
              are exactly the orbits of 3n + 1 on the negative integers with the signs changed, cycles included.
            </>
          }
        >
          <p>
            n and −n have the same parity. If n is even, C(−n) = −n/2 = −g(n). If n is odd, C(−n) = 3(−n) + 1 = −(3n − 1) = −g(n). By induction Cᵏ(−n) = −gᵏ(n) for every
            k, so a cycle of g through n is a cycle of C through −n.
          </p>
        </TheoremProof>
        <p className="text-sm text-muted-foreground">
          The cycles of 3n − 1 are therefore 1 → 2, 5 → 14 → 7 → 20 → 10 and an eighteen-step cycle through 17, the mirror images of the cycles through −1, −5 and −17 in{' '}
          <Link href="/collatz-conjecture/beyond-the-integers" className={LINK}>
            Beyond the Integers
          </Link>
          . The 3n − 1 conjecture says these three are all there is.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Why 3 Is on the Edge"
          theme="blue"
          description={
            <p>
              Follow an orbit from one odd number to the next under qn + 1. Multiply by q, then halve until odd. The page measures the average effect over real orbits and
              compares it with a coin-flip prediction.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <MultiplierDrift />
        </ClientOnly>
        <Formula>E[ln(next odd / this odd)] ≈ ln q − (1·½ + 2·¼ + 3·⅛ + …)·ln 2 = ln q − 2 ln 2 = ln(q/4)</Formula>
        <DeepDive title="The q/4 heuristic and what it predicts" accentColor="blue">
          <p>
            After qn + 1, which is even, the number of halvings before the next odd number is 1 when qn + 1 ≡ 2 (mod 4), 2 when it is ≡ 4 (mod 8), and so on. Over the odd
            residues mod 2ᵏ these cases occur with frequencies ½, ¼, ⅛, …, exactly as for coin flips, so the average number of halvings is 2 and a typical odd-to-odd step
            multiplies by q/4.
          </p>
          <p>
            For q = 1 the factor is 1/4 and every orbit falls, which is easy to prove: (n + 1)/2 &lt; n for odd n &gt; 1. For q = 3 the factor is 3/4, a downward drift but
            a weak one: an orbit can rise for a long time before the average takes over, which is why heights such as 27’s climb to 9,232 happen. For every odd q ≥ 5 the
            factor q/4 exceeds 1, and the same reasoning predicts that almost every orbit grows without bound. Lagarias and Soundararajan (2006) state the expectation that
            for these q most starting values never enter a cycle, and the stochastic models of Kontorovich and Lagarias (2010) predict that almost all orbits of 5x + 1
            escape to infinity. None of this is proved: no orbit of 5n + 1 is known to diverge, 7 included.
          </p>
          <p>
            The heuristic is the same one that makes 3n + 1 plausible; see{' '}
            <Link href="/collatz-conjecture/why-it-should-be-true" className={LINK}>
              Why It Should Be True
            </Link>
            . It treats parities as independent coin flips, which they are for the first steps of a random start by Terras’s theorem but are not known to be along a single
            orbit.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Where Starts End Up"
          theme="blue"
          description={
            <p>
              Classify every start up to N by its fate under each rule. The grid colours the first thousand: emerald for the cycle through 1, other colours for other
              cycles, rose for starts that pass 10¹².
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <WhereStartsGo />
        </ClientOnly>
        <DeepDive title="Cycles of 5n + 1" accentColor="blue">
          <p>
            The cycle equation of{' '}
            <Link href="/collatz-conjecture/the-hunt-for-cycles" className={LINK}>
              The Hunt for Cycles
            </Link>{' '}
            works for any odd multiplier: a pattern of N halvings and K odd steps returns to its start exactly when n·(2ᴺ − qᴷ) equals a positive sum, so a cycle needs 2ᴺ
            just above qᴷ. For q = 5 the cycle through 13 has three odd steps and seven halvings, and 2⁷ = 128 is just above 5³ = 125; the cycle through 17 has the same
            shape. For q = 3, 2ᴺ just above 3ᴷ is far harder to arrange, which is one way to see why 3n + 1 has no known cycle besides 1 → 4 → 2.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>5n + 1 has cycles through 1, 13 and 17, and most starts, 7 among them, appear to grow for ever; no divergence has been proved.</li>
          <li>3n − 1 on the positive integers is 3n + 1 on the negative integers with the signs flipped; it has three known cycles, through 1, 5 and 17.</li>
          <li>Under qn + 1 a typical step from odd number to odd number multiplies by q/4, since the halvings average 2.</li>
          <li>3 is the only odd multiplier besides 1 with q/4 &lt; 1: orbits drift down, but too weakly for the drift alone to prove anything.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/collatz-conjecture/why-it-should-be-true" className={LINK}>
            Why It Should Be True
          </Link>{' '}
          for the heuristic behind q/4,{' '}
          <Link href="/collatz-conjecture/fractran-and-undecidability" className={LINK}>
            FRACTRAN and Undecidability
          </Link>{' '}
          for rules general enough to compute anything, and <ModuleLink href="/fractals/bifurcation">Fractals: Bifurcation</ModuleLink> for another family of maps whose
          behaviour changes with one parameter.
        </p>
      </SummaryCard>
    </CollatzConjecturePageLayout>
  );
}
