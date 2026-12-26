import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { ConverterDemo } from '@/components/NumberSystems/Writing/ConverterDemo';
import { OldSumsDemo } from '@/components/NumberSystems/Writing/OldSumsDemo';
import { TabletDemo } from '@/components/NumberSystems/Writing/TabletDemo';

export const metadata: Metadata = {
  title: 'Writing Numbers Down | Number Systems | MathAtlas',
  description:
    'Write any number in six old scripts, calculate in each of them, and read the square root of two off a clay tablet.',
};

export default function WritingNumbersDownPage() {
  return (
    <NumberSystemsPageLayout slug="writing-numbers-down">
            <Opening title="Writing Numbers Down">
              A number is one thing and its numeral another. The number of days in a year was the same in Babylon, in Rome and in the cities of the Maya, but no two of them wrote it alike. Does it matter how you write a number? Try to multiply with Roman numerals.
            </Opening>

            <DemoSection title="One Number in Six Scripts" try="Type a number, or press Play and count. Watch which scripts get longer and which hardly change." demo={<ConverterDemo />} minHeight={1250}>
              <Prose>
                There are two ideas here. In Egyptian and Roman numerals every sign has its own fixed value, and you repeat signs until the sum is right. So larger numbers need new signs. In the other four, what a digit is worth depends on where it stands. Then a handful of signs is enough for every number there is.
              </Prose>
              <Prose>
                With places comes a new question. What do you write when a place is empty? In Babylon, for more than a thousand years, a gap had to do, and 1 and 60 looked the same. Later scribes put two small wedges into a gap in the middle. The Maya had a shell, and in India a dot and then a round zero came into use.
              </Prose>
              <Drawer title="Who invented zero?">
                <p>It depends on what you mean. A mark for an empty place, a digit to calculate with, and a number that can be the answer to a sum are three different steps. The first is found in Babylonian tablets from the last centuries BCE. In Mesoamerica a date from 36 BCE already uses a system with places. The third step is explicit in India: in the year 628 Brahmagupta gave rules for adding, subtracting and multiplying with zero.</p>
                <p>The oldest written Indian zeros are hard to date. The birch bark of the Bakhshali manuscript was reported in 2017 to be from the third or fourth century in part. Historians objected, and in 2024 Oxford’s Bodleian Libraries gave a new range for it, 799 to 1102.</p>
              </Drawer>
            </DemoSection>

            <DemoSection title="Sums as They Were Done" try="Step through the Egyptian multiplication. Then add in base 60 and see when a place overflows." demo={<OldSumsDemo />} minHeight={950}>
              <Prose>
                A script is also a tool for calculating. With Egyptian signs, doubling is easy: write everything twice and trade ten of a kind for one of the next. So the scribes multiplied by doubling. It works for all numbers, for a reason that a computer relies on as well.
              </Prose>
              <Result
                name="why doubling is enough"
                statement={<>Every whole number a ≥ 1 is a sum of different powers of two, in exactly one way. So a × b is the sum of those lines of the doubling table whose powers make up a.</>}
              >
                <p>Take the largest power of two that is not above a, and subtract it. What is left is smaller than that power, for otherwise twice the power would have fitted. So go on with what is left, and no power can come up twice.</p>
                <p>There is no other way: all powers below 2<sup>k</sup> together are only 2<sup>k</sup> − 1, so if the largest one is left out, the others cannot make up for it.</p>
              </Result>
              <Prose>
                In a script with places, adding means the same thing in every base: add in each place, and when a place is full, carry one to the next. Only the number at which a place is full is different.
              </Prose>
            </DemoSection>

            <DemoSection title="The Root of Two on a Clay Tablet" try="Change the size of the square, then see how good the constant is with fewer places." demo={<TabletDemo />} minHeight={1500}>
              <Prose>
                A small round tablet, nearly four thousand years old, shows a square and its diagonals. On it stand three numbers. One is 30, the side. One is 1;24,51,10 in base sixty, where the semicolon is a modern help. And one is 42;25,35, their product.
              </Prose>
              <Formula>1 + 24/60 + 51/60<sup>2</sup> + 10/60<sup>3</sup> = 1.41421296…</Formula>
              <Prose>
                The square root of two is 1.41421356… With three places after the whole part, nothing in base sixty comes closer. So whoever made the constant knew that the diagonal of any square is its side times one and the same number. That is the theorem of Pythagoras for a square, more than a thousand years before Pythagoras.
              </Prose>
              <Drawer title="How did they find it?">
                <p>We do not know. One good guess starts from a rough value a, notices that √2 must lie between a and 2/a, and takes the middle. From 3/2 you get 17/12, which is 1;25, and from that 577/408, whose digits in base sixty begin 1;24,51,10. Cut off there, they are the number on the tablet. This fits what is known of Babylonian methods, but no tablet shows it being done.</p>
                <p>The tablet is probably a pupil’s exercise, with the constant copied from a list.</p>
              </Drawer>
            </DemoSection>

            <Takeaways points={[
              <>A numeral is a name for a number. The same number has many, and some are far better to work with than others.</>,
              <>When a digit is worth more or less according to its place, a few signs are enough for all numbers.</>,
              <>Places need a zero. It came as a gap, then as a mark, and only then as a number.</>,
            ]}>
              <Link href="/number-systems/digits-and-strange-bases" className={LINK}>Digits in Strange Bases</Link> for places worth powers of −2 or of the golden ratio, <Link href="/number-systems/sharing" className={LINK}>Sharing</Link> for Egyptian fractions, <ModuleLink href="/how-computers-work/bits-and-binary">Bits and Binary</ModuleLink> for base two at work, and <ModuleLink href="/fast-multiplication">Fast Multiplication</ModuleLink> for how much better than school you can do.
            </Takeaways>
    </NumberSystemsPageLayout>
  );
}
