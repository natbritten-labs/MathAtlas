'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { SpherePackingPageLayout } from '@/components/SpherePacking/SpherePackingPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { LaminatedTower } from '@/components/SpherePacking/E8AndLeech/LaminatedTower';
import { E8DistanceSpectrum } from '@/components/SpherePacking/E8AndLeech/E8DistanceSpectrum';
import { WhyEightAndTwentyFour } from '@/components/SpherePacking/E8AndLeech/WhyEightAndTwentyFour';

const E8Observatory = dynamic(
  () => import('@/components/SpherePacking/E8AndLeech/E8Observatory').then((m) => m.E8Observatory),
  { ssr: false },
);
const LeechPointCloud = dynamic(
  () => import('@/components/SpherePacking/E8AndLeech/LeechPointCloud').then((m) => m.LeechPointCloud),
  { ssr: false },
);

export default function E8AndLeechPage() {
  return (
    <SpherePackingPageLayout slug="e8-and-leech">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Two Dimensions That Behave
        </h2>
        <p className="text-foreground/80">
          Above three dimensions, sphere packing is almost entirely unsolved, with two
          spectacular exceptions. In dimensions 8 and 24, two extraordinarily symmetric
          lattices win, and both were proven optimal in 2016.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Climbing to Eight
        </h2>
        <p className="text-foreground/80 mb-4">
          Click through the rungs of the laminated tower, each layer nestled into the
          hollows of the last. Watch the kissing number climb from 2 to 240 to 196,560.
        </p>
        <LaminatedTower />
        <DeepDive title="Climbing to Eight" accentColor="violet">
          <p>
            Above three dimensions, sphere packing is almost entirely unsolved.
            Nobody knows the densest arrangement in four dimensions, or five, or
            any of the hundreds that follow — with two spectacular exceptions.
            In <strong>dimension 8</strong> the answer is a lattice called{' '}
            <strong>E₈</strong>, and in <strong>dimension 24</strong> it is the{' '}
            <strong>Leech lattice</strong>. Both were proven optimal in 2016,
            within a week of each other, after thirteen years of knowing almost
            exactly what the proof would have to look like and being unable to
            write it down.
          </p>
          <p>
            These are not merely dimensions where someone happened to try harder.
            They are structurally different. The lattices that win there are so
            symmetric, and their distances so rigid, that there is simply nowhere
            left for a competitor to hide.
          </p>
          <p>
            You can reach E₈ by being greedy. Start with points on a line, spaced
            to touch. Stack copies of that line as tightly as they will go and you
            get the hexagonal packing. Stack copies of <em>that</em> into its
            hollows and you get the grocer&rsquo;s stack. Keep going — each time,
            take the best arrangement you have and nestle copies of it in a new
            direction. These are the <strong>laminated lattices</strong>, and the
            recipe is so naive it has no business working. It produces the optimal
            packing in dimensions 1, 2 and 3, and it keeps producing the best
            arrangement anyone knows all the way to 8.
          </p>
          <p>
            <strong>Try it:</strong> Click through the rungs and watch the
            kissing number climb from 2 to 240 to 196,560. Notice that centre
            density does not improve steadily — it sags through the middle
            dimensions before rising to exactly 1 at the summit.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The 240 Roots of E₈
        </h2>
        <p className="text-foreground/80 mb-4">
          These 240 points are turning in eight dimensions. Switch to the Coxeter plane to
          see them sort into eight rings of 30, and turn on the edges to see the closest
          pairs.
        </p>
        <E8Observatory />
        <DeepDive title="The 240 Roots of E₈" accentColor="violet">
          <p>
            E₈&rsquo;s shortest vectors number exactly <strong>240</strong>, and
            they come in two families that look nothing alike. There are 112 with{' '}
            <span className="font-mono">±1</span> in two coordinates and zero
            elsewhere, and 128 with <span className="font-mono">±½</span> in{' '}
            <em>every</em> coordinate and an even number of minus signs. That the
            union of these two families is a lattice at all is the first surprise;
            that it is the densest packing in its dimension is the second. Each of
            the 240 touches the sphere at the origin, so the kissing number in
            dimension 8 is 240 — a fact proven back in 1979, decades before the
            packing problem itself fell.
          </p>
          <p>
            <strong>Try it:</strong> The points are rotating in eight dimensions,
            not three — the projection down to your screen is recomputed every
            frame. Switch to the <strong>Coxeter plane</strong> for the famous
            view in which all 240 roots sort themselves into eight perfect rings
            of 30. Turn on the edges to see the 6,720 pairs at minimum distance,
            56 through every root.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Nowhere to Hide
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick any root and read off its distances to all 240. Only five values ever appear,
          with the same counts from every root.
        </p>
        <E8DistanceSpectrum />
        <DeepDive title="Nowhere to Hide" accentColor="violet">
          <p>
            Here is what makes E₈ impossible to beat. Pick any root and measure
            the distance to all 240. You do not get a spread of values — you get{' '}
            <strong>five</strong>, all with even squared length, and the counts are
            the same no matter which root you started from. A packing with that
            much rigidity has no slack anywhere, and a proof of optimality has to
            exploit exactly that: the certificate function must touch zero at every
            distance that occurs and stay negative everywhere between.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          196,560 Neighbours
        </h2>
        <p className="text-foreground/80 mb-4">
          Toggle the three shapes to see how the Leech lattice&rsquo;s 196,560 minimal
          vectors split up, and drag to orbit the cloud.
        </p>
        <LeechPointCloud />
        <DeepDive title="196,560 Neighbours" accentColor="violet">
          <p>
            Sixteen dimensions further up sits the Leech lattice, discovered by
            John Leech in 1967 while he was thinking about error-correcting codes
            rather than geometry. Its minimal vectors number{' '}
            <strong>196,560</strong>, and they are built directly out of the{' '}
            <Link
              href="/sphere-packing/codes-and-spheres"
              className="text-module hover:underline"
            >
              Golay code
            </Link>{' '}
            — 1,104 of one shape, 97,152 from the code&rsquo;s 759 octads, and
            98,304 from its 4,096 codewords. The packing and the code are not
            analogous. They are the same object.
          </p>
          <p>
            <strong>Try it:</strong> Every one of these points is generated from
            the Golay code when the page loads, not read from a table. Toggle
            the three shapes to see how the 196,560 decomposes, and drag to
            orbit — the cloud itself is turning in twenty-four dimensions.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why These Two?
        </h2>
        <p className="text-foreground/80 mb-4">
          Open each panel and compare the third column: the tools that work in 8 and 24 have
          no counterpart anywhere else.
        </p>
        <WhyEightAndTwentyFour />
        <DeepDive title="Why These Two?" accentColor="violet">
          <p>
            It would be tidier if 8 and 24 were simply the dimensions that got the
            most attention. They are not. Several unrelated-looking facts all
            single them out, and every one of those facts fails everywhere else.
          </p>
          <p>
            <strong>Try it:</strong> Open each panel and compare the third
            column. The pattern is not that 8 and 24 are better studied — it is
            that the tools which work there have no counterpart anywhere else.
          </p>
        </DeepDive>
        <DeepDive title="Viazovska&rsquo;s Function" accentColor="violet">
          <p>
            In 2003 Henry Cohn and Noam Elkies showed that a single well-chosen
            function could bound every packing in a dimension at once, and computed
            numerically that in dimensions 8 and 24 the perfect such function had
            to exist. Nobody could construct it. Thirteen years later{' '}
            <strong>Maryna Viazovska</strong> built the dimension-8 function
            explicitly out of modular forms, engineering it to vanish to second
            order at precisely the distances the previous demo lists. Her paper is
            twenty-three pages. Within a week she and four collaborators had done
            dimension 24. She received the Fields Medal in 2022, the second woman
            ever to do so. The{' '}
            <Link
              href="/sphere-packing/upper-bounds"
              className="text-module hover:underline"
            >
              machinery behind that certificate
            </Link>{' '}
            is worth seeing in operation.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Only dimensions 1, 2, 3, 8 and 24 are solved.</li>
          <li>E₈ has 240 minimal vectors, all touching the central sphere.</li>
          <li>Only five distances occur between E₈ roots, leaving no slack.</li>
          <li>Viazovska&rsquo;s modular-form proofs work only in 8 and 24.</li>
        </ul>
      </section>
    </SpherePackingPageLayout>
  );
}
