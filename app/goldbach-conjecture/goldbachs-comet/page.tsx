import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CometExplorer } from '@/components/Goldbach/Comet/CometExplorer';
import { FoldTheComet } from '@/components/Goldbach/Comet/FoldTheComet';
import { LowerEdge } from '@/components/Goldbach/Comet/LowerEdge';

export const metadata: Metadata = {
  title: 'Goldbach’s Comet: Zoom Into the Bands | Goldbach’s Conjecture | MathAtlas',
  description: 'Plot the number of prime pairs for every even number, colour the comet by remainders, fold its bands together and follow its lower edge.',
};

export default function GoldbachsCometPage() {
  return (
    <GoldbachConjecturePageLayout slug="goldbachs-comet">
      <Opening title="Goldbach’s Comet">
        If you only ask whether each number splits, the answer is always yes and you learn little. Ask in how many ways, and a picture appears. It has a head, a tail and stripes, and the stripes can be explained.
      </Opening>

      <Part
        title="Explore the Comet"
        intro={<>One dot for each even number, its height the exact number of ways. Zoom with the slider, a pinch or the wheel, and press the picture to pick a number.</>}
        demo={<CometExplorer />}
        minHeight={980}
      >
        <Prose>
          Press “With prediction” and violet dots appear. They are a prediction that Hardy and Littlewood published in 1923. It uses nothing but the size of the number and its prime factors. <Link href="/goldbach-conjecture/the-singular-series" className={LINK}>The Singular Series</Link> takes the formula apart.
        </Prose>
      </Part>

      <Part
        title="Fold the Stripes Together"
        intro={<>Multiples of 3 have about twice as many ways as their neighbours. Divide that advantage out, then do the same for 5, 7 and the rest.</>}
        demo={<FoldTheComet />}
        minHeight={720}
      >
        <Fact kind="Observation" name="Hardy and Littlewood’s conjecture, 1923">
          If an odd prime <em>p</em> divides <em>n</em>, the number of ways is multiplied by about (<em>p</em> − 1) ⁄ (<em>p</em> − 2). For 3 that is 2, for 5 it is 4 ⁄ 3, for 7 it is 6 ⁄ 5.
        </Fact>
      </Part>

      <Part
        title="Watch the Lower Edge"
        intro={<>Only the bottom of the comet matters for the conjecture. If it ever touched zero, Goldbach would be wrong. Follow it.</>}
        demo={<LowerEdge />}
        minHeight={700}
      >
        <Drawer title="Why isn’t a rising edge a proof?">
          <p>The edge you see is made of numbers that have been counted. A proof needs a reason that applies to numbers nobody will ever count. The best theorem in this direction says that the edge can touch zero only rarely. <Link href="/goldbach-conjecture/almost-all-even-numbers" className={LINK}>Almost All Even Numbers</Link> says how rarely.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'The number of ways to split n grows, on the whole, like n divided by the square of its logarithm.',
          'The stripes come from the small primes that divide n. Multiples of 3 have twice as many ways.',
          'With those factors divided out, the comet folds onto a single thin curve.',
          'The lower edge climbs as far as anyone has counted. No one can prove that it stays off the floor.',
        ]}
      >
        <Link href="/goldbach-conjecture/the-singular-series" className={LINK}>The Singular Series</Link> for where the factors come from, <Link href="/goldbach-conjecture/checking-by-computer" className={LINK}>Checking by Computer</Link> for much larger numbers, and <ModuleLink href="/number-theory/prime-distribution">The Distribution of Primes</ModuleLink> for why primes thin out like 1 ⁄ log n.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
