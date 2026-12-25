import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { HowManySolutions } from '@/components/SchanuelsConjecture/Deciding/HowManySolutions';
import { TameAndWild } from '@/components/SchanuelsConjecture/Deciding/TameAndWild';
import { ZeroTest } from '@/components/SchanuelsConjecture/Deciding/ZeroTest';

export const metadata: Metadata = {
  title: 'Deciding Real Exponentials: Tarski’s Question | Schanuel’s Conjecture | MathAtlas',
  description: 'Can a computer decide every statement about real numbers with exponentials? Tarski asked, and Macintyre and Wilkie showed that Schanuel’s conjecture says yes.',
};

export default function DecidingRealExponentialsPage() {
  return (
    <SchanuelsConjecturePageLayout slug="deciding-real-exponentials">
      <Opening title="Deciding Real Exponentials">
        Alfred Tarski found a method that settles every question about real numbers with + and ×. Then he asked whether it still works when you add <i>e</i><sup>x</sup>. The answer hangs on Schanuel’s conjecture.
      </Opening>

      <Part
        title="Is It Exactly Zero?"
        intro={<>Every such method needs one thing first. Given a number like the ones below, it must be able to tell whether it is 0.</>}
        demo={<ZeroTest />}
        minHeight={960}
      >
        <Drawer title="Richardson’s procedure">
          <p>Daniel Richardson described a full version of this test in 1997, in a paper called <i>How to recognize zero</i>. It handles all numbers that you can build from fractions with arithmetic, roots, exponentials and logarithms. Whenever it stops, its answer is right. That it always stops was proved only on the assumption of Schanuel’s conjecture.</p>
          <p>The test on this page is much smaller. It rewrites the number with the rules for powers, square roots, exponentials and logarithms, and it does not look for hidden algebraic links between different logarithms. So for log(2 + √3) + log(2 − √3), which is 0, it gives up.</p>
        </Drawer>
      </Part>

      <Part
        title="Proving How Many Solutions"
        intro={<>Does <i>e</i><sup>x</sup> = cx have a solution? Cut the line into pieces and prove something about each.</>}
        demo={<HowManySolutions />}
        minHeight={1000}
      />

      <Part
        title="Tame and Wild"
        intro={<>Why is there any hope at all? Because the real exponential is tame. Look at the shadow that a curve casts on a line.</>}
        demo={<TameAndWild />}
        minHeight={820}
      >
        <Fact name="Angus Macintyre and Alex Wilkie, 1996">
          If Schanuel’s conjecture is true for real numbers, then there is a computer program that decides every statement about the real numbers with +, ×, &lt; and <i>e</i><sup>x</sup>.
        </Fact>
        <Prose>
          The OpenAI paper of December 2026, which is not yet refereed, combines this theorem with its proof of the conjecture to answer Tarski’s question with yes. The Lean check covers the conjecture but not this last step, so the answer rests on both. <Link href="/schanuels-conjecture/where-it-stands" className={LINK}>Where It Stands</Link> has the details.
        </Prose>
        <Drawer title="Why only the real numbers">
          <p>Over the complex numbers the exponential repeats, because <i>e</i><sup>2πi</sup> = 1. That is the wildness of sine again. The numbers z with <i>e</i><sup>z</sup> = 1 are the multiples of 2πi, and with their help you can pick out the whole numbers. By the theorems of Gödel, Church and Turing no program can decide every statement about whole numbers. So for the complex exponential the answer to Tarski’s question is no, whatever becomes of Schanuel’s conjecture.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>To decide statements about exponentials you must be able to recognize 0.</>,
          <>Digits can prove that a number is not 0, and exact rules can prove that it is. Schanuel’s conjecture promises that a full search of both kinds ends.</>,
          <>The real exponential is tame. The complex one is not.</>,
        ]}
      >
        <ModuleLink href="/model-theory">Model Theory</ModuleLink>, <ModuleLink href="/logic">Logic</ModuleLink>, and <ModuleLink href="/skolem-problem/continuous-and-other-cousins">Continuous and Other Cousins</ModuleLink>, where the same conjecture helps with systems that change in time.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
