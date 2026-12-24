import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SplitABigNumber } from '@/components/Goldbach/Checking/SplitABigNumber';
import { ClearTheWindow } from '@/components/Goldbach/Checking/ClearTheWindow';
import { RecordHolders } from '@/components/Goldbach/Checking/RecordHolders';

export const metadata: Metadata = {
  title: 'Checking Goldbach’s Conjecture by Computer | Goldbach’s Conjecture | MathAtlas',
  description: 'Split even numbers with twenty digits in the browser, clear a window with a few small primes, and see the records on the way to 4 × 10¹⁸.',
};

export default function CheckingByComputerPage() {
  return (
    <GoldbachConjecturePageLayout slug="checking-by-computer">
      <Opening title="Checking by Computer">
        To check one even number you need one pair, and you may choose it. So take the smallest prime that works. It turns out to be tiny, and that makes it possible to check numbers by the million million.
      </Opening>

      <Part
        title="Split a Number With Twenty Digits"
        intro={<>Type an even number. For it and the next few, the page finds the smallest prime whose partner is also prime.</>}
        demo={<SplitABigNumber />}
        minHeight={860}
      >
        <Prose>
          The large partner is tested with the method of Miller and Rabin. <ModuleLink href="/twin-primes/hunting-record-twins">Hunting Record Twins</ModuleLink> has more on testing large numbers for primality.
        </Prose>
      </Part>

      <Part
        title="Clear a Window"
        intro={<>A real search does not treat numbers one by one. It takes a block of them, crosses off everything that 3 can split, then 5, then 7, and keeps going until nothing is left.</>}
        demo={<ClearTheWindow />}
        minHeight={780}
      >
        <Fact kind="Computation" name="Oliveira e Silva, Herzog and Pardi, 2014">
          Every even number from 4 to 4 × 10<sup>18</sup> is a sum of two primes.
        </Fact>
      </Part>

      <Part
        title="The Hardest Numbers So Far"
        intro={<>Some even numbers make you try longer than any smaller one did. These are the record holders.</>}
        demo={<RecordHolders />}
        minHeight={820}
      >
        <Drawer title="From paper to processors">
          <p>Nils Pipping checked every even number to 100,000 by hand in 1938. Jörg Richstein reached 4 × 10<sup>14</sup> in 2001. Tomás Oliveira e Silva, Siegfried Herzog and Silvio Pardi reached 4 × 10<sup>18</sup> in April 2012, and repeated the work up to 4 × 10<sup>17</sup> as a check. Their paper appeared in 2014.</p>
          <p>The same run gave more than evidence for this conjecture. A complete check of even numbers up to a limit is one of the ingredients in the proof that <Link href="/goldbach-conjecture/three-primes" className={LINK}>every odd number above 5 is a sum of three primes</Link>.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>The smallest prime that splits an even number is almost always small. Up to 4 × 10<sup>18</sup> it never exceeds 9781.</>,
          'A sieve clears whole windows of numbers with a few hundred small primes.',
          <>The check reached 4 × 10<sup>18</sup> in 2012. It has been used in proofs, though it cannot prove the conjecture itself.</>,
        ]}
      >
        <ModuleLink href="/collatz-conjecture/checking-by-computer">Checking Collatz by Computer</ModuleLink> for a search of another kind, <ModuleLink href="/proof-techniques/proofs-and-computers">Proofs and Computers</ModuleLink> for when a calculation does count as proof, and <Link href="/goldbach-conjecture/why-it-should-be-true" className={LINK}>Why It Should Be True</Link> for what the evidence is worth.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
