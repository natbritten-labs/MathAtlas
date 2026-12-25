import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { AskAboutANumber } from '@/components/SchanuelsConjecture/Consequences/AskAboutANumber';
import { GrowAFamily } from '@/components/SchanuelsConjecture/Consequences/GrowAFamily';
import { HowBigADenominator } from '@/components/SchanuelsConjecture/Consequences/HowBigADenominator';

export const metadata: Metadata = {
  title: 'What Would Follow: e + π, e^e, log π and More | Schanuel’s Conjecture | MathAtlas',
  description: 'Is e + π irrational? What about e to the e, π to the e or log π? Type any such number and see whether an old theorem settles it or Schanuel’s conjecture does.',
};

export default function WhatWouldFollowPage() {
  return (
    <SchanuelsConjecturePageLayout slug="what-would-follow">
      <Opening title="What Would Follow">
        Nobody expected <i>e</i> + π to be a fraction, but for a very long time nobody could prove that it is not. One conjecture settles it, along with almost every question of the same kind.
      </Opening>

      <Part
        title="Grow a Family"
        intro={<>Begin with <i>e</i> and π. Take powers and logarithms, and see which new numbers are free of all the ones you have.</>}
        demo={<GrowAFamily />}
        minHeight={820}
      >
        <Fact kind="If the conjecture holds">
          The five numbers <i>e</i>, π, log π, <i>e</i><sup>π</sup> and π<sup><i>e</i></sup> are algebraically independent.
        </Fact>
      </Part>

      <Part
        title="Ask about Any Number"
        intro={<>The tiles are colored by what is known. Press one to see the reason, or type a number of your own.</>}
        demo={<AskAboutANumber />}
        minHeight={860}
      >
        <Prose>
          In December 2026 OpenAI released a proof of the whole conjecture, with a Lean version that has been re-checked independently but is not yet refereed. The page <Link href="/schanuels-conjecture/where-it-stands" className={LINK}>Where It Stands</Link> says exactly which of these results it covers.
        </Prose>
        <Drawer title="How to choose the list">
          <p>To learn about a number, look at what stands inside its exponentials and logarithms. For π<sup><i>e</i></sup> = exp(<i>e</i>·log π) you need <i>e</i>·log π on the list. Its exponential is π<sup><i>e</i></sup>, which is new. To get log π on board you add it too, because its exponential is π, which was there already.</p>
          <p>Every list needs a proof that it is independent over the fractions, and that proof often uses what a shorter list has already shown. So the results come in a natural order.</p>
        </Drawer>
      </Part>

      <Part
        title="If It Were a Fraction"
        intro={<>Suppose that <i>e</i> + π were a fraction. How big would its denominator have to be?</>}
        demo={<HowBigADenominator />}
        minHeight={820}
      />

      <Closing
        points={[
          <>Schanuel’s conjecture makes <i>e</i> + π, <i>e</i>π, <i>e</i><sup><i>e</i></sup>, π<sup><i>e</i></sup> and log π all transcendental.</>,
          <>None of these five had even been proved irrational before 2026.</>,
          <>Digits can rule out small denominators, never all of them. A proof has to work with the exact number.</>,
        ]}
      >
        <ModuleLink href="/diophantine-approximation/irrationality-measures">Irrationality Measures</ModuleLink> for how well fractions can fit a number, and <ModuleLink href="/number-theory">Number Theory</ModuleLink>.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
