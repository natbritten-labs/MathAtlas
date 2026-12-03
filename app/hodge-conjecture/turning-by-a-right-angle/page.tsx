import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HodgePageLayout } from '@/components/Hodge/HodgePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { QuarterTurn } from '@/components/Hodge/Complex/QuarterTurn';
import { HolomorphicForms } from '@/components/Hodge/Complex/HolomorphicForms';
import { ThePeriodMatrix } from '@/components/Hodge/Complex/ThePeriodMatrix';

export const metadata: Metadata = {
  title: 'Turning by a Right Angle | Hodge Conjecture | MathAtlas',
  description:
    'Turn every arrow of a harmonic flow by a quarter-turn and you get another harmonic flow; turn twice and it reverses. Drag a flat torus, watch flows on surfaces turn into holomorphic forms, and compute the period matrix of a doughnut and a two-holed surface.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TurningByARightAnglePage() {
  return (
    <HodgePageLayout slug="turning-by-a-right-angle">
      <PageHeader title="Turning by a Right Angle" theme="cyan">
        <p>
          On a surface that is also a complex curve, turning every arrow of a harmonic flow by a quarter-turn gives another harmonic
          flow, and doing it twice reverses the flow. That quarter-turn is multiplication by i. It splits the 2g harmonic flows into g
          holomorphic ones and their g mirror images, and this splitting, in every dimension, is the Hodge decomposition the conjecture
          is about.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Quarter-Turn"
          theme="cyan"
          description={
            <p>
              Drag the corner τ to change the shape of the torus and set the flow’s periods with the sliders. Compare the integrated
              periods of the turned flow with the matrix J, then turn twice and watch every arrow reverse.
            </p>
          }
        />
        <QuarterTurn />
        <DeepDive title="The star is a quarter-turn, and ⋆⋆ = −1" accentColor="cyan">
          <p>
            <strong>The star on a surface.</strong> On an oriented surface with a metric, each tangent plane has a rotation by a right
            angle, anticlockwise as seen from the chosen side. Acting on 1-forms, this is the Hodge star: in coordinates x, y in which the
            metric is a multiple of dx² + dy², ⋆(a dx + b dy) = −b dx + a dy. Rotating twice is a half-turn, so ⋆⋆ = −1 on 1-forms. A
            right angle stays a right angle if the metric is multiplied by a positive function, so ⋆ on 1-forms depends only on angles,
            the <em>conformal structure</em>. On an oriented surface a conformal structure is the same thing as a complex structure:
            coordinates in which the metric is conformal to dx² + dy² always exist, and z = x + iy are then complex coordinates whose
            changes are holomorphic.
          </p>
          <p>
            <strong>Harmonic plus i times its turn is holomorphic.</strong> The star sends harmonic forms to harmonic forms: h is closed
            and co-closed (dh = 0 and d⋆h = 0), and then so is ⋆h, because d⋆(⋆h) = −dh = 0. Locally h = du, and ⋆du = dv says
            exactly ∂v/∂x = −∂u/∂y and ∂v/∂y = ∂u/∂x: the Cauchy–Riemann equations for F = u + iv. So ω = h + i⋆h = dF = F′(z) dz is a
            holomorphic 1-form. With this orientation ⋆dz = −i dz, so the holomorphic forms are the −i eigenspace of ⋆, and their
            complex conjugates, the antiholomorphic forms, are the +i eigenspace. Complex conjugation swaps the two, so they have the
            same dimension, and the 2g-dimensional space of harmonic forms splits as H<sup>1,0</sup> ⊕ H<sup>0,1</sup>, of dimensions g
            and g.
          </p>
          <p>
            <strong>The flat torus.</strong> On ℂ/(ℤ + ℤτ) with τ = s + it, the harmonic forms are the constant ones, ω = p dx + q dy.
            Its periods are A = p round a and B = ps + qt round b, and ⋆ω = −q dx + p dy. Eliminating p and q, the star acts on the
            periods by the matrix J = (1/t) [[s, −1], [s² + t², −s]], whose trace is 0 and determinant 1, so J² = −1 for every τ. The
            holomorphic form dz = dx + i dy has periods 1 and τ, and J (1, τ) = −i (1, τ). The number τ, the shape of the torus, is a
            period of its holomorphic form. See also{' '}
            <Link href="/beautiful-varieties/curves-are-doughnuts" className={LINK}>
              Curves Are Doughnuts
            </Link>{' '}
            in Beautiful Varieties, which rolls this lattice up into a cubic curve.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Holomorphic Forms on a Surface"
          theme="cyan"
          description={
            <p>
              Choose a surface and a harmonic flow h, and show h and ⋆h together: ⋆h is computed from a matrix, yet on every face its
              arrow is h’s turned by a right angle. Read off the eigenvalues of J, g near −i and g near +i.
            </p>
          }
        />
        <HolomorphicForms />
        <DeepDive title="The splitting of H¹ on a compact Riemann surface" accentColor="cyan">
          <p>
            <strong>The Hodge decomposition in dimension one.</strong> On a compact Riemann surface X of genus g, every class of closed
            1-forms has exactly one harmonic representative (see{' '}
            <Link href="/hodge-conjecture/splitting-a-flow" className={LINK}>
              Splitting a Flow in Three
            </Link>
            ), so the harmonic forms are a copy of H<sup>1</sup>(X, ℝ), of dimension 2g. The star is a linear map J on this space with
            J² = −1, which makes it a complex vector space of dimension g. Over ℂ, J has eigenvalues −i and +i, each g times, and
            H<sup>1</sup>(X, ℂ) = H<sup>1,0</sup> ⊕ H<sup>0,1</sup>: the holomorphic 1-forms f(z) dz and their conjugates. The
            consequence that there are exactly g independent holomorphic 1-forms, the genus counted analytically rather than by holes,
            goes back to Riemann’s 1857 memoir on abelian functions.
          </p>
          <p>
            <strong>On the mesh.</strong> The demo builds an orthonormal basis of harmonic forms on the mesh (the dimension 2g is exact),
            and finds the matrix of the star from the identity ∫ h ∧ ⋆k = ⟨h, k⟩: J = P<sup>−1</sup>G, where G holds the inner
            products and P the wedge integrals. The discrete inner product (cotangent weights) and the discrete wedge do not match
            exactly, so J² comes out as about −1.1 times the identity rather than −1. The demo shows that raw value, then rescales J so
            that J² = −1 on average. The perpendicular arrows are a real test: J is computed from integrals over the whole surface, and
            nothing in it knows about angles on individual faces.
          </p>
          <p>
            <strong>A note on the weights.</strong> Cotangent weights can be negative on badly shaped triangles, and the discrete Hodge
            theorem needs them positive, so small ones are raised to a floor. On the doughnut’s grid, every diagonal edge has a true
            weight of almost exactly zero, and raising all of those to 5% of the mean weight biases the star by an amount that does not
            shrink as the grid is refined. This lesson uses a floor of 10<sup>−4</sup> of the mean instead: on the doughnut J² is then
            within a fraction of a per cent of −1, and the period in the next demo converges to its exact value. On the pretzel surfaces
            few weights are affected, and J² stays near −1.1 either way.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Period Matrix"
          theme="cyan"
          description={
            <p>
              On the doughnut, change R and r and compare τ from the mesh with the exact formula; refine the grid and watch them close
              in. On genus 2, check that the 2 × 2 period matrix is symmetric with a positive imaginary part.
            </p>
          }
        />
        <ThePeriodMatrix />
        <DeepDive title="Riemann’s relations, the Jacobian and Torelli’s theorem" accentColor="cyan">
          <p>
            <strong>Normalised forms and the period matrix.</strong> Take loops a<sub>1</sub>, b<sub>1</sub>, …, a<sub>g</sub>,
            b<sub>g</sub> in which each a<sub>i</sub> crosses b<sub>i</sub> once and misses the others. A holomorphic form with zero
            integral round every a-loop is zero, so there is exactly one basis ω<sub>1</sub>, …, ω<sub>g</sub> of holomorphic forms with
            ∫ round a<sub>i</sub> of ω<sub>j</sub> equal to 1 when i = j and 0 otherwise. Their integrals round the b-loops form the
            g × g period matrix Ω. The demo finds ω<sub>j</sub> = h + i⋆h by solving a real 2g × 2g linear system on the periods of the
            harmonic basis.
          </p>
          <p>
            <strong>Riemann’s bilinear relations (1857).</strong> For closed forms, ∫ α ∧ β = Σ<sub>i</sub> (∫<sub>a<sub>i</sub></sub> α
            ∫<sub>b<sub>i</sub></sub> β − ∫<sub>b<sub>i</sub></sub> α ∫<sub>a<sub>i</sub></sub> β), the relation checked on the mesh in{' '}
            <Link href="/hodge-conjecture/integrals-that-see-holes" className={LINK}>
              Integrals That See Holes
            </Link>
            . Two holomorphic forms have ω<sub>j</sub> ∧ ω<sub>k</sub> = 0 (both are multiples of dz), and the relation gives
            Ω<sub>kj</sub> = Ω<sub>jk</sub>: Ω is symmetric. For ω = Σ c<sub>j</sub> ω<sub>j</sub>, i ∫ ω ∧ ω̄ = 2∫ |f|² dx dy is
            positive, and the relation turns it into 2 c̄ · (Im Ω) c, so Im Ω is positive definite. The lattice ℤ<sup>g</sup> + Ωℤ
            <sup>g</sup> then gives the <em>Jacobian</em> ℂ<sup>g</sup>/(ℤ<sup>g</sup> + Ωℤ<sup>g</sup>), a complex torus that the
            relations make an abelian variety; for g = 1 it is the curve ℂ/(ℤ + ℤτ) itself.
          </p>
          <p>
            <strong>The doughnut.</strong> The metric of the torus of revolution is (R + r cos v)² du² + r² dv², which is (R + r cos v)²
            (du² + dσ²) with dσ = r dv/(R + r cos v). Going once round the tube, σ grows by 2πr/√(R² − r²); going once round the hole,
            u grows by 2π. So the doughnut is conformally the flat rectangle with these sides, and normalising on a (round the tube)
            gives τ = i·√(R² − r²)/r for b round the hole; normalising on b instead would give −1/τ. Only R/r matters, and τ lies on the
            imaginary axis because the doughnut is symmetric under a reflection.
          </p>
          <p>
            <strong>Torelli’s theorem.</strong> Ruggiero Torelli proved in 1913 that the period matrix, taken up to a change of the
            loops, determines the curve: two compact Riemann surfaces with the same Jacobian and polarisation are the same. The period
            matrix is the simplest example of a Hodge structure: the integer lattice of loops stays fixed while the holomorphic part
            inside H<sup>1</sup>(X, ℂ) moves as the shape changes, as τ moves with R/r. Later lessons of this module, on the case
            Lefschetz proved and on why Hodge classes are rare, return to this moving splitting.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>The star turns every arrow of a flow on a surface by a right angle, so ⋆⋆ = −1 and it acts like multiplication by i.</li>
          <li>Harmonic plus i times its turn is holomorphic: the 2g harmonic flows split into g holomorphic forms and g mirror images.</li>
          <li>The b-periods of the holomorphic forms normalised on the a-loops make the period matrix: symmetric, with Im Ω positive.</li>
          <li>The splitting H<sup>1</sup> = H<sup>1,0</sup> ⊕ H<sup>0,1</sup> moves with the shape; in every dimension it is the Hodge decomposition.</li>
        </ul>
      </SummaryCard>
    </HodgePageLayout>
  );
}
