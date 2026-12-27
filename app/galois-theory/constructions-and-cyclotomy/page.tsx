import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/GaloisTheory/shared/DemoSection';
import { CutTheAngle } from '@/components/GaloisTheory/Cyclotomy/CutTheAngle';
import { PolygonVerdict } from '@/components/GaloisTheory/Cyclotomy/PolygonVerdict';
import { TurnTheStar } from '@/components/GaloisTheory/Cyclotomy/TurnTheStar';

export default function ConstructionsAndCyclotomyPage() {
  return (
    <GaloisTheoryPageLayout slug="constructions-and-cyclotomy">
      <Opening title="Constructions and Cyclotomy">
        With a ruler and compasses you can draw a triangle, a square and a pentagon with equal sides. The regular 7-gon was sought for two thousand years. Is it only that nobody was clever enough? The symmetries of the corners know the answer, and for every number of sides at once.
      </Opening>

      <DemoSection title="Which Polygons Can Be Drawn?" try="Tap a dark number and read what is in the way. Then find the next lit one after 100." demo={<PolygonVerdict />} minHeight={1400}>
        <Prose>
          Lines and circles have equations of degree 1 and 2. So each new point where two of them meet costs at most a square root. A length can be constructed exactly when a chain of square roots leads to it from the fractions. Each root doubles the degree or leaves it alone. So the degree of a length that can be constructed is a power of 2.
        </Prose>
        <Result
          name="the theorem on regular polygons"
          statement={<>The regular polygon with n sides can be drawn with ruler and compasses exactly when n is a power of 2 (at least 4), or a power of 2 (1 included) times different primes of the form 2<sup>m</sup> + 1.</>}
        >
          <p>To draw the polygon is to construct ζ, the first corner after 1 on the unit circle. The field ℚ(ζ) has degree φ(n), which counts the numbers from 1 to n that have no factor in common with n. A drawer further down proves this.</p>
          <p><strong>If it can be drawn</strong>, φ(n) is a power of 2. Now φ(n) is the product of q<sup>e−1</sup>(q − 1) over the prime powers q<sup>e</sup> in n. For an odd q this is a power of 2 only if e = 1 and q − 1 is a power of 2.</p>
          <p><strong>If n has this form</strong>, φ(n) is a power of 2. The Galois group is commutative with that many members. Such a group has a chain of subgroups in which each has half the members of the one before. By the fundamental theorem there is a tower of fields from ℚ to ℚ(ζ) with every step of degree 2, that is, a square root. So ζ can be constructed.</p>
        </Result>
        <Prose>
          Gauss proved the second half and printed it in 1801. He warned that the other polygons are impossible, but gave no proof. The first published one is by Pierre Wantzel, from 1837. Only five suitable odd primes are known: 3, 5, 17, 257 and 65537.
        </Prose>
      </DemoSection>

      <DemoSection title="Turn the Star" try="Multiply all corners by 5, and then by 5 again. Then take 7 corners and multiply by 3 until all are home." demo={<TurnTheStar />} minHeight={1300}>
        <Prose>
          “Cyclotomy” means dividing the circle. A symmetry of the field ℚ(ζ) sends ζ to another corner ζ<sup>a</sup>, and so every corner ζ<sup>j</sup> to ζ<sup>aj</sup>. Here a must have no factor in common with n, or corners would fall together. Two symmetries in a row multiply their numbers a. So the group is the multiplication table of the clock with n hours, taken over those a.
        </Prose>
        <Drawer title="Why every such a is allowed">
          <p>Let f be the lowest equation of ζ. It has whole coefficients, and x<sup>n</sup> − 1 = f·h. Let p be a prime that does not divide n. We show that ζ<sup>p</sup> solves f too.</p>
          <p>If it does not, it solves h. So ζ solves h(x<sup>p</sup>), and f divides h(x<sup>p</sup>). Modulo p this is h(x)<sup>p</sup>. So f and h have a factor in common modulo p, and x<sup>n</sup> − 1 has a repeated factor there. But a repeated factor would also divide nx<sup>n−1</sup>, and it does not, as p does not divide n.</p>
          <p>Every a without a common factor with n is a product of such primes. So all ζ<sup>a</sup> solve f, and f has degree φ(n).</p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Cut an Angle in Three" try="Take the angle once round the circle, and follow its third part. Then divide by 4 instead." demo={<CutTheAngle />} minHeight={1250}>
        <Prose>
          Three angles have the same triple, a third of the circle apart. Carry the angle once round, and its third parts move on in a ring of three. No square root moves in rings of three. So there is no general way to cut an angle in three with ruler and compasses.
        </Prose>
        <Prose>
          Some angles can still be cut, such as 90°. But 60° is not one of them. The number c = cos 20° satisfies 8c<sup>3</sup> − 6c − 1 = 0. This has no solution among the fractions, so c has degree 3, which is not a power of 2.
        </Prose>
        <Drawer title="The other two old problems">
          <p><strong>Doubling the cube.</strong> The new edge is <sup>3</sup>√2 times the old one. As x<sup>3</sup> − 2 does not split over the fractions, the degree is 3. So this is impossible too. Wantzel settled it in the same paper.</p>
          <p><strong>Squaring the circle.</strong> This needs √π. Here no equation with whole coefficients exists at all, as Ferdinand Lindemann proved in 1882. That takes ideas of another kind. <ModuleLink href="/schanuels-conjecture/squaring-the-circle">Squaring the Circle</ModuleLink> tells that story.</p>
        </Drawer>
      </DemoSection>

      <Takeaways points={[
        <>Ruler and compasses give square roots and nothing more, so they reach only degrees that are powers of 2.</>,
        <>The symmetries of the n-gon’s corners, seen as numbers, are the multipliers a with no factor in common with n.</>,
        <>The 7-gon, the trisection of 60° and the doubled cube fail for one reason: a 3 in the degree.</>,
      ]}>
        <Link href="/galois-theory/the-seventeen-gon" className={LINK}>The Seventeen-gon</Link> for the famous case that works, <ModuleLink href="/geometry/constructions">Constructions</ModuleLink> for drawing with ruler and compasses, <ModuleLink href="/number-systems/algebraic-and-transcendental">Algebraic and Transcendental</ModuleLink> for degrees of numbers, and <ModuleLink href="/number-theory/modular-arithmetic">Modular Arithmetic</ModuleLink> for clocks.
      </Takeaways>
    </GaloisTheoryPageLayout>
  );
}
