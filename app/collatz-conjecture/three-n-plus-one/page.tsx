import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CollatzConjecturePageLayout } from '@/components/CollatzConjecture/CollatzConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { HailstoneRunner } from '@/components/CollatzConjecture/ThreeNPlusOne/HailstoneRunner';
import { NeighboursDemo } from '@/components/CollatzConjecture/ThreeNPlusOne/NeighboursDemo';
import { ConjectureCheck } from '@/components/CollatzConjecture/ThreeNPlusOne/ConjectureCheck';

export const metadata: Metadata = {
  title: 'Three n Plus One | The Collatz Conjecture | MathAtlas',
  description:
    'Halve it if even, triple it and add one if odd. Run the rule on any number you type, watch 27 climb to 9232 before it falls, and meet the conjecture that every start reaches 1.',
};

const LINK = 'text-module hover:underline';

export default function ThreeNPlusOnePage() {
  return (
    <CollatzConjecturePageLayout slug="three-n-plus-one">
      <PageHeader title="Three n Plus One" theme="blue">
        <p>
          Pick a whole number. If it is even, halve it. If it is odd, triple it and add one. Do the same to the answer, and keep going. Start at 6 and you get 6, 3, 10, 5,
          16, 8, 4, 2, 1, and then 4, 2, 1 for ever. Start at 27 and the numbers climb to 9232 and take 111 steps to come down. Every start anyone has tried ends at 1. Nobody
          can prove that every start does.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Run the Rule"
          theme="blue"
          description={
            <p>
              Type any whole number, up to 300 digits, and step through its flight. Orange steps are 3n + 1 and go up; cyan steps halve and go down. The chart is on a log
              scale, so a 300-digit flight fits as well as a two-digit one.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <HailstoneRunner />
        </ClientOnly>
        <Formula>
          C(n) = n/2 if n is even, &nbsp; C(n) = 3n + 1 if n is odd
        </Formula>
        <Theorem kind="Conjecture" name="Collatz, 1930s" accent="blue">
          For every positive integer n, repeating C eventually reaches 1.
        </Theorem>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The sequence of values is called the orbit, trajectory or hailstone sequence of n. The number of steps it takes to reach 1 is its total stopping time: 111 for 27.
          The largest value it passes through is its peak: 9232 for 27. Once an orbit reaches 1 it cycles 1 → 4 → 2 → 1, so there are only two ways the conjecture could fail:
          an orbit that climbs for ever, or an orbit that falls into a different cycle. Neither has ever been seen.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Next-Door Numbers Fly Differently"
          theme="blue"
          description={
            <p>
              26 reaches 1 in 10 steps and 28 in 18, but 27, between them, takes 111. Type any start to see its flight beside its neighbours’ and the step counts of every
              number within 20 of it.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <NeighboursDemo />
        </ClientOnly>
        <DeepDive title="Why 27 goes so high" accentColor="blue">
          <p>
            Whether a value goes up or down depends on its last binary digit, and after a halving the next digit decides the following step. 27 is 11011 in binary: it is odd,
            and (3 · 27 + 1)/2 = 41 is odd again, then 62 halves to 31, which is 11111 in binary. A run of 1s at the end of a number’s binary expansion forces a run of odd
            steps, each multiplying by about 3/2. That is why 31, 2⁵ − 1, climbs, and why starts of the form 2ᵏ − 1 climb to about 3ᵏ before anything can stop them.
          </p>
          <p>
            Once the flight passes through a number another start also visits, the two share every step after it. 28 → 14 → 7 and 29 → 88 → 44 → 22 → 11 both join the orbit
            of 7 within a few steps, which is why 28, 29 and 30 all take 18 steps. Runs of neighbours with identical step counts are everywhere; see{' '}
            <Link href="/collatz-conjecture/hailstone-flights" className={LINK}>
              Hailstone Flights
            </Link>{' '}
            for the banded picture they make.
          </p>
          <p>
            The exact flight of a number depends on its residues modulo powers of 2, which{' '}
            <Link href="/collatz-conjecture/parity-vectors" className={LINK}>
              Parity Vectors
            </Link>{' '}
            makes precise.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Testing the Conjecture"
          theme="blue"
          description={
            <p>
              Check every start up to a limit you choose, up to ten million, in chunks while you read. Each one reaches 1. The histogram shows how many starts take each number
              of steps.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <ConjectureCheck />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The check uses a shortcut. Starts are tested in order, and once an orbit drops below its own start it has landed on a number already known to reach 1, so it can stop
          there. Computers using this and much stronger tricks have checked every start below 2⁷¹; see{' '}
          <Link href="/collatz-conjecture/checking-by-computer" className={LINK}>
            Checking by Computer
          </Link>
          . No finite check can settle the question, and the process has no known quantity that falls at every step, the tool that proves other processes stop; see{' '}
          <ModuleLink href="/proof-techniques/well-ordering-principle">Proof Techniques: The Well-Ordering Principle</ModuleLink>.
        </p>
        <DeepDive title="A problem with many names" accentColor="blue">
          <p>
            The problem is traditionally credited to Lothar Collatz, who studied iterations of this kind in his notebooks in the 1930s. A notebook entry of 1 July 1932 poses a related
            question, and 1937 is the date usually given for 3n + 1 itself, though Collatz’s own accounts give no exact year. He described it to Helmut Hasse in 1952, when they were colleagues in Hamburg, and others say he circulated it at the International Congress of
            Mathematicians in Cambridge, Massachusetts, in 1950.
          </p>
          <p>
            It spread by word of mouth and picked up names along the way. Hasse discussed it widely, and proposed the name <em>Syracuse problem</em> during a visit to Syracuse
            University in the 1950s; it is also called <em>Hasse’s algorithm</em>. Around 1960 Shizuo Kakutani heard it and passed it on (“For about a month everybody at Yale
            worked on it, with no result”), hence <em>Kakutani’s problem</em>, and Stanislaw Ulam circulated it at Los Alamos, hence <em>Ulam’s problem</em>. The English
            mathematician Bryan Thwaites said he came up with it independently in 1952, and published his account, “My conjecture”, in 1985.
          </p>
          <p>
            It first appeared in print in 1971, in the written version of a 1970 lecture by H. S. M. Coxeter, and Martin Gardner’s Mathematical Games column in Scientific
            American of June 1972 made it widely known. Brian Hayes’s Computer Recreations column of January 1984 proposed the name <em>hailstone numbers</em>, after the way
            hailstones are carried up and down in a storm cloud before they fall.
          </p>
          <p>
            Sources: J. C. Lagarias, “The 3x + 1 problem and its generalizations”, American Mathematical Monthly 92 (1985), and “The 3x + 1 problem: an overview”, in{' '}
            <em>The Ultimate Challenge: The 3x + 1 Problem</em> (American Mathematical Society, 2010).
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>The rule: halve an even number, send an odd number n to 3n + 1. The Collatz conjecture says every positive start reaches 1.</li>
          <li>27 takes 111 steps and peaks at 9232, while its neighbours 26 and 28 take 10 and 18. Flights are erratic and depend on fine details of the start.</li>
          <li>Once an orbit reaches 1 it loops 1 → 4 → 2 → 1. A counterexample would need an orbit that grows for ever or a different cycle.</li>
          <li>Every start below 2⁷¹ has been checked, but checking is not proof, and no quantity that always falls is known.</li>
          <li>The problem has many names: Collatz, Syracuse, Hasse, Kakutani, Ulam, Thwaites, hailstone and 3x + 1.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/collatz-conjecture/hailstone-flights" className={LINK}>
            Hailstone Flights
          </Link>{' '}
          for records and stopping times,{' '}
          <Link href="/collatz-conjecture/why-it-should-be-true" className={LINK}>
            Why It Should Be True
          </Link>{' '}
          for the heuristic,{' '}
          <Link href="/collatz-conjecture/where-it-stands" className={LINK}>
            Where It Stands
          </Link>{' '}
          for what is known, and <ModuleLink href="/number-theory">Number Theory</ModuleLink> for the arithmetic underneath.
        </p>
      </SummaryCard>
    </CollatzConjecturePageLayout>
  );
}
