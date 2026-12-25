import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { LadderBarnDemo } from '@/components/Relativity/Paradoxes/LadderBarnDemo';
import { TachyonTelegraphDemo } from '@/components/Relativity/Paradoxes/TachyonTelegraphDemo';
import { LaserSpotDemo } from '@/components/Relativity/Paradoxes/LaserSpotDemo';

export const metadata: Metadata = {
  title: 'Paradoxes | Relativity | MathAtlas',
  description:
    'Shut a long ladder in a short barn, telegraph into your own past with letters faster than light, and sweep a lamp across the Moon so its spot outruns light and splits in two.',
};

export default function ParadoxesPage() {
  return (
    <RelativityPageLayout slug="paradoxes">
      <PageHeader title="Paradoxes" theme="amber">
        <p>
          The paradoxes of special relativity are not contradictions in it. Each one smuggles in a word that no longer means what it did: inside, rigid, before, faster. Find the word and the paradox turns into a piece of physics.
        </p>
      </PageHeader>

      <DemoSection title="The Ladder and the Barn" try="Play it in both worlds. Then leave the far door shut and see what the ladder does." demo={<LadderBarnDemo />} minHeight={1150}>
        <Prose>
          A fast ladder is short, so a long one can be shut inside a small barn for a moment. But for someone riding the ladder it is the barn that is short. Can the doors be shut or not? The two door events are far apart in space and close in time,
          so their order depends on who is asking, and “the ladder is inside” is a statement about both at once.
        </Prose>
        <Prose>
          Shutting the far door for good removes that way out, and brings in another. When the front stops, the rear has not heard. No push travels through a ladder faster than light, so it must crumple, whatever it is made of. Relativity has no
          rigid bodies.
        </Prose>
      </DemoSection>

      <DemoSection title="A Telegraph Into the Past" try="Drag the ring into the red region. Then look at the same letters from your friend’s side." demo={<TachyonTelegraphDemo />} minHeight={1000}>
        <TheoremProof
          kind="Theorem"
          name="No faster-than-light post"
          accent="amber"
          statement={
            <>
              Suppose letters could go at w &gt; c relative to whoever sends them. If a friend recedes faster than 2w/(1 + w²/c²), which is less than c, their answer reaches you before you wrote.
            </>
          }
        >
          <p>
            Take c = 1. Your letter reaches your friend at (wT, T). For them the answer covers w each second towards you, and in your coordinates its direction is Δx = β − w, Δt = 1 − βw, up to a positive factor. To get back to x = 0 it takes the
            factor wT/(w − β). The answer therefore arrives at T + wT(1 − βw)/(w − β).
          </p>
          <p>This is negative exactly when 2w &lt; β(1 + w²). Since (1 − w)² &gt; 0 for w ≠ 1, the bound 2w/(1 + w²) lies below 1.</p>
        </TheoremProof>
        <Prose>
          Einstein pointed out the conflict in 1907, and Richard Tolman described it in his textbook of 1917. Hypothetical particles faster than light, tachyons, have been searched for, and none has been found.
        </Prose>
      </DemoSection>

      <DemoSection title="The Spot That Outruns Light" try="Take the yellow ring and flick the lamp from side to side. Look for the moment when one spot becomes two." demo={<LaserSpotDemo />} minHeight={850}>
        <Prose>
          The distance here is that of the Moon, so you see the real delay. Sweep a laser across the Moon’s face in a hundredth of a second and its spot covers 3,470 kilometres in that time, more than the speed of light. Shadows, the crossing point of
          two closing scissor blades and the bright edge of an explosion lighting up a cloud can do it too.
        </Prose>
        <Prose>
          The rule that survives is about causes: nothing that could tell B what has just happened at A gets there faster than light. The two halves of a splitting spot are the light of two different moments, seen in the order they arrive, not
          the order they left.
        </Prose>
        <DeepDive title="Entangled particles do not break the rule either" accentColor="amber">
          <p>
            Measurements on two entangled particles agree in ways that no hidden instructions could arrange, however far apart they are. But each side on its own sees perfectly random results, whatever the other side does. The pattern only shows when
            the two lists are brought together, at the speed of light or slower. <ModuleLink href="/quantum-mechanics">Quantum Mechanics</ModuleLink> tells that story.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>“Inside” and “at once” depend on the frame, so both the barn and the ladder are right.</li>
          <li>No body is perfectly rigid: news of a push travels through it no faster than light.</li>
          <li>Messages faster than light would let some pair of travellers send answers before questions.</li>
          <li>A spot, a shadow or a crossing point may move at any speed, because it carries no message.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/time-and-the-twins" className={LINK}>
            Time and the Twins
          </Link>{' '}
          and{' '}
          <Link href="/relativity/rotating-frames-and-acceleration" className={LINK}>
            Acceleration and Rotation
          </Link>{' '}
          for Bell’s two spaceships and their string.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
