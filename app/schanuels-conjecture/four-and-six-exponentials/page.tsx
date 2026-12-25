import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { FillTheGrid } from '@/components/SchanuelsConjecture/Exponentials/FillTheGrid';
import { TurnTheRay } from '@/components/SchanuelsConjecture/Exponentials/TurnTheRay';
import { WholeTogether } from '@/components/SchanuelsConjecture/Exponentials/WholeTogether';

export const metadata: Metadata = {
  title: 'Four and Six Exponentials | Schanuel’s Conjecture | MathAtlas',
  description: 'If 2 to the t and 3 to the t are both whole, must t be whole? With a third base it is a theorem from the 1960s. With two it is the four exponentials conjecture.',
};

export default function FourAndSixExponentialsPage() {
  return (
    <SchanuelsConjecturePageLayout slug="four-and-six-exponentials">
      <Opening title="Four and Six Exponentials">
        If 2<sup>t</sup> and 3<sup>t</sup> are both whole numbers, must t be a whole number? It sounds like a school exercise, and it is far beyond one.
      </Opening>

      <Part
        title="Whole at the Same Time"
        intro={<>Let 2<sup>t</sup> be 2, 3, 4 and so on, and see how close 3<sup>t</sup> comes to a whole number.</>}
        demo={<WholeTogether />}
        minHeight={840}
      />

      <Part
        title="Fill the Grid"
        intro={<>Behind this question is a small table. Multiply each x by each y and take the exponential. Try to make every entry algebraic.</>}
        demo={<FillTheGrid />}
        minHeight={840}
      >
        <Fact name="Six exponentials, Lang and Ramachandra, 1960s">
          If x<sub>1</sub>, x<sub>2</sub> are independent over the fractions, and so are y<sub>1</sub>, y<sub>2</sub>, y<sub>3</sub>, then at least one of the six numbers exp(x<sub>i</sub>y<sub>j</sub>) is transcendental.
        </Fact>
        <Prose>
          The four exponentials conjecture says the same with only two y numbers. It is one of the consequences of Schanuel’s conjecture that the 2026 Lean proof covers directly. The label is the same: re-checked independently, not yet refereed. See <Link href="/schanuels-conjecture/where-it-stands" className={LINK}>Where It Stands</Link>.
        </Prose>
        <Drawer title="From the table to whole powers">
          <p>Take x = 1 and t, and y = log 2, log 3 and log 5. The six entries are 2, 3, 5, 2<sup>t</sup>, 3<sup>t</sup> and 5<sup>t</sup>. If t is not a fraction, both lists are independent, so the six cannot all be algebraic, and in particular not all whole. So t is a fraction, and a fraction t with 2<sup>t</sup> whole must be a whole number.</p>
          <p>The proof builds an auxiliary function with a great many zeros, like the proof of Gelfond and Schneider. With 2 × 3 entries the count of zeros just wins. With 2 × 2 it just fails, and no one found a way to push it through.</p>
        </Drawer>
      </Part>

      <Part
        title="Turn the Ray"
        intro={<>Here is the same question as geometry. Each pair of whole numbers gives a point (log m, log n). When can a line through the origin meet two of them?</>}
        demo={<TurnTheRay />}
        minHeight={860}
      />

      <Closing
        points={[
          <>With three bases such as 2, 3 and 5, all three powers are whole only when t is. This is a theorem.</>,
          <>With two bases it is a case of the four exponentials conjecture, which follows from Schanuel’s.</>,
          <>Near misses get as close as you like, so no search can decide the question.</>,
        ]}
      >
        <ModuleLink href="/diophantine-approximation/linear-forms-in-logarithms">Linear Forms in Logarithms</ModuleLink> for sums of logarithms that come close to 0.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
