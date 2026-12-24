'use client';

import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SpherePackingPageLayout } from '@/components/SpherePacking/SpherePackingPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { HammingSpheres } from '@/components/SpherePacking/CodesAndSpheres/HammingSpheres';
import { NoisyChannel } from '@/components/SpherePacking/CodesAndSpheres/NoisyChannel';
import { GolayStructure } from '@/components/SpherePacking/CodesAndSpheres/GolayStructure';
import { CodeToLattice } from '@/components/SpherePacking/CodesAndSpheres/CodeToLattice';

export default function CodesAndSpheresPage() {
  return (
    <SpherePackingPageLayout slug="codes-and-spheres">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Two Problems That Turn Out to Be One
        </h2>
        <p className="text-foreground/80">
          An error-correcting code and a sphere packing are the same object in different
          spaces. Codewords are sphere centres, and spheres that never overlap mean errors
          that can always be fixed.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Spheres You Can Draw
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the three codes on the cube and watch the balls around each codeword
          pull apart. Click corners to play the receiver: at d = 3 every corner belongs to
          exactly one ball.
        </p>
        <HammingSpheres />
        <DeepDive title="Spheres You Can Draw" accentColor="violet">
          <p>
            A radio link garbles bits. A scratch takes a chip out of a disc. A
            cosmic ray flips a one to a zero somewhere between Jupiter and Pasadena.
            The engineering answer is an <strong>error-correcting code</strong>: do
            not send every possible string of bits, send only a carefully chosen
            few, and choose them so far apart that a handful of flipped bits can
            never carry one of them onto another.
          </p>
          <p>
            Read that sentence again with a geometer&rsquo;s ear. Chosen points,
            kept far apart, in a space with a distance function. Put a ball around
            each chosen point, big enough to contain everything a few errors could
            produce, and demand that the balls not overlap. That is the sphere
            packing problem, word for word — only the space has changed. Instead of
            Euclidean space we are in <strong>Hamming space</strong>: the points are
            binary words of length n, and the distance between two of them is the
            number of positions where they differ.
          </p>
          <p>
            The dictionary between the two subjects is exact. Codewords are sphere
            centres. The decoding radius is the sphere radius. &ldquo;The spheres
            do not overlap&rdquo; is exactly &ldquo;the code can correct that many
            errors.&rdquo; Packing many spheres into the space is exactly sending
            many messages per block, so <em>density is data rate</em>. And a
            packing that leaves no gaps at all — where every point of the space
            lies in some sphere — is called a <strong>perfect code</strong>. Those
            are as rare in Hamming space as perfect packings are in Euclidean
            space, and one of them is about to change the story.
          </p>
          <p>
            Three bits give eight words, and they sit at the corners of an ordinary
            cube: neighbours along an edge differ in one bit. Now pick a code — a
            subset of those eight words — and draw the ball of radius one around
            each chosen word, meaning the word itself and everything a single flip
            away. Whether the code can correct anything at all is decided entirely
            by whether those balls run into each other. With the minimum distance at
            1 they smother the cube; at 2 a flipped bit is always noticed but never
            identified; at 3 they come apart cleanly and each one claims four
            corners, which is all eight corners split evenly with nothing to spare.
          </p>
          <p>
            <strong>Try it:</strong> Step through the three codes and watch the
            coloured neighbourhoods separate. Then click corners of the cube to
            play the receiver: at d = 2 the odd-weight words are dashed because
            three different codewords are tied for nearest, and at d = 3 every
            corner belongs to exactly one ball — no ties, no leftovers, a perfect
            code.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Half a Page, 1949
        </h2>
        <p className="text-foreground/80 mb-4">
          Send a message through Golay&rsquo;s 24-bit code and walk the noise slider up from
          0. Up to 3 flipped bits always come back exactly; watch what happens at 4 and 5,
          then run the 100 trials.
        </p>
        <NoisyChannel />
        <DeepDive title="Half a Page, 1949" accentColor="violet">
          <p>
            In June 1949 the Swiss-American physicist <strong>Marcel Golay</strong>{' '}
            published a note in the <em>Proceedings of the IRE</em>. It ran to half
            a page, contained no proofs, and quietly presented what has been called
            the best single published page in coding theory. Among the codes he
            listed was one taking 12 bits of message to 24 bits of transmission,
            with the property that any two of its 4,096 codewords differ in at
            least 8 places. Spheres of radius 3 around those codewords are therefore
            disjoint, and <strong>any 3 errors in 24 bits are repairable</strong>.
          </p>
          <p>
            Thirty years later that half page was flying past the outer planets.
            <strong> Voyager 1 and 2</strong> encoded their images of Jupiter and
            Saturn with the Golay code, spending half of a very expensive radio
            budget on redundancy in exchange for pictures that survived the trip.
            The demo below is the genuine article: a real encoding by the generator
            matrix, real random bit flips, and a decoder that honestly searches all
            4,096 codewords for the nearest one.
          </p>
          <p>
            <strong>Try it:</strong> Walk the noise slider up from 0. Through 3
            errors the message always comes back exactly, however many times you
            re-roll. At 4 the decoder stops and admits defeat — that is the
            received word landing in the gap between spheres. At 5 something worse
            happens: it repairs the block confidently and hands you the wrong
            message, every time. Then run the 100 trials and look at the shape of
            the column: not a slope, a wall.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Shape of the Miracle
        </h2>
        <p className="text-foreground/80 mb-4">
          Scrub through the 759 octads, then switch to Steiner mode and pick any five cells.
          Exactly one octad contains them, never zero and never two.
        </p>
        <GolayStructure />
        <DeepDive title="The Shape of the Miracle" accentColor="violet">
          <p>
            Why should such a code exist? Count the room available. A sphere of
            radius 3 in 24-bit Hamming space holds 1 + 24 + 276 + 2,024 = 2,325
            words, and 4,096 × 2,325 = 9,523,200, while the whole space has 2²⁴ =
            16,777,216 words. The spheres fit with room to spare — and the punctured
            [23, 12, 7] version of the code fits with no room at all, filling its
            space exactly. It is one of only a handful of perfect codes that exist
            in any dimension over any alphabet, a list so short it has been
            completely classified.
          </p>
          <p>
            The structure behind the fit is startling. The 759 codewords of weight 8
            — the <strong>octads</strong> — have the property that{' '}
            <em>any five of the 24 coordinates lie in exactly one of them</em>. Five
            points determine the remaining three with no choice left over. That is a
            Steiner system S(5, 8, 24), and it is the reason five errors always
            fool the decoder in the previous demo: the five flipped positions pick
            out their unique octad, and that octad is a codeword sitting exactly
            three flips from the received word, wearing a perfect disguise.
          </p>
          <p>
            <strong>Try it:</strong> Scrub through all 759 octads in the 4 × 6
            grid Robert Curtis named the Miracle Octad Generator, then switch to
            the Steiner mode and pick any five cells you like — including
            deliberately awkward ones. The demo filters all 759 octads and finds
            exactly one, never zero and never two. The bookkeeping is airtight:
            759 × 56 = 42,504, which is precisely the number of ways to choose 5
            things from 24.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          From Bits to Twenty-Four Dimensions
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a shape and assemble a Leech lattice minimal vector from Golay ingredients.
          Its squared length lands on 32 every time.
        </p>
        <CodeToLattice />
        <DeepDive title="From Bits to Twenty-Four Dimensions" accentColor="violet">
          <p>
            In 1967 <strong>John Leech</strong>, a Glasgow mathematician who had
            been stacking spheres in high dimensions for years, stopped treating the
            Golay code as a list of bit patterns and started treating it as a list
            of <em>coordinates</em>. A codeword tells you which of 24 coordinates
            get a minus sign; an octad tells you which eight coordinates are
            occupied. Follow that instruction and a lattice falls out of the code —
            the <strong>Leech lattice</strong>, the densest packing in 24
            dimensions, proven optimal by Maryna Viazovska and her collaborators in
            2016.
          </p>
          <p>
            Its minimal vectors — the ones touching the sphere at the origin — come
            in exactly three shapes, and the census is pure Golay arithmetic. There
            are 276 pairs of coordinates with 4 sign choices, giving 1,104. There
            are 759 octads with 128 admissible sign patterns, giving 97,152. And
            there are 4,096 codewords with 24 choices of which coordinate to
            stretch, giving 98,304. Add them: <strong>196,560</strong>, the kissing
            number in 24 dimensions, a number Odlyzko and Sloane had already proved
            unbeatable in 1979.
          </p>
          <p>
            <strong>Try it:</strong> Pick a shape and assemble a minimal vector
            from its ingredients — a random octad and a sign pattern, or a random
            codeword and a coordinate to triple. The squared length lands on 32
            every time, which is a squared length of 4 after the 1/√8 scaling, and
            it does so for all 196,560 of them. That is what it means for a code
            to <em>be</em> a packing.
          </p>
          <p>
            The rest of the story belongs to group theory. In 1968 John Conway sat
            down to compute the symmetries of Leech&rsquo;s lattice, and by the end
            of a single day&rsquo;s calculation he had a group of order about
            8 × 10¹⁸ and three brand-new sporadic simple groups. Twelve of the
            twenty-six sporadic simple groups are involved in that one symmetry
            group. A half-page note about radio noise became a lattice, and the
            lattice became some of the strangest objects in mathematics.
          </p>
        </DeepDive>
        <p className="text-sm text-muted-foreground mt-4">
          <span className="text-muted-foreground">See also:</span>{' '}
          <Link
            href="/sphere-packing/e8-and-leech"
            className="text-module hover:underline"
          >
            E8 and the Leech Lattice
          </Link>{' '}
          for the packings themselves, and{' '}
          <Link
            href="/information-theory/error-correction"
            className="text-amber-600 dark:text-amber-400 hover:underline"
          >
            Error-Correcting Codes
          </Link>{' '}
          for Hamming, syndromes and Reed&ndash;Solomon.{' '}
          <ModuleLink href="/error-correcting-codes/distance">Keeping Words Apart</ModuleLink> asks which
          codes are perfect.
        </p>
      </section>

      <section className="bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A code is a packing: codewords are sphere centres in Hamming space.</li>
          <li>Minimum distance d corrects &lfloor;(d &minus; 1)/2&rfloor; errors.</li>
          <li>Golay&rsquo;s 1949 [24, 12, 8] code corrects any 3 errors in 24 bits.</li>
          <li>Its codewords build the Leech lattice and its 196,560 minimal vectors.</li>
        </ul>
      </section>
    </SpherePackingPageLayout>
  );
}
