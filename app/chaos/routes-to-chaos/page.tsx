import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { CalmSpellsDemo } from '@/components/Chaos/Roads/CalmSpellsDemo';
import { HearDoublingDemo } from '@/components/Chaos/Roads/HearDoublingDemo';
import { TwoRhythmsDemo } from '@/components/Chaos/Roads/TwoRhythmsDemo';

export const metadata: Metadata = {
  title: 'Roads to Chaos | Chaos | MathAtlas',
  description:
    'Hear a tone sink octave by octave into noise, time the calm spells between bursts, and lock two rhythms together until they fight.',
};

export default function RoadsToChaosPage() {
  return (
    <ChaosPageLayout slug="routes-to-chaos">
      <PageHeader title="Roads to Chaos" theme="fuchsia">
        <p>Turn up the flow of a tap, the heat under a pan or the current in a circuit, and steady motion becomes a rhythm, and the rhythm becomes chaos. There are only a few ways in which this usually happens, and the same ones turn up in fluids, hearts, lasers and equations.</p>
      </PageHeader>

      <DemoSection title="Octave by Octave" try="Turn the sound on and step through the buttons. The tone drops an octave with each doubling." demo={<HearDoublingDemo />} minHeight={1300}>
        <Prose>
          In this sound every swing gets its size from the logistic rule. When the rule settles on one value, you hear one tone. When it swings between two values, the pattern takes twice as long to repeat, and a note one octave lower appears. Then two octaves, then three, at ever smaller turns of the dial.
        </Prose>
        <Prose>
          In 1975 Tien-Yien Li and James Yorke gave this field its name with a paper called “Period Three Implies Chaos”: if a continuous rule on a line has a cycle of three, it has cycles of every length. Around the same time Mitchell Feigenbaum found, with a pocket calculator, that the steps of the dial shrink by a factor that comes to 4.669, and that the factor is the same for all smooth rules with a single simple hump. A few years later Albert Libchaber measured the same doublings in a tiny box of liquid helium heated from below.
        </Prose>
        <DeepDive title="Does period three always mean noise?" accentColor="fuchsia">
          <p>No. Set the dial to 3.8284 and you hear a clear tone with three swings, although cycles of every other length exist as well. They are there, but all except the cycle of three push their neighbours away, so the sound does not follow them. The theorem speaks about which orbits exist, not about which ones you will meet. It also needs a line. In the plane, a turn by 120 degrees has period three and is as tame as can be.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Calm Before the Burst" try="Move the dial closer to the window and watch the calm stretches grow." demo={<CalmSpellsDemo />} minHeight={1250}>
        <Prose>
          Chaos can also begin with interruptions. Long stretches look perfectly regular. Then, without warning, comes a burst, and calm returns. Yves Pomeau and Paul Manneville explained it in 1980. A cycle has just vanished, but its ghost still slows down every orbit that passes by.
        </Prose>
        <Formula>
          average calm spell ∝ 1 / √(distance from the window)
        </Formula>
        <Prose>
          To get calm spells ten times as long, you have to come a hundred times closer. So a machine that hiccups less and less often as you adjust it may be on this road, and the law tells you how far you still have to go.
        </Prose>
      </DemoSection>

      <DemoSection title="Two Rhythms" try="Tap inside the tongue marked 1/2, then climb straight up past the dashed line." demo={<TwoRhythmsDemo />} minHeight={1300}>
        <Prose>
          A heart cell beats by itself, and a neighbour gives it a small push once in a while. If their paces are close to a simple ratio, the pushed one falls into line, and keeps to the ratio even when its own pace changes a bit. On the map these regions are tongues, named after Vladimir Arnold. The stronger the push, the wider they are.
        </Prose>
        <Prose>
          Where tongues overlap, two rhythms are possible at once, and there chaos begins. In the 1980s, Leon Glass, Michael Guevara and Alvin Shrier saw locks, irregular rhythms and period doubling in clumps of beating heart cells from chicken embryos, when they stimulated them with a regular electric pulse.
        </Prose>
        <DeepDive title="How turbulence begins" accentColor="fuchsia">
          <p>Lev Landau suggested in 1944 that turbulence builds up from more and more rhythms, one added after another without end. In 1971 David Ruelle and Floris Takens argued that nature does not have that patience: after a few rhythms, the smallest disturbance can already turn the motion into chaos, on what they called a strange attractor. In 1975 Jerry Gollub and Harry Swinney looked at a fluid between two cylinders, the inner one turning. They found one rhythm, then another, and then a broad noise. Landau’s endless ladder was not there.</p>
          <p>Turbulence in full strength, with whirls of every size, is still far beyond what these few roads explain.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Doubling, bursts between calm spells, and rhythms that fight are three common roads into chaos.</li>
          <li>Each has laws of its own, with numbers that are the same for very different systems.</li>
          <li>A cycle of three on a line forces cycles of every length, but it does not force what you see to be chaotic.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/fractals/bifurcation">The Bifurcation Diagram</ModuleLink> for a closer look at the doublings, <ModuleLink href="/cycles-and-chaos/chaotic-markets">Chaotic Markets</ModuleLink> for the same road in economics, and <Link href="/chaos/falling-into-step" className={LINK}>Falling into Step</Link> for many rhythms at once.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
