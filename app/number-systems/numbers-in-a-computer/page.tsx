import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { FormatDemo } from '@/components/NumberSystems/Machine/FormatDemo';
import { MagnifierDemo } from '@/components/NumberSystems/Machine/MagnifierDemo';
import { RaceDemo } from '@/components/NumberSystems/Machine/RaceDemo';

export const metadata: Metadata = {
  title: 'What Your Computer Calls a Number | Number Systems | MathAtlas',
  description:
    'Put floating point under a magnifier, watch rounding lead a calculation to the wrong limit, and design a number format of your own.',
};

export default function NumbersInAComputerPage() {
  return (
    <NumberSystemsPageLayout slug="numbers-in-a-computer">
            <Opening title="What Your Computer Calls a Number">
              Ask a program for 0.1 + 0.2, and it may well answer 0.30000000000000004. The machine is not broken. The number 0.1 was never in there in the first place. So what does a computer store when you type 0.1, and when can you trust the result?
            </Opening>

            <DemoSection title="Floating Point under a Magnifier" try="Draw the magnifier back to 0%, then forward again. Then try 0.5, and a number of your own." demo={<MagnifierDemo />} minHeight={1250}>
              <Prose>
                A double has 64 bits, so there are at most 2<sup>64</sup> of them. The real numbers have to make do with that. Whatever you type is moved to the nearest number on the list, and every result is moved there again.
              </Prose>
              <Prose>
                The list is dense near 0 and thin far out. Between 1 and 2 the steps are 2<sup>−52</sup>. Beyond 2<sup>53</sup>, which is about nine thousand million million, not even every whole number is there.
              </Prose>
              <Result
                name="which numbers are stored exactly"
                statement={<>A number between the smallest and the largest normal double is stored exactly if and only if it is m · 2<sup>e</sup> with whole numbers m and e and |m| &lt; 2<sup>53</sup>. In particular 1/10 is not.</>}
              >
                <p>The 52 bits of the fraction, with a leading 1 that is not written, spell out a whole number m below 2<sup>53</sup>, and the exponent moves the point. That is all a double can be.</p>
                <p>Suppose 1/10 were m · 2<sup>e</sup>. Then e is negative, and 2<sup>−e</sup> = 10m. So 5 would divide a power of two, which it does not.</p>
              </Result>
            </DemoSection>

            <DemoSection title="A Race between Three Arithmetics" try="Press Play. The truth is 6. Where does the double go?" demo={<RaceDemo />} minHeight={1150}>
              <Prose>
                One rounding is harmless. Millions of them are usually harmless too, since they partly cancel. But some calculations blow up every error, and then the machine gives you a wrong answer with many digits and a straight face.
              </Prose>
              <Prose>
                In Muller’s example, the exact starting values lead to 6. Nearly every other pair of starting values leads to 100. Rounding moves you a hair’s breadth away from the one path, and that is enough.
              </Prose>
              <Drawer title="Why 100 wins">
                <p>The numbers of the sequence can be written as a quotient of (a · 100<sup>n+1</sup> + b · 6<sup>n+1</sup> + c · 5<sup>n+1</sup>) and the same with n in place of n + 1. With 11/2 and 61/11 to start from, a is exactly 0, and the 6 wins against the 5. As soon as a is not 0, however small, 100<sup>n</sup> grows so fast that it takes over.</p>
              </Drawer>
              <Drawer title="Is there a safe way?">
                <p>There are several, and each has its price. Intervals carry a lower and an upper bound and never miss the truth, but they may become so wide that they say nothing. Exact fractions are always right, but their digits can grow without limit. And no program can tell in general whether two numbers given by programs are equal, so exact arithmetic with all real numbers is out of reach.</p>
                <p>In practice you study how much a calculation magnifies errors, and pick one that does not. That is a large part of numerical mathematics.</p>
              </Drawer>
            </DemoSection>

            <DemoSection title="Design Your Own Format" try="Move a bit from the fraction to the exponent. What do you gain, and what do you lose?" demo={<FormatDemo />} minHeight={1150}>
              <Prose>
                With so few bits you can see all values at once. More bits for the exponent reach further out and closer to 0. More bits for the fraction make the steps finer. Neither comes free.
              </Prose>
              <Prose>
                This is not just an exercise. Neural networks are often run with numbers of 16 or 8 bits, because small numbers save memory and time, and the results put up with coarse rounding. Several 8-bit formats are in use, and a working group of the IEEE has a common standard for them in draft.
              </Prose>
              <Formula>Laws that rounding breaks: (a + b) + c = a + (b + c), and a + b = a only if b = 0</Formula>
            </DemoSection>

            <Takeaways points={[
              <>A double is a whole number below 2<sup>53</sup> times a power of two. Everything else is moved to the nearest one.</>,
              <>0.1 is not among them, and 0.5 is.</>,
              <>Rounding is small, but a calculation can magnify it until nothing true is left. The number of digits shown tells you nothing about that.</>,
            ]}>
              <ModuleLink href="/how-computers-work/floating-point">Floating Point</ModuleLink> for how a processor adds two of these, <Link href="/number-systems/the-holes-in-the-line" className={LINK}>The Holes in the Line</Link> for the real numbers that they stand in for, and <Link href="/number-systems/sharing" className={LINK}>Sharing</Link> for fractions, which never round.
            </Takeaways>
    </NumberSystemsPageLayout>
  );
}
