import React from 'react';
import type { Metadata } from 'next';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { AlmostWhole } from '@/components/SchanuelsConjecture/Hunting/AlmostWhole';
import { LeanTheLattice } from '@/components/SchanuelsConjecture/Hunting/LeanTheLattice';
import { RelationHunter } from '@/components/SchanuelsConjecture/Hunting/RelationHunter';

export const metadata: Metadata = {
  title: 'Hunting for Relations with Lattices | Schanuel’s Conjecture | MathAtlas',
  description: 'Run a real lattice search for polynomial relations between e and π with up to 150 digits. Learn to tell a true relation from a false alarm like e to the π root 163.',
};

export default function HuntingForRelationsPage() {
  return (
    <SchanuelsConjecturePageLayout slug="hunting-for-relations">
      <Opening title="Hunting for Relations">
        If <i>e</i> and π did satisfy some equation, could you find it? A computer can search through more whole numbers than you could ever list, and it can tell you honestly how far it looked.
      </Opening>

      <Part
        title="The Relation Hunter"
        intro={<>Give it some numbers. It looks for whole-number coefficients that make their sum, or a polynomial in them, equal to 0.</>}
        demo={<RelationHunter />}
        minHeight={1060}
      >
        <Fact kind="What the hunt proves">
          If the straightened lattice has no short vector, then no relation with small coefficients exists. This is a theorem about the numbers, not only about the digits. A small sum is never a proof that a relation holds.
        </Fact>
        <Prose>
          Searches like this one have found true formulas that were proved afterwards. For <i>e</i> and π they have only ever found larger and larger false alarms, which is what you expect if the two are free of each other.
        </Prose>
      </Part>

      <Part
        title="Almost Whole"
        intro={<>The most famous false alarm of all is <i>e</i><sup>π√163</sup>. Look at the whole family.</>}
        demo={<AlmostWhole />}
        minHeight={880}
      >
        <Drawer title="Why 163, and an April Fool">
          <p>There is a function j that takes the value −640320<sup>3</sup> at a point belonging to 163. Its power series begins with 1/q + 744, where q = −<i>e</i><sup>−π√163</sup>, and all later terms are tiny. So <i>e</i><sup>π√163</sup> is close to 640320<sup>3</sup> + 744.</p>
          <p>In April 1975 Martin Gardner told the readers of <i>Scientific American</i> that the number had been proved whole. It was a joke. No computation was needed to see through it, because Gelfond had shown decades earlier that numbers of this kind are transcendental.</p>
        </Drawer>
      </Part>

      <Part
        title="Straighten a Lattice"
        intro={<>The engine behind the hunter works with grids of dots. Here is its smallest case, with one number and two arrows.</>}
        demo={<LeanTheLattice />}
        minHeight={880}
      />

      <Closing
        points={[
          <>A lattice search gives a suspect and a proved bound at the same time.</>,
          <>The coefficients of false alarms grow steadily with the number of digits. A true relation stays the same.</>,
          <>No search, however long, can prove that two numbers are independent.</>,
        ]}
      >
        <ModuleLink href="/cryptography">Cryptography</ModuleLink>, where short vectors in lattices are the hard problem, and <ModuleLink href="/diophantine-approximation">Diophantine Approximation</ModuleLink>.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
