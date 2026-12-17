import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { HowComputersWorkPageLayout } from '@/components/HowComputersWork/HowComputersWorkPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { BinaryCounterDemo } from '@/components/HowComputersWork/BitsAndBinary/BinaryCounterDemo';
import { TwosComplementWheelDemo } from '@/components/HowComputersWork/BitsAndBinary/TwosComplementWheelDemo';
import { Utf8Demo } from '@/components/HowComputersWork/BitsAndBinary/Utf8Demo';

export const metadata: Metadata = {
  title: 'Bits and Binary | How Computers Work | MathAtlas',
  description:
    'Count in binary with switches and read one number in bases 2, 10 and 16. Wrap round the two’s complement wheel to see why −1 is all ones, and watch the text you type become UTF-8 bytes.',
};

const LINK = 'text-module hover:underline';

export default function BitsAndBinaryPage() {
  return (
    <HowComputersWorkPageLayout slug="bits-and-binary">
      <PageHeader title="Bits and Binary" theme="purple">
        <p>
          Everything a computer holds, numbers, text, pictures and the program itself, is stored as bits: things that are either on or off, 1 or 0. A wire is at a high voltage or a
          low one, a capacitor is charged or not. Two states are easy to tell apart even when the electronics are noisy, which is why computers count in twos. This lesson is about
          what rows of bits mean: whole numbers, negative numbers and letters.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Counting with Switches"
          theme="purple"
          description={
            <p>
              Each switch is worth twice the one to its right: 1, 2, 4, 8 and so on. Tap switches to light them, or count up one at a time, and watch the same number written in
              binary, decimal and hexadecimal.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <BinaryCounterDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Binary is place value with base 2 instead of 10. The decimal numeral 164 means 1 × 100 + 6 × 10 + 4 × 1; the binary numeral 10100100 means 1 × 128 + 0 × 64 + 1 × 32 + 0
          × 16 + 0 × 8 + 1 × 4 + 0 × 2 + 0 × 1, which is 164 again. With n bits there are 2<sup>n</sup> patterns, so n bits count from 0 to 2<sup>n</sup> − 1: 255 for a byte of
          eight bits, 4,294,967,295 for a 32-bit word. Gottfried Leibniz wrote up binary arithmetic for the Paris Academy of Sciences in 1703, more than two centuries before anyone
          built a machine that used it.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Long rows of bits are hard to read, so programmers write them in hexadecimal, base 16, with digits 0–9 and A–F. Since 16 = 2<sup>4</sup>, each hexadecimal digit stands
          for exactly four bits, and converting is a matter of grouping: 1010 0101 is A5. A 32-bit word is eight hexadecimal digits.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Negative Numbers on a Wheel"
          theme="purple"
          description={
            <p>
              An n-bit counter wraps round: after all ones comes all zeros. So lay the patterns round a wheel. Adding moves the pointer clockwise; subtracting moves it back. Two’s
              complement reads the bottom half of the wheel as negative numbers.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <TwosComplementWheelDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Step back one from 0000 and the counter shows 1111, so 1111 is the natural name for −1. Two’s complement takes that idea seriously: the patterns starting with 1 are the
          negative numbers, from −1 (all ones) down to −2<sup>n−1</sup> (a one and then zeros). The pay-off is that addition doesn’t care. The same adder circuit, adding patterns
          and throwing away the carry out of the top, gives the right answer whether you read the bits as unsigned or as signed, as long as the true answer fits. When it doesn’t,
          the pointer crosses a seam: the orange one for unsigned numbers, the rose one for signed numbers. Every processor flags both (see{' '}
          <Link href="/how-computers-work/the-alu" className={LINK}>
            The ALU
          </Link>
          ).
        </p>
        <TheoremProof
          kind="Rule"
          name="two’s complement"
          accent="purple"
          statement={
            <>
              The n-bit pattern b<sub>n−1</sub> … b<sub>1</sub> b<sub>0</sub> stands for −b<sub>n−1</sub>·2<sup>n−1</sup> + b<sub>n−2</sub>·2<sup>n−2</sup> + … + b<sub>0</sub>.
              To negate a number, invert every bit and add one.
            </>
          }
        >
          <p>
            The top bit is worth −2<sup>n−1</sup> instead of +2<sup>n−1</sup>, a difference of exactly 2<sup>n</sup>. So a pattern’s signed and unsigned values differ by 0 or by
            2<sup>n</sup>, and arithmetic that wraps modulo 2<sup>n</sup>, as an n-bit adder does, cannot tell them apart.
          </p>
          <p>For negation, write NOT x for x with every bit inverted. Each bit of x + NOT x is 1 with no carries, so</p>
          <Formula>x + NOT x = 11…1 = 2ⁿ − 1, and so NOT x + 1 = 2ⁿ − x, which is −x modulo 2ⁿ.</Formula>
          <p>
            The one exception is the most negative number, −2<sup>n−1</sup>, whose negative +2<sup>n−1</sup> doesn’t fit: negating it gives itself back.
          </p>
        </TheoremProof>
        <DeepDive title="Why not just a sign bit?" accentColor="purple">
          <p>
            The obvious way to write negative numbers is sign and magnitude: one bit for the sign and the rest for the size, as we write −5. Early machines tried it and a cousin,
            ones’ complement (negate by inverting the bits, with no add one). Both have two zeros, +0 and −0, and both need extra logic to add numbers of different signs. With two’s
            complement there is one zero, and subtraction is addition: to compute a − b, add a to the inverted bits of b with a carry in of 1. The adder in{' '}
            <Link href="/how-computers-work/adding-with-gates" className={LINK}>
              Adding with Gates
            </Link>{' '}
            needs no changes at all.
          </p>
          <p>
            Floating-point numbers, which need a huge range more than exact wrapping, did keep a sign bit, so they have both +0 and −0 (see{' '}
            <Link href="/how-computers-work/floating-point" className={LINK}>
              Floating Point
            </Link>
            ).
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Text as Numbers"
          theme="purple"
          description={
            <p>
              Type anything into the box. Each character is looked up as a number, its Unicode code point, and UTF-8 writes that number as one to four bytes. The colours show where
              each bit of the code point ends up.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <Utf8Demo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A computer stores letters by agreeing on a number for each. ASCII, published as an American standard in 1963, used seven bits for 128 characters: the English alphabet in
          both cases, digits, punctuation and control codes. A is 65, a is 97, and the digit 0 is 48. Unicode extends the list to every writing system, with room for over a million
          code points, and UTF-8 is the way almost every web page stores them. Ken Thompson and Rob Pike designed it in September 1992, sketching it on a placemat in a New Jersey
          diner, as Pike later recalled.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          UTF-8 has three properties worth noticing in the demo. ASCII text is unchanged, one byte per character with the top bit 0. The first byte of a character says how long it
          is (110 for two bytes, 1110 for three, 11110 for four), and every following byte starts with 10, so a program dropped into the middle of a stream can find the next
          character. And no byte of a multi-byte character can be mistaken for an ASCII character, because they all have the top bit set.
        </p>
        <DeepDive title="How much information is a bit?" accentColor="purple">
          <p>
            A bit in memory is a two-way switch. A bit of information, in Claude Shannon’s sense, is the answer to a yes-or-no question whose two answers are equally likely. The two
            only agree when the stored bits are unpredictable. English text stored as one byte per letter carries far fewer than eight bits of information per letter, which is why
            it compresses so well; see <ModuleLink href="/information-theory">Information Theory</ModuleLink> for how to measure it.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>
            Binary is place value in base 2. With n bits there are 2<sup>n</sup> patterns; hexadecimal writes each group of four bits as one digit.
          </li>
          <li>Adding one flips the trailing 1s to 0 and the lowest 0 to 1. An n-bit counter wraps from all ones back to zero.</li>
          <li>
            Two’s complement gives the top bit the weight −2<sup>n−1</sup>. Negate by inverting and adding one; −1 is all ones. The same adder works for signed and unsigned numbers.
          </li>
          <li>Text is numbers: Unicode numbers every character, and UTF-8 stores each number in one to four bytes, leaving ASCII unchanged.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/how-computers-work/switches-and-transistors" className={LINK}>
            Switches and Transistors
          </Link>{' '}
          for how a bit is held and switched, <ModuleLink href="/information-theory">Information Theory</ModuleLink> for bits as a measure of information, and{' '}
          <Link href="/how-computers-work/floating-point" className={LINK}>
            Floating Point
          </Link>{' '}
          for numbers with fractions.
        </p>
      </SummaryCard>
    </HowComputersWorkPageLayout>
  );
}
