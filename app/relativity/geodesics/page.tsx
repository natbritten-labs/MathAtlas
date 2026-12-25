import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { GeodesicEquationStepper } from '@/components/Relativity/Orbits/GeodesicEquationStepper';
import { SchwarzschildOrbitSim } from '@/components/Relativity/Orbits/SchwarzschildOrbitSim';
import { MercuryDemo } from '@/components/Relativity/Orbits/MercuryDemo';

export const metadata: Metadata = {
  title: 'Geodesics and Orbits | Relativity | MathAtlas',
  description:
    'Drive a car straight ahead on curved surfaces, throw planets round a black hole, and try to explain the 43 arcseconds a century that Newton could not find in Mercury’s orbit.',
};

export default function GeodesicsPage() {
  return (
    <RelativityPageLayout slug="geodesics">
      <PageHeader title="Geodesics and Orbits" theme="amber">
        <p>
          In Einstein’s theory a planet is not pulled off its course. It goes straight ahead, as straight as anything can in a curved spacetime, and what we call an orbit is the result. A straightest path is called a <strong>geodesic</strong>.
        </p>
      </PageHeader>

      <DemoSection title="Straight Ahead on a Curved Surface" try="The car started along the dashed circle with its wheel straight. Now steer so that it stays on the circle." demo={<GeodesicEquationStepper />} minHeight={1000}>
        <Prose>
          Two wheels on one axle give a perfect test of straightness, and it needs no view from outside. If the wheels roll equally far, the path does not bend. On the ball the straight paths are the great circles, and a parallel of latitude is a constant
          turn towards the pole.
        </Prose>
        <Formula>
          d²x<sup>a</sup>/ds² = −Γ<sup>a</sup>
          <sub>bc</sub> (dx<sup>b</sup>/ds)(dx<sup>c</sup>/ds)
        </Formula>
        <Prose>
          This is the same statement in coordinates. The symbols Γ come from the metric, as in{' '}
          <Link href="/relativity/curved-spacetime" className={LINK}>
            Curved Spacetime
          </Link>
          , and correct for the bending of the map’s own grid lines. In spacetime the equation describes free fall. Nothing in it depends on what the falling body is made of or how heavy it is.
        </Prose>
      </DemoSection>

      <DemoSection title="Falling Round a Black Hole" try="Drag the arrow to throw differently. Then balance the orbit on top of the barrier." demo={<SchwarzschildOrbitSim />} minHeight={1050}>
        <TheoremProof
          kind="Theorem"
          name="The shape of the landscape"
          accent="amber"
          statement={<>A body falling round a mass M with angular momentum L moves in distance r like a ball in the landscape V(r) = −M/r + L²/2r² − ML²/r³ (in units where G = c = 1).</>}
        >
          <p>
            Neither time nor the angle appears in Schwarzschild’s metric, so two quantities never change along a geodesic: the energy E = (1 − 2M/r) dt/dτ and the angular momentum L = r² dφ/dτ, where τ is the falling clock’s own time.
          </p>
          <p>
            A clock’s own time runs at rate one: (1 − 2M/r)(dt/dτ)² − (dr/dτ)²/(1 − 2M/r) − r²(dφ/dτ)² = 1. Put in E and L and multiply by (1 − 2M/r)/2. The result is ½(dr/dτ)² + V(r) = ½(E² − 1).
          </p>
          <p>The first two terms of V are Newton’s. The third is Einstein’s, and close to the hole it wins, because r³ in the denominator beats r².</p>
        </TheoremProof>
        <Prose>
          Everything new follows from the third term. It makes the valley a little lopsided, and orbits turn. It turns Newton’s endless wall into a hill with a far side, and things fall in. At r = 6M hill and valley merge, and no stable circle exists any
          closer. Gas swirling into a hole with no spin glows down to about that radius. <ModuleLink href="/black-holes">Black Holes</ModuleLink> goes on from there.
        </Prose>
      </DemoSection>

      <DemoSection title="Mercury’s Missing 43 Arcseconds" try="Adjust each explanation until Mercury fits, and see whether the other orbits survive. Then try curved spacetime." demo={<MercuryDemo />} minHeight={1000}>
        <Prose>
          An arcsecond is 1/3600 of a degree; 43 of them are about the width of a coin seen from a hundred metres. Le Verrier found the discrepancy by going through a century and a half of Mercury’s passages across the face of the Sun, and Simon
          Newcomb settled its size at about 43″ in 1882.
        </Prose>
        <Formula>
          turn per orbit = 6πGM / c²a(1 − e²)
        </Formula>
        <Prose>
          Here a is half the long axis of the ellipse and e says how stretched it is. For Mercury this gives 0.10″ an orbit, 415 times a century. Radar and spacecraft have since measured Mercury’s total turning to about a thousandth of an arcsecond a
          century (Ryan Park and colleagues, 2017, from the MESSENGER mission), and the relativistic share still agrees.
        </Prose>
        <DeepDive title="How a small extra force turns an ellipse" accentColor="amber">
          <p>
            Newton’s ellipse closes because a body takes exactly as long to swing in and out as to go once round. Among force laws that depend only on distance, just two have this property for every bound orbit: 1/r², and a pull proportional to r. Joseph
            Bertrand proved it in 1873. Any small addition spoils it, and the ellipse turns.
          </p>
          <p>
            Different additions leave different fingerprints. A change of exponent turns every orbit by the same angle each time round. A flattened Sun gives a turn that falls off as 1/a², and Einstein’s one falls off as 1/a. This is why the other planets matter.
            One free number can always be tuned to fit one orbit.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>A geodesic is the path with the wheel held straight. Freely falling things follow geodesics of spacetime.</li>
          <li>Near a mass, one extra term in the energy landscape makes orbits turn and allows things to fall in.</li>
          <li>Mercury’s 43″ a century comes out with nothing to adjust.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/gravity-bends-light" className={LINK}>
            Gravity Bends Light
          </Link>{' '}
          for geodesics of light, <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for Kepler’s ellipses, and <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink> for geodesics on surfaces.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
