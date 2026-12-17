'use client';

import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GodelNumberingDemo } from '@/components/Logic/GodelNumberingDemo';
import { SelfReferenceMachineDemo } from '@/components/Logic/SelfReferenceMachineDemo';
import { IncompletenessLandscapeDemo } from '@/components/Logic/IncompletenessLandscapeDemo';

export default function IncompletenessPage() {
  return (
    <LogicPageLayout slug="incompleteness">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Godel and Incompleteness
        </h2>
        <p className="text-foreground/80">
          In 1931 Kurt Godel showed that any consistent system strong enough for
          arithmetic has true statements it cannot prove. Here is how the trick
          works.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Godel Numbering</h2>
        <p className="text-foreground/80 mb-4">
          Pick a formula and watch each symbol become a prime raised to its code.
          Multiply them and one number encodes the whole formula.
        </p>
        <GodelNumberingDemo />
        <DeepDive title="Formulas as numbers" accentColor="blue">
          <p>
            In 1931, Kurt Godel proved one of the most profound results in mathematics:
            any consistent formal system powerful enough to express basic arithmetic contains
            true statements that cannot be proved within the system. This{' '}
            <strong>incompleteness theorem</strong> shattered the hope that mathematics could
            be completely formalized.
          </p>
          <p>
            Godel&apos;s first insight: formulas are just strings of symbols, and strings can
            be encoded as numbers. Each symbol gets a code, and a formula becomes a sequence
            of codes, which is then packed into a single number using prime factorization.
            This allows arithmetic to &quot;talk about&quot; its own formulas.
          </p>
          <p>
            <strong>Key insight:</strong> Godel numbering is an injective encoding of formulas
            as natural numbers. Since arithmetic can reason about natural numbers, it can
            indirectly reason about its own syntax -- the key to self-reference.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">The Self-Reference Machine</h2>
        <p className="text-foreground/80 mb-4">
          Step through the five stages that build a sentence G saying &quot;G is
          not provable.&quot;
        </p>
        <SelfReferenceMachineDemo />
        <DeepDive title="The Godel sentence" accentColor="blue">
          <p>
            Godel&apos;s second insight: using Godel numbering, one can construct a sentence G
            that effectively says &quot;G is not provable.&quot; If G were provable, it would
            be false (since it says it isn&apos;t provable) -- contradicting consistency. So G
            is not provable. But then G is true! There is a true sentence that the system
            cannot prove.
          </p>
          <p>
            <strong>Key insight:</strong> The construction is analogous to the liar paradox
            (&quot;this sentence is false&quot;) but replaces &quot;false&quot; with
            &quot;not provable.&quot; Truth and provability diverge: there exist true but
            unprovable statements.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">The Incompleteness Landscape</h2>
        <p className="text-foreground/80 mb-4">
          Click a theory to see whether it is complete, decidable, and
          axiomatizable. Notice where adding multiplication tips arithmetic into
          incompleteness.
        </p>
        <IncompletenessLandscapeDemo />
        <DeepDive title="Where incompleteness starts" accentColor="blue">
          <p>
            Not all theories are incomplete. Propositional logic and Presburger arithmetic
            (natural numbers with addition but no multiplication) are decidable and complete.
            It is the combination of addition AND multiplication that creates enough expressive
            power for self-reference, and hence incompleteness.
          </p>
          <p>
            <strong>Key insight:</strong> Incompleteness is not a bug but a fundamental
            feature of sufficiently powerful formal systems. It tells us that mathematical
            truth transcends any particular formal system.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Godel numbering lets arithmetic encode and reason about its own formulas.</li>
          <li>Self-reference produces a true sentence that is not provable in the system.</li>
          <li>Incompleteness requires enough expressive power (addition + multiplication).</li>
          <li>Simple theories (propositional logic, Presburger) can be complete and decidable.</li>
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">
          See also: <ModuleLink href="/theory-of-computation/the-halting-problem">Theory of Computation: The Halting Problem</ModuleLink>, where the same
          diagonal argument shows that no program can decide which programs halt.
        </p>
      </section>
    </LogicPageLayout>
  );
}
