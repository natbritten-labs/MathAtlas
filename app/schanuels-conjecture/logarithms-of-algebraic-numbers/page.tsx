import React from 'react';
import type { Metadata } from 'next';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { WhichLogsAreNew } from '@/components/SchanuelsConjecture/Logarithms/WhichLogsAreNew';
import { WebOfRelations } from '@/components/SchanuelsConjecture/Logarithms/WebOfRelations';
import { LogsOnATorus } from '@/components/SchanuelsConjecture/Logarithms/LogsOnATorus';

export const metadata: Metadata = {
  title: 'Baker’s Theorem on Logarithms | Schanuel’s Conjecture | MathAtlas',
  description: 'Which logarithms are really new? Find links between log 2, log 3 and log 5, see why Baker’s theorem stops at linear ones, and let three dials draw a shape.',
};

export default function LogarithmsPage() {
  return (
    <SchanuelsConjecturePageLayout slug="logarithms-of-algebraic-numbers">
      <Opening title="Logarithms of Algebraic Numbers">
        Turn the exponential function round. If <i>e<sup>z</sup></i> is a simple number like 2 or 3, how are the different values of z related to one another?
      </Opening>

      <Part
        title="Which Logarithms Are New?"
        intro={<>Log 6 is log 2 + log 3, so it tells you nothing new. Type some fractions and sort their logarithms.</>}
        demo={<WhichLogsAreNew />}
        minHeight={900}
      >
        <Fact kind="Theorem" name="Alan Baker, 1966">
          If logarithms of algebraic numbers have no linear link with fraction coefficients, then they, together with the number 1, have no linear link with algebraic coefficients.
        </Fact>
        <Prose>For two logarithms this is the Gelfond–Schneider theorem in other words. Baker received a Fields Medal in 1970, largely for this work.</Prose>
      </Part>

      <Part
        title="The Web of Possible Links"
        intro={<>Draw every link that log 2, log 3 and log 5 could satisfy as a line or a curve. The logarithms themselves are one point. Zoom in and see whether anything goes through it.</>}
        demo={<WebOfRelations />}
        minHeight={980}
      >
        <Prose>
          Baker’s theorem is about sums. It says nothing about products such as log 2 · log 3. The full statement for logarithms, that independent ones are linked by no polynomial at all, is a special case of Schanuel’s conjecture. It follows from the Lean proof released in December 2026, which has been re-checked independently and is not yet refereed.
        </Prose>
      </Part>

      <Part
        title="Three Dials"
        intro={<>Give each number a dial that turns at a speed equal to its logarithm, and plot the three angles together. The shape you get shows how many of the speeds are free.</>}
        demo={<LogsOnATorus />}
        minHeight={940}
      >
        <Drawer title="Why the path fills a shape of the right dimension">
          <p>Leopold Kronecker showed in 1884 that a straight path on a torus comes close to every point exactly when its speeds have no linear link with whole-number coefficients. Each such link confines the path to parallel sheets and lowers the dimension by one.</p>
          <p>So the picture measures the rational rank of the three logarithms: the number of them left when every one that is a fraction-weighted sum of the others is removed. This is the number <i>n</i> in Schanuel’s conjecture.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Links between logarithms with fraction coefficients come from factoring, and nothing else.</>,
          <>Baker’s theorem extends this to algebraic coefficients. Any sum of logarithms of algebraic numbers with algebraic coefficients is 0 or transcendental.</>,
          <>Links that multiply logarithms together are beyond every refereed theorem. The Lean proof of 2026 covers them.</>,
        ]}
      >
        <ModuleLink href="/diophantine-approximation/linear-forms-in-logarithms">Linear Forms in Logarithms</ModuleLink> for how far from 0 such sums must stay, and <ModuleLink href="/number-theory/unique-factorisation">Unique Factorisation</ModuleLink>.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
