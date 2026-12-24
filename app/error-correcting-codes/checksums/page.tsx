import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { LongDivision } from '@/components/Codes/Checksums/LongDivision';
import { BurstHunter } from '@/components/Codes/Checksums/BurstHunter';
import { ForgeChecksum } from '@/components/Codes/Checksums/ForgeChecksum';

export const metadata: Metadata = {
  title: 'Checksums and CRCs | Error-Correcting Codes | MathAtlas',
  description: 'Work a CRC through as long division, count the bursts of damage it misses, and forge a message whose CRC-32 matches. See what a checksum can and cannot do.',
};

export default function ChecksumsPage() {
  return (
    <CodesPageLayout slug="checksums">
      <Opening title="Checksums">
        Often there is no need to repair anything. If a packet arrives damaged, your computer can simply ask for it again. All it needs is a way to notice, and the most popular one is long division. The sender divides the message by an agreed number and attaches the remainder. The receiver
        repeats the division.
      </Opening>

      <Part
        title="Long Division Without Carrying"
        intro="Slide through the division. Wherever the leading bit is 1, take the divisor away. What remains at the end is the checksum, called a cyclic redundancy check, or CRC."
        demo={<LongDivision />}
        minHeight={940}
      >
        <Prose>
          Bits are treated as the coefficients of a polynomial, so 1011 means x³ + x + 1. That removes all carrying, which makes the division so simple that a few gates and a shift register can do it as fast as the bits arrive.
        </Prose>
      </Part>

      <Part
        title="Hunt for the Damage It Misses"
        intro="Real damage comes in clumps: a click on the line, a moment of interference. Throw bursts at three checksums and see which get past."
        demo={<BurstHunter />}
        minHeight={860}
      >
        <Fact kind="Key result">
          A CRC of <em>r</em> bits, whose divisor ends in 1, catches every burst of length <em>r</em> or less. It misses one burst in 2<sup><em>r</em>−1</sup> of length <em>r</em> + 1, and one in 2<sup><em>r</em></sup> of anything longer.
        </Fact>
        <Drawer title="Why short bursts cannot hide">
          <p>
            Damage goes unnoticed only when the pattern of flips is a multiple of the divisor. Moving the pattern along the message multiplies it by a power of x, and the divisor shares no factor with x because it ends in 1. So the position does not matter, only the shape.
          </p>
          <p>
            A burst of length <em>r</em> or less has a smaller degree than the divisor, and a nonzero polynomial cannot be a multiple of one with larger degree. At length <em>r</em> + 1 exactly one shape works, the divisor itself, out of 2<sup><em>r</em>−1</sup> ways to
            fill in the middle.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Forge a Checksum"
        intro="A checksum is a defence against accidents. Against a person it is no defence at all. Change the message, then fix the checksum."
        demo={<ForgeChecksum />}
        minHeight={760}
      >
        <Prose>
          Because a CRC is linear, an attacker can even work out how flipping certain bits changes the checksum without knowing the message. The early Wi-Fi security scheme WEP relied on CRC-32 to detect tampering, and this was one of the ways it was broken. The right tools for that job are in{' '}
          <ModuleLink href="/cryptography/fingerprints">Fingerprints</ModuleLink>.
        </Prose>
      </Part>

      <Closing
        points={[
          'A CRC is the remainder of a division in which nothing is carried.',
          'It misses damage only when the damage is a multiple of the divisor. Every short burst is therefore caught.',
          'It detects and does not repair. The receiver has to ask for the data again.',
          'Anybody can recompute a checksum, so it says nothing about who sent the message or whether someone changed it.',
        ]}
      >
        <ModuleLink href="/cryptography/modes-and-mistakes">Modes and Mistakes</ModuleLink> in Cryptography for messages that can be altered without being read, and{' '}
        <Link href="/error-correcting-codes/clock-arithmetic-for-bytes" className={LINK}>Clock Arithmetic for Bytes</Link> for what else polynomials without carrying can do.
      </Closing>
    </CodesPageLayout>
  );
}
