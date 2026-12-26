import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { DiffusingCloudDemo } from '@/components/Chaos/Islands/DiffusingCloudDemo';
import { LastCurveDemo } from '@/components/Chaos/Islands/LastCurveDemo';
import { StandardMapDemo } from '@/components/Chaos/Islands/StandardMapDemo';

export const metadata: Metadata = {
  title: 'Order Inside Chaos | Chaos | MathAtlas',
  description:
    'Zoom into islands within a chaotic sea, find the last curve to break, and watch a cloud of rotors leak away once it has.',
};

export default function OrderInsideChaosPage() {
  return (
    <ChaosPageLayout slug="order-inside-chaos">
      <PageHeader title="Order Inside Chaos" theme="fuchsia">
        <p>Without friction, order and chaos live side by side. The same rule carries one start round a smooth island for ever and sends its neighbour out to sea. No rule of thumb tells you where the shore is, and the shore has islands of its own.</p>
      </PageHeader>

      <DemoSection title="Islands and Sea" try="Tap a blue ring, then the pink sea. Put the dot on a shore and zoom in again and again." demo={<StandardMapDemo />} minHeight={1250}>
        <Prose>
          A rod turns freely on a pin. At every tick of a clock it gets a kick, which always points the same way in the room, so its effect depends on where the rod happens to be. Boris Chirikov used this kicked rotor as a model for particles trapped in magnetic fields. It is now called the <em>standard map</em>, because so many systems look like it close to a resonance.
        </Prose>
        <Formula>
          new speed = speed + K sin(angle), &nbsp; new angle = angle + new speed
        </Formula>
        <DeepDive title="Why islands survive" accentColor="fuchsia">
          <p>Kolmogorov, Arnold and Moser proved between 1954 and 1963 that a weak disturbance does not destroy all order. Most of the smooth curves only bend, provided that their number of turns per kick is hard to approximate by fractions. Curves near simple fractions such as 1/2 or 1/3 break up, and in their place appear chains of islands with chaos between them. Each island is a small copy of the whole, with its own chains, and so on without end.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Last Curve" try="Raise the kicks from 0.95 to 0.98 with the digit 1. Then look for digits that hold out longer." demo={<LastCurveDemo />} minHeight={1250}>
        <Prose>
          A curve that runs all the way round the picture is a fence: nothing below it can ever get above it. As the kicks grow, the fences fall one by one. The last to go seems to be the one whose turns per kick are hardest to approximate by fractions. Written as a continued fraction, that number consists of ones only, and it is the golden ratio.
        </Prose>
        <Prose>
          John Greene found a way to tell when a curve breaks. Look at the closed orbits whose fractions approach its number, and measure how unstable each one is. If this measure sinks along the row, the curve should be whole. If it grows, the curve should be gone. In 1979 that put the end of the golden curve at a strength of 0.9716. His rule rests on very careful numerical work. What has been proved is close to it: up to a strength of 0.9716 the golden curve is whole (Jordi-Lluís Figueras, Àlex Haro and Alejandro Luque, 2017), and above 63/64 no fence of any kind is left (Robert MacKay and Ian Percival, 1985).
        </Prose>
      </DemoSection>

      <DemoSection title="A Leaking Cloud" try="Put the fence back up with 0.9. Then try 6.6, where something strange happens." demo={<DiffusingCloudDemo />} minHeight={1050}>
        <Prose>
          Once the last fence is down, speed is no longer limited. The rotors wander up and down like people tossing coins at every corner, and their average square speed grows steadily. Here an exact rule produces the law of diffusion, the one that also governs a drop of ink in still water.
        </Prose>
        <Formula>
          average (change of speed)² ≈ D × (number of kicks), &nbsp; D ≈ K² / 2
        </Formula>
        <DeepDive title="What a quantum rotor does" accentColor="fuchsia">
          <p>If the rod is so small that it obeys quantum mechanics, the spreading stops after a while. The waves that it consists of interfere and hold one another in place. Physicists saw this in 1995 with cold atoms kicked by flashes of a laser. A quantum system can follow classical chaos for a time, but not for ever.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>In systems without friction, regular and chaotic starts are mixed together at every scale.</li>
          <li>Smooth curves act as fences. By all the evidence, the one that turns by the golden ratio falls last, at a kick strength of about 0.9716.</li>
          <li>Beyond that, an exact rule can spread a cloud just as chance would.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/classical-mechanics/chaos">Chaos</ModuleLink> in Classical Mechanics for more on the KAM theorem, <ModuleLink href="/billiards/chaos-in-the-stadium">Chaos in the Stadium</ModuleLink> for islands on a billiard table, and <Link href="/chaos/the-solar-system" className={LINK}>Is the Solar System Stable?</Link> for islands made of asteroids.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
