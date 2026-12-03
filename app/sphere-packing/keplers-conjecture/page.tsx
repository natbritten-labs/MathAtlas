'use client';

import dynamic from 'next/dynamic';
import { SpherePackingPageLayout } from '@/components/SpherePacking/SpherePackingPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { LatticeComparison } from '@/components/SpherePacking/Kepler/LatticeComparison';
import { ProofTimeline } from '@/components/SpherePacking/Kepler/ProofTimeline';

const CannonballStack = dynamic(
  () => import('@/components/SpherePacking/Kepler/CannonballStack').then((m) => m.CannonballStack),
  { ssr: false },
);
const StackingChoice = dynamic(
  () => import('@/components/SpherePacking/Kepler/StackingChoice').then((m) => m.StackingChoice),
  { ssr: false },
);
const PourSimulator = dynamic(
  () => import('@/components/SpherePacking/Kepler/PourSimulator').then((m) => m.PourSimulator),
  { ssr: false },
);

export default function KeplersConjecturePage() {
  return (
    <SpherePackingPageLayout slug="keplers-conjecture">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          One Sentence, Three Hundred and Eighty-Seven Years
        </h2>
        <p className="text-foreground/80">
          In 1611 Johannes Kepler claimed, without argument, that the grocer&rsquo;s stack
          of oranges is the tightest packing of equal spheres. Proving it took until 1998,
          and checking the proof took until 2014.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Grocer&rsquo;s Stack
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Build it and watch the layers fall into the hollows, then switch the base
          from square to triangular. Orbit until you look down a sloping face: it is a
          triangular layer.
        </p>
        <CannonballStack />
        <DeepDive title="The Grocer&rsquo;s Stack" accentColor="violet">
          <p>
            In 1611 Johannes Kepler had a patron to thank and no money for a present, so he
            wrote him a pamphlet instead. <em>Strena Seu de Nive Sexangula</em> — &ldquo;On the
            Six-Cornered Snowflake&rdquo; — is twenty pages on why snow falls in sixes, and it
            wanders through pomegranate seeds, honeycomb and the way a gunner stacks
            cannonballs. Somewhere in that wandering Kepler states, flatly and without
            argument, that the grocer&rsquo;s stack &ldquo;will be the tightest possible, so that in
            no other arrangement could more pellets be stuffed into the same
            container.&rdquo; The arrangement fills <strong>π/√18 ≈ 74.05%</strong> of space.
          </p>
          <p>
            Every physicist, every crystallographer and every greengrocer agreed. Nobody could
            prove it. Gauss removed the regular half of the problem in 1831; Hilbert put the
            rest on his famous list in 1900; and it stood as one of the longest-lived open
            questions in mathematics until <strong>Thomas Hales</strong> settled it in 1998 with
            an argument so dependent on machine calculation that its referees, after four years
            of work, could say only that they were <strong>&ldquo;99% certain&rdquo;</strong>. This
            lesson builds the stack, tries to beat it, and follows what it cost to prove that
            nothing does.
          </p>
          <p>
            Start with a flat layer and put the next layer in the hollows. That is the entire
            construction, and it is the one every market stall and every artillery park has used
            for as long as there have been round things to stack. A square base of n × n gives
            layers of n², (n−1)², … , 1 — the <strong>square pyramidal numbers</strong>. A
            triangular base gives layers of triangular numbers instead. The two look like
            different objects and are not: they are the same lattice resting on a cube face and
            on a cube corner. Turn either one and the close-packed triangular layers are there,
            running diagonally through the pile.
          </p>
          <p>
            <strong>Try it:</strong> Press Build it and watch the layers fall in, then switch
            the base from square to triangular. The sphere counts change completely — 91
            against 56 for a base of six — while the arrangement of any sphere and its
            neighbours does not change at all. Orbit until you are looking down a sloping face
            of the square pyramid: that face <em>is</em> a triangular layer.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Where the Third Layer Goes
        </h2>
        <p className="text-foreground/80 mb-4">
          Build a stack one layer at a time, choosing which set of hollows each layer uses,
          or flip a coin for every layer. The density never moves off 74.05%, whatever you
          choose.
        </p>
        <StackingChoice />
        <DeepDive title="Where the Third Layer Goes" accentColor="violet">
          <p>
            Lay down a close-packed layer and call it <strong>A</strong>. The second layer drops
            into hollows — call it <strong>B</strong>. Now look carefully at the third. Half the
            hollows in layer B sit directly above the spheres of A; the other half sit above the
            hollows of A that nobody used. Both are hollows, both hold the layer just as tightly,
            and choosing between them costs nothing. Take the first and you get{' '}
            <strong>…ABAB…</strong>, hexagonal close packing. Take the second and you get{' '}
            <strong>…ABCABC…</strong>, face-centred cubic. The choice comes back at every layer,
            forever.
          </p>
          <p>
            <strong>Try it:</strong> Build a stack by hand, one layer at a time, then flip a
            coin for every layer instead. The density readout never moves off 74.05% and every
            interior sphere still touches twelve others, whatever you chose. Turn on the unit
            cell to see the cube hiding inside ABCABC — its body diagonal is exactly three
            layers tall — and the hexagonal prism inside ABAB.
          </p>
          <p>
            This is the first sign of how hard the theorem is going to be. The densest packing in
            three dimensions is <strong>not unique</strong>: a stack nine layers tall already
            admits 256 different sequences, and an infinite stack admits a free binary choice at
            every layer — <strong>uncountably many</strong> arrangements, all tied for first
            place, none of them distinguished by density. A proof cannot work by finding the
            winner and showing it is better than the rest, because there is no winner. It has to
            rule out an unimaginable space of competitors while letting a continuum of ties
            through.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Now Try It Without Aiming
        </h2>
        <p className="text-foreground/80 mb-4">
          Pour spheres until the box is full and note the density, then hold Shake the box.
          Watch the density and the contacts per sphere climb from disorder toward order.
        </p>
        <PourSimulator />
        <DeepDive title="Now Try It Without Aiming" accentColor="violet">
          <p>
            Everything so far was placed deliberately. Pour spheres into a box instead and let
            gravity and friction do the arranging, and the result is nothing like a crystal: the
            pile jams at roughly <strong>64%</strong>, a figure called{' '}
            <strong>random close packing</strong>, with each sphere touching about six others
            rather than twelve. Pour more gently and arches survive to hold it near 55%. Shake
            the box and the arches collapse, spheres drop into hollows, and the density climbs —
            slowly, grudgingly, and only as far as crystalline patches manage to nucleate.
          </p>
          <p>
            <strong>Try it:</strong> Pour until the box is full, note the density, then hold
            Shake the box and watch the trace climb off the cyan line toward the amber one.
            Contacts per sphere is the honest tell: disorder settles near 6, order approaches
            12. Ten percentage points of space separate the pile you get by accident from the
            one Kepler described.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Field of Contenders
        </h2>
        <p className="text-foreground/80 mb-4">
          Click through the rows and rotate each cell, counting contacts as you go: 6, then
          8, then 12. The more contacts, the higher the density.
        </p>
        <LatticeComparison />
        <DeepDive title="The Field of Contenders" accentColor="violet">
          <p>
            It is worth seeing the alternatives laid out, because the numbers are closer together
            than the pictures suggest. Stacking spheres on a plain grid — <strong>simple
            cubic</strong> — fills π/6 ≈ 52.36% and wastes nearly half of space. Slipping one
            extra sphere into the middle of each cube gives <strong>body-centred cubic</strong> at
            π√3/8 ≈ 68.02%, which is what iron does at room temperature. Close packing, in either
            of its forms, reaches π/√18 ≈ 74.05%, and no arrangement of equal spheres anywhere in
            three-dimensional space reaches higher.
          </p>
          <p>
            <strong>Try it:</strong> Click through the rows and rotate each cell. Count contacts
            as you go — 6, then 8, then 12 — and notice that the coordination number, not the
            picture, is what tracks the density. The two rows without a unit cell are the
            measured ones: random packings have no formula, only an experiment and a number
            everybody agrees on.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What It Took to Prove
        </h2>
        <p className="text-foreground/80 mb-4">
          Scrub the year from 1611 forward and watch the status band change colour from
          believed, to proved, to machine-checked.
        </p>
        <ProofTimeline />
        <DeepDive title="What It Took to Prove" accentColor="violet">
          <p>
            The route to a proof was mapped in 1953, when <strong>László Fejes Tóth</strong>
            {' '}showed that the whole infinite question could be reduced to a minimisation over
            finitely many configurations of a sphere and its neighbours — and remarked that a
            computer might one day be able to run it. Forty-five years later{' '}
            <strong>Thomas Hales</strong>, with his student Samuel Ferguson, ran it: thousands of
            cases, roughly a hundred thousand linear programs, about three gigabytes of output,
            and a written argument past 250 pages. The machine was not an aid to the proof. It
            was a load-bearing part of it.
          </p>
          <p>
            <strong>Try it:</strong> Scrub the year from 1611 forward and watch the status band
            change colour twice in four centuries. The amber stretch is 387 years of everyone
            being sure and nobody knowing; the violet stretch is sixteen years of a published
            proof that no human could check; the green begins the day a machine finished
            checking it.
          </p>
          <p>
            The referees&rsquo; verdict — 99% certain, unable to verify — is the most honest
            sentence in the story, and Hales took it as a job description rather than an insult.
            The <strong>Flyspeck</strong> project spent eleven years restating every line of the
            argument inside proof assistants that check each step against the axioms, and closed
            the last obligation on 10 August 2014. What had been a claim about oranges backed by
            a mountain of computation became a theorem in the strictest sense the discipline has.
          </p>
        </DeepDive>
        <p className="text-sm text-muted-foreground mt-4">
          See also: The Packing Problem, where the same question is asked and answered about
          circles on a page; Kissing Numbers, for the local version of this argument around a
          single sphere; and The Machine Age, where machines stop checking proofs and start
          finding them.
        </p>
      </section>

      <section className="bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The grocer&rsquo;s stack fills π/√18 ≈ 74.05% of space, and nothing beats it.</li>
          <li>Uncountably many different stackings tie for first place.</li>
          <li>Randomly poured spheres jam near 64%.</li>
          <li>Hales&rsquo; 1998 proof needed a machine, and Flyspeck checked it in 2014.</li>
        </ul>
      </section>
    </SpherePackingPageLayout>
  );
}
