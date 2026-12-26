import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { AimDemo } from '@/components/Chaos/Taming/AimDemo';
import { HoldStillDemo } from '@/components/Chaos/Taming/HoldStillDemo';
import { SecretMessageDemo } from '@/components/Chaos/Taming/SecretMessageDemo';

export const metadata: Metadata = {
  title: 'Taming Chaos | Chaos | MathAtlas',
  description:
    'Hold a chaotic orbit still with tiny nudges, hide a message in chaos and see it read by someone without the key, and steer by almost nothing.',
};

export default function TamingChaosPage() {
  return (
    <ChaosPageLayout slug="taming-chaos">
      <PageHeader title="Taming Chaos" theme="fuchsia">
        <p>For a long time chaos was something to avoid. Around 1990 several people turned the question round. If a tiny disturbance has huge effects, then somebody who chooses the disturbance well has a very long lever.</p>
      </PageHeader>

      <DemoSection title="Hold It Still" try="Knock it off, and see it caught again. Then switch the control off." demo={<HoldStillDemo />} minHeight={1300}>
        <Prose>
          A chaotic shape is full of cycles that you never see, because each one is unstable: miss it by a little and you are thrown off. But the orbit comes near every one of them sooner or later. Wait for that moment, turn a dial very slightly, so that the next step falls back towards the cycle, and repeat.
        </Prose>
        <Formula>
          nudge = −(distance along the escaping direction) × (a fixed number)
        </Formula>
        <Prose>
          The same machine can be held on one cycle now and on another a minute later, without being rebuilt. A calm machine cannot do that. Within a few years the trick had steadied a magnetic ribbon, lasers, electronic circuits, and in 1992 a piece of rabbit heart whose beat had been made irregular with a drug.
        </Prose>
      </DemoSection>

      <DemoSection title="A Message in the Storm" try="Type a message, then put the receiver’s numbers wrong. Finally, let someone tap the wire." demo={<SecretMessageDemo />} minHeight={1500}>
        <Prose>
          In 1990 Louis Pecora and Thomas Carroll noticed that two chaotic circuits can fall into step, if one signal from the first drives the second. That sounds impossible, since chaos drives neighbours apart. But the part of the circuit that is driven has no chaos of its own. It follows.
        </Prose>
        <Prose>
          So hide a message as small changes in the sender, and only a receiver with the same circuit will notice them. For a while this looked like a new kind of secret writing. It is a poor one. As the demo shows, somebody without any numbers can read the message from the wire alone.
        </Prose>
        <DeepDive title="Why the receiver follows" accentColor="fuchsia">
          <p>The sender obeys Lorenz’s equations and sends its x. The receiver keeps its own copies u, v and w but puts the sent x wherever the products need one. Take the differences between the two. The quantity (difference in x)² / σ + (difference in y)² + (difference in z)² can only go down, whatever x does. So the differences die out from any start.</p>
          <p>This also shows why the key is weak. If the differences die out for the right numbers, they nearly die out for numbers close to them. Someone who guesses gets told when the guess is getting warmer, and a good cipher never does that.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Steering by Almost Nothing" try="Drag the orange target somewhere else. Then make the nudge a thousand times smaller." demo={<AimDemo />} minHeight={1150}>
        <Prose>
          Left alone, an orbit in the chaotic sea reaches a small target only by luck, after hundreds of steps. But all the places that it could reach soon lie within a hair’s breadth of where it is now. Choose the right one, and a few steps are enough.
        </Prose>
        <Prose>
          Space probes use this. From 1982 on, NASA engineers led by Robert Farquhar steered an old satellite, ISEE-3, out of its place and past the Moon five times. With small burns, and gravity doing the rest, it was sent to a comet, which it reached in September 1985.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A chaotic system contains countless unstable cycles, and tiny well-timed nudges can hold it on any of a wide choice of them.</li>
          <li>Two chaotic systems can fall into step when one drives the other. That is remarkable, and it is not a safe way to hide a message.</li>
          <li>Where small causes have large effects, small and well-chosen causes are a way to steer.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/cryptography">Cryptography</ModuleLink> for ways of hiding a message that do hold, <Link href="/chaos/order-inside-chaos" className={LINK}>Order Inside Chaos</Link> for the map with the islands, and <Link href="/chaos/falling-into-step" className={LINK}>Falling into Step</Link> for more rhythms that agree.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
