import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LinearAlgebraPageLayout } from '@/components/LinearAlgebra/LinearAlgebraPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BestLine } from '@/components/LinearAlgebra/LeastSquares/BestLine';
import { FittingIsProjecting } from '@/components/LinearAlgebra/LeastSquares/FittingIsProjecting';
import { HowFlexible } from '@/components/LinearAlgebra/LeastSquares/HowFlexible';

export const metadata: Metadata = {
  title: 'Least Squares | Linear Algebra | MathAtlas',
  description:
    'When a system has more equations than unknowns, find the closest thing to a solution. Drag a line and watch its squared errors as real squares, see a fit as the projection of the data onto a plane in 3D, and fit polynomials to the Mauna Loa CO₂ record to see overfitting and why the normal equations lose accuracy.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function LeastSquaresPage() {
  return (
    <LinearAlgebraPageLayout slug="least-squares">
      <PageHeader title="Least Squares" theme="indigo">
        <p>
          Eight measurements and a straight line with two numbers to choose: eight equations, two unknowns, and almost never an exact solution. The best we can do is
          make the errors as small as possible, and “small” is measured by the sum of their squares. The answer turns out to be a projection: the error is
          perpendicular to everything the model can produce.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Best Line"
          theme="indigo"
          description={
            <p>
              Drag the line’s two handles to make the total red area as small as you can, then press Find the best. Drag one point far away and watch how hard it
              pulls the line.
            </p>
          }
        />
        <BestLine />
        <DeepDive title="The least-squares problem and the normal equations" accentColor="indigo">
          <p>
            <strong>The problem.</strong> Fitting y = c + mx to points (x<sub>1</sub>, y<sub>1</sub>), …, (x<sub>n</sub>, y<sub>n</sub>) asks for c and m with
            c + mx<sub>i</sub> = y<sub>i</sub> for every i. That is a system Ax = b, where A has a column of ones and a column of the x<sub>i</sub>, x = (c, m), and b
            lists the y<sub>i</sub>. With more points than unknowns, b is usually not in the column space of A, and there is no solution. Least squares asks instead
            for the x̂ that makes |Ax − b|², the sum of the squared residuals, as small as possible. Squares are used because they make the problem linear algebra:
            the answer comes from solving a linear system, and it is unique whenever the columns of A are independent.
          </p>
          <p>
            <strong>The perpendicular-error argument.</strong> As x varies, Ax runs over the column space of A. The point of a subspace closest to b is the one where
            the error e = b − Ax̂ is perpendicular to the subspace, so perpendicular to every column of A: Aᵀ(b − Ax̂) = 0. Rearranged, this is the{' '}
            <em>normal equations</em>
          </p>
          <p className="text-center font-mono">AᵀA x̂ = Aᵀb.</p>
          <p>
            For a line, AᵀA is the two by two matrix with entries n, Σx<sub>i</sub>, Σx<sub>i</sub>, Σx<sub>i</sub>², and solving gives the familiar slope m =
            Σ(x<sub>i</sub> − x̄)(y<sub>i</sub> − ȳ) / Σ(x<sub>i</sub> − x̄)², with the line passing through the mean point (x̄, ȳ). The same equations follow from
            calculus in one line: the gradient of |Ax − b|² is 2Aᵀ(Ax − b), and it vanishes exactly at the normal equations.
          </p>
          <p>
            <strong>Outliers.</strong> Squaring punishes large errors heavily, so a single point far from the rest moves the least-squares line a long way: a residual
            of 4 costs as much as sixteen residuals of 1. When a few points may be wrong, statisticians use robust fits, such as minimising the sum of absolute
            residuals, which give up the neat linear algebra in exchange.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Fitting Is Projecting"
          theme="indigo"
          description={
            <p>
              Slide the three y values and watch b move in 3D while the line moves beside it: the red residuals in the flat picture are the three components of the
              red error e, which always meets the teal plane at a right angle.
            </p>
          }
        />
        <FittingIsProjecting />
        <DeepDive title="The projection matrix, R², and solving with QR" accentColor="indigo">
          <p>
            <strong>Projection.</strong> When the columns of A are independent, AᵀA is invertible, x̂ = (AᵀA)⁻¹Aᵀb, and the fitted values are b̂ = Pb with P =
            A(AᵀA)⁻¹Aᵀ, the matrix that projects onto the column space. It is symmetric, and P² = P: projecting a second time changes nothing. The error e = b − b̂
            lies in the orthogonal complement of the column space (the left null space of A), so b = b̂ + e splits the data into the part the model explains and a
            part perpendicular to it, and by Pythagoras |b|² = |b̂|² + |e|². See also{' '}
            <Link href="/linear-algebra/orthogonality" className={LINK}>
              Orthogonality
            </Link>{' '}
            and{' '}
            <Link href="/linear-algebra/rank-and-null-space" className={LINK}>
              Rank and Null Space
            </Link>
            .
          </p>
          <p>
            <strong>R².</strong> The same splitting, applied after subtracting the mean ȳ from every value, gives SST = SSR + SSE: the total spread of the y’s about
            their mean is the spread of the fitted values plus the sum of squared residuals (this needs the column of ones in A). The coefficient of determination R² =
            1 − SSE/SST is the share of the spread the fit accounts for. Geometrically it is the squared cosine of the angle between the centred data and the centred
            fitted values.
          </p>
          <p>
            <strong>Why software avoids the normal equations.</strong> Forming AᵀA squares the condition number: cond(AᵀA) = cond(A)², so a problem that would lose 5
            digits to rounding loses 10. The QR factorisation A = QR, with orthonormal columns in Q and an upper-triangular R, avoids this. Since Q keeps lengths,
            |Ax − b| is smallest when Rx̂ = Qᵀb, solved by back substitution, and the condition number is only that of A. Standard libraries solve least squares by QR,
            or by the SVD when the columns may be nearly dependent.
          </p>
          <p>
            <strong>History.</strong> Adrien-Marie Legendre published the method of least squares in 1805, in a work on the orbits of comets. Carl Friedrich Gauss
            published his account in 1809 and said he had used the method since 1795, which started a long priority dispute. The method had already shown its worth:
            the dwarf planet Ceres, found by Giuseppe Piazzi at the start of 1801, was lost behind the Sun within weeks, and Gauss’s orbit calculation let astronomers
            find it again at the end of that year.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How Flexible?"
          theme="indigo"
          description={
            <p>
              Raise the degree from 0 to 10 and watch the curve chase the CO₂ record and then fly off past the cut-off. Move the cut-off earlier to hold back more years
              for testing.
            </p>
          }
        />
        <HowFlexible />
        <DeepDive title="Overfitting, conditioning and regularisation" accentColor="indigo">
          <p>
            <strong>More columns, smaller error, worse predictions.</strong> A polynomial of degree d is still a linear least-squares problem: A has columns 1, x, x²,
            …, x<sup>d</sup>. Each extra column enlarges the column space, so the error on the data fitted can only go down. With enough columns the fit can pass
            through every point, noise included, and noise does not continue. The honest measure of a model is its error on data it has not seen, which is why the
            demo holds back the later years. Error on the years fitted keeps falling with degree; error on the held-back years falls and then rises sharply.
          </p>
          <p>
            <strong>Conditioning and scaling.</strong> With raw years, the columns 1, x, x², … are almost parallel: between 1959 and 2025, x<sup>3</sup> and
            x<sup>4</sup> rise in nearly the same way. A then has an enormous condition number, AᵀA has its square, and from degree 2 on, AᵀA is singular to the 16
            digits a computer keeps. Centring and scaling the years to run from −1 to 1 makes the columns far less alike, and the condition numbers drop by many powers
            of ten. Better still are columns that are orthogonal over the data, such as Legendre or Chebyshev polynomials, which make AᵀA close to diagonal.
          </p>
          <p>
            <strong>Regularisation.</strong> Ridge regression adds a penalty λ|x|² to the squared error. The normal equations become (AᵀA + λI)x̂ = Aᵀb: adding λ to
            every eigenvalue of AᵀA keeps it safely invertible, shrinks the coefficients, and tames the wild swings of a too-flexible model at the price of a slightly
            worse fit to the data. Choosing the degree, or λ, by testing on held-back data is the everyday practice of statistics and machine learning. See also{' '}
            <Link href="/statistics/regression" className={LINK}>
              Statistics: regression
            </Link>
            ,{' '}
            <Link href="/statistics/models-and-overfitting" className={LINK}>
              Statistics: models and overfitting
            </Link>{' '}
            and{' '}
            <Link href="/machine-learning/linear-regression" className={LINK}>
              Machine Learning: linear regression
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="list-disc space-y-2 pl-5">
          <li>With more equations than unknowns, least squares minimises |Ax − b|², the total area of the squared residuals.</li>
          <li>The best fit b̂ is the projection of b onto the column space, and the error is perpendicular to it: AᵀA x̂ = Aᵀb.</li>
          <li>Fitting lines and polynomials to data is this problem, with one column of A for each term of the model.</li>
          <li>Too flexible a model fits noise and extrapolates wildly; solve with QR on scaled data, since AᵀA squares the condition number.</li>
        </ul>
      </SummaryCard>
    </LinearAlgebraPageLayout>
  );
}
