import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { TwentySevenLinesExplorer } from '@/components/AlgebraicGeometry/Lines/TwentySevenLinesExplorer';
import { RealLineCounter } from '@/components/AlgebraicGeometry/Lines/RealLineCounter';
import { LineHunter } from '@/components/AlgebraicGeometry/Lines/LineHunter';
import { EckardtHunt } from '@/components/AlgebraicGeometry/Lines/EckardtHunt';

export default function TwentySevenLinesPage() {
  return (
    <AlgebraicGeometryPageLayout slug="27-lines">
      <PageHeader title="The 27 Lines on a Cubic Surface" theme="violet">
        <p>
          Take any equation of degree three in x, y and z. If its surface is smooth, it holds exactly 27 straight lines. That is not an average or an upper limit. It is 27 every time, as long as complex lines and lines at infinity count too.
        </p>
      </PageHeader>

      <DemoSection title="Six Points Make 27 Lines" try="Drag the six points, then choose a line in the graph to see the ten it meets." demo={<TwentySevenLinesExplorer />} minHeight={1100}>
        <Prose>
          Curves of degree three through six fixed points of the plane form a family with four free coefficients. Use four of them as coordinates, and the plane is carried into space, onto a cubic surface. What happens to the six points is a{' '}
          <LessonLink slug="singularities-blowups">blow-up</LessonLink>: each one opens into a whole line, with one point for every direction through it.
        </Prose>
        <Prose>That explains the count. The lines come from 6 points, from 6 conics through five of the points, and from 15 straight lines through two of them: 6 + 6 + 15 = 27.</Prose>
        <Theorem kind="Theorem" name="Cayley and Salmon, 1849" accent="violet">
          Every smooth cubic surface in projective space over the complex numbers contains exactly 27 lines.
        </Theorem>
        <DeepDive title="Why does a conic become a line?" accentColor="violet">
          <p>
            The degree of an image is the number of times it meets a general plane. A plane in space pulls back to one of the cubics through the six points. A conic meets a cubic 2 × 3 = 6 times, by <LessonLink slug="bezouts-theorem">Bézout’s theorem</LessonLink>. Five of
            those meetings are at the five points that the conic and all the cubics share, and blowing up removes them. One is left, so the image meets a plane once: it is a line.
          </p>
          <p>For a straight line through two of the points the sum is 1 × 3 − 2 = 1. No other curves in the plane give 1, and that is why there are no more lines.</p>
        </DeepDive>
        <DeepDive title="The symmetry of the 27" accentColor="violet">
          <p>
            Ludwig Schläfli found the double-sixes in 1858. There are 36 of them. The lines also fall into 45 triples that lie in one plane. The pattern of which lines meet has 51,840 symmetries, and the group they form is the Weyl group of the root system E<sub>6</sub>. As a surface travels
            through the family of all smooth cubic surfaces and returns, its lines can come back in any of these 51,840 arrangements. <ModuleLink href="/lie-groups">Lie Groups</ModuleLink> meets E<sub>6</sub> from the other side.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="How Many of Them Are Real?" try="Push a slider through the middle, so that two points meet and turn complex." demo={<RealLineCounter />} minHeight={820}>
        <Prose>
          Over the real numbers some of the 27 may be missing from the picture. Let two of the six points meet and leave the real plane as a pair of complex conjugates. The equation of the surface stays real, but lines disappear in pairs. Schläfli showed that a smooth real cubic surface has 27, 15, 7
          or 3 real lines, and never any other number. Here each complex pair takes the count one step down.
        </Prose>
        <Prose>
          One case is missing from this picture. Real cubic surfaces fall into five types, not four. The fifth also has 3 real lines, but it comes in two separate pieces, and such a surface cannot be made from six points of the plane with real or paired coordinates.
        </Prose>
      </DemoSection>

      <DemoSection title="Find the Lines on Yours" try="Type a cubic of your own." demo={<LineHunter />} minHeight={860}>
        <Prose>
          Nothing about six points is used here. A line has four unknown numbers, and lying on a cubic surface gives four equations. The solver follows the 27 known solutions for one surface to those for another through complex values, where a path almost never runs into a singular
          surface. This way of solving equations is called homotopy continuation.
        </Prose>
      </DemoSection>

      <DemoSection title="Three Lines through One Point" try="Drag the points until three lines meet, or let the computer pull them together." demo={<EckardtHunt />} minHeight={860}>
        <Prose>
          Two lines of the surface that meet span a plane, and that plane cuts out a third line. Usually the three form a triangle. When they pass through one point it is called an Eckardt point. A general cubic surface has none. Fermat’s cubic x³ + y³ + z³ = 1 has 18, the most possible, but most of them are complex.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>A smooth cubic surface over the complex numbers has exactly 27 lines, and each meets ten others.</li>
          <li>Six points of the plane in general position give such a surface, and 6 + 6 + 15 lines on it.</li>
          <li>A smooth real cubic surface has 27, 15, 7 or 3 real lines.</li>
          <li>When a surface becomes singular, lines run together.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="algebraic-surfaces">The Surface Studio</LessonLink>, and <ModuleLink href="/beautiful-varieties/3264-conics">The 3264 Conics</ModuleLink> for another surprising count.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
