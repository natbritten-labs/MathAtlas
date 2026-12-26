import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { HeavyPlanetsDemo } from '@/components/Chaos/Solar/HeavyPlanetsDemo';
import { KirkwoodDemo } from '@/components/Chaos/Solar/KirkwoodDemo';
import { MercuryOddsDemo } from '@/components/Chaos/Solar/MercuryOddsDemo';

export const metadata: Metadata = {
  title: 'Is the Solar System Stable? | Chaos | MathAtlas',
  description:
    'Watch Jupiter clear a gap in the asteroid belt, make the planets heavier until they collide, and draw one of 2,501 futures for Mercury.',
};

export default function SolarSystemPage() {
  return (
    <ChaosPageLayout slug="the-solar-system">
      <PageHeader title="Is the Solar System Stable?" theme="fuchsia">
        <p>Newton thought that the planets might need a push from God now and then to keep them in order. Laplace believed he had shown that they do not. Today we know that the planets are chaotic, and that they will very probably stay in their lanes all the same.</p>
      </PageHeader>

      <DemoSection title="Gaps in the Belt" try="Wait for the towers to rise, then compare them with the gaps in the real belt. Switch Jupiter off." demo={<KirkwoodDemo />} minHeight={1200}>
        <Prose>
          Daniel Kirkwood noticed the gaps in the 1860s, when fewer than a hundred asteroids had been found. An asteroid at 2.50 times the Earth’s distance from the Sun goes round three times while Jupiter goes round once. For a long time no one could explain why that should empty the place.
        </Prose>
        <Prose>
          In 1982 Jack Wisdom followed such orbits with a fast new method. They looked calm for a hundred thousand years, and then their shape suddenly changed from nearly round to long and thin, so that they crossed the path of Mars. It was one of the first cases in which chaos explained something that anyone can see in the sky. Some of the lost asteroids come to the Earth as meteorites.
        </Prose>
        <Formula>
          distance of the p : q gap = Jupiter’s distance × (q / p)<sup>2/3</sup>
        </Formula>
      </DemoSection>

      <DemoSection title="Heavier Planets" try="Start at × 25, where two almost equal systems may end differently. Then try × 10 and × 35." demo={<HeavyPlanetsDemo />} minHeight={1300}>
        <Prose>
          The pull of the planets on one another is about a thousand times weaker than that of the Sun. If they were heavier, they would disturb each other more. This demo multiplies their masses and follows the four giants, together with a twin system in which Jupiter starts 14 metres further along.
        </Prose>
        <Prose>
          There is a wide middle ground. At ten times their mass the giants are chaotic, and after some tens of thousands of years nobody can say where Jupiter is on its orbit. Still, the orbits themselves hardly change. The real solar system seems to be of this kind.
        </Prose>
        <DeepDive title="Can a computer be trusted with this?" accentColor="fuchsia">
          <p>Not with the position of a planet once the error has grown to the size of its orbit. The computed path is then one possible future, not the real one. But the kind of motion can be trusted if the method respects the laws that matter. The one used here moves each planet along an exact ellipse and adds the small mutual pulls as kicks. The energy then wobbles within narrow limits and does not creep. The largest error is shown under the demo. When two planets come very close, the method is no longer good enough, so the run stops there.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="2,501 Futures" try="Draw futures one by one, then a hundred at a time. Below, shrink the error to an atom." demo={<MercuryOddsDemo />} minHeight={1400}>
        <Prose>
          In 2009 Jacques Laskar and Mickaël Gastineau computed 2,501 futures of the solar system, each five billion years long, about as long as the Sun has left. The starts differed only in the size of Mercury’s orbit, by less than a millimetre from one to the next. In about one in a hundred, Mercury’s orbit became so long that it could hit Venus or fall into the Sun.
        </Prose>
        <Prose>
          One per cent is a forecast like that of rain. It says how many of the possible futures are of this kind. Which of them is ours cannot be known. A study of 2025 found that stars passing by the Sun raise the odds for Mercury by half or more. The Earth is fairly safe: the same study gave it a chance of about 0.2% of being lost in five billion years.
        </Prose>
        <DeepDive title="How far can the planets be foretold?" accentColor="fuchsia">
          <p>Laskar found in 1989 that the inner planets have a Lyapunov time of about five million years. An error of 15 metres in the Earth’s position grows to 150 metres in ten million years, and to 150 million kilometres in a hundred million. Large asteroids such as Ceres and Vesta make it worse. They are chaotic on a much shorter scale, and their small pulls spoil any exact account of the Earth’s orbit beyond some 60 million years.</p>
          <p>Geologists feel this. They date rocks by the slow rhythm of the Earth’s orbit, which shows in layers of sediment. Beyond that horizon the sky no longer helps them, and it is the other way round: old rocks tell astronomers which of the possible pasts was the real one.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Orbits in a simple rhythm with Jupiter are chaotic, and that has cleared gaps in the asteroid belt.</li>
          <li>Chaotic and unstable are different things. The planets are chaotic, but their orbits very probably hold.</li>
          <li>For the far future only odds can be given: about 1% that Mercury goes astray before the Sun dies, and somewhat more with passing stars.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/classical-mechanics/gravity-and-orbits">Gravity and Orbits</ModuleLink> in Classical Mechanics, and <Link href="/chaos/order-inside-chaos" className={LINK}>Order Inside Chaos</Link> for the map behind such gaps.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
