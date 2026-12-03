'use client';

import Link from 'next/link';
import { RamseyTheoryPageLayout } from '@/components/RamseyTheory/RamseyTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { RamseyTable } from '@/components/RamseyTheory/RamseysTheorem/RamseyTable';
import { InductionStep } from '@/components/RamseyTheory/RamseysTheorem/InductionStep';
import { BinomialBound } from '@/components/RamseyTheory/RamseysTheorem/BinomialBound';
import { ExistenceVersusValue } from '@/components/RamseyTheory/RamseysTheorem/ExistenceVersusValue';

export default function RamseysTheoremPage() {
  return (
    <RamseyTheoryPageLayout slug="ramseys-theorem">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          A Number That Has to Be There
        </h2>
        <p className="text-foreground/80">
          Colour every edge red or blue, and once the graph is big enough a red or blue
          clique of the size you asked for is guaranteed. Nobody knows exactly how big is
          big enough.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Table Almost Nobody Can Fill In
        </h2>
        <p className="text-foreground/80 mb-4">
          Tap any cell to see where its value came from. Walk along the first row and down
          the diagonal to see how soon the known numbers stop and the brackets start.
        </p>
        <RamseyTable />
        <DeepDive title="The Table Almost Nobody Can Fill In" accentColor="rose">
          <p>
            Fix two targets: a red clique on <strong>s</strong> vertices and a blue clique on{' '}
            <strong>t</strong>. Ramsey&rsquo;s theorem says there is a finite number{' '}
            <strong>R(s, t)</strong> such that every red/blue colouring of the edges of the complete
            graph on that many vertices contains one or the other. Not most colourings. Every
            colouring, including the ones designed by someone who has read the proof.
          </p>
          <p>
            It is worth pausing on how strange that is. A colouring of K₁₈ is one of 2¹⁵³ objects —
            a 47-digit number of them — and the claim is that not a single one of them avoids
            both a red K₄ and a blue K₄. You cannot verify this by being clever about the colourings
            you happen to think of. You have to rule out all of them at once, and the graphs get
            bigger without limit as s and t grow, so there are infinitely many such claims to
            establish.
          </p>
          <p>
            Frank Ramsey proved it in 1930, in a paper about formal logic, where the combinatorial
            statement appears as a lemma on the way to something else. He died later that year, aged
            26, and never saw a single value of his function computed.
          </p>
          <p>
            The theorem hands you a grid of finite numbers and refuses to say what any of them are.
            Ninety-five years later the grid is still almost empty. The values we have came from
            finite fields, from computations that ran for years, and from arguments tailored to one
            cell at a time — and they stop, abruptly, almost as soon as they start.
          </p>
          <p>
            <strong>Try it:</strong> Tap any cell for its provenance. Walk down the first row —
            R(3, t) is known out to t = 9 and then stops. Walk down the diagonal and it stops at
            R(4,4). Every open cell is a bracket rather than a number, and the shaded bar inside
            it is how wide the bracket is: by R(8,8) the upper bound is more than five times the
            lower.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Whole Proof Is One Vertex
        </h2>
        <p className="text-foreground/80 mb-4">
          Step to the pigeonhole and drag the red degree across its whole range. One side
          always reaches its threshold &mdash; that impossibility is the entire proof.
        </p>
        <InductionStep />
        <DeepDive title="The Whole Proof Is One Vertex" accentColor="rose">
          <p>
            In 1935 Paul Erdős and George Szekeres found the argument that everyone still uses, and
            it is almost embarrassingly short. Suppose you already know R(s−1, t) and R(s, t−1).
            Take a graph on R(s−1, t) + R(s, t−1) vertices, coloured however you like, and pick{' '}
            <em>any</em> vertex v. Every other vertex is joined to v by exactly one edge, red or
            blue, so the rest of the graph splits into two piles. The two piles have one fewer vertex
            between them than the two thresholds add up to, which means they cannot both fall short.
            One of them is big enough to be a smaller Ramsey problem, and the smaller problem hands
            back a clique that either finishes the job or grows by one when you attach v.
          </p>
          <p>
            Notice what the argument never does: it never looks at an edge that does not touch v.
            All of the structure in the colouring, all 2 raised to the edge count of it, is thrown
            away in favour of a single vertex and a pigeonhole.
          </p>
          <p>
            <strong>Try it:</strong> Step to the pigeonhole and drag the red degree across its
            whole range. One side is always at or above its threshold — you cannot find a split
            that defeats both, because the two thresholds sum to one more than the number of
            vertices you have to distribute. That impossibility is the entire proof.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Pascal&rsquo;s Triangle, Relabelled
        </h2>
        <p className="text-foreground/80 mb-4">
          Hover any cell to see which Ramsey number it bounds. The two coloured edges into
          the highlighted cell are the two halves of the pigeonhole.
        </p>
        <BinomialBound />
        <DeepDive title="Pascal&rsquo;s Triangle, Relabelled" accentColor="rose">
          <p>
            The recursion R(s, t) ≤ R(s−1, t) + R(s, t−1) is Pascal&rsquo;s rule wearing a disguise.
            Start it from the free case R(2, t) = t — a red clique on two vertices is just a red
            edge — and unwind, and you land exactly on a binomial coefficient:{' '}
            <strong>R(s, t) ≤ C(s + t − 2, s − 1)</strong>. On the diagonal that is the central
            binomial coefficient C(2k − 2, k − 1), which sits comfortably below{' '}
            <strong>4ᵏ</strong>. So R(k,k) &lt; 4ᵏ, and the number of vertices you need grows at most
            exponentially.
          </p>
          <p>
            That bound was published in 1935. Its exponential base was not improved for{' '}
            <strong>88 years</strong>. Constants in front of it moved, logarithmic factors were
            shaved off the top, but 4ᵏ stood until 2023 — which tells you that the one-vertex
            argument, wasteful as it looks, is capturing something real.
          </p>
          <p>
            <strong>Try it:</strong> Hover any cell to see which Ramsey number it bounds — the
            triangle is a complete table of the 1935 result. The second diagonal, 1, 2, 3, 4 …, is
            the base case R(2,t) = t, and the two coloured edges into the highlighted cell are the
            two halves of the pigeonhole.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Existence Is Not Knowledge
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag k up and watch the solid bar of known values vanish inside the band of
          provable bounds. Then read the brute-force count underneath: 1,024 at k = 3,
          past 10<sup>250</sup> at k = 5.
        </p>
        <ExistenceVersusValue />
        <DeepDive title="Existence Is Not Knowledge" accentColor="rose">
          <p>
            Ramsey&rsquo;s theorem is an existence statement, and existence statements are cheaper
            than they look. Knowing that R(5,5) is finite tells you a search terminates. It does not
            tell you where, and the search in question is over every two-colouring of a graph with
            hundreds of edges. The largest graph anyone can two-colour without producing a
            monochromatic K₅ has 42 vertices and 861 edges — and it admits more colourings than
            there are atoms in the observable universe, cubed.
          </p>
          <p>
            Meanwhile the bounds we can actually prove are 2<sup>k/2</sup> below and 4ᵏ above — a band whose
            two ends differ by a factor that itself grows exponentially. The gap has been open since
            Erdős produced the lower bound in{' '}
            <Link
              href="/ramsey-theory/probabilistic-method"
              className="text-module hover:underline"
            >
              half a page of probability
            </Link>{' '}
            in 1947. Closing it — even deciding which end is closer to the truth — is one of the
            oldest open problems in combinatorics.
          </p>
          <p>
            <strong>Try it:</strong> Drag k up and watch the solid bar — everything actually known
            — vanish inside the pale band of what is merely provable. Then read the brute-force
            figure underneath. At k = 3 it is 1,024 colourings, which a laptop clears instantly.
            At k = 5 it is past 10<sup>250</sup>.
          </p>
        </DeepDive>
        <DeepDive title="Where the Bound Finally Moved" accentColor="rose">
          <p>
            In March 2023 Marcelo Campos, Simon Griffiths, Robert Morris and Julian Sahasrabudhe
            proved R(k,k) ≤ 3.993ᵏ, the first improvement to the exponential base since Erdős and
            Szekeres. Their argument replaces the single vertex with a structure called a book, and
            it is long where the 1935 proof is short. A year later the base came down again, to
            about 3.8. The lower bound is still √2 to the k, exactly where 1947 left it — so{' '}
            <Link
              href="/ramsey-theory/breaking-four-to-the-k"
              className="text-module hover:underline"
            >
              the record that moved
            </Link>{' '}
            was the one nobody expected to, and the{' '}
            <Link
              href="/ramsey-theory/small-numbers"
              className="text-module hover:underline"
            >
              small values
            </Link>{' '}
            remain as stubborn as ever.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-orange-50 dark:from-rose-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>R(s, t) is finite for every s and t: Ramsey proved it in 1930.</li>
          <li>The 1935 proof splits one vertex&rsquo;s neighbours by colour and recurses.</li>
          <li>Unwinding the recursion gives a binomial bound below 4ᵏ, which stood for 88 years.</li>
          <li>Finite is not findable: brute force on R(5,5) is far beyond any computer.</li>
        </ul>
      </section>
    </RamseyTheoryPageLayout>
  );
}
