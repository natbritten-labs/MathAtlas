import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { CertificateOfNothing } from '@/components/AlgebraicGeometry/Nothing/CertificateOfNothing';
import { VIDictionary } from '@/components/AlgebraicGeometry/Nothing/VIDictionary';
import { MapColouring } from '@/components/AlgebraicGeometry/Nothing/MapColouring';

export default function NullstellensatzPage() {
  return (
    <AlgebraicGeometryPageLayout slug="nullstellensatz">
      <PageHeader title="The Nullstellensatz" theme="violet">
        <p>
          To show that some equations have a solution, produce one. But how do you show that they have none? You cannot try every complex number. David Hilbert’s theorem of zeros, in German the Nullstellensatz, says there is always something you can produce.
        </p>
      </PageHeader>

      <DemoSection title="A Certificate of Nothing" try="Raise the degree until a certificate appears. Then check it by hand if you like." demo={<CertificateOfNothing />} minHeight={1020}>
        <Formula>q<sub>1</sub>f<sub>1</sub> + q<sub>2</sub>f<sub>2</sub> + q<sub>3</sub>f<sub>3</sub> = 1</Formula>
        <Prose>
          If polynomials q<sub>1</sub>, q<sub>2</sub>, q<sub>3</sub> make this identity true, then f<sub>1</sub>, f<sub>2</sub>, f<sub>3</sub> cannot all be zero at one point. That direction is plain. The surprise is the other one: over the complex numbers, <strong>whenever</strong> there is no common zero, such polynomials exist.
        </Prose>
        <Prose>
          It fails over the real numbers. The single equation x<sup>2</sup> + 1 = 0 has no real solution, but no multiple of x<sup>2</sup> + 1 is equal to 1. The theorem needs a field where every polynomial in one letter that is not constant has a root.
        </Prose>
        <DeepDive title="How large can a certificate be?" accentColor="violet">
          <p>
            For a fixed degree the search is a system of linear equations, which a computer can settle exactly. So everything depends on how far one has to look. János Kollár proved in 1988 that for n letters and equations of degree d, with d at least 3, products of degree d<sup>n</sup> are always enough, and that this is close to the worst case. For most systems you meet, far
            smaller ones will do.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="What the Zeros Remember" try="Look at the fat point. Which power of x + y is the first to be in the ideal?" demo={<VIDictionary />} minHeight={920}>
        <Prose>
          Now let the equations have common zeros, and take a polynomial h that is zero at all of them. Must h be a combination of the equations? Not quite. For x<sup>2</sup> = 0 the only zeros have x = 0, and h = x is zero there, but x is no multiple of x<sup>2</sup>. Its square is.
        </Prose>
        <TheoremProof kind="Theorem" name="Hilbert, 1893" statement="Over the complex numbers, if h is zero at every common zero of f and g, then some power of h has the form p · f + q · g." accent="violet">
          <p>This can be derived from the certificate version by a trick published by J. L. Rabinowitsch in 1929. Add a new letter t and the equation 1 − t · h = 0.</p>
          <p>The three equations f = 0, g = 0, 1 − t · h = 0 have no common solution, because where f and g are zero, h is zero, and the last one says 1 = 0. So there is a certificate:</p>
          <Formula>P · f + Q · g + R · (1 − t · h) = 1</Formula>
          <p>Here P, Q and R may contain t. Put t = 1/h. The last term disappears, and P and Q get powers of h in their denominators. Multiply by a high enough power of h to clear them. What is left is h<sup>n</sup> = p · f + q · g.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="Four Colours by Algebra" try="Show that Nevada and its neighbours need four colours, then open a border." demo={<MapColouring />} minHeight={920}>
        <Prose>
          Let the colours be the three complex solutions of x<sup>3</sup> = 1. If x and y are two of them, then x<sup>3</sup> − y<sup>3</sup> = 0 factorises as (x − y)(x<sup>2</sup> + xy + y<sup>2</sup>) = 0. So x and y are different exactly when the second factor is zero. A colouring puzzle becomes a system of polynomial equations, and a certificate proves that a map cannot be coloured with three colours.
        </Prose>
        <Prose>
          Deciding whether a large network can be coloured with three colours is a hard problem in a precise sense, so no one expects these certificates to stay small. <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> explains what hard means here.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Over the complex numbers, equations with no common solution always combine to give 1.</li>
          <li>A polynomial that vanishes on all common zeros has a power in the ideal, though it need not be there itself.</li>
          <li>Both statements hold over every algebraically closed field, and fail over the real numbers.</li>
          <li>Many puzzles, map colouring among them, can be written as such systems.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="algebra-geometry-dictionary">The Algebra–Geometry Dictionary</LessonLink>, which rests on this theorem, and <ModuleLink href="/schemes">Schemes</ModuleLink>, where thick points are allowed to stay thick.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
