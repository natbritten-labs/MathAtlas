import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { ZoomFourShapes } from '@/components/Fractals/Intro/ZoomFourShapes';
import { BendALine } from '@/components/Fractals/Intro/BendALine';
import { PictureOrRule } from '@/components/Fractals/Intro/PictureOrRule';

export default function IntroPage() {
  return (
    <FractalsPageLayout slug="intro">
      <PageHeader title="What Is a Fractal?" theme="teal">
        <p>
          Look closely at a circle and it turns into a straight line. Calculus rests on that: magnify almost any curve from a textbook and it goes smooth. This module is about the shapes that refuse.
        </p>
      </PageHeader>

      <DemoSection title="Which Shapes Go Smooth?" try="Zoom in steadily, and guess which of the four will go straight first." demo={<ZoomFourShapes />} minHeight={620}>
        <Prose>
          Benoit Mandelbrot made up the word <em>fractal</em> in 1975, from the Latin <em>fractus</em>, broken. He wanted one name for shapes that stay rough however far you go in: coastlines, clouds, the paths of drifting particles, and a gallery of
          strange curves that mathematicians had built since the 1870s, mostly to prove that intuition can fail.
        </Prose>
        <Prose>
          There is no single agreed definition. Usually the word means detail at every scale, often with parts that resemble the whole, and a <LessonLink slug="measuring-roughness">dimension</LessonLink> larger than the shape’s plain appearance suggests.
          In nature the detail always stops somewhere, at the size of a pebble or an atom at the latest.
        </Prose>
      </DemoSection>

      <DemoSection title="A Rule That Never Stops" try="Drag the three amber points. Every straight piece of the curve is bent in the same way." demo={<BendALine />} minHeight={820}>
        <Prose>
          Three points are all it takes. The first round bends the line. The second bends every piece of the bent line, and so on. After seven rounds there are more than sixteen thousand pieces, but nothing was added to the description: it is still three
          points and the word <em>repeat</em>.
        </Prose>
        <Theorem name="Hutchinson, 1981">
          If every piece of the rule is shorter than the line it replaces, the curves of successive rounds close in on one definite limit, and no other shape that is closed, bounded and not empty is left unchanged by the rule.
        </Theorem>
        <Prose>
          That limit is the fractal. What the screen shows is an early round, stopped when the pieces are about as small as its dots. <LessonLink slug="the-chaos-game">The Chaos Game</LessonLink> shows why the limit exists.
        </Prose>
      </DemoSection>

      <DemoSection title="A Picture or a Rule?" try="Magnify until the first picture breaks into squares." demo={<PictureOrRule />} minHeight={680}>
        <Prose>
          A photograph has only the detail that was stored. A fractal is a recipe, and asking for a closer look means running the recipe again. That is why this module draws everything live. It also means that every picture here is finite: when detail comes from
          the rule the text says so, and when a picture stops because the arithmetic or the patience of the computer has run out, it says that too.
        </Prose>
        <DeepDive title="Older monsters" accentColor="teal">
          <p>
            In 1872 Karl Weierstrass showed the Berlin Academy a continuous curve that has no slope at any point. Georg Cantor published his dust in 1883, Helge von Koch his snowflake curve in 1904, and Wacław Sierpiński his triangle in 1915. Each was
            offered as a warning about careless reasoning. Mandelbrot’s point was that nature had been drawing such shapes all along.
          </p>
          <p>
            The four shapes above also show that endless roughness needs more than a corner. A star keeps its corners at any magnification, but away from a few points it is as smooth as a line. A fractal is rough nearly everywhere.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Most familiar curves become straight under magnification. Fractals stay rough at every scale.</li>
          <li>A short rule, repeated, can hold unlimited detail. A stored picture cannot.</li>
          <li>Measured things such as coastlines are rough only over a range of scales, and maps of them run out sooner than the things do.</li>
          <li>Mandelbrot named fractals in 1975. The first examples are a century older.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/topology/strange-spaces">Strange Spaces</ModuleLink> for more shapes that broke the rules, and <ModuleLink href="/differential-calculus">Differential Calculus</ModuleLink> for the smooth world this one leaves behind.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
