import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { ChainTracer } from '@/components/Functions/Composing/ChainTracer';
import { WhichOrder } from '@/components/Functions/Composing/WhichOrder';
import { OverAndOver } from '@/components/Functions/Composing/OverAndOver';

export const metadata: Metadata = {
  title: 'Composing Functions | Functions and Their Graphs | MathAtlas',
  description:
    'Feed the output of one function into another. Trace a value through both, find out when the order matters, and apply a function to its own output again and again.',
};

export default function ComposingPage() {
  return (
    <Lesson
      slug="composing-functions"
      intro={
        <p>
          Put on socks, then shoes. The result is different the other way round. Functions can be done one after another too, with the output of the first becoming the input of the
          second, and most complicated formulas are short chains of simple ones.
        </p>
      }
    >
      <DemoSection
        title="Which Discount First?"
        lead="A shop has a sale on and you have a coupon. Try both orders."
        demo={<WhichOrder />}
        minHeight={600}
      >
        <Deeper title="When do two changes like these commute?">
          <p>
            Two functions commute when the order makes no difference. Each change here is a straight line, x → mx + c. Do one and then the other in both orders, compare, and the
            slopes always match. The constants match when
          </p>
          <Formula>c₁(m₂ − 1) = c₂(m₁ − 1)</Formula>
          <p>
            If neither slope is 1, each line leaves exactly one number alone, its fixed point c/(1 − m), and the condition says that the two fixed points are the same. Two percentage
            changes both leave 0 alone, so they commute. A coupon leaves nothing alone, so it only commutes with another coupon, or with doing nothing.
          </p>
        </Deeper>
      </DemoSection>

      <DemoSection
        title="Following a Value Through"
        lead="Drag the yellow input and follow the dashed trail. Change the order, or type functions of your own."
        demo={<ChainTracer />}
        minHeight={820}
      >
        <Result>(f ∘ g)(x) = f(g(x)). The function written nearest to x acts first.</Result>
        <Prose>
          The chain only works for inputs that g accepts and whose outputs f accepts. Put √x on the outside and x − 2 on the inside, and nothing below 2 gets through.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Over and Over"
        lead="What if a function is fed its own output? Press cosine on a calculator again and again and the display stops changing. Other functions are less peaceful."
        demo={<OverAndOver />}
        minHeight={820}
      >
        <Prose>
          The rule (x + 2/x)/2 homes in on the square root of 2, and it does it fast: an old recipe for square roots, known to Heron of Alexandria. The two rules of the form rx(1 − x)
          are the same curve at different heights. At 3.2 the values alternate, and at 3.9 they never settle down at all. That behaviour is called chaos, and{' '}
          <ModuleLink href="/fractals/bifurcation">Fractals: Bifurcation</ModuleLink> maps every case in between.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'f(g(x)) means: do g first, then give its output to f.',
          'The order usually matters. Two multiplications can be swapped, and so can two additions, but one of each usually cannot.',
          'A chain breaks wherever the first output is something the second function does not accept.',
          'Repeating a function can settle to a fixed point, fall into a cycle, run away, or wander for ever.',
        ]}
        see={
          <>
            <LessonLink to="inverse-functions">Inverse Functions</LessonLink>, the links that undo a chain, <ModuleLink href="/set-theory">Set Theory</ModuleLink> for functions
            between any kinds of things, and <ModuleLink href="/cycles-and-chaos">Cycles and Chaos</ModuleLink> for repeated rules in economies.
          </>
        }
      />
    </Lesson>
  );
}
