import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { LpNormDemo } from '@/components/MeasureTheory/Lp/LpNormDemo';
import { InequalitiesDemo } from '@/components/MeasureTheory/Lp/InequalitiesDemo';
import { BallsInSpace } from '@/components/MeasureTheory/Lp/BallsInSpace';
import { DropAShadow } from '@/components/MeasureTheory/Lp/DropAShadow';

export default function LpSpacesPage() {
  return (
    <MeasureTheoryPageLayout slug="lp-spaces">
      <PageHeader title={<>L<sup>p</sup> Spaces</>} theme="rose">
        <p>
          How far apart are two functions? You could take the largest gap between them, or the area between them, or the root of the mean square. Each choice turns functions into points of a space with its own geometry. Frigyes Riesz studied the whole family in 1910.
        </p>
      </PageHeader>

      <DemoSection title="From Diamond to Square" try="Move p, then drag the amber arrow round and watch where the line touches." demo={<LpNormDemo />} minHeight={940}>
        <Theorem kind="Definition" accent="rose">
          For 1 ≤ p &lt; ∞ the <strong>p-norm</strong> of f is ‖f‖<sub>p</sub> = (∫ |f|<sup>p</sup> dμ)<sup>1/p</sup>. For p = ∞ it is the least bound on |f| that holds almost everywhere. The space L<sup>p</sup> holds the functions with a finite p-norm, and two functions that agree almost everywhere count as one.
        </Theorem>
        <Prose>
          A function on two points is a pair of numbers, so its space is a plane that we can draw. The picture shows all pairs of p-norm at most 1. The amber line is the farthest one, at right angles to u, that still touches the ball. Its place is given by the partner exponent q, with 1/p + 1/q = 1.
        </Prose>
      </DemoSection>

      <DemoSection title="Two Inequalities" try="Paint the bars, then press “Make them equal”. Then try p below 1." demo={<InequalitiesDemo />} minHeight={820}>
        <TheoremProof kind="Theorem" name="Hölder’s inequality: Rogers 1888, Hölder 1889" accent="rose" statement={<>If 1/p + 1/q = 1 with p &gt; 1, then ∫ |f g| dμ ≤ ‖f‖<sub>p</sub> ‖g‖<sub>q</sub>.</>}>
          <p>If one of the norms is 0, so is the integral. Otherwise scale f and g so that both norms are 1. The logarithm bends downwards, so for positive a and b</p>
          <Formula>
            ab ≤ a<sup>p</sup>/p + b<sup>q</sup>/q.
          </Formula>
          <p>Put a = |f| and b = |g| at each point and integrate. The right side becomes 1/p + 1/q = 1.</p>
        </TheoremProof>
        <Prose>
          <strong>Minkowski’s inequality</strong> of 1896, ‖f + g‖<sub>p</sub> ≤ ‖f‖<sub>p</sub> + ‖g‖<sub>p</sub>, follows from it and holds for every p from 1 up. It is the triangle inequality, so the p-norm of a difference is a true distance. The <strong>Riesz–Fischer theorem</strong> of 1907 adds that no points are missing from the space: whenever functions draw together in L<sup>p</sup>, there is a function in L<sup>p</sup> that they draw towards. With Riemann’s integral this
          is false.
        </Prose>
      </DemoSection>

      <DemoSection title="Balls with Corners" try="Slide from the cube to the star, and then raise the dimension of the numbers." demo={<BallsInSpace />} minHeight={880}>
        <Prose>
          Functions on three points give a space in which the balls are solids. As p falls from ∞ the cube loses its corners, then its edges, and at p = 1 it is an octahedron. The volumes are known exactly in every dimension, by a formula of Lejeune Dirichlet:
        </Prose>
        <Theorem kind="Formula" accent="rose">
          The p-ball of radius 1 in n dimensions has volume (2 Γ(1 + 1/p))<sup>n</sup> / Γ(1 + n/p), where Γ is the function with Γ(k + 1) = k! for whole numbers k.
        </Theorem>
      </DemoSection>

      <DemoSection title="Drop a Function onto a Subspace" try="Draw your own function, change the building blocks, and use more of them." demo={<DropAShadow />} minHeight={960}>
        <Prose>
          In L<sup>2</sup> there is a dot product, ⟨f, g⟩ = ∫ f g dμ, and with it right angles. The nearest point of a subspace is found by dropping a perpendicular. If e<sub>1</sub>, …, e<sub>k</sub> are at right angles to each other and have size 1, the shadow of f is ⟨f, e<sub>1</sub>⟩ e<sub>1</sub> + … + ⟨f, e<sub>k</sub>⟩ e<sub>k</sub>.
        </Prose>
        <DeepDive title="How the spaces fit together" accentColor="rose">
          <p>
            On a space of total measure 1, a larger p is a stricter demand: if p &lt; r then ‖f‖<sub>p</sub> ≤ ‖f‖<sub>r</sub>, so L<sup>r</sup> lies inside L<sup>p</sup>. For lists of numbers, where each place has measure 1, it is the other way round. On the whole line neither contains the other: 1/√x near 0 is integrable but its square is not, and 1/x far out has an integrable square but is not integrable.
          </p>
          <p>
            For 1 ≤ p &lt; ∞, on the line and on every space that can be cut into a list of parts of finite measure, each continuous linear map from L<sup>p</sup> to numbers has the form f ↦ ∫ f g dμ, with one function g in L<sup>q</sup>. For p = ∞ there are others, and it takes the axiom of choice to find them.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Each p from 1 to ∞ gives a distance between functions, and the shape of its unit ball tells how it behaves.</li>
          <li>Hölder’s inequality bounds a product by a p-norm and a q-norm, with 1/p + 1/q = 1.</li>
          <li>With Lebesgue’s integral these spaces have no missing points.</li>
          <li>Only p = 2 has right angles, and with them shadows and Pythagoras’s theorem.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/fourier/fourier-series">Fourier Series</ModuleLink> for shadows on waves, <ModuleLink href="/linear-algebra/orthogonality">Orthogonality</ModuleLink> for the same idea with arrows, and <ModuleLink href="/quantum-mechanics/the-wave-function">The Wave Function</ModuleLink>, which is a function of size 1 in L<sup>2</sup>.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
