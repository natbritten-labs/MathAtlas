import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CodesPageLayout } from '@/components/Codes/CodesPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Codes/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { QrAnatomy } from '@/components/Codes/Qr/QrAnatomy';
import { ScribbleLab } from '@/components/Codes/Qr/ScribbleLab';
import { LogoHole } from '@/components/Codes/Qr/LogoHole';
import { EightMasks } from '@/components/Codes/Qr/EightMasks';

export const metadata: Metadata = {
  title: 'Inside a QR Code | Error-Correcting Codes | MathAtlas',
  description: 'Type a message, take its QR code apart, then scribble on it and watch a real decoder repair each block. See how big a logo it survives, and why masks matter.',
};

export default function InsideAQrCodePage() {
  return (
    <CodesPageLayout slug="inside-a-qr-code">
      <Opening title="Inside a QR Code">
        In 1994 Masahiro Hara and a small team at DENSO, a maker of car parts, designed a square code for tracking components in a factory. It had to be read fast, from any direction, and with oil on it. The last of those is a job for error correction. The QR codes on this page are made and
        read by the page itself.
      </Opening>

      <Part
        title="What Each Square Is For"
        intro="Type something, then pick out the parts one at a time. Some squares help the camera, some hold settings, and the rest carry your message and its checks."
        demo={<QrAnatomy />}
        minHeight={980}
      >
        <Prose>
          Eight squares make a byte, and bytes are the unit that matters for repairs. A Reed–Solomon code does not care whether one square in a byte is wrong or all eight, which suits stains and scratches, because they tend to spoil whole neighbourhoods.
        </Prose>
      </Part>

      <Part
        title="Scribble on It"
        intro="Draw on the code and watch the decoder. On a phone, turn on drawing with a finger first; until then the page scrolls as usual. With a keyboard, use the arrow keys and the space bar."
        demo={<ScribbleLab />}
        minHeight={1080}
      >
        <Fact kind="Key result">
          A block with <em>c</em> check bytes repairs up to <em>c</em>/2 wrong bytes, or fills up to <em>c</em> known gaps. The four levels L, M, Q and H are named for repairing roughly 7%, 15%, 25% and 30% of the bytes.
        </Fact>
        <Prose>
          The decoder is the one described in <Link href="/error-correcting-codes/reed-solomon" className={LINK}>Reed–Solomon Codes</Link>, run once for every block. In the smallest symbols the standard deliberately stops a little short of the code’s full strength, so that a
          hopeless symbol is refused rather than misread.
        </Prose>
      </Part>

      <Part
        title="Cut a Hole for a Logo"
        intro="Shops put a picture in the middle of a QR code, over squares that carry data. How big can it be?"
        demo={<LogoHole />}
        minHeight={940}
      >
        <Prose>
          The hole always spoils more bytes than its area suggests, because every byte that straddles the edge is lost too. A hole near a corner is worse still: it can hide a finder square, and no amount of checking brings that back.
        </Prose>
      </Part>

      <Part
        title="Eight Masks"
        intro="A message of forty zeros should give a dull pattern. Look at the code: it is as speckled as any other. The encoder has flipped some of the squares according to a rule, and tried eight rules to find the best."
        demo={<EightMasks />}
        minHeight={920}
      >
        <Drawer title="How the reader finds its feet">
          <p>
            A reader first looks for the three finder squares, uses the timing lines to count the squares between them, and reads the fifteen format squares. Those have a code of their own, because they are needed before anything else can be decoded. Out of 32,768 patterns of
            fifteen bits only 32 are used, and every two of them differ in at least 7 places, so 3 wrong bits can always be repaired.
          </p>
          <p>
            Then it undoes the mask, follows the bytes up and down in pairs of columns, deals them back into their blocks, repairs each block, and finally reads the text. Dealing bytes out in turn is called interleaving, and{' '}
            <Link href="/error-correcting-codes/discs-and-bursts" className={LINK}>Discs and Bursts</Link> is about that trick.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A QR code spends part of its area on finding itself, a little on settings, and the rest on data and checks.',
          'The data is split into blocks, and each block is repaired on its own. All of them must succeed.',
          'A known gap costs half as much as an unknown error.',
          'A logo over the data is tolerated damage. It uses up strength that would otherwise be there for accidents.',
        ]}
      >
        <ModuleLink href="/how-computers-work/bits-and-binary">Bits and Binary</ModuleLink> for how text becomes bytes, and{' '}
        <Link href="/error-correcting-codes/clock-arithmetic-for-bytes" className={LINK}>Clock Arithmetic for Bytes</Link> for the arithmetic of the checks.
      </Closing>
    </CodesPageLayout>
  );
}
