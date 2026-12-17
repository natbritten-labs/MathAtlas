import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { BetaReductionDemo } from '@/components/TheoryOfComputation/LambdaCalculus/BetaReductionDemo';
import { EvaluationOrderDemo } from '@/components/TheoryOfComputation/LambdaCalculus/EvaluationOrderDemo';
import { SkiDemo } from '@/components/TheoryOfComputation/LambdaCalculus/SkiDemo';

export const metadata: Metadata = {
  title: 'The Lambda Calculus | Theory of Computation | MathAtlas',
  description:
    'Type λ-terms and watch β-reduction step by step with the redex highlighted: Church numerals and booleans, the Y combinator producing recursion, Ω with no normal form, normal against applicative order, and every term rewritten in S, K and I.',
};

const LINK = 'text-module hover:underline';

export default function LambdaCalculusPage() {
  return (
    <TheoryOfComputationPageLayout slug="lambda-calculus">
      <PageHeader title="The Lambda Calculus" theme="teal">
        <p>
          Alonzo Church’s λ-calculus has three kinds of expression: a variable x; a function λx.M, which takes x and returns M; and an application M N, a function applied to an
          argument. There is one rule of computation, β-reduction: (λx.M) N becomes M with N put in place of x. There are no numbers, no truth values and no loops. All of them can
          be built from functions, and with them every computable function.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Reduce a Term"
          theme="teal"
          description={
            <p>
              Pick a term or type your own. The yellow part is the redex, the application about to be reduced. Step through MULT 2 3 and watch two Church numerals become six;
              watch Y g unfold into g (g (g …)); and watch Ω turn into itself.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <BetaReductionDemo />
        </ClientOnly>
        <Formula>(λx.M) N → M[x := N] &nbsp;&nbsp;&nbsp; n = λf x.f(f(⋯ f(x))) with n copies of f</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The Church numeral n is the function that applies its first argument n times. Then PLUS m n = λf x.m f (n f x) applies f n times and then m more, and MULT m n = λf.m (n
          f) repeats “apply f n times” m times. TRUE = λx y.x picks its first argument and FALSE = λx y.y its second, so IF b t e is just b t e. Subtraction is harder: Stephen
          Kleene, then Church’s student, found how to define the predecessor, by counting up pairs, in 1932. Y = λf.(λx.f (x x))(λx.f (x x)) satisfies Y g = g (Y g), so Y F
          hands F a copy of itself to call; FACT = Y (λr n.ISZERO n 1 (MULT n (r (PRED n)))) is factorial, recursion without names.
        </p>
        <DeepDive title="From a logic to a calculus" accentColor="teal">
          <p>
            Church introduced λ-notation in “A set of postulates for the foundation of logic” (Annals of Mathematics, 1932 and 1933), as part of a system for the foundations of
            mathematics. In 1935 his students Kleene and J. Barkley Rosser proved that system inconsistent (“The inconsistency of certain formal logics”). The part that survived,
            the pure calculus of functions, became a model of computation: Church’s 1936 paper “An unsolvable problem of elementary number theory” defined a function to be
            effectively calculable if it is λ-definable, and proved that whether a term has a normal form cannot be decided by any λ-definable function. It was the first published
            undecidability result of its kind, a few months ahead of Turing’s.
          </p>
          <p>
            Y is usually credited to Haskell Curry, as the “paradoxical combinator”, so named because it comes from the logical paradoxes he was analysing. Turing gave another fixed-point combinator, Θ, in 1937. The
            λ-calculus later became the core of programming languages: Lisp (John McCarthy, 1958) borrowed its λ, and ML and Haskell are typed λ-calculi.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Which Redex First?"
          theme="teal"
          description={
            <p>
              Normal order reduces the leftmost, outermost redex: apply functions before evaluating their arguments. Applicative order evaluates arguments first. The table runs
              both on each term; teal bars are normal order, violet applicative, rose means no normal form was reached.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <EvaluationOrderDemo />
        </ClientOnly>
        <Theorem name="Church and Rosser, 1936" accent="teal">
          If a term M reduces to N₁ and also to N₂, then there is a term P to which both N₁ and N₂ reduce.
        </Theorem>
        <Proof label="Consequence: a term has at most one normal form" accent="teal">
          <p>
            Suppose M reduces to normal forms N₁ and N₂. By the theorem both reduce to a common P. But a normal form contains no redex, so the only reduction from it is the empty
            one: N₁ = P and N₂ = P, up to renaming bound variables. So N₁ = N₂, whatever order of reduction reached them. This is why, wherever both orders finish in the table, they reach the same term.
          </p>
        </Proof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The theorem says the order of reduction cannot change the answer, only whether it is found and how fast. Normal order always finds a normal form if one exists (the
          standardisation theorem, in the form proved by Curry and Robert Feys in 1958), which is why K 1 Ω gives 1 in two steps under normal order and never under applicative
          order. Applicative order can be faster, as when an argument is used twice. Programming languages choose: most evaluate arguments first, as applicative order does;
          Haskell is lazy, closer to normal order, and shares the evaluated argument so its work is not repeated.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="No Variables Needed"
          theme="teal"
          description={
            <p>
              Every λ-term can be written with three combinators and no variables at all. The page translates your term into S, K and I, applies it to the letters a, b, c, and
              reduces with three rewriting rules. The answer matches β-reduction of the original.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <SkiDemo />
        </ClientOnly>
        <Formula>I x → x &nbsp;&nbsp;&nbsp; K x y → x &nbsp;&nbsp;&nbsp; S x y z → x z (y z)</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Moses Schönfinkel introduced these combinators in a 1920 Göttingen lecture, published in 1924 as “Über die Bausteine der mathematischen Logik” (“On the building blocks of
          mathematical logic”), and Haskell Curry rediscovered and developed them from 1930 as combinatory logic. I is not even needed, since S K K x → K x (K x) → x. The price of
          removing variables is size: translations can grow quickly, as the counts show. A machine that only rewrites S and K is as powerful as any Turing machine, another member
          of the family in{' '}
          <Link href="/theory-of-computation/the-church-turing-thesis" className={LINK}>
            The Church–Turing Thesis
          </Link>
          .
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>The λ-calculus has variables, functions and application, and one rule, β-reduction: (λx.M) N → M[x := N].</li>
          <li>Numbers, booleans, pairs and arithmetic are all functions: the Church numeral n applies its argument n times.</li>
          <li>Y g = g (Y g) gives recursion without names; Ω reduces to itself and has no normal form.</li>
          <li>By the Church–Rosser theorem a normal form, if any, is unique; normal order always finds it, applicative order may loop where normal order does not.</li>
          <li>S and K alone, with no variables, can express every λ-term and so every computable function.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/universal-machines" className={LINK}>
            Universal Machines
          </Link>{' '}
          for programs as data, <ModuleLink href="/homotopy-type-theory">Homotopy Type Theory</ModuleLink> for typed λ-calculi as foundations,{' '}
          <ModuleLink href="/category-theory">Category Theory</ModuleLink>, and <ModuleLink href="/logic">Logic</ModuleLink>.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
