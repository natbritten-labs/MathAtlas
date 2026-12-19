import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { TheQuestion } from '@/components/Functions/Logarithms/TheQuestion';
import { SlideRule } from '@/components/Functions/Logarithms/SlideRule';
import { BriggsRoots } from '@/components/Functions/Logarithms/BriggsRoots';
import { MultiplyByAdding } from '@/components/Functions/Logarithms/MultiplyByAdding';

export const metadata: Metadata = {
  title: 'Logarithms | Functions and Their Graphs | MathAtlas',
  description:
    'A logarithm answers “how many times do I multiply?” Use a working slide rule, multiply with a table by adding, and find logarithms by square roots the way Henry Briggs did.',
};

export default function LogarithmsPage() {
  return (
    <Lesson
      slug="logarithms"
      intro={
        <p>
          10 × 10 × 10 is 1000. Turn that round and ask: how many tens do you have to multiply to make 1000? The answer, 3, is the logarithm of 1000. That is all a logarithm is. For
          three and a half centuries this one idea was how the world did its hard sums.
        </p>
      }
    >
      <DemoSection
        title="The Question a Logarithm Answers"
        lead="How many times must you multiply by the base to get from 1 to x? Choose a base and move x."
        demo={<TheQuestion />}
        minHeight={660}
      >
        <Result>log x to base b is the power that b must be raised to in order to give x. It is the inverse of the function b to the power x.</Result>
        <Prose>
          The graph rises for ever and gets flatter all the time. In base 10, going from 1 to 10 raises it by 1, and so does going all the way from 100,000 to 1,000,000. The base e
          version, written ln, is the one that calculus prefers.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Multiplying by Adding"
        lead="Multiplying 1000 by 100 adds the noughts: 3 + 2 = 5. With logarithms the same trick works for every number. Type any two."
        demo={<MultiplyByAdding />}
        minHeight={540}
      >
        <Formula>log(ab) = log a + log b</Formula>
        <Formula>log(a/b) = log a − log b</Formula>
        <Formula>
          log(a<sup>n</sup>) = n log a
        </Formula>
        <Prose>
          John Napier, a Scottish landowner, published the first logarithms in 1614, to spare astronomers and navigators their long multiplications. Henry Briggs, a professor in
          London, travelled to meet him, and they agreed that it would be handier to build them on the number 10.
        </Prose>
      </DemoSection>

      <DemoSection
        title="A Working Slide Rule"
        lead="Mark numbers along a stick at distances given by their logarithms. Slide one stick along another and you add distances, which multiplies the numbers."
        demo={<SlideRule />}
        minHeight={820}
      >
        <Prose>
          William Oughtred put two such scales side by side in the 1620s, and engineers carried slide rules until pocket calculators replaced them in the 1970s. On the C and D scales the
          gap from 1 to 2 is as long as the gap from 2 to 4 or from 4 to 8. Equal distances are equal multiplications.
        </Prose>
      </DemoSection>

      <DemoSection
        title="How Briggs Filled the Tables"
        lead="Somebody had to work the logarithms out in the first place. Take square roots and watch two numbers creep towards 1."
        demo={<BriggsRoots />}
        minHeight={660}
      >
        <Deeper title="Fourteen places, by hand">
          <p>
            Briggs’s <em>Arithmetica Logarithmica</em> of 1624 gave the logarithms of the numbers from 1 to 20,000 and from 90,000 to 100,000, to fourteen decimal places. He did not take
            fifty square roots for each. Only primes need finding directly, since the rest follow by adding, and he had clever shortcuts for filling gaps by differences.
          </p>
          <p>
            The missing stretch in the middle was supplied by the Dutch publisher Adriaan Vlacq in 1628, to ten places. Tables descended from that work were in everyday use until
            computers arrived.
          </p>
        </Deeper>
      </DemoSection>

      <Takeaways
        points={[
          'The logarithm of x is the power the base needs to make x.',
          'Logarithms turn multiplying into adding, dividing into subtracting, and powers into multiplying.',
          'A logarithm grows extremely slowly: in base 10, it goes up by 1 each time x is multiplied by 10.',
          'A slide rule multiplies because its scales are marked out by logarithms.',
        ]}
        see={
          <>
            <LessonLink to="log-scales">Log Scales</LessonLink>, <LessonLink to="exponential-growth">Exponential Growth</LessonLink>,{' '}
            <ModuleLink href="/information-theory">Information Theory</ModuleLink>, where logarithms measure surprise, and{' '}
            <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink>, for what replaced the slide rule.
          </>
        }
      />
    </Lesson>
  );
}
