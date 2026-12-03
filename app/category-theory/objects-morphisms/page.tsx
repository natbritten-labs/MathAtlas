import type { Metadata } from 'next';
import { CategoryTheoryPageLayout } from '@/components/CategoryTheory/CategoryTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { CategoryBuilderCanvas } from '@/components/CategoryTheory/CategoryBuilderCanvas';
import { RealWorldCategories } from '@/components/CategoryTheory/RealWorldCategories';
import { ArrowNotation } from '@/components/CategoryTheory/ArrowNotation';
import { HomSetExplorer } from '@/components/CategoryTheory/HomSetExplorer';

export const metadata: Metadata = {
  title: 'Objects & Morphisms | Category Theory',
  description:
    'Learn the atoms of category theory: objects, morphisms (arrows), and hom-sets through interactive drag-and-drop diagrams.',
};

export default function ObjectsMorphismsPage() {
  return (
    <CategoryTheoryPageLayout slug="objects-morphisms">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Objects & Morphisms
        </h2>
        <p className="text-foreground/80">
          Category theory starts with just two things: dots called <strong>objects</strong> and
          arrows called <strong>morphisms</strong>. Build some below and see how far arrows alone
          can go.
        </p>
      </section>

      {/* Demo 1: Category Builder Canvas */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Category Builder Canvas
        </h2>
        <p className="text-foreground/80 mb-4">
          Click to place objects, then drag from one to another to draw arrows. Build a small
          category of your own.
        </p>
        <CategoryBuilderCanvas />
        <DeepDive title="Category Builder Canvas" accentColor="indigo">
          <p>
            Category theory begins with the simplest possible ingredients: <strong>objects</strong>{' '}
            (think of them as dots) and <strong>morphisms</strong> (arrows between dots). These
            arrows encode relationships or structure-preserving maps between objects.
          </p>
          <p>
            Unlike set theory, category theory doesn&apos;t care about what objects &quot;are&quot;
            internally — only about how they relate to each other through morphisms. This makes it
            incredibly general: the same framework describes functions between sets, homomorphisms
            between groups, and continuous maps between topological spaces.
          </p>
          <p>
            A <strong>category</strong> consists of <strong>objects</strong> (dots) and{' '}
            <strong>morphisms</strong> (arrows) between them. Build your own category below —
            click to place objects, drag between them to create arrows.
          </p>
          <p>
            <strong>Key insight:</strong> A category is defined by its objects, morphisms between
            them, and a composition rule that combines arrows end-to-end. Every category must also
            have an identity morphism on each object.
          </p>
          <p>
            <strong>Objects & Morphisms</strong> — A category is made of objects (dots) and
            morphisms (arrows). The arrows are the primary data — objects are just anchor points.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Real-World Categories */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Real-World Categories
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the tabs to see flights, orderings, and social networks drawn as dots and
          arrows.
        </p>
        <RealWorldCategories />
        <DeepDive title="Real-World Categories" accentColor="indigo">
          <p>
            Categories are everywhere! Any collection of things with structured relationships
            between them can often be viewed as a category.
          </p>
          <p>
            <strong>Real-World Categories</strong> — Categories appear everywhere: cities with
            flights, ordered numbers, and social networks all have categorical structure.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Arrow Notation */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Arrow Notation
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a name, a source, and a target to build the label f : A &rarr; B, and watch what each
          part tells you.
        </p>
        <ArrowNotation />
        <DeepDive title="Arrow Notation" accentColor="indigo">
          <p>
            Category theorists use a precise notation for morphisms. A morphism{' '}
            <strong>f</strong> from object <strong>A</strong> to object <strong>B</strong> is written
            as f : A → B. Try changing the components below!
          </p>
          <p>
            <strong>Key insight:</strong> The notation f : A → B tells us three things: the
            morphism&apos;s name, its domain (source), and its codomain (target). This is
            analogous to typing in programming: a function has an input type and an output type.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Hom-Set Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hom-Set Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick two objects, then add or remove arrows between them. Compare Hom(A, B) with Hom(B,
          A): they rarely match.
        </p>
        <HomSetExplorer />
        <DeepDive title="Hom-Set Explorer" accentColor="indigo">
          <p>
            For two objects <strong>A</strong> and <strong>B</strong>, the <strong>hom-set</strong>{' '}
            Hom(A, B) is the collection of all morphisms from A to B. Select a pair below
            and add or remove morphisms to see how hom-sets work.
          </p>
          <p>
            <strong>Key insight:</strong> The hom-set Hom(A, B) collects all morphisms from A to B
            into a single set. Its cardinality tells you &quot;how many ways&quot; to go from A to B.
            Notice that Hom(A, B) and Hom(B, A) are generally different sets!
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A category is made of objects (dots) and morphisms (arrows).</li>
          <li>Categories show up wherever things are connected by relationships.</li>
          <li>f : A &rarr; B names an arrow, its source, and its target.</li>
          <li>Hom(A, B) is the set of all arrows from A to B.</li>
        </ul>
      </section>
    </CategoryTheoryPageLayout>
  );
}
