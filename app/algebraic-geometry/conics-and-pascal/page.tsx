import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { FivePoints } from '@/components/AlgebraicGeometry/Conics/FivePoints';
import { PascalHexagon } from '@/components/AlgebraicGeometry/Conics/PascalHexagon';
import { FiveTangents } from '@/components/AlgebraicGeometry/Conics/FiveTangents';

export default function ConicsAndPascalPage() {
  return (
    <AlgebraicGeometryPageLayout slug="conics-and-pascal">
      <PageHeader title="Conics and Pascal’s Hexagon" theme="violet">
        <p>
          A curve of degree two is a conic: an ellipse, a parabola, a hyperbola, or a pair of lines. Two points fix a line. How many fix a conic, and what do six points on one conic have to obey?
        </p>
      </PageHeader>

      <DemoSection title="Five Points Fix a Conic" try="Drag any point. Can you turn the ellipse into a hyperbola?" demo={<FivePoints />} minHeight={800}>
        <Prose>
          A conic has six coefficients, and multiplying them all by one number changes nothing. So there are five real choices. Each point the curve must pass through is one linear equation in the coefficients, and five such equations leave one conic, unless the points are placed badly.
        </Prose>
        <Formula>a x<sup>2</sup> + b xy + c y<sup>2</sup> + d x + e y + f = 0</Formula>
        <Prose>
          Counting conditions like this runs through the whole subject. The conics of the plane form a space of dimension five, a point condition cuts it by a flat slice, and geometry becomes the study of how the slices meet. When the condition is to be tangent to a given conic, the slices are curved, and
          the count of conics touching five others is 3264. <ModuleLink href="/beautiful-varieties/3264-conics">The 3264 Conics</ModuleLink> finds them.
        </Prose>
      </DemoSection>

      <DemoSection title="Pascal’s Hexagon" try="Drag the corners round the conic and try to bend the gold line." demo={<PascalHexagon />} minHeight={940}>
        <Prose>
          Blaise Pascal was sixteen when he printed this in 1640, on a single sheet. Join six points of a conic into a hexagon in any order you like. Extend the three pairs of opposite sides until they meet. The three meeting points are in a straight line.
        </Prose>
        <TheoremProof kind="Theorem" name="Pascal, 1640" statement="If six different points lie on a smooth conic, the three points where opposite sides of the hexagon meet lie on one line." accent="violet">
          <p>Let A = 0, B = 0, C = 0 be the lines of the first, third and fifth sides, and D = 0, E = 0, F = 0 the lines of the second, fourth and sixth. Consider the cubic curves</p>
          <Formula>A · B · C − λ · D · E · F = 0</Formula>
          <p>Every one of them passes through the six corners and the three meeting points, because at each of those a factor of both products is zero. Take a seventh point on the conic and choose λ so that the cubic passes through it too.</p>
          <p>Now the cubic and the conic share seven points. A cubic and a smooth conic with no common part meet in at most 2 · 3 = 6. So the conic is part of the cubic, and what remains has degree one: a line.</p>
          <p>The three meeting points are on the cubic and not on the conic, so they are on that line.</p>
        </TheoremProof>
        <Prose>
          The proof rests on a count of meeting points, which is <LessonLink slug="bezouts-theorem">Bézout’s Theorem</LessonLink>. It works over the complex numbers and over any field with room for a seventh point on the conic. A close relative, with nine points on a cubic, is in <LessonLink slug="cubic-curves-and-nine-points">Cubic Curves and Nine Points</LessonLink>.
        </Prose>
      </DemoSection>

      <DemoSection title="Lines in Place of Points" try="Slide the sixth tangent and watch the diagonals keep meeting." demo={<FiveTangents />} minHeight={840}>
        <Prose>
          In the plane with its points at infinity, “a point lies on a line” can be read backwards: a line passes through a point. Swap the two words in any true statement built from them and you get another true one. Points on a conic turn into tangents of a conic, and Pascal’s line turns into Brianchon’s point.
        </Prose>
        <DeepDive title="Why does the swap work?" accentColor="violet">
          <p>
            A point has coordinates (x, y, z) up to a common factor, and a line ax + by + cz = 0 has coordinates (a, b, c) up to a common factor. The statement that the point is on the line is one equation, ax + by + cz = 0, and it treats the two triples alike. So any proof about points and lines remains a proof with the names exchanged.
          </p>
          <p>A conic is a symmetric table M of six numbers, with the point p on it when p<sup>T</sup>Mp = 0. The line l touches it when l<sup>T</sup>M<sup>−1</sup>l = 0. This is a conic again, so the tangents of a conic are the points of another one.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Conics form a family with five free choices, so five points in general position fix one.</li>
          <li>Six points of a smooth conic, joined in any order, give three meeting points on one line.</li>
          <li>The converse is true too: if the three meeting points are in line, the six corners lie on a conic, possibly one made of two lines.</li>
          <li>Swapping points with lines turns Pascal’s theorem into Brianchon’s.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="projective-space">The Line at Infinity</LessonLink>, where all smooth conics become one, and <ModuleLink href="/beautiful-varieties/hesse-configuration">The Hesse Configuration</ModuleLink> for another pattern of points and lines.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
