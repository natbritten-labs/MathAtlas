import type { Metadata } from 'next';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RP2Visualizer } from '@/components/AlgebraicGeometry/ProjectiveSpace/RP2Visualizer';

export const metadata: Metadata = {
  title: 'Projective Space & Homogeneous Coordinates | Algebraic Geometry | MathAtlas',
  description:
    'Explore projective space RP², homogeneous coordinates, affine charts, and points at infinity.',
};

export default function ProjectiveSpacePage() {
  return (
    <AlgebraicGeometryPageLayout slug="projective-space">
      <PageHeader title="Projective Space & Homogeneous Coordinates" theme="violet">
        <p>
          In projective space, parallel lines meet &mdash; at a point at infinity that is as ordinary
          as any other. Each point is secretly a line through the origin.
        </p>
      </PageHeader>

      {/* Demo: RP2 Visualizer */}
      <section className="space-y-4">
        <SectionHeader
          title="Lines Through the Origin in R&sup3;"
          theme="violet"
          description={
            <p>
              Rotate the scene: each line through the origin is one point of RP&sup2;. Where a line
              pierces the plane z = 1 you get an ordinary point; the red line in z = 0 never does, so
              it is a point at infinity.
            </p>
          }
        />
        <RP2Visualizer />
        <DeepDive title="Homogeneous Coordinates and Affine Charts" accentColor="violet">
          <p>
            <strong>Projective space</strong> RP<sup>n</sup> (or CP<sup>n</sup> over the
            complex numbers) is the space of lines through the origin in k<sup>n+1</sup>. A
            point in RP<sup>2</sup> is an equivalence class [X : Y : Z] where (X, Y, Z) &ne;
            (0, 0, 0) and [X : Y : Z] = [&lambda;X : &lambda;Y : &lambda;Z] for any nonzero
            scalar &lambda;. This &quot;extra&quot; dimension eliminates the special cases that
            plague affine geometry.
          </p>
          <p>
            A point [X : Y : Z] in RP<sup>2</sup> can be &quot;de-homogenized&quot; by setting
            one coordinate to 1. When Z &ne; 0, we get the affine point (X/Z, Y/Z) in the
            standard affine chart U<sub>Z</sub>. Similarly, U<sub>X</sub> and U<sub>Y</sub>{' '}
            cover the points where X &ne; 0 and Y &ne; 0, respectively. Together, these three
            charts cover all of RP<sup>2</sup>.
          </p>
          <p>
            Points with Z = 0 are the <strong>points at infinity</strong> — they form a copy
            of RP<sup>1</sup> called the <strong>line at infinity</strong>. To
            &quot;projectivize&quot; an affine curve f(x, y) = 0 of degree d, replace x by
            X/Z and y by Y/Z, then multiply through by Z<sup>d</sup> to get a homogeneous
            polynomial F(X, Y, Z). The projective curve V(F) contains the original affine
            curve plus finitely many points at infinity where the highest-degree part of f
            vanishes.
          </p>
        </DeepDive>
        <DeepDive title="Why Work Projectively?" accentColor="violet">
          <p>
            In projective space, every two distinct lines meet in exactly one point — there are
            no parallel lines. The &quot;points at infinity&quot; where parallel lines meet are
            not special; they are ordinary points of RP<sup>2</sup>. Projective space is compact,
            and projective varieties have cleaner intersection theory, which is why algebraic
            geometers prefer to work projectively.
          </p>
          <p>
            In affine space, two lines might be parallel (no intersection), and intersection
            counts depend on how curves &quot;go off to infinity.&quot; Projective space
            eliminates these edge cases. B&eacute;zout&apos;s theorem — that two curves of
            degrees d and e meet in exactly de points (counted with multiplicity) — holds
            cleanly only in projective space over an algebraically closed field.
          </p>
          <p>
            Projective space is also <strong>compact</strong> (in both the Zariski and classical
            topologies), which means projective varieties have finiteness properties that affine
            varieties lack. For example, the image of a projective variety under a regular map
            is always closed — a fact that fails dramatically for affine varieties.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>A point of RP&sup2; is a line through the origin, written [X : Y : Z].</li>
          <li>The plane z = 1 is an affine chart; lines with Z = 0 are points at infinity.</li>
          <li>Any two distinct lines in RP&sup2; meet in exactly one point.</li>
          <li>Projective space is compact, which makes intersection counts exact.</li>
        </ul>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
