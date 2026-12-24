import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { WalkTheCoast } from '@/components/Fractals/Coastline/WalkTheCoast';
import { RichardsonPlot } from '@/components/Fractals/Coastline/RichardsonPlot';
import { OneBorder } from '@/components/Fractals/Coastline/OneBorder';

export default function CoastlinePage() {
  return (
    <FractalsPageLayout slug="how-long-is-a-coastline">
      <PageHeader title="How Long Is a Coastline?" theme="teal">
        <p>
          It sounds like a question for an atlas. But the answer depends on the length of your ruler, and it keeps growing as the ruler shrinks. A coastline does not have a length so much as a roughness.
        </p>
      </PageHeader>

      <DemoSection title="Walk the Coast" try="Close the dividers slowly and watch the length climb." demo={<WalkTheCoast />} minHeight={1000}>
        <Prose>
          Open a pair of dividers to a fixed width and walk them along the coast, counting the steps. For a smooth curve such as a circle, finer dividers give better and better values for the same length. On a coast every halving uncovers new inlets, and
          there is no sign of the total settling.
        </Prose>
      </DemoSection>

      <DemoSection title="Richardson’s Straight Lines" try="Switch coasts on and off, and compare the slopes." demo={<RichardsonPlot />} minHeight={920}>
        <Prose>
          Lewis Fry Richardson, a Quaker pacifist who also pioneered numerical weather forecasting, wondered whether neighbours with longer borders fight more wars. Looking up the lengths, he found that the books disagreed, and he measured for himself. On
          logarithmic scales his results fell on straight lines, each with its own slope. They were published in 1961, eight years after his death.
        </Prose>
        <Prose>
          Benoit Mandelbrot saw what the slope was. In a two-page paper in Science in 1967, <em>How Long Is the Coast of Britain?</em>, he pointed out that a curve made of N(s) steps of size s, with N(s) proportional to s<sup>−D</sup>, behaves as if it had dimension D.
          Its measured length is
        </Prose>
        <Formula>
          L(s) = s · N(s) = constant · s<sup>1−D</sup>
        </Formula>
        <Prose>
          so D is one minus the slope. From Richardson’s figures he quoted about 1.25 for the west coast of Britain and 1.02 for South Africa. The values in this demo come from different maps and different ranges, so they need not agree in the second decimal.
        </Prose>
      </DemoSection>

      <DemoSection title="One Border, Two Answers" try="Give the two surveyors different dividers." demo={<OneBorder />} minHeight={760}>
        <Prose>
          Official figures seldom say how they were measured. The practical lesson is simple: a coast or border length means nothing until the scale is stated
          next to it. To compare two coasts, measure both with the same ruler.
        </Prose>
        <DeepDive title="Does the coast have infinite length?" accentColor="teal">
          <p>
            If the power law held at every scale the length would be infinite. It does not hold at every scale. Between the size of the map’s smallest detail and the size of the country there are two or three powers of ten, and at the scale of pebbles
            the waterline moves with every wave, so the question loses its meaning before the length has run away.
          </p>
          <p>
            What the measurements support is a statement with its limits attached: over this range of scales, the length grows like this power. <LessonLink slug="fractals-in-the-world">Fractals in the World</LessonLink> looks at what happens when the
            limits are left out.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>The measured length of a coast grows as the ruler shrinks, with no sign of settling down over the scales that maps cover.</li>
          <li>On logarithmic scales the growth is close to a straight line. One minus its slope is the dimension of the coast.</li>
          <li>Fjord coasts have a higher dimension than smooth ones: Norway well above Britain, South Africa close to 1.</li>
          <li>Two honest surveys of the same border can differ by a fifth. A length needs a scale beside it.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="measuring-roughness">Measuring Roughness</LessonLink> for box counts of the same coasts, and <ModuleLink href="/economic-geography/zipfs-law">Zipf’s Law</ModuleLink> for another straight line on logarithmic paper.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
