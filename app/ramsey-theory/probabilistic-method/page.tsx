'use client';

import Link from 'next/link';
import { RamseyTheoryPageLayout } from '@/components/RamseyTheory/RamseyTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { RandomColouringLab } from '@/components/RamseyTheory/ProbabilisticMethod/RandomColouringLab';
import { ExpectationThreshold } from '@/components/RamseyTheory/ProbabilisticMethod/ExpectationThreshold';
import { UnionBound } from '@/components/RamseyTheory/ProbabilisticMethod/UnionBound';
import { ConstructiveGap } from '@/components/RamseyTheory/ProbabilisticMethod/ConstructiveGap';

export default function ProbabilisticMethodPage() {
  return (
    <RamseyTheoryPageLayout slug="probabilistic-method">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Half a Page in 1947
        </h2>
        <p className="text-foreground/80">
          In 1947 Erdős proved good colourings exist without building one: flip a coin for
          every edge and count. Nobody has built one since.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Flip a Coin for Every Edge
        </h2>
        <p className="text-foreground/80 mb-4">
          Press New sample a few times, then press Sweep n. Watch the clean fraction stay
          high and then collapse sharply where the arithmetic says it should.
        </p>
        <RandomColouringLab />
        <DeepDive title="Flip a Coin for Every Edge" accentColor="rose">
          <p>
            By the 1940s the upper bound on R(k,k) had been known for a decade:
            Erdős and Szekeres had shown it was less than 4ᵏ. The lower bound was
            in a different state entirely. To prove R(k,k) is <em>large</em> you
            must exhibit a colouring of a large complete graph with no
            monochromatic k-clique, and building such a colouring by hand gets
            hopeless almost immediately. The best anyone had was quadratic.
          </p>
          <p>
            In 1947 Paul Erdős published a three-page paper containing an
            argument that takes about half of one. He did not build a colouring.
            He flipped a coin for every edge and computed the average number of
            monochromatic k-cliques. If that average comes out below 1, then at
            least one colouring must have zero — because you cannot have every
            outcome above the mean. The bound that fell out,{' '}
            <strong>R(k,k) &gt; 2<sup>k/2</sup></strong>, was exponentially better than
            anything constructed before it, and in its exponential shape it has
            never been improved.
          </p>
          <p>
            The technique mattered more than the theorem. Proving that an object
            exists by showing a random object has a positive chance of being one is
            now called the <strong>probabilistic method</strong>, and it runs
            through combinatorics, theoretical computer science, coding theory and
            discrete geometry. It began here, as a remark about parties.
          </p>
          <p>
            Here is the experiment Erdős never had to run. Colour every edge of the
            complete graph by an independent coin flip, then go looking for k
            vertices that are mutually joined in a single colour. Nothing about
            this colouring is designed — and yet for a surprisingly wide range of
            sizes, it works nearly every time.
          </p>
          <p>
            <strong>Try it:</strong> It opens at eleven vertices and k = 5, the last
            size the first moment can vouch for — press <strong>New sample</strong>{' '}
            a few times and roughly three in five come out clean. Then press{' '}
            <strong>Sweep n</strong>. The clean fraction holds above 90% out to
            eight vertices, is still around 60% at n = 11 where the expected
            count crosses 1, and by about eighteen vertices not one sample in two
            hundred survives. The collapse is sharp, and it lands where the
            arithmetic says it should — the proof is not describing a rare
            accident, it is describing the typical case.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Below One Means Somewhere Zero
        </h2>
        <p className="text-foreground/80 mb-4">
          Set k = 4 and n = 6: the total chance of failure is under 1, so a good colouring
          exists. Push n to 7 and watch the argument go quiet.
        </p>
        <UnionBound />
        <DeepDive title="Below One Means Somewhere Zero" accentColor="rose">
          <p>
            The argument has three moves and no cleverness at all. Count the ways
            the colouring could fail. Work out how likely each individual failure
            is. Add them up. If the total comes in under 1 then the failures cannot
            possibly cover every outcome, so some outcome dodges all of them at
            once — and that outcome is a colouring with no monochromatic clique.
          </p>
          <p>
            <strong>Try it:</strong> At k = 4 and n = 6 there are fifteen
            candidate cliques, each monochromatic with probability 1/32, for a
            total of 0.469 — under 1, so a good colouring of six vertices exists.
            Push n to 7 and the total passes 1 and the argument goes quiet. It
            does not say a good colouring is impossible; R(4,4) is 18, so good
            colourings run all the way to seventeen vertices. It says only that
            <em> this</em> argument has stopped working.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Where the Average Crosses One
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag k up and watch the two dashed lines separate: the exact point where the
          average crosses 1, and Erdős&rsquo;s simpler 2<sup>k/2</sup>.
        </p>
        <ExpectationThreshold />
        <DeepDive title="Where the Average Crosses One" accentColor="rose">
          <p>
            The expected number of monochromatic k-cliques is C(n,k)·2<sup>1−C(k,2)</sup>,
            and the whole proof is the point where that quantity passes 1. Neither
            factor can be computed directly — C(60,30) already exceeds 10¹⁷ and
            2<sup>C(k,2)</sup> is 2¹⁹⁰ by k = 20 — so the curve below is built entirely from
            logarithms and only converted to a decimal where it is small enough to
            print.
          </p>
          <p>
            <strong>Try it:</strong> Watch the two dashed lines separate as k
            grows. At k = 10 the exact crossing is at n = 100 while the published
            2<sup>k/2</sup> is only 32; at k = 20 it is 5,817 against 1,024. Erdős
            deliberately gave away that factor, because a clean formula travels
            further than a threshold you have to search for — and the shape of
            the bound, an exponential in k/2, is identical either way.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Nobody Can Write One Down
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag k and compare what a coin flip guarantees with the best colouring anyone
          can actually write down.
        </p>
        <ConstructiveGap />
        <DeepDive title="Nobody Can Write One Down" accentColor="rose">
          <p>
            And now the embarrassment. Almost every colouring of a graph on 2<sup>k/2</sup>{' '}
            vertices has no monochromatic k-clique — they are not rare, they are
            the overwhelming majority. Ask for one, explicitly, and mathematics has
            no answer. Nearly eighty years of work on explicit constructions has
            produced beautiful objects, and none of them reaches what a coin flip
            reaches in a single line.
          </p>
          <p>
            <strong>Try it:</strong> At k = 30 the coin flip guarantees a good
            colouring on 272,717 vertices. The best thing you could actually
            print — the quadratic-residue graph — manages 900. The gap between
            what exists and what can be exhibited is the single most quoted open
            problem in the subject.
          </p>
        </DeepDive>
        <DeepDive title="The Same Trick, Everywhere" accentColor="rose">
          <p>
            Once you have seen the move, you see it constantly. To show a graph
            with high girth and high chromatic number exists, take a random graph
            and delete the short cycles. To show good error-correcting codes exist,
            pick the codewords at random. To show there is a dense sphere packing
            in every dimension, average over a family of lattices and observe that
            the average is good — which is precisely Minkowski&rsquo;s 1905
            argument, and precisely as unconstructive.
          </p>
        </DeepDive>
        <p className="text-sm text-muted-foreground mt-4">
          See also:{' '}
          <Link
            href="/sphere-packing/ellipsoid-gambit"
            className="text-violet-600 dark:text-violet-400 hover:underline"
          >
            the ellipsoid gambit
          </Link>
          , where randomising the <em>order</em> of a construction moved a
          bound that had stood for 78 years, and{' '}
          <Link
            href="/ramsey-theory/breaking-four-to-the-k"
            className="text-module hover:underline"
          >
            Breaking 4ᵏ
          </Link>
          , where the other end of the same inequality finally shifted in 2023.
        </p>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-orange-50 dark:from-rose-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>If the expected number of failures is below 1, some outcome has none.</li>
          <li>Random colourings give R(k,k) &gt; 2<sup>k/2</sup>, still the best exponential lower bound.</li>
          <li>Almost every colouring is good, yet no explicit one comes close.</li>
          <li>The probabilistic method now runs through combinatorics, codes and geometry.</li>
        </ul>
      </section>
    </RamseyTheoryPageLayout>
  );
}
