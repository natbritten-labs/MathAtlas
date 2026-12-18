import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AlgorithmsPageLayout } from '@/components/Algorithms/AlgorithmsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { BinarySearchDemo } from '@/components/Algorithms/Searching/BinarySearchDemo';
import { BinarySearchBugsDemo } from '@/components/Algorithms/Searching/BinarySearchBugsDemo';
import { InterpolationDemo } from '@/components/Algorithms/Searching/InterpolationDemo';

export const metadata: Metadata = {
  title: 'Searching | Algorithms | MathAtlas',
  description:
    'Linear search against binary search on a list you choose, the invariant that makes binary search correct, its classic off-by-one bugs caught on every possible target, and interpolation search measured on even and skewed keys.',
};

const LINK = 'text-module hover:underline';

export default function SearchingPage() {
  return (
    <AlgorithmsPageLayout slug="searching">
      <div className="space-y-12">
        <PageHeader title="Searching">
          <p>
            Finding an item in an unsorted list means looking at every item, n probes in the worst case. If the list is sorted, one probe in the middle rules out half of it, and
            repeating that finds any item among a million in 20 probes. Binary search is the first big payoff from keeping data in order, and also a famous trap: it is short, and
            remarkably easy to get wrong.
          </p>
        </PageHeader>

        <section className="space-y-4">
          <SectionHeader
            title="Halving the Range"
            description={
              <p>
                Step binary search on a sorted list. The shaded band is everything the target could still be; each probe at its middle cuts it in half. Type a target, or search for a
                value that is missing.
              </p>
            }
          />
          <ClientOnly minHeight={560}>
            <BinarySearchDemo />
          </ClientOnly>
          <TheoremProof
            accent="indigo"
            name="binary search"
            statement={
              <>
                On a sorted list of n items, binary search either finds the target or correctly reports it absent, after at most ⌊log₂ n⌋ + 1 probes.
              </>
            }
          >
            <p>
              <em>Invariant:</em> if the target is anywhere in the list, it is between positions lo and hi. It holds at the start (lo = 0, hi = n − 1). If a[mid] &lt; target, then
              every item at or left of mid is smaller still, because the list is sorted, so setting lo = mid + 1 keeps the invariant; the case a[mid] &gt; target is the mirror image.
            </p>
            <p>
              <em>Termination:</em> each probe leaves at most ⌊m/2⌋ of the m items in the range, so after k probes at most ⌊n/2ᵏ⌋ remain, and the range is empty once 2ᵏ &gt; n. An
              empty range, by the invariant, means the target is absent.
            </p>
          </TheoremProof>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="One Character Wrong"
            description={
              <p>
                Three of these four versions differ from the correct one by a single change. Each is run on every possible target, every value and every gap, and the outcomes are
                coloured. Tap a target to see its probes.
              </p>
            }
          />
          <ClientOnly minHeight={480}>
            <BinarySearchBugsDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Every one of these bugs breaks the proof above at a precise point. “hi ← mid” and “lo ← mid” can leave the range the same size, so the termination argument fails.
            “while lo &lt; hi” stops while one candidate is still in the range, so the conclusion “empty range means absent” is never reached. Testing on a few hand-picked values often
            misses all three, which is why it pays to test every case, as this demo does, or to prove the code.
          </p>
          <DeepDive title="A bug that hid for decades" accentColor="indigo">
            <p>
              In <em>Programming Pearls</em> (1986), Jon Bentley described setting binary search as an exercise for professional programmers, and found that few of their programs were
              correct. In June 2006 Joshua Bloch wrote that the binary search in Java’s standard library, and the one in Bentley’s book, had a bug of a different kind. Computing mid as
              (lo + hi) / 2 overflows when lo + hi is larger than the largest 32-bit integer, which happens for arrays of about a billion elements; mid becomes negative and the
              program crashes. The fix is mid = lo + (hi − lo) / 2. The algorithm was right; the arithmetic of the machine was not the arithmetic of the proof. Fixed-width integers
              are explained in <ModuleLink href="/how-computers-work/bits-and-binary">How Computers Work: Bits and Binary</ModuleLink>.
            </p>
          </DeepDive>
        </section>

        <section className="space-y-4">
          <SectionHeader
            title="Guessing Where to Look"
            description={
              <p>
                When you look up “walrus” in a dictionary you open it near the back, not in the middle. Interpolation search does the same: it guesses the position from where the
                target falls between the end values. Here both methods are measured on lists of growing size; switch how the keys are spread.
              </p>
            }
          />
          <ClientOnly minHeight={520}>
            <InterpolationDemo />
          </ClientOnly>
          <p className="text-sm leading-relaxed text-muted-foreground">
            W. Wesley Peterson described interpolation search in 1957, for finding records on IBM’s early disk storage. On keys spread evenly it needs about log₂ log₂ n probes on
            average, astonishingly few: about 4 for a quarter of a million keys. But its worst case is n probes, and skewed data reaches it. Binary search makes no assumption about the
            keys and never needs more than ⌊log₂ n⌋ + 1. Which to use depends on what you know about the data, a theme that returns in{' '}
            <Link href="/algorithms/information-theory" className={LINK}>
              The Sorting Lower Bound
            </Link>
            .
          </p>
        </section>

        <SummaryCard title="Key Takeaways">
          <ul className="space-y-2 text-sm">
            <li>Linear search takes up to n probes; binary search on a sorted list takes at most ⌊log₂ n⌋ + 1.</li>
            <li>Binary search is correct because of an invariant (the target, if present, lies in lo … hi) and a range that strictly shrinks.</li>
            <li>Its classic bugs either let the range stop shrinking (an infinite loop) or stop one candidate early (a missed value).</li>
            <li>Interpolation search averages about log₂ log₂ n probes on evenly spread keys but can take n probes on skewed ones.</li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/algorithms/simple-sorts" className={LINK}>
              Simple Sorts
            </Link>{' '}
            for putting a list in order to begin with,{' '}
            <Link href="/algorithms/information-theory" className={LINK}>
              The Sorting Lower Bound
            </Link>{' '}
            for why log₂ n probes are the best any comparison search can do, and <ModuleLink href="/information-theory">Information Theory</ModuleLink> for questions as bits.
          </p>
        </SummaryCard>
      </div>
    </AlgorithmsPageLayout>
  );
}
