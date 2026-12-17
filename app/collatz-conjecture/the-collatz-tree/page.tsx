import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CollatzConjecturePageLayout } from '@/components/CollatzConjecture/CollatzConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TreeGrower } from '@/components/CollatzConjecture/CollatzTree/TreeGrower';
import { ResidueBranches } from '@/components/CollatzConjecture/CollatzTree/ResidueBranches';
import { CoralDemo } from '@/components/CollatzConjecture/CollatzTree/CoralDemo';

export const metadata: Metadata = {
  title: 'The Collatz Tree | The Collatz Conjecture | MathAtlas',
  description:
    'Run the rule backwards from 1 and grow the tree of every number that reaches it, see which residues never branch, and draw the Collatz coral from real orbits.',
};

const LINK = 'text-module hover:underline';

export default function CollatzTreePage() {
  return (
    <CollatzConjecturePageLayout slug="the-collatz-tree">
      <PageHeader title="The Collatz Tree" theme="blue">
        <p>
          Instead of following numbers down to 1, start at 1 and run the rule backwards. Every number can be reached by halving its double, and some can also be reached by a 3n
          + 1 step. Growing these predecessors level by level builds a tree that holds every number known to reach 1. The Collatz conjecture says this tree holds every positive
          integer.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Growing the Tree"
          theme="blue"
          description={
            <p>
              Start at 1 and grow the tree one level at a time. Level k holds exactly the numbers that take k steps to reach 1. Type a number to find it and trace its path
              back to the root.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <TreeGrower />
        </ClientOnly>
        <Formula>
          predecessors of m: &nbsp; 2m always, &nbsp; and (m − 1)/3 when m ≡ 4 (mod 6)
        </Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The odd predecessor needs (m − 1)/3 to be a whole number, so m ≡ 1 (mod 3), and to be odd, so m is even: together, m ≡ 4 (mod 6). The tree leaves out 1 as a
          predecessor of 4, which would close the loop 1 → 4 → 2 → 1. The level sizes, 1, 1, 1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 10, …, are OEIS A005186; the counts on this page
          are recomputed live and match it.
        </p>
        <DeepDive title="What the tree would need to prove" accentColor="blue">
          <p>
            Each level is finite, and every number appears on at most one level, since its number of steps to 1 is fixed. The conjecture says every positive integer appears
            somewhere: the tree, grown for ever, covers everything. A counterexample would be a number the tree never reaches, either on a cycle of its own or on an orbit that
            climbs for ever, together with its own tree of predecessors.
          </p>
          <p>
            The level sizes grow roughly geometrically, by a factor near 1.26 per level. Heuristic arguments recorded in OEIS A005186 (Merlini and Sala, 1999; David Wilson,
            2003) predict a limiting ratio of (3 + √21)/6 ≈ 1.2638; the demo shows the measured ratio. Counting how many of a number’s predecessors lie below x is also the
            approach behind the lower bounds for how many numbers up to x reach 1, in{' '}
            <Link href="/collatz-conjecture/almost-all" className={LINK}>
              Almost All
            </Link>
            .
          </p>
          <p>
            For trees in general, see <ModuleLink href="/graph-theory/trees">Graph Theory: Trees</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Branches That Never Split"
          theme="blue"
          description={
            <p>
              Colour each number by its remainder mod 3. Multiples of 3, in rose, never branch: above each one the tree is a single bare chain. Prune them all and count the
              branch points that remain.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <ResidueBranches />
        </ClientOnly>
        <TheoremProof
          kind="Proposition"
          accent="blue"
          statement={
            <>
              If 3 divides m, the only numbers whose orbits pass through m are m, 2m, 4m, 8m, … In particular a multiple of 3 is never the result of a 3n + 1 step.
            </>
          }
        >
          <p>
            3n + 1 leaves remainder 1 when divided by 3, so it is never a multiple of 3. So a multiple of 3, m, can only be reached by halving 2m. And 2m is again a multiple of
            3, so it too can only be reached from 4m, and so on. Every orbit through m therefore starts at m · 2ʲ for some j.
          </p>
        </TheoremProof>
        <DeepDive title="Where the odd branches land" accentColor="blue">
          <p>
            A branch point m ≡ 4 (mod 6) has the odd predecessor (m − 1)/3, and its remainder mod 3 depends on m mod 18. If m ≡ 4 (mod 18), then (m − 1)/3 ≡ 1 (mod 3); if
            m ≡ 10 (mod 18), then (m − 1)/3 is a multiple of 3, a dead end; if m ≡ 16 (mod 18), then (m − 1)/3 ≡ 2 (mod 3). So about a third of the new branches stop
            branching at once, which the demo measures on the real tree.
          </p>
          <p>
            Running the map forwards, this says multiples of 3 can only be starting points: once an orbit leaves the multiples of 3 by its first odd step, it never returns.
            Rules like this, about which residue classes can follow which, are the raw material of the sieves in{' '}
            <Link href="/collatz-conjecture/checking-by-computer" className={LINK}>
              Checking by Computer
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Collatz Coral"
          theme="blue"
          description={
            <p>
              Draw each orbit from 1 outwards as a path of equal steps, turning one way at every halving and the other way at every odd step. Thousands of real orbits drawn
              together grow into something that looks like seaweed or coral. Change the angles and watch it reshape.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <CoralDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          This is an artistic rendering, not a theorem, but every stroke is a step of a real orbit, computed as you watch. The picture follows Edmund Harriss’s “Collatz seaweed”,
          drawn in 2016 for <em>Visions of the Universe</em>, a colouring book he made with Alex Bellos; it uses the shortcut map T(n) = n/2 or (3n + 1)/2, so each odd step
          includes the halving that must follow it. Orbits that merge share their stems from the meeting point down to 1, which is why the drawing branches like the tree above.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>Every m has the predecessor 2m, and also (m − 1)/3 exactly when m ≡ 4 (mod 6).</li>
          <li>Growing predecessors from 1 builds a tree whose level k holds exactly the numbers that take k steps to reach 1 (OEIS A005186). The conjecture says it holds everything.</li>
          <li>Level sizes grow by a factor of about 1.26 per level.</li>
          <li>Multiples of 3 never branch, and nothing but their doubles leads to them: an orbit that leaves the multiples of 3 never returns.</li>
          <li>The Collatz coral draws real orbits as turning paths. It is art, but every stroke is data.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/collatz-conjecture/hailstone-flights" className={LINK}>
            Hailstone Flights
          </Link>{' '}
          for the same counts seen from the starts,{' '}
          <Link href="/collatz-conjecture/the-hunt-for-cycles" className={LINK}>
            The Hunt for Cycles
          </Link>{' '}
          for what else the tree could miss, and <ModuleLink href="/fractals">Fractals</ModuleLink> for other pictures grown by simple rules.
        </p>
      </SummaryCard>
    </CollatzConjecturePageLayout>
  );
}
