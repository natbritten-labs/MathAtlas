import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LinearAlgebraPageLayout } from '@/components/LinearAlgebra/LinearAlgebraPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DragTheBasis } from '@/components/LinearAlgebra/Transformations/DragTheBasis';
import { WhichMapsAreLinear } from '@/components/LinearAlgebra/Transformations/WhichMapsAreLinear';
import { TransformSpace } from '@/components/LinearAlgebra/Transformations/TransformSpace';

export const metadata: Metadata = {
  title: 'Linear Transformations | Linear Algebra | MathAtlas',
  description:
    'A matrix is a record of where the basis vectors land. Drag them and watch the whole grid follow, test which maps of the plane are linear, and transform a cube in space.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TransformationsPage() {
  return (
    <LinearAlgebraPageLayout slug="transformations">
      <PageHeader title="Linear Transformations" theme="indigo">
        <p>
          A linear transformation moves every point of the plane at once, keeping grid lines straight, parallel and evenly spaced, and leaving the origin where it
          is. Such a map is decided entirely by where it sends the two basis arrows, and a matrix is simply a record of those two landing places, written as its
          columns.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Drag the Basis"
          theme="indigo"
          description={
            <p>
              Drag the tips of Ae<sub>1</sub> and Ae<sub>2</sub> and watch the whole grid, the letter F and the vector x follow, while the matrix updates beside
              them; or type the matrix and watch the picture move. Press Animate from identity to see the plane morph into place.
            </p>
          }
        />
        <DragTheBasis />
        <DeepDive title="What makes a map linear, and why the grid stays a grid" accentColor="indigo">
          <p>
            <strong>The definition.</strong> A map T from ℝ<sup>n</sup> to ℝ<sup>m</sup> is a <em>linear map</em> (or linear transformation) when it respects
            the two operations vectors have: T(u + v) = T(u) + T(v) for all vectors u and v, and T(cu) = cT(u) for every number c. Together they say T(au + bv)
            = aT(u) + bT(v): a linear map sends combinations to the same combinations of the images.
          </p>
          <p>
            <strong>Why the picture follows.</strong> Taking c = 0 gives T(0) = 0, so the origin stays put. A line through the point p in direction d is the set of
            points p + td; its image is T(p) + tT(d), again a line (or a single point, if T(d) = 0). Two parallel lines share the direction d, so their images share
            T(d) and stay parallel. Points equally spaced along a line, p, p + d, p + 2d, …, go to T(p), T(p) + T(d), T(p) + 2T(d), …, still equally spaced. That
            is exactly what the indigo grid shows: it can be stretched, sheared, turned, flipped or flattened, but never bent.
          </p>
          <p>
            <strong>Matrix.</strong> A <em>matrix</em> is a rectangular table of numbers. For a linear map of the plane it has two columns: the first is T(e
            <sub>1</sub>), where the arrow e<sub>1</sub> = (1, 0) lands, and the second is T(e<sub>2</sub>), where e<sub>2</sub> = (0, 1) lands. Flattening
            happens exactly when those two columns lie on one line, which is the subject of{' '}
            <Link href="/linear-algebra/determinants" className={LINK}>
              Determinants
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Which Maps Are Linear?"
          theme="indigo"
          description={
            <p>
              Pick a map and drag u and v: a red gap appears wherever T(u + v) and T(u) + T(v), or T(2u) and 2T(u), disagree. Try the translation, which keeps
              lines straight yet still fails, and the swirl, which keeps the origin yet fails too.
            </p>
          }
        />
        <WhichMapsAreLinear />
        <DeepDive title="Why the columns decide everything, and A·x two ways" accentColor="indigo">
          <p>
            <strong>The columns determine the map.</strong> Any vector x = (x<sub>1</sub>, x<sub>2</sub>) can be written x = x<sub>1</sub>e<sub>1</sub> + x
            <sub>2</sub>e<sub>2</sub>. Apply a linear map T and use the two rules: T(x) = x<sub>1</sub>T(e<sub>1</sub>) + x<sub>2</sub>T(e<sub>2</sub>). So once
            T(e<sub>1</sub>) and T(e<sub>2</sub>) are known, T(x) is known for every x. Two linear maps that agree on the basis agree everywhere, and any choice of
            two landing places gives a linear map. In ℝ<sup>n</sup> the same argument uses n basis vectors and n columns.
          </p>
          <p>
            <strong>The matrix–vector product.</strong> Write A for the matrix with columns a<sub>1</sub> = T(e<sub>1</sub>) and a<sub>2</sub> = T(e
            <sub>2</sub>). The <em>matrix–vector product</em> Ax is defined to be T(x), and there are two ways to compute it. As a combination of columns: Ax = x
            <sub>1</sub>a<sub>1</sub> + x<sub>2</sub>a<sub>2</sub>, which is the tip-to-tail picture in the first demo. Or row by row: the i-th entry of Ax is the
            i-th row of A dotted with x. For A with rows (a, b) and (c, d), both give Ax = (ax<sub>1</sub> + bx<sub>2</sub>, cx<sub>1</sub> + dx<sub>2</sub>). The
            column view says what the answer means; the row view is how it is usually worked out by hand.
          </p>
          <p>
            <strong>Testing linearity.</strong> One failure of either rule, for one pair of vectors, proves a map is not linear. Passing on some vectors proves
            nothing on its own, which is why the demo also tries forty random pairs behind the scenes and why the bend can pass for u and v on the y-axis. Keeping
            the origin fixed is necessary but not sufficient: the swirl and the bend both keep it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Transformations of Space"
          theme="indigo"
          description={
            <p>
              Choose a transformation, move its slider or type your own 3 × 3 matrix, and turn the picture to see what happens to the cube and the lattice. Slide
              Squash flat all the way and the cube becomes a flat hexagon.
            </p>
          }
        />
        <TransformSpace />
        <DeepDive title="The named families, translations, and where the word matrix comes from" accentColor="indigo">
          <p>
            <strong>Named families in the plane.</strong> Rotation anticlockwise by θ has columns (cos θ, sin θ) and (−sin θ, cos θ), so its matrix has rows
            (cos θ, −sin θ) and (sin θ, cos θ). The shear (x, y) ↦ (x + ky, y) has rows (1, k) and (0, 1). Reflection in the line at angle φ has rows (cos 2φ, sin
            2φ) and (sin 2φ, −cos 2φ), and doing it twice gives the identity. Projection onto that line has rows (cos²φ, cos φ sin φ) and (cos φ sin φ, sin²φ),
            and doing it twice is the same as doing it once.
          </p>
          <p>
            <strong>In space.</strong> Rotation about the z-axis puts the plane rotation in the top-left corner and a 1 in the bottom-right. Rotation by θ about a
            unit vector n is given by Rodrigues’ formula, cos θ I + sin θ [n]<sub>×</sub> + (1 − cos θ) nnᵀ; a third of a turn about (1, 1, 1) cycles the three
            axes. Projection onto the plane with normal n is I − nnᵀ/(nᵀn), and reflection in it is I − 2nnᵀ/(nᵀn). The Squash flat slider is I − t nnᵀ/(nᵀn): it
            shrinks the direction n by the factor 1 − t and leaves the plane alone.
          </p>
          <p>
            <strong>Translations are not linear.</strong> Shifting every point by a fixed vector moves the origin, so it is not linear; maps of the form x ↦ Ax + b
            are called affine. Computer graphics handles them with 3 × 3 matrices acting on homogeneous coordinates (x, y, 1), which turns a shift of the plane into a
            linear map one dimension up. See also{' '}
            <Link href="/geometry/transformations" className={LINK}>
              Geometry: transformations
            </Link>
            .
          </p>
          <p>
            <strong>History.</strong> James Joseph Sylvester coined the word “matrix” in 1850, for an array of numbers from which determinants could be formed.
            Arthur Cayley’s 1858 “A Memoir on the Theory of Matrices” treated matrices as objects in their own right, with rules for adding and multiplying them,
            and set out the algebra of matrices used today. How one map followed by another becomes a product of matrices is the subject of{' '}
            <Link href="/linear-algebra/composition-inverses" className={LINK}>
              Composition and Inverses
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>A linear map keeps the origin fixed and grid lines straight, parallel and evenly spaced.</li>
          <li>It is decided by where the basis vectors land, and those landing places are the matrix’s columns.</li>
          <li>
            Ax = x<sub>1</sub>·(column 1) + x<sub>2</sub>·(column 2): a combination of the columns.
          </li>
          <li>Translations, swirls and bends fail T(u + v) = T(u) + T(v) or T(cu) = cT(u), so they have no matrix.</li>
        </ul>
      </SummaryCard>
    </LinearAlgebraPageLayout>
  );
}
