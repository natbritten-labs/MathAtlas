'use client';

import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { QuantifierPlaygroundDemo } from '@/components/Logic/QuantifierPlaygroundDemo';
import { VariableBindingDemo } from '@/components/Logic/VariableBindingDemo';
import { PrenexNormalFormDemo } from '@/components/Logic/PrenexNormalFormDemo';

export default function PredicateLogicPage() {
  return (
    <LogicPageLayout slug="predicate-logic">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Predicate Logic
        </h2>
        <p className="text-foreground/80">
          Quantifiers let logic say &quot;for all&quot; and &quot;there
          exists,&quot; which is enough to write down almost all of mathematics.
          Test them on the numbers 1 to 8.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Quantifier Playground</h2>
        <p className="text-foreground/80 mb-4">
          Pick a predicate or a formula and see which of the numbers 1 to 8 make
          it true. Then compare &forall;x &exist;y (x &lt; y) with &exist;y
          &forall;x (x &le; y): swapping the quantifiers changes the answer.
        </p>
        <QuantifierPlaygroundDemo />
        <DeepDive title="Quantifiers and their order" accentColor="blue">
          <p>
            <strong>Predicate logic</strong> (first-order logic) extends propositional logic
            with variables, predicates, and quantifiers. The universal quantifier &forall;
            (&quot;for all&quot;) and existential quantifier &exist; (&quot;there exists&quot;)
            let us make statements about elements of a domain. This is the language of
            mathematics itself.
          </p>
          <p>
            Quantifiers range over a domain of discourse. In a small universe, we can check
            &forall;x P(x) by testing every element and &exist;x P(x) by finding just one.
            The order of quantifiers matters: &forall;x &exist;y and &exist;y &forall;x can
            have very different meanings.
          </p>
          <p>
            <strong>Key insight:</strong> &forall;x &exist;y (x &lt; y) says &quot;every
            element has something bigger&quot; -- true in infinite sets but also in finite
            ones depending on the predicate. Swapping quantifier order changes meaning fundamentally.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Variable Binding</h2>
        <p className="text-foreground/80 mb-4">
          Pick a formula and see which quantifier binds each variable. Any
          variable no quantifier reaches is <strong>free</strong>.
        </p>
        <VariableBindingDemo />
        <DeepDive title="Bound and free variables" accentColor="blue">
          <p>
            In &forall;x P(x, y), the variable x is <strong>bound</strong> by the quantifier
            and y is <strong>free</strong>. A formula with free variables is like a template --
            it becomes a statement only when the free variables are assigned values or bound by
            quantifiers. Understanding binding is essential for avoiding logical errors.
          </p>
          <p>
            <strong>Key insight:</strong> A sentence (closed formula) has no free variables
            and is either true or false in a given structure. A formula with free variables
            defines a relation on the domain.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Prenex Normal Form</h2>
        <p className="text-foreground/80 mb-4">
          Pick an example and step through the conversion. Watch the quantifiers
          move to the front, getting renamed or flipped as they pass a negation.
        </p>
        <PrenexNormalFormDemo />
        <DeepDive title="Prenex normal form" accentColor="blue">
          <p>
            Any first-order formula can be converted to <strong>prenex normal form</strong>:
            all quantifiers at the front, followed by a quantifier-free body. This requires
            renaming variables to avoid capture and flipping quantifiers when moving past
            negations (&not;&forall;x becomes &exist;x&not;).
          </p>
          <p>
            <strong>Key insight:</strong> Prenex form separates the quantifier prefix (the
            &quot;structure&quot; of a formula) from the matrix (the propositional core).
            The prefix pattern (&forall;&exist;&forall;...) determines the formula&apos;s
            complexity in the arithmetical hierarchy.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Predicate logic adds variables, predicates, and quantifiers to propositional logic.</li>
          <li>Quantifier order matters: &forall;&exist; and &exist;&forall; are fundamentally different.</li>
          <li>Bound variables are placeholders; free variables make a formula into a relation.</li>
          <li>Prenex normal form puts all quantifiers first, revealing the formula&apos;s logical complexity.</li>
        </ul>
      </section>
    </LogicPageLayout>
  );
}
