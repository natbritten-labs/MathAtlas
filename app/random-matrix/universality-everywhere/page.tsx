'use client';

import { RandomMatrixPageLayout } from '@/components/RandomMatrix/RandomMatrixPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { LongestIncreasingSubsequence } from '@/components/RandomMatrix/Everywhere/LongestIncreasingSubsequence';
import { CornerGrowth } from '@/components/RandomMatrix/Everywhere/CornerGrowth';
import { TracyWidomSightings } from '@/components/RandomMatrix/Everywhere/TracyWidomSightings';
import { UniversalityClasses } from '@/components/RandomMatrix/Everywhere/UniversalityClasses';

export default function UniversalityEverywherePage() {
  return (
    <RandomMatrixPageLayout slug="universality-everywhere">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Distribution Leaves the Building
        </h2>
        <p className="text-foreground/80">
          The Tracy–Widom law turns up where there is no matrix at all: in a
          shuffled deck of cards, and in a crystal growing into a corner.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          A Deck of Cards
        </h2>
        <p className="text-foreground/80 mb-4">
          Reshuffle a few times and watch the longest increasing run barely
          change length. Then collect a few thousand shuffles and compare the
          moments with the Tracy–Widom column.
        </p>
        <LongestIncreasingSubsequence />
        <DeepDive title="The Distribution Leaves the Building" accentColor="cyan">
          <p>
            Universality within random matrices is remarkable enough: change the
            entries and the eigenvalue statistics do not notice. What follows is
            stranger. The Tracy–Widom distribution turns up in problems that have
            no matrix in them at all, and no obvious way to put one in.
          </p>
          <p>
            Shuffle a deck of cards and find the longest increasing run. Watch a
            crystal grow into a corner. Neither has a spectrum, an eigenvalue, or a
            symmetry class. Both produce the distribution that governs the largest
            eigenvalue of a random Hermitian matrix, down to the mean, the variance
            and the lean.
          </p>
          <p>
            This lesson measures both, from first principles, and checks them
            against the published constants — and against each other.
          </p>
        </DeepDive>
        <DeepDive title="A Deck of Cards" accentColor="cyan">
          <p>
            Shuffle the numbers 1 to n. Now pick out the longest run of them that
            increases, reading left to right, taking terms wherever you like as
            long as you take them in order. How long can you get?
          </p>
          <p>
            The answer concentrates near <strong>2√n</strong>. For a deck of a
            thousand cards that asymptote is 63.2, and the measured average over
            4,000 shuffles was 58.2 with a spread of 2.6 — an increasing run of
            nearly sixty values, hiding in every shuffle of a thousand, and almost
            never more than a few away from that. The length is computable in
            O(n log n) by patience sorting: deal each card onto the leftmost pile
            whose top is at least as large, or start a new pile, and the number of
            piles at the end is the answer.
          </p>
          <p>
            <strong>Try it:</strong> Reshuffle the picture a few times and watch
            the length of the highlighted run barely move. Then collect a few
            thousand shuffles and compare the three moments against the
            Tracy–Widom column. Nothing in this demo constructs a matrix.
          </p>
          <p>
            <strong>What was measured, including what did not work.</strong> The
            2√n centring converges from below and slowly: the ratio of the mean
            length to 2√n measured 0.940, 0.962, 0.975 and 0.984 at n = 2,500,
            10,000, 40,000 and 160,000. The n<sup>1/6</sup> scaling comes out
            cleanly when tested as a constant — the spread divided by
            n<sup>1/6</sup> measured 0.843, 0.879, 0.895 and 0.903 across those
            sizes, against Tracy–Widom&rsquo;s √0.8132 = 0.9018. But fitting the
            exponent directly on log axes gives <strong>0.183</strong>, not
            0.167, because over any range this short the still-drifting constant
            contaminates the slope. The segment fits fall steadily — 0.197, then
            0.180, then 0.173 — so it is heading to 1/6, but the fit itself does
            not get there and it would be wrong to report that it does. At
            n = 160,000 over 900 shuffles the rescaled sample gave mean −1.766 and
            variance 0.815, against the published −1.7711 and 0.8132.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          A Crystal Growing Into a Corner
        </h2>
        <p className="text-foreground/80 mb-4">
          Pause partway and compare the front with the dashed limit shape: it
          hugs the curve but never smooths onto it. Then run the fluctuation
          panel and compare with the deck of cards.
        </p>
        <CornerGrowth />
        <DeepDive title="A Crystal Growing Into a Corner" accentColor="cyan">
          <p>
            Now a different problem entirely. Give every site of a grid an
            independent waiting time. A site can be occupied once both its
            neighbours below and to the left are occupied, and then only after its
            own clock runs out. Start at the corner and let it spread.
          </p>
          <p>
            Two things emerge. The front settles onto a smooth deterministic
            curve — and the roughness around that curve does not behave the way
            averaging would suggest. It grows like the cube root of the time
            rather than the square root, and the shape of what is left is
            Tracy–Widom.
          </p>
          <p>
            <strong>Try it:</strong> Pause the animation partway and look at the
            front against the dashed limit shape. It hugs the curve but never
            smooths onto it — the roughness is a permanent feature at every
            scale, not a transient. Then run the fluctuation panel below and
            compare its three moments with the deck-of-cards demo above. The two
            problems have nothing in common and they give the same numbers.
          </p>
          <p>
            Both constants in the rescaling were checked rather than assumed. The
            mean time to reach n steps along the diagonal came to 92.0%, 95.0%,
            96.7% and 98.0% of 4n at n = 50, 100, 200 and 400. The fluctuation
            exponent fitted over n = 40 to 640 came out <strong>0.350</strong>
            {' '}against a predicted 1/3 — much closer than the corresponding fit for
            shuffles, and decisively distinct from the 1/2 an average of independent
            waiting times would give. And with 6,000 growths at n = 100, the
            rescaled sample gave mean −1.7518, variance 0.7782 and skewness 0.2569,
            against Tracy–Widom&rsquo;s −1.7711, 0.8132 and 0.2241.
          </p>
          <p>
            One caution, stated plainly because it is easy to blur. What is shown
            here is that <em>this</em> growth model produces Tracy–Widom moments.
            The larger claim — that a whole family of superficially unrelated
            growth processes shares this behaviour, under the name of the KPZ
            universality class — is a body of theory that a browser cannot
            establish. It is reported here, not demonstrated here.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Where Else It Has Been Seen
        </h2>
        <p className="text-foreground/80 mb-4">
          Open each sighting to see where Tracy–Widom has been found, and how
          firmly each one is established.
        </p>
        <TracyWidomSightings />
        <DeepDive title="Where Else It Has Been Seen" accentColor="cyan">
          <p>
            The list is long, and lists like this are easy to oversell. Each entry
            below carries a label saying how firmly it is established — measured in
            this module, proved for specific models, or proved under hypotheses
            that real problems only approximately satisfy.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Distributions as Destinations
        </h2>
        <p className="text-foreground/80 mb-4">
          On the Gaussian panel, add more terms and watch the skewness fall
          toward zero. On the Tracy–Widom panel, grow the deck: the skewness
          stays near 0.22.
        </p>
        <UniversalityClasses />
        <DeepDive title="Distributions as Destinations" accentColor="cyan">
          <p>
            The way to make sense of all this is to stop thinking of these
            distributions as descriptions of particular problems and start thinking
            of them as <strong>attractors</strong>. A limit law is a fixed point
            that whole families of problems fall into, and which one you land in is
            settled by the structure of the problem rather than by its details.
          </p>
          <p>
            Add up many independent contributions and you land on the Gaussian.
            Scatter points with nothing keeping them apart and the gaps between
            them are exponential. Take the largest of many quantities that are
            <em> pushing against each other</em> — eigenvalues repelling, a growth
            front dragged forward by its neighbours, a card run competing for room
            in the shuffle — and you land on Tracy–Widom.
          </p>
          <p>
            <strong>Try it:</strong> Choose the Gaussian panel and grow the
            number of terms in the sum. The skewness falls like 2/√k — 1.0 at
            four terms, 0.4 at twenty-five, 0.1 at four hundred — on its way to
            zero. Now do the same on the Tracy–Widom panel by growing the deck.
            The skewness does not fall. It sits near 0.22 at every size, because
            this is not a distribution on its way somewhere; it is where things
            arrive.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-cyan-50 to-sky-50 dark:from-cyan-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The longest increasing run in a shuffled deck follows Tracy–Widom.</li>
          <li>So do the fluctuations of a crystal growing into a corner.</li>
          <li>Two unrelated problems agree with each other, not just with a table.</li>
          <li>Limit laws are destinations: Gaussian for sums, Tracy–Widom for crowded extremes.</li>
        </ul>
      </section>
    </RandomMatrixPageLayout>
  );
}
