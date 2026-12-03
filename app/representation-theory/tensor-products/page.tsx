'use client';

import { RepresentationTheoryPageLayout } from '@/components/RepresentationTheory/RepresentationTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { TensorProductDemo } from '@/components/RepresentationTheory/TensorProducts/TensorProductDemo';
import { SymmetricAntisymmetricDemo } from '@/components/RepresentationTheory/TensorProducts/SymmetricAntisymmetricDemo';
import { ClebschGordanDemo } from '@/components/RepresentationTheory/TensorProducts/ClebschGordanDemo';

export default function TensorProductsPage() {
  return (
    <RepresentationTheoryPageLayout slug="tensor-products">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Tensor Products of Representations
        </h2>
        <p className="text-foreground/80">
          You can multiply representations as well as add them. The product is rarely irreducible,
          and watching it split is the fun part.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Tensor Product Decomposition
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a pair of S<sub>3</sub> irreducibles and watch their tensor product split. Try standard tensor
          standard, which breaks into three pieces.
        </p>
        <TensorProductDemo />
        <DeepDive title="Tensor Products of Representations" accentColor="rose">
          <p>
            Given two representations V and W, their <strong>tensor product</strong> V tensor W
            is a new representation where the group acts diagonally: g acts on v tensor w as
            g(v) tensor g(w). The character of the tensor product is the pointwise product of the
            individual characters.
          </p>
          <p>
            The tensor product is usually not irreducible -- it decomposes into a direct sum of
            irreducibles. Computing this decomposition is a central problem in representation theory.
          </p>
          <p>
            Select two irreducible representations of S<sub>3</sub> and see how their tensor product decomposes.
            The character is computed by multiplying characters pointwise, then decomposed using
            inner products with each irreducible character.
          </p>
          <p>
            <strong>Key insight:</strong> The most interesting case is standard tensor standard,
            which decomposes as trivial + sign + standard. This shows that tensoring can both
            increase and decrease complexity.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Symmetric and Exterior Squares
        </h2>
        <p className="text-foreground/80 mb-4">
          Toggle between Sym<sup>2</sup>(V) and Λ<sup>2</sup>(V) to see the tensor square of the standard
          representation split into its symmetric and antisymmetric parts.
        </p>
        <SymmetricAntisymmetricDemo />
        <DeepDive title="Symmetric and Exterior Squares" accentColor="rose">
          <p>
            The tensor square V tensor V splits naturally into the <strong>symmetric square</strong>{' '}
            Sym<sup>2</sup>(V) (symmetric tensors) and the <strong>exterior square</strong> Λ<sup>2</sup>(V)
            (antisymmetric tensors). Each is a representation in its own right.
          </p>
          <p>
            <strong>Key insight:</strong> For the standard representation of S<sub>3</sub>, Sym<sup>2</sup> = trivial + standard
            (dim 3) and Λ<sup>2</sup> = sign (dim 1). The exterior square of a 2D representation is always
            1-dimensional and equals the determinant character.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Representation Ring
        </h2>
        <p className="text-foreground/80 mb-4">
          Read the multiplication table for the irreducibles of S<sub>3</sub>. Find the trivial row, which
          changes nothing, and the sign row, which swaps entries around.
        </p>
        <ClebschGordanDemo />
        <DeepDive title="The Representation Ring" accentColor="rose">
          <p>
            The set of all (virtual) representations with addition (direct sum) and multiplication
            (tensor product) forms a ring -- the <strong>representation ring</strong>. This
            multiplication table shows the complete ring structure for S<sub>3</sub>.
          </p>
          <p>
            <strong>Key insight:</strong> The representation ring is commutative, with the trivial
            representation as the identity. Tensoring with the sign representation permutes the
            irreducibles (it is an involution on the set of irreps).
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Tensor product</strong> -- diagonal group action, character = pointwise product</li>
          <li><strong>Decomposition</strong> -- use inner products with irreducible characters to find multiplicities</li>
          <li><strong>Symmetric / exterior squares</strong> -- V tensor V = Sym<sup>2</sup>(V) + Λ<sup>2</sup>(V)</li>
          <li><strong>Representation ring</strong> -- direct sum and tensor product form a ring structure</li>
        </ul>
      </section>
    </RepresentationTheoryPageLayout>
  );
}
