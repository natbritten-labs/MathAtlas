'use client';

import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ProofRuleCardsDemo } from '@/components/Logic/ProofRuleCardsDemo';
import { ProofTreeBuilderDemo } from '@/components/Logic/ProofTreeBuilderDemo';
import { ClassicProofsDemo } from '@/components/Logic/ClassicProofsDemo';

export default function NaturalDeductionPage() {
  return (
    <LogicPageLayout slug="natural-deduction">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Natural Deduction</h2>
        <p className="text-foreground/80">
          Natural deduction builds proofs as trees from a few rules, one pair for
          each connective. Browse the rules, then watch real proofs grow step by
          step.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Proof Rule Reference</h2>
        <p className="text-foreground/80 mb-4">
          Click a rule card to see what it needs and what it gives you. Each
          connective has an introduction rule (how to prove it) and an elimination
          rule (how to use it).
        </p>
        <ProofRuleCardsDemo />
        <DeepDive title="Introduction and elimination" accentColor="blue">
          <p>
            <strong>Natural deduction</strong> is a proof system that mirrors how mathematicians
            actually reason. Each logical connective has introduction and elimination rules.
            To prove A &rarr; B, assume A and derive B (introduction). Given A &rarr; B and A,
            conclude B (elimination / modus ponens). Proofs build tree-like structures from
            assumptions to conclusions.
          </p>
          <p>
            Natural deduction has a small set of rules, each tied to a connective. Introduction
            rules tell you how to prove a formula; elimination rules tell you how to use one.
            Together, they form a complete system for propositional logic.
          </p>
          <p>
            <strong>Key insight:</strong> The introduction/elimination pattern is deeply
            symmetric. In type theory, this symmetry corresponds to constructors and
            deconstructors -- the Curry-Howard correspondence between proofs and programs.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Proof Tree Builder</h2>
        <p className="text-foreground/80 mb-4">
          Pick a proof and step through it. The conclusion sits at the bottom, the
          tree grows upward, and assumptions are marked once a rule discharges
          them.
        </p>
        <ProofTreeBuilderDemo />
        <DeepDive title="Reading a proof tree" accentColor="blue">
          <p>
            A proof tree grows upward: the conclusion sits at the root (bottom), and each
            rule application adds premises as children. Assumptions appear as leaves. When a
            rule discharges an assumption (like &rarr;I), it is marked as used. Step through
            pre-built proofs to see the tree unfold.
          </p>
          <p>
            <strong>Key insight:</strong> A proof tree with no undischarged assumptions is
            a proof of a theorem -- a formula true in all interpretations. Open assumptions
            represent hypotheses that the conclusion depends on.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Classic Proofs Gallery</h2>
        <p className="text-foreground/80 mb-4">
          Choose a classic proof and step through it line by line. Notice which
          ones need reductio ad absurdum (RAA) to finish.
        </p>
        <ClassicProofsDemo />
        <DeepDive title="Classical and intuitionistic logic" accentColor="blue">
          <p>
            Some proofs are milestones of logic. The identity proof (p &rarr; p) is the simplest
            non-trivial derivation. Double negation elimination (&not;&not;p &rarr; p) requires
            the classical rule of reductio ad absurdum. The law of excluded middle
            (p &or; &not;p) is surprisingly tricky. Walk through each one.
          </p>
          <p>
            <strong>Key insight:</strong> Without the rule of reductio ad absurdum (proof
            by contradiction), you get intuitionistic logic, where p &or; &not;p and
            &not;&not;p &rarr; p are not provable. The choice of rules determines which
            logic you are working in.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Natural deduction has introduction and elimination rules for each connective.</li>
          <li>Proof trees grow upward from the conclusion, with assumptions as leaves.</li>
          <li>Discharging assumptions converts conditional proofs into theorems.</li>
          <li>Classical vs intuitionistic logic differs in whether contradiction-based rules are allowed.</li>
        </ul>
      </section>
    </LogicPageLayout>
  );
}
