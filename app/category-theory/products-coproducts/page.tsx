import type { Metadata } from 'next';
import { CategoryTheoryPageLayout } from '@/components/CategoryTheory/CategoryTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { UniversalPropertyOfProduct } from '@/components/CategoryTheory/UniversalPropertyOfProduct';
import { ProductInSet } from '@/components/CategoryTheory/ProductInSet';
import { CoproductDuality } from '@/components/CategoryTheory/CoproductDuality';
import { ProductsAcrossCategories } from '@/components/CategoryTheory/ProductsAcrossCategories';

export const metadata: Metadata = {
  title: 'Products & Coproducts | Category Theory',
  description: 'Learn about products, coproducts, and universal properties — the categorical way of defining structures.',
};

export default function ProductsCoproductsPage() {
  return (
    <CategoryTheoryPageLayout slug="products-coproducts">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Products &amp; Coproducts
        </h2>
        <p className="text-foreground/80">
          Instead of saying what an object is made of, category theory can define it by how it
          relates to everything else. Products and coproducts are the first examples.
        </p>
      </section>

      {/* Demo 1: Universal Property of Product */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Universal Property of Products
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Show Unique Map and watch a unique arrow appear from X into A &times; B that makes
          every triangle commute.
        </p>
        <UniversalPropertyOfProduct />
        <DeepDive title="Universal Property of Products" accentColor="indigo">
          <p>
            <strong>Universal properties</strong> are the heart of category theory. Rather than
            defining objects by their internal structure, we define them by how they relate to
            everything else. Products and coproducts are the simplest and most important examples.
          </p>
          <p>
            The product A &times; B is defined by a <strong>universal property</strong>: for ANY object X
            with maps to A and B, there exists a <strong>unique</strong> map X &rarr; A &times; B making
            everything commute. Watch it appear!
          </p>
          <p>
            <strong>Key insight:</strong> The product is not defined by what it &quot;is&quot; internally,
            but by how it relates to everything else &mdash; its <strong>universal property</strong>.
            This is the categorical way of thinking: define things by their relationships, not their
            internal structure.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Product in Set */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Products in Set
        </h2>
        <p className="text-foreground/80 mb-4">
          Hover over a pair in A &times; B to see where the two projections send it.
        </p>
        <ProductInSet />
        <DeepDive title="Products in Set" accentColor="indigo">
          <p>
            In <strong>Set</strong>, the product of A and B is the Cartesian product A &times; B = {'{'}{' '}
            (a,b) | a &isin; A, b &isin; B {'}'}. The projections &pi;&#8321; and &pi;&#8322; extract the first and second
            components. Hover over pairs to see the projections!
          </p>
          <p>
            <strong>Key insight:</strong> The Cartesian product is the &quot;prototype&quot; product.
            In other categories, the product might look different (direct product of groups, product
            topology), but it always satisfies the same universal property.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Coproduct Duality */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Product &harr; Coproduct Duality
        </h2>
        <p className="text-foreground/80 mb-4">
          Click to flip between the product and the coproduct and watch every arrow reverse.
        </p>
        <CoproductDuality />
        <DeepDive title="Product ↔ Coproduct Duality" accentColor="indigo">
          <p>
            The <strong>coproduct</strong> (A + B or A ⊔ B) is the <em>dual</em> of the product &mdash;
            obtained by reversing all arrows. Click to flip between product and coproduct!
          </p>
          <p>
            <strong>Key insight:</strong> <strong>Duality</strong> is a superpower of category theory:
            every theorem about products gives a free theorem about coproducts (just reverse all arrows).
            This is the principle of <strong>categorical duality</strong>.
          </p>
          <p>
            <strong>Coproduct Duality</strong> &mdash; Reverse all arrows to get coproducts (disjoint unions in Set)
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Products Across Categories */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Products Across Categories
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a category to see what its product looks like there. The definition never changes.
        </p>
        <ProductsAcrossCategories />
        <DeepDive title="Products Across Categories" accentColor="indigo">
          <p>
            The same universal property gives different concrete constructions in different categories.
            The <em>definition</em> is always the same; the <em>realization</em> depends on the category.
          </p>
          <p>
            <strong>Key insight:</strong> Category theory unifies all these constructions under one
            concept &mdash; the same universal property that gives Cartesian products in Set gives
            direct products in Grp, product topologies in Top, and biproducts in Vect.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A product is defined by a universal property, not by its contents.</li>
          <li>In Set, the product is the Cartesian product of pairs.</li>
          <li>Reverse every arrow and a product becomes a coproduct.</li>
          <li>One definition gives different objects in different categories.</li>
        </ul>
      </section>
    </CategoryTheoryPageLayout>
  );
}
