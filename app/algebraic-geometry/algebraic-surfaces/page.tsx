import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { ClassicSurfaceGallery } from '@/components/AlgebraicGeometry/Surfaces/ClassicSurfaceGallery';
import { SingularityExplorer } from '@/components/AlgebraicGeometry/Surfaces/SingularityExplorer';
import { MorphSurfaces } from '@/components/AlgebraicGeometry/Surfaces/MorphSurfaces';
import { SliceASurface } from '@/components/AlgebraicGeometry/Surfaces/SliceASurface';

export default function AlgebraicSurfacesPage() {
  return (
    <AlgebraicGeometryPageLayout slug="algebraic-surfaces">
      <PageHeader title="The Surface Studio" theme="violet">
        <p>
          One equation in x, y and z picks out a surface in space: all the points that satisfy it. A short equation can hide a great deal. Type one and look.
        </p>
      </PageHeader>

      <DemoSection title="Any Polynomial, as a Surface" try="Turn the surface, cut it open, then change a number in its equation." demo={<ClassicSurfaceGallery />} minHeight={1000}>
        <Prose>
          The picture is not a mesh. For every pixel, the line of sight is put into the equation, which leaves a polynomial in one variable: the distance along the line. Its first root is what you see. The root search counts sign changes instead of taking steps, so
          it does not jump over a thin sheet or the tip of a cone.
        </Prose>
        <TheoremProof kind="Fact" name="what the degree means" statement="A line that does not lie on a surface of degree d meets it in at most d real points." accent="violet">
          <p>Put a point moving along the line, (a + ut, b + vt, c + wt), into the equation:</p>
          <Formula>p(a + ut, b + vt, c + wt) = c<sub>d</sub>t<sup>d</sup> + … + c<sub>1</sub>t + c<sub>0</sub></Formula>
          <p>This is a polynomial in t of degree at most d. Either it is zero for every t, and the whole line lies on the surface, or it has at most d roots.</p>
        </TheoremProof>
        <Prose>
          The Barth sextic has 65 cone points, and David Jaffe and Daniel Ruberman proved in 1997 that a surface of degree 6 whose only singular points are cone points cannot have more. <ModuleLink href="/beautiful-varieties/record-surfaces">The World-Record Surfaces</ModuleLink> follows
          that contest degree by degree.
        </Prose>
      </DemoSection>

      <DemoSection title="Where the Shape Changes" try="Press the button for the next special level, then step just past it." demo={<SingularityExplorer />} minHeight={860}>
        <Prose>
          Fix a polynomial p and ask where it equals a level c. As c changes, the surface p = c slides through space. Nearly always it only bends. But at a point where all three partial derivatives of p vanish it can pinch, join or appear.
        </Prose>
        <Formula>∂p/∂x = ∂p/∂y = ∂p/∂z = 0</Formula>
        <DeepDive title="Why does it look like a cone?" accentColor="violet">
          <p>
            Close to a point where the first derivatives vanish, p is its value there plus a quadratic part plus smaller terms. If the quadratic part uses all three directions, a change of coordinates turns it into ±x² ± y² ± z². At the special level that expression is zero, and
            x² + y² = z² is a cone. With three equal signs only the single point is left.
          </p>
          <p>The number of minus signs decides what happens on the way through. Marston Morse built a theory of shape on that count, and algebraic geometers met the same picture earlier, in Émile Picard and Solomon Lefschetz’s work on families of surfaces.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="From One Surface to Another" try="Press play, then jump to the singular moments on the way." demo={<MorphSurfaces />} minHeight={820}>
        <Prose>
          Surfaces of one degree form a single space, with one direction for each coefficient. A straight road through that space joins any two of them. The surfaces with singular points form a wall in it. Over the real numbers the road usually has to go through the wall, and the shape
          changes there. Over the complex numbers the wall can be walked round, which is why all smooth complex surfaces of the same degree have the same shape.
        </Prose>
      </DemoSection>

      <DemoSection title="Slice It" try="Raise the plane through the surface until the curve changes shape." demo={<SliceASurface />} minHeight={820}>
        <Prose>
          A plane meets a surface of degree d in a curve of degree d. The gold edge in the first picture and the curve in the second are the same thing. The second is traced with exact arithmetic, so its count of loops and branches can be trusted. When the plane is tangent to the
          surface, the curve is singular at the point of contact. <LessonLink slug="affine-varieties">Shapes from Equations</LessonLink> explains the tracing.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>An equation in three variables gives a surface, and its degree bounds how often a line can cross it.</li>
          <li>A surface is singular where the polynomial and all its partial derivatives are zero.</li>
          <li>In a family of surfaces, the shape can change only at a singular member, if points at infinity are included.</li>
          <li>A plane section of a surface of degree d is a curve of degree d.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="27-lines">The 27 Lines on a Cubic Surface</LessonLink> for the straight lines hidden in degree three, and <ModuleLink href="/beautiful-varieties/ade-singularities">The ADE Singularities</ModuleLink> for a list of the gentlest singular points.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
