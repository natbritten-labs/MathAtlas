'use client';

import { ModelTheoryPageLayout } from '@/components/ModelTheory/ModelTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { QEDenseLinearOrders } from '@/components/ModelTheory/QuantifierElimination/QEDenseLinearOrders';
import { AlgebraicallyClosedFields } from '@/components/ModelTheory/QuantifierElimination/AlgebraicallyClosedFields';
import { DefinableSetsGallery } from '@/components/ModelTheory/QuantifierElimination/DefinableSetsGallery';

export default function QuantifierEliminationPage() {
  return (
    <ModelTheoryPageLayout slug="quantifier-elimination">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Quantifier Elimination
        </h2>
        <p className="text-foreground/80">
          Some theories let you erase every &quot;there exists&quot; and &quot;for all&quot; and
          lose nothing. Watch formulas about orders and polynomials shrink to plain conditions you
          can check at a glance.
        </p>
      </section>

      {/* Demo 1: QE for Dense Linear Orders */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          QE in Dense Linear Orders
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a formula about the order, then press Next Step to eliminate its quantifier.
          Compare the original and current forms side by side until no quantifier is left.
        </p>
        <QEDenseLinearOrders />
        <DeepDive title="Quantifier Elimination" accentColor="emerald">
          <p>
            A theory T has <strong>quantifier elimination</strong> (QE) if every first-order
            formula is equivalent, modulo T, to a quantifier-free formula. This is an
            extraordinarily powerful property: it means that every definable set is a Boolean
            combination of atomic formulas, making the &quot;geometry&quot; of the theory
            completely transparent.
          </p>
          <p>
            The theory of <strong>dense linear orders without endpoints</strong> (DLO) has QE:
            the key idea is that between any two elements there is always another, and there is
            no first or last element. These axioms are strong enough to eliminate every quantifier.
            The theory of <strong>algebraically closed fields</strong> (ACF) of a given
            characteristic also has QE, by Chevalley&apos;s theorem. Tarski proved that
            <strong> real closed fields</strong> have QE as well.
          </p>
          <p>
            When a theory has QE, questions about arbitrary first-order definable sets reduce to
            questions about atomic formulas -- equalities, inequalities, and polynomial conditions.
            This makes decidability, definability, and geometric reasoning dramatically simpler.
          </p>
          <p>
            <strong>Key insight:</strong> In DLO, every quantifier can be eliminated because
            the density axiom (between any two elements there is another) and the no-endpoints
            axiom provide enough flexibility to rewrite quantified formulas as quantifier-free
            conditions on the remaining variables.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Algebraically Closed Fields */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          QE in Algebraically Closed Fields
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a linear, quadratic, or cubic equation, set its coefficients with the sliders, and
          step through the elimination. Notice that the final condition mentions only the
          coefficients.
        </p>
        <AlgebraicallyClosedFields />
        <DeepDive title="QE in Algebraically Closed Fields" accentColor="emerald">
          <p>
            <strong>Key insight:</strong> In ACF, the existence of roots is guaranteed by the
            axioms. The formula &exist;x(ax&sup2; + bx + c = 0) does not need a discriminant
            test -- it simplifies to the condition that the polynomial is non-trivial, because
            every non-constant polynomial over an algebraically closed field has a root.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Definable Sets Gallery */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Definable Sets and QE
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between Quantifier-Free Definable and First-Order Definable for each theory.
          Highlighted sets need quantifiers; in theories with QE, the two lists match.
        </p>
        <DefinableSetsGallery />
        <DeepDive title="Definable Sets and QE" accentColor="emerald">
          <p>
            <strong>Key insight:</strong> Quantifier elimination collapses the hierarchy of
            definable sets. Without QE, adding quantifiers can define genuinely new sets. With
            QE, the quantifier-free formulas already capture everything first-order logic can
            express, making the definable sets transparent and tractable.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A theory has QE if every formula is equivalent to a quantifier-free one.</li>
          <li>Dense linear orders have QE, thanks to density and no endpoints.</li>
          <li>Algebraically closed fields have QE, because roots always exist.</li>
          <li>With QE, every definable set is built from atomic formulas.</li>
        </ul>
      </section>
    </ModelTheoryPageLayout>
  );
}
