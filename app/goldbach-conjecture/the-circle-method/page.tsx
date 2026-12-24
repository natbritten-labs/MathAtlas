import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GoldbachConjecturePageLayout } from '@/components/Goldbach/GoldbachConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/Goldbach/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PrimesOnACircle } from '@/components/Goldbach/Circle/PrimesOnACircle';
import { PeaksAtFractions } from '@/components/Goldbach/Circle/PeaksAtFractions';
import { MajorArcsLab } from '@/components/Goldbach/Circle/MajorArcsLab';

export const metadata: Metadata = {
  title: 'The Circle Method, Hands On | Goldbach’s Conjecture | MathAtlas',
  description: 'Turn the primes round a circle, find peaks at simple fractions, and pick major arcs to rebuild the count of Goldbach pairs.',
};

export default function TheCircleMethodPage() {
  return (
    <GoldbachConjecturePageLayout slug="the-circle-method">
      <Opening title="The Circle Method">
        In 1918 Hardy and Ramanujan found a way to turn a counting problem into a question about waves, and Hardy and Littlewood soon aimed it at primes. Wind the primes round a circle at some speed and add up the arrows. At most speeds they cancel. At a few they pile up, and those few hold nearly the whole answer.
      </Opening>

      <Part
        title="Wind the Primes Round"
        intro={<>Choose a turn α. Each prime p goes to the point pα of the way round, and takes one step in that direction. See how far the primes get.</>}
        demo={<PrimesOnACircle />}
        minHeight={860}
      >
        <Prose>
          At one third of a turn, primes with remainder 1 all point one way and primes with remainder 2 another. The peaks are the remainders of <Link href="/goldbach-conjecture/the-singular-series" className={LINK}>The Singular Series</Link> in disguise.
        </Prose>
      </Part>

      <Part
        title="Peaks at Simple Fractions"
        intro={<>Now try every turn at once. The height shows how well the primes agree.</>}
        demo={<PeaksAtFractions />}
        minHeight={720}
      >
        <Fact kind="Formula" name="the circle method’s starting point">
          Let <em>S</em>(<em>α</em>) be the sum of <em>e</em><sup>2π<em>ipα</em></sup> over the primes <em>p</em> up to <em>n</em>. The number of ordered pairs of primes adding to <em>n</em> is exactly the average of <em>S</em>(<em>α</em>)<sup>2</sup> <em>e</em><sup>−2π<em>inα</em></sup> over the whole circle.
        </Fact>
      </Part>

      <Part
        title="Choose the Major Arcs"
        intro={<>Mark short arcs round the simple fractions and call them major. Everything else is minor. How much of the true count do your arcs give?</>}
        demo={<MajorArcsLab />}
        minHeight={1080}
      >
        <Drawer title="Why the average counts pairs">
          <p>Multiply out the square. You get one term for each pair of primes p and q, and each term is a wave that turns p + q − n times as α goes once round.</p>
          <p>If p + q − n is not zero, the wave makes whole turns and averages to zero. If it is zero, the wave stands still and averages to 1. So the average counts the pairs with p + q = n, and nothing else. For three primes, use the cube.</p>
        </Drawer>
        <Prose>
          With a handful of arcs you recover the count to within about ten percent for two primes, and within one percent for three. More arcs bring the first one closer, slowly. So why is one a theorem and the other not? Because on this page you can see what the minor arcs do. A proof has to say what they do without looking. <Link href="/goldbach-conjecture/why-two-is-harder-than-three" className={LINK}>Why Two Is Harder Than Three</Link> measures the difference.
        </Prose>
      </Part>

      <Closing
        points={[
          'The number of ways to write n as a sum of primes is an average over a circle, exactly.',
          'The prime sum S(α) has peaks near fractions with small denominators and is small elsewhere.',
          'Arcs around those peaks give the Hardy–Littlewood forecast. The rest should be noise, and the difficulty is proving it.',
        ]}
      >
        <Link href="/goldbach-conjecture/splitting-even-numbers" className={LINK}>Splitting Even Numbers</Link> for the same count by Fourier transform, <ModuleLink href="/fourier/complex-exponentials">Complex Exponentials</ModuleLink> for arrows that turn, and <ModuleLink href="/number-theory/prime-distribution">The Distribution of Primes</ModuleLink> for how primes share themselves out.
      </Closing>
    </GoldbachConjecturePageLayout>
  );
}
