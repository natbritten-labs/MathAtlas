import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FastMultiplicationPageLayout } from '@/components/FastMultiplication/FastMultiplicationPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/FastMultiplication/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PlaneMaps } from '@/components/FastMultiplication/Products/PlaneMaps';
import { ProductCube } from '@/components/FastMultiplication/lazyDemos';
import { WorkInAPicture } from '@/components/FastMultiplication/Products/WorkInAPicture';

export const metadata: Metadata = {
  title: 'What a Matrix Product Does | Fast Multiplication | MathAtlas',
  description: 'Drag two maps of the plane and see their product, turn the cube of n³ small products in 3D, and count the matrix work in a moving picture.',
};

export default function MatrixProductPage() {
  return (
    <FastMultiplicationPageLayout slug="what-a-matrix-product-does">
      <Opening title="What a Matrix Product Does">
        A matrix is a map, and the product of two matrices is the map that does one and then the other. Computing it the ordinary way takes n<sup>3</sup> small products for n × n matrices. That number is what the rest of this module tries to
        beat, so it is worth seeing exactly where it comes from.
      </Opening>

      <Part
        title="One Map After Another"
        intro="Drag the handles to change two maps of the plane. The third picture is their product, a single map that does both."
        demo={<PlaneMaps />}
        minHeight={880}
      >
        <Prose>
          The columns of a matrix are where it sends the two arrows of the grid. So the columns of AB are where A sends B’s columns, and each entry of AB comes out as a row of A against a column of B.
        </Prose>
      </Part>

      <Part
        title="The Cube of Products"
        intro="Arrange every small product a·b in a cube. Each entry of the answer is a column of the cube, added up."
        demo={<ProductCube />}
        minHeight={760}
      >
        <Fact kind="Count">
          For n × n matrices, the entry c<sub>ij</sub> is a<sub>i1</sub>b<sub>1j</sub> + a<sub>i2</sub>b<sub>2j</sub> + … + a<sub>in</sub>b<sub>nj</sub>. That is n products for each of the n<sup>2</sup> entries: n<sup>3</sup> products and n<sup>2</sup>(n − 1) additions in
          all.
        </Fact>
        <Prose>
          The cube is worth keeping in mind. The same cube, filled with ones where a product is needed and zeros elsewhere, becomes <Link href="/fast-multiplication/the-multiplication-tensor" className={LINK}>the multiplication tensor</Link>, and a fast method becomes a way of covering it with fewer blocks.
        </Prose>
      </Part>

      <Part
        title="Matrix Work in a Moving Picture"
        intro="Graphics moves points with chains of matrices. Do the chain to every point, or multiply the matrices once and use the result."
        demo={<WorkInAPicture />}
        minHeight={720}
      >
        <Prose>
          This saving has nothing to do with clever multiplication: it is just choosing where to put the brackets. Graphics cards, physics engines and neural networks all lean on it, and all of them spend much of their time multiplying
          matrices, which is why a faster way of doing that one job would matter.
        </Prose>
        <Drawer title="Why cubic work looked unavoidable">
          <p>
            Every one of the n<sup>3</sup> products a<sub>ik</sub>b<sub>kj</sub> appears in the answer, and no two of them are the same. It seems that each must be made. The flaw in that argument is that a method need not make the products
            one at a time: it can multiply sums of entries, and let terms cancel. That is what Karatsuba did for numbers, and what Strassen did for matrices.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A matrix product is one map followed by another; each entry is a row against a column.',
          <>The ordinary method makes all n<sup>3</sup> small products, one for each cube in the picture.</>,
          'Grouping products well, (AB)C or A(BC), already saves a lot when one matrix is used many times.',
          'The question of this module is whether the answer can be found without making every cube.',
        ]}
      >
        <ModuleLink href="/linear-algebra/composition-inverses">Composition and Inverses</ModuleLink> for products as maps, <ModuleLink href="/linear-algebra/transformations">Linear Transformations</ModuleLink> for matrices as pictures, and{' '}
        <Link href="/fast-multiplication/rows-columns-and-blocks" className={LINK}>Rows, Columns and Blocks</Link> for the other ways to read one product.
      </Closing>
    </FastMultiplicationPageLayout>
  );
}
