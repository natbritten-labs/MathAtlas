import React from 'react';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GraphToClauses } from '@/components/ColoringPlane/Proof/GraphToClauses';
import { StepTheProof } from '@/components/ColoringPlane/Proof/StepTheProof';
import { CheckTheCertificate } from '@/components/ColoringPlane/Proof/CheckTheCertificate';

export const metadata: Metadata = {
  title: 'How a SAT Solver Proves a Graph Cannot Be Colored | Coloring the Plane | MathAtlas',
  description: 'Turn a coloring problem into true-or-false demands, step through a complete proof that three colors fail, and check a certificate line by line.',
};

export default function HowASolverProvesItPage() {
  return (
    <ColoringThePlanePageLayout slug="how-a-solver-proves-it">
      <Opening title="How a Solver Proves It">
        Finding a coloring is easy to check: look at every edge. How do you check that there is none? A solver has to leave a trail that someone else can follow.
      </Opening>

      <Part
        title="A Graph as a List of Demands"
        intro={<>A SAT solver deals only in switches that are on or off, and demands about them. Press a point to see the demands it creates.</>}
        demo={<GraphToClauses />}
        minHeight={820}
      >
        <Prose>SAT is short for satisfiability: can all the demands be satisfied together? <ModuleLink href="/computational-complexity/satisfiability">Satisfiability</ModuleLink> explains why so many problems can be put this way, and why nobody expects a method that is always fast.</Prose>
      </Part>

      <Part
        title="A Whole Proof, Step by Step"
        intro={<>Guess when you must, follow what is forced, and take back the last guess when you are stuck. When there are no guesses left to take back, the proof is complete.</>}
        demo={<StepTheProof />}
        minHeight={900}
      >
        <Fact kind="Fact">
          Colors are interchangeable. If a graph with a triangle has a <em>k</em>-coloring, it has one in which the corners of that triangle have colors 1, 2 and 3 in any order you name. Fixing them saves searching the same thing again under other names: six times over with three colors, and 24 times with four.
        </Fact>
        <Drawer title="What modern solvers add">
          <p>When the search gets stuck, a clause-learning solver asks which of its guesses were to blame, and writes down a new demand: not that combination again. The demand prunes the rest of the search, often by a great deal. The solver can also jump back past guesses that had nothing to do with the clash, and start over from the top while keeping what it has learned.</p>
          <p>That is how the solver on these pages works. It is a few hundred lines long. The ones used for research are the product of thirty years of work and are far faster.</p>
        </Drawer>
      </Part>

      <Part
        title="Trust the Certificate, Not the Solver"
        intro={<>Each line below is a demand the solver learned. A separate and much simpler program goes through them. Damage the list and see whether it notices.</>}
        demo={<CheckTheCertificate />}
        minHeight={900}
      >
        <Prose>A solver is a complicated program and may have bugs. A checker is short enough to read, and some have been proved correct themselves. A. K. Malek reports in a preprint of 2026 that the refutation of four colors for the 510-point graph has also been checked in Lean.</Prose>
      </Part>

      <Closing
        points={[
          <>Coloring a graph becomes a list of demands on true-or-false switches.</>,
          <>A search that takes back every guess is a proof that nothing works.</>,
          <>A certificate lets a simple program confirm the work of a complicated one.</>,
        ]}
      >
        <ModuleLink href="/computational-complexity/satisfiability">Satisfiability</ModuleLink>, <ModuleLink href="/proof-techniques/proofs-and-computers">Proofs and Computers</ModuleLink>, and <ModuleLink href="/four-color-theorem/computer-assisted-proof">Computer-Assisted Proof</ModuleLink>.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
