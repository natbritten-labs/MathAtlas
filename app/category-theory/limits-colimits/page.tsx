import type { Metadata } from 'next';
import { CategoryTheoryPageLayout } from '@/components/CategoryTheory/CategoryTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ConeBuilder } from '@/components/CategoryTheory/ConeBuilder';
import { PullbackVisualizer } from '@/components/CategoryTheory/PullbackVisualizer';
import { EqualizerDemo } from '@/components/CategoryTheory/EqualizerDemo';
import { LimitZoo } from '@/components/CategoryTheory/LimitZoo';

export const metadata: Metadata = {
  title: 'Limits & Colimits | Category Theory',
  description: 'Learn about limits, colimits, cones, pullbacks, and equalizers — the most general universal constructions.',
};

export default function LimitsColimitsPage() {
  return (
    <CategoryTheoryPageLayout slug="limits-colimits">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Limits &amp; Colimits
        </h2>
        <p className="text-foreground/80">
          Products, pullbacks, and equalizers look like different ideas. They are all the same one:
          the best possible cone over a diagram.
        </p>
      </section>

      {/* Demo 1: Cone Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Cone Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a diagram shape, add an apex, then click objects to draw cone legs. Every triangle
          has to commute.
        </p>
        <ConeBuilder />
        <DeepDive title="Cone Builder" accentColor="indigo">
          <p>
            Limits generalize products, equalizers, and pullbacks into a single concept: the
            <strong> universal cone</strong> over a diagram. Every limit is defined by a universal
            property, and together they capture an enormous range of mathematical constructions.
          </p>
          <p>
            A <strong>cone</strong> over a diagram D consists of an apex object N and a family of
            morphisms from N to each object in D, such that every triangle commutes. Select a diagram
            shape, add your apex, then click objects to draw cone legs.
          </p>
          <p>
            <strong>Key insight:</strong> A <strong>limit</strong> of a diagram D is a
            <em> universal cone</em> &mdash; a cone through which every other cone factors uniquely.
            The shape of the diagram determines the type of limit: a discrete pair gives a product,
            a parallel pair gives an equalizer, and a cospan gives a pullback.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Pullback Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Pullback Visualizer
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Show Challenger X and watch a rival cone factor through the pullback. Hover over
          pairs to see which ones match.
        </p>
        <PullbackVisualizer />
        <DeepDive title="Pullback Visualizer" accentColor="indigo">
          <p>
            The <strong>pullback</strong> (or fiber product) P = A &times;&#x1D9C; B consists of all pairs (a, b)
            where f(a) = g(b). It is the limit of the cospan A &rarr; C &larr; B. Below, see the
            pullback square and the concrete fiber product in <strong>Set</strong>.
          </p>
          <p>
            <strong>Key insight:</strong> The pullback &quot;synchronizes&quot; two maps into a common
            target. In <strong>Set</strong>, it is the set of compatible pairs. Pullbacks generalize
            intersections, inverse images, and fiber products. They are limits of
            <strong> cospan</strong> diagrams (A &rarr; C &larr; B).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Equalizer Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Equalizer Demo
        </h2>
        <p className="text-foreground/80 mb-4">
          Toggle the equalizer on and hover over elements to find where f and g agree.
        </p>
        <EqualizerDemo />
        <DeepDive title="Equalizer Demo" accentColor="indigo">
          <p>
            Given two parallel morphisms f, g : A &rarr; B, the <strong>equalizer</strong> Eq(f, g) is
            the subobject of A on which f and g agree: Eq(f, g) = {'{'} a &isin; A | f(a) = g(a) {'}'}.
            It is the limit of the parallel pair diagram.
          </p>
          <p>
            <strong>Key insight:</strong> The equalizer is the <strong>largest subobject</strong> on
            which two parallel maps agree. In algebra, equalizers correspond to solution sets of
            equations; in topology, to subspaces where continuous maps coincide (closed
            subspaces when the codomain is Hausdorff).
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Limit Zoo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Limit Zoo
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the four tabs to see each limit&apos;s diagram shape and what it looks like
          in Set.
        </p>
        <LimitZoo />
        <DeepDive title="The Limit Zoo" accentColor="indigo">
          <p>
            Every limit arises from a diagram of a particular <strong>shape</strong> (the index
            category). Explore the four fundamental limit types, their index categories, and what they
            look like in <strong>Set</strong>.
          </p>
          <p>
            <strong>Key insight:</strong> All limits are <strong>the same concept</strong> applied to
            different diagram shapes. Terminal objects, products, equalizers, and pullbacks are not
            four separate ideas &mdash; they are four instances of the single idea of a
            <strong> universal cone</strong>. A category with all finite limits is called
            <strong> finitely complete</strong>.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A cone is an object with matching arrows to every part of a diagram.</li>
          <li>A limit is the universal cone: every other cone factors through it.</li>
          <li>Pullbacks pair up matching elements; equalizers find where two maps agree.</li>
          <li>The shape of the diagram decides which limit you get.</li>
        </ul>
      </section>
    </CategoryTheoryPageLayout>
  );
}
