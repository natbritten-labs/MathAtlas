'use client';

import { SpherePackingPageLayout } from '@/components/SpherePacking/SpherePackingPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { BoundsRace } from '@/components/SpherePacking/MachineAge/BoundsRace';
import { ExponentGap } from '@/components/SpherePacking/MachineAge/ExponentGap';
import { WhatAstraDid } from '@/components/SpherePacking/MachineAge/WhatAstraDid';
import { OpenProblems } from '@/components/SpherePacking/MachineAge/OpenProblems';

export default function MachineAgePage() {
  return (
    <SpherePackingPageLayout slug="machine-age">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Two Records, One Year Apart
        </h2>
        <p className="text-foreground/80">
          Constructions raise the floor on packing density and proofs lower the ceiling.
          After decades stuck, both moved within a year: a human record in 2025 and a
          machine-proved bound in 2026.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Four Centuries of the Race
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Play to watch four centuries of records, or jump to a year with the chips.
          Keep an eye on the gap readout: the shaded band between the bounds barely changes.
        </p>
        <BoundsRace />
        <DeepDive title="Four Centuries of the Race" accentColor="violet">
          <p>
            Sphere packing keeps two scoreboards. On one side are{' '}
            <strong>lower bounds</strong>: somebody builds an arrangement, or
            proves one must exist, and the record rises. On the other are{' '}
            <strong>upper bounds</strong>: somebody proves that no arrangement,
            however ingenious, can beat a certain density, and the ceiling falls.
            The true answer is trapped between them. Close the two and the problem
            is solved.
          </p>
          <p>
            Both scoreboards had been stuck for a very long time. The upper bound
            had not moved since <strong>1978</strong>. The shape of the lower bound
            had not moved since <strong>1947</strong>. Then, within a year of each
            other, both moved. In 2025 <strong>Bo&rsquo;az Klartag</strong> found a
            construction that beats seventy-eight years of records by a factor
            proportional to the dimension. In 2026 an AI model produced the first
            improvement to the general upper-bound exponent since 1978, together
            with a proof written in a language a computer can check line by line.
          </p>
          <p>
            This lesson looks at what those two results are, what they are worth,
            and how much of the problem is still standing afterwards. The short
            answer to the last question is: nearly all of it.
          </p>
          <p>
            Densities in high dimensions are quoted as{' '}
            <strong>2<sup>−c·n</sup></strong>, and the whole contest reduces to the
            number c. The chart below plots it. Constructions have always given
            c = 1: Minkowski in 1905, Rogers in 1947, Ball in 1992 and Klartag in
            2025 all produce densities of the form poly(n)·2<sup>−n</sup>, so all
            four sit on the same line, and the century of progress between them
            shows up only in the polynomial written beside each dot. Proofs give
            the other side, and since 1978 one line has led them all: the
            Kabatianskii–Levenshtein bound, which fell to 0.6044005 in
            2026.
          </p>
          <p>
            The shaded band between the two is the region the true density has
            never been driven out of. Watch what it does as the timeline runs. It
            does not close, it does not narrow to a sliver, it does not visibly
            change at all. That is the honest picture of the field.
          </p>
          <p>
            <strong>Try it:</strong> Press Play and watch four centuries go by in
            half a minute, or jump straight to a year with the chips. Keep an eye
            on the gap readout at the bottom: when the upper bound first appears
            in 1978, the two bounds differ by a factor of 2<sup>391</sup> in
            dimension 1,000. After the breakthroughs of 2025 and 2026 they differ
            by 2<sup>377</sup>. Forty-eight years of work, two of them
            record-breaking, narrowed the gap by under four per cent.
          </p>
        </DeepDive>
        <DeepDive title="The Human Record" accentColor="violet">
          <p>
            It is worth being precise about what Klartag did, because it is the
            larger of the two results by most measures and it is easy to let the
            machine story swallow it. Rogers&rsquo; 1947 argument grows an ellipsoid
            inside a lattice and reads off a density of roughly c·n·2<sup>−n</sup>.
            Ball improved the constant in 1992. Nobody improved the{' '}
            <em>shape</em> — for seventy-eight years.
          </p>
          <p>
            Klartag&rsquo;s 2025 paper grows the ellipsoid by a{' '}
            <strong>stochastic</strong> rule instead of a deterministic one, and
            the average over that randomness gains an entire extra factor of n,
            giving c·n²·2<sup>−n</sup>. In dimension 1,000 that is a thousandfold
            improvement on the previous record; in dimension a million, a
            millionfold. It is the largest single advance on the lower bound since
            the Second World War, and it came from one person thinking about
            ellipsoids.
          </p>
          <p>
            And it did not move the exponent. Both the new record and the old one
            are 2<sup>−n</sup> multiplied by a polynomial; a polynomial is nothing
            against an exponential. This is not a criticism of the result. It is
            the measure of how hard the problem is: the best improvement in
            seventy-eight years leaves c exactly where it was.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Gap That Would Not Close
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the dimension slider and watch the gap between the bounds widen with the
          dimension. Then switch to <em>Zoom the upper bounds</em> to see the 1978 and 2026
          lines separate.
        </p>
        <ExponentGap />
        <DeepDive title="The Gap That Would Not Close" accentColor="violet">
          <p>
            Plot both sides as exponents and the state of knowledge becomes
            uncomfortably clear. The upper bounds sit near <strong>0.60</strong>.
            The lower bounds climb toward <strong>1</strong>. Between them is a
            band that no result has ever entered, and because these are exponents,
            the band is not a margin of error — it is a factor of 2 to the power of
            several hundred in any dimension worth caring about.
          </p>
          <p>
            One caution matters more than any other on this chart. Every curve here
            is <strong>asymptotic</strong>: each is a claim about behaviour as
            n → ∞, carrying an unspecified constant or a factor that disappears only
            in the limit. Evaluated in small dimensions the formulas do not merely
            become imprecise, they become false — the 1978 upper bound, taken
            literally at n = 24, sits far below the density the Leech lattice
            actually achieves. Nothing is plotted below dimension 100, and the
            caption under the chart says why.
          </p>
          <p>
            <strong>Try it:</strong> In the full range, drag the dimension slider
            and watch the window readout grow — it is wider in dimension 5,000
            than in dimension 500, because the gap is exponential in n. Then
            switch to <em>Zoom the upper bounds</em>, which magnifies a strip
            0.012 wide. Only at that magnification do the 1978 and 2026 lines
            separate at all.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What the Machine Actually Did
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the dimension slider and compare the two readings of the 2026 result: a tiny
          change in the exponent, and a huge factor in the density it rules out.
        </p>
        <WhatAstraDid />
        <DeepDive title="What the Machine Actually Did" accentColor="violet">
          <p>
            The 2026 result is easy to describe wrongly, so here it is described
            carefully. It did <strong>not</strong> discover a denser packing. It
            did not solve a dimension. What it did was settle the exact asymptotic
            behaviour of the <strong>Cohn–Elkies linear programming bound</strong>,
            the technique behind nearly every serious upper bound in the subject,
            including Viazovska&rsquo;s proofs in dimensions 8 and 24. The limit
            turns out to be <strong>e/(2π) ≈ 0.4326</strong>, and knowing it
            exactly fixes the best density exponent the method can deliver at{' '}
            <strong>0.6044005</strong>, up from the 1978 record of 0.5990558.
          </p>
          <p>
            That single number does two jobs at once. It is an improvement — the
            first to this exponent in forty-eight years. It is also a{' '}
            <strong>ceiling on a proof technique</strong>: because the limit is
            exact rather than approximate, no future refinement of linear
            programming, no better test function and no larger computation, can
            ever push past it. The most productive tool in the field has been
            measured, and it is finite. Beating 0.6044005 will require an idea that
            is not linear programming at all.
          </p>
          <p>
            <strong>Try it:</strong> Drag the dimension slider and watch the two
            readings disagree. The exponent moves by 0.89% and the yellow sliver
            on the bar stays nearly invisible — yet in dimension 5,000 the new
            bound forbids about 10<sup>8</sup> times more density than the old
            one. Both numbers describe the same result. Quoting only one of them
            would be a choice, not a summary.
          </p>
          <p>
            The verification story deserves the same care. The result arrived as one
            of ten, each accompanied by a proof written in <strong>Lean 4</strong>{' '}
            and published openly. A Lean proof that compiles has been checked by a
            program whose own logic is checked, which rules out the ordinary
            failure mode of a subtly broken step. That is a real and unusually
            strong guarantee. It is also a different thing from{' '}
            <strong>acceptance by the mathematical community</strong>: at
            announcement the results had not been through conventional peer review,
            and a referee is asked for things a proof checker is not — whether the
            theorem stated is the theorem that matters, whether the definitions mean
            what they appear to mean, whether the work belongs in the literature.
            Machine-checked and accepted are both worth having, and they are not the
            same status.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What Is Still Open
        </h2>
        <p className="text-foreground/80 mb-4">
          Open the dimension 4 card first, then the last card, to see what is finished, what
          is untouched, and what the method behind 8 and 24 cannot reach.
        </p>
        <OpenProblems />
        <DeepDive title="What Is Still Open" accentColor="violet">
          <p>
            After the best year the subject has had in decades, here is the state
            of the record books. Optimal packings are proven in five dimensions.
            Dimension 4 is not among them. Nobody knows whether the densest
            high-dimensional packings are ordered or disordered. The kissing number
            in dimension 5 is known only to be between 40 and 44. And the exponent
            gap — the question underneath all the others — is as wide as it has
            ever been.
          </p>
          <p>
            <strong>Try it:</strong> Open the dimension 4 card first. The kissing
            number there was settled in 2003 and the packing problem beside it is
            wide open — two questions in the same dimension, one finished and one
            untouched. Then open the last card for the sharpest consequence of the
            2026 result: dimensions 8 and 24 are not the start of a pattern, and
            the method that solved them provably cannot solve the rest.
          </p>
        </DeepDive>
        <DeepDive title="Four Hundred and Fifteen Years In" accentColor="violet">
          <p>
            It is tempting to read 2025 and 2026 as the moment the problem started
            to give way, and just as tempting to read them as proof that nothing
            much changed. Neither is right. A human found the largest construction
            improvement in seventy-eight years by thinking hard about the shape of
            an ellipsoid. A machine measured a proof technique exactly and, in doing
            so, both improved it and retired it. Two genuine results, arrived at two
            completely different ways, in the space of a year.
          </p>
          <p>
            What they have in common is more interesting than where they came from.
            Both moved the boundary of the known without touching the thing in the
            middle. The true density in high dimensions is still pinned only
            between 2<sup>−n</sup> and 2<sup>−0.6044005·n</sup>, a window so wide
            that stating it in dimension 1,000 requires an exponent of its own. The
            oldest question in the subject — how densely can equal spheres fill
            space — has an exact answer in five dimensions and an exponentially
            large range of possible answers everywhere else.
          </p>
          <p>
            Kepler wrote his conjecture down in 1611 and did not think it needed a
            proof. It took 387 years to get one. The lesson of the four centuries
            since is not that the problem is about to fall, to a person or to a
            machine, but that it has been consistently harder than anyone
            expected — and that it keeps rewarding whoever is willing to look at an
            old argument and ask what it would take to move it by one more factor
            of n.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Klartag&rsquo;s 2025 construction gained a factor of n but left the exponent at 1.</li>
          <li>The 2026 upper bound moved the exponent from 0.5990558 to 0.6044005.</li>
          <li>It is also a ceiling: linear programming can never do better.</li>
          <li>Machine-checked in Lean is not the same as peer-reviewed.</li>
        </ul>
      </section>
    </SpherePackingPageLayout>
  );
}
