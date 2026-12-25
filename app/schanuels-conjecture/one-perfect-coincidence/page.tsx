import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DragTheExponent } from '@/components/SchanuelsConjecture/Coincidence/DragTheExponent';
import { TheAlgebraicSky } from '@/components/SchanuelsConjecture/Coincidence/TheAlgebraicSky';
import { HuntACoincidence } from '@/components/SchanuelsConjecture/Coincidence/HuntACoincidence';

export const metadata: Metadata = {
  title: 'One Perfect Coincidence: e, π and Euler’s Identity | Schanuel’s Conjecture | MathAtlas',
  description: 'e to the power πi is exactly −1. Is that the only surprise? Steer the exponent, fly among the algebraic numbers, and rank the near misses.',
};

export default function OnePerfectCoincidencePage() {
  return (
    <SchanuelsConjecturePageLayout slug="one-perfect-coincidence">
      <Opening title="One Perfect Coincidence">
        The number <i>e</i> comes from growth and π comes from circles, yet <i>e</i><sup>π<i>i</i></sup> = −1 exactly. Schanuel’s conjecture says, roughly, that nothing else like this is waiting to be found.
      </Opening>

      <Part
        title="Steer the Exponent"
        intro={<>Drag <i>z</i>. Moving up turns <i>e<sup>z</sup></i> round the circle, and moving sideways makes it grow or shrink.</>}
        demo={<DragTheExponent />}
        minHeight={820}
      >
        <Fact kind="Euler’s identity"><i>e</i><sup>π<i>i</i></sup> + 1 = 0</Fact>
        <Prose>
          The same function gives every simple angle a simple point. That is one fact seen from many sides. The question is whether there are others, not connected with this one, that nobody has noticed.
        </Prose>
      </Part>

      <Part
        title="The Algebraic Sky"
        intro={<>A number is algebraic if it is a root of some polynomial with whole-number coefficients, such as x<sup>2</sup> − 2. Here are the simplest ones, up to two hundred thousand of them. Pinch, scroll or use the buttons to fly.</>}
        demo={<TheAlgebraicSky />}
        minHeight={920}
      >
        <Prose>
          Every other number is called transcendental. The stars are packed so closely that every patch of sky contains infinitely many, and still <i>e</i> and π sit in the gaps between them. Edmund Harriss, Katherine Stange and Steve Trettel studied pictures like this one in 2020 and called them starscapes.
        </Prose>
      </Part>

      <Part
        title="Hunt for a Coincidence"
        intro={<>Write down everything you can with a few symbols from <i>e</i>, π, 2 and 3. Some results come very close to a whole number. Is that a sign of something?</>}
        demo={<HuntACoincidence />}
        minHeight={900}
      >
        <Prose>
          The best with three symbols is <i>e</i><sup>π</sup> − π = 19.99909…, a well-known curiosity with no known reason behind it. A near miss proves nothing. An exact hit would need an explanation, and Schanuel’s conjecture says which exact hits can happen at all.
        </Prose>
        <Drawer title="What the conjecture says, in one sentence">
          <p>Take <i>n</i> numbers with no fraction-weighted sum of them equal to zero (other than the empty one). Look at those numbers together with their exponentials, 2<i>n</i> numbers in all. The conjecture says that at least <i>n</i> of the 2<i>n</i> are completely free of each other: no polynomial equation with whole-number coefficients links them.</p>
          <p>Stephen Schanuel stated it in the 1960s, and Serge Lang printed it in a book in 1966. In December 2026 OpenAI released a proof written in the Lean proof language. The proof has been re-checked independently and is not yet refereed. The details are in <Link href="/schanuels-conjecture/where-it-stands" className={LINK}>Where It Stands</Link>.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <><i>e</i><sup>π<i>i</i></sup> = −1 is exact, and fractions of a full turn give a whole family of exact values.</>,
          <>Algebraic numbers are the roots of whole-number polynomials. They crowd every part of the plane, but <i>e</i> and π are not among them.</>,
          <>Near misses such as <i>e</i><sup>π</sup> − π ≈ 20 turn up about as often as luck predicts.</>,
        ]}
      >
        <ModuleLink href="/complex-analysis/functions">Complex Functions</ModuleLink> for the exponential of a complex number, and <Link href="/great-problems" className={LINK}>The Great Problems</Link> for where this one sits among the others.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
