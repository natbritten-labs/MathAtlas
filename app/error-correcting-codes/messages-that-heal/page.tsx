import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { NoisyPicture } from '@/components/Codes/Heal/NoisyPicture';
import { PriceOfRepeating } from '@/components/Codes/Heal/PriceOfRepeating';
import { TwiceOrClever } from '@/components/Codes/Heal/TwiceOrClever';

export const metadata: Metadata = {
  title: 'Messages That Heal | Error-Correcting Codes | MathAtlas',
  description: 'Draw a picture, send it through a noisy line, and see how repetition and a cleverer code bring it back. Eight bits spent well beat eight bits spent twice.',
};

export default function MessagesThatHealPage() {
  return (
    <CodesPageLayout slug="messages-that-heal">
      <Opening title="Messages That Heal">
        Scratch a QR code and it still scans. Drill a small hole in a compact disc and it still plays. Photographs cross the solar system on a signal that is nearly lost in noise when it arrives.
        In each case part of the message is destroyed and all of it comes back. The trick is to send more than the message, arranged so that a damaged version still points to only one original.
      </Opening>

      <Part
        title="A Picture Through a Noisy Line"
        intro="Draw something and send it. The line flips each bit with the chance you set. Compare what arrives with no protection, with every bit said three or five times, and with a code that adds less than either."
        demo={<NoisyPicture />}
        minHeight={900}
      >
        <Prose>
          Repetition works by voting. Three copies survive one flip among them, and five survive two. Hamming’s code adds three bits to every four, and it also survives one flip in each group. What that code does is
          the subject of <Link href="/error-correcting-codes/parity-and-hamming" className={LINK}>Parity and Hamming’s Idea</Link>.
        </Prose>
      </Part>

      <Part
        title="The Price of Repeating Yourself"
        intro="More copies leave fewer errors, and less room for the message. Move the slider and watch your point slide down and across at the same time."
        demo={<PriceOfRepeating />}
        minHeight={760}
      >
        <Prose>
          If repetition were the only tool, perfect accuracy would cost an infinitely slow message. It would be natural to think that some bargain of this kind is unavoidable. In 1948 Claude Shannon proved that it is
          not: below a certain speed set by the noise, errors can be made as rare as you like without slowing down further. That story is told in <Link href="/error-correcting-codes/the-shannon-limit" className={LINK}>The Shannon Limit</Link>.
        </Prose>
      </Part>

      <Part
        title="Say It Twice, or Say It Cleverly"
        intro="Four bits of message, eight bits to spend. One sender repeats the message. The other sends four sums. Flip any bit: the same place is hit in both."
        demo={<TwiceOrClever />}
        minHeight={860}
      >
        <Fact kind="Fact" name="checked over all 256 patterns of flips in the table">
          Sending four bits twice cannot repair even one flip. Sending four bits with four well-chosen sums repairs every single flip and notices every pair of flips, for the same number of bits.
        </Fact>
        <Drawer title="Why the sums are better">
          <p>
            With two copies, a flip in the first copy of A and a flip in the second leave the same evidence: the two copies of A disagree. Two different accidents look alike, so no decoder, however clever, can separate them.
          </p>
          <p>
            In the second scheme each place takes part in a different set of sums. A flip in message bit A upsets the three sums that contain it. A flip in B upsets a different three. A flip in one of the sums upsets
            only itself. Eight accidents leave eight different kinds of evidence, and an intact word leaves none.
          </p>
          <p>
            Any two valid words of the second scheme differ in at least four places. That single number, the <em>distance</em>, decides what a code can do, and it is the subject of{' '}
            <Link href="/error-correcting-codes/distance" className={LINK}>Keeping Words Apart</Link>.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Adding structure to a message lets a receiver repair damage, because the damaged message is still closest to only one valid one.',
          'Repetition works, but it pays for accuracy with speed: three copies leave a third of the line for data.',
          'For the same number of bits, well-chosen sums can repair an error that plain copies can only notice.',
          'Every code has a limit. Beyond it the decoder either gives up or, worse, is confidently wrong.',
        ]}
      >
        <ModuleLink href="/information-theory/error-correction">Error Correction</ModuleLink> in Information Theory for a compact tour of the same idea, and{' '}
        <ModuleLink href="/how-computers-work/bits-and-binary">Bits and Binary</ModuleLink> for how pictures and text become bits.
      </Closing>
    </CodesPageLayout>
  );
}
