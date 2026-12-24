import React from 'react';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SurvivingColorings } from '@/components/ColoringPlane/Finite/SurvivingColorings';
import { PiecesThatDisagree } from '@/components/ColoringPlane/Finite/PiecesThatDisagree';
import { BuildAGraph } from '@/components/ColoringPlane/Finite/BuildAGraph';

export const metadata: Metadata = {
  title: 'A Finite Piece Decides: the de Bruijn–Erdős Theorem | Coloring the Plane | MathAtlas',
  description: 'If every finite piece of the plane can be colored with k colors, so can the plane. See why, where the axiom of choice comes in, and build graphs of your own.',
};

export default function AFinitePieceDecidesPage() {
  return (
    <ColoringThePlanePageLayout slug="a-finite-piece-decides">
      <Opening title="A Finite Piece Decides">
        The plane has infinitely many points. Even so, if some number of colors is too few for it, there is a finite set of points that proves it. Nicolaas de Bruijn and Paul Erdős published this in 1951.
      </Opening>

      <Part
        title="How Colorings Die Out"
        intro={<>Points are added one at a time. Every coloring of the points so far is a dot in the tree, and it branches when the next point can take more than one color.</>}
        demo={<SurvivingColorings />}
        minHeight={820}
      >
        <Fact kind="Theorem" name="de Bruijn and Erdős, 1951">
          Let <em>k</em> be a whole number. If every finite set of points in the plane can be colored with <em>k</em> colors, then the whole plane can. So if <em>k</em> colors are not enough, some finite set of points already shows it.
        </Fact>
      </Part>

      <Part
        title="Fitting the Pieces Together"
        intro={<>Suppose every finite piece has a coloring. The colorings may contradict each other. How do you get one coloring for everything?</>}
        demo={<PiecesThatDisagree />}
        minHeight={820}
      >
        <Drawer title="Where the axiom of choice comes in">
          <p>For a list of points, first, second, third and so on, the demo is the whole proof: settle the points in order, and at each one keep a color that infinitely many pieces agree on. The plane cannot be listed. It has too many points. To make the same choice for all of them at once, the proof uses a form of the <ModuleLink href="/set-theory/axiom-of-choice">axiom of choice</ModuleLink>.</p>
          <p>The direction used in practice needs nothing of the kind. If a finite graph in the plane cannot be colored with four colors, then neither can the plane, because a coloring of the plane would color the graph.</p>
        </Drawer>
      </Part>

      <Part
        title="Build a Graph"
        intro={<>Ring a point, aim, and add its neighbor one unit away. Copying the whole picture and turning it is the quickest way to make edges nobody planned.</>}
        demo={<BuildAGraph />}
        minHeight={900}
      >
        <Prose>Read the answers carefully. If your graph needs four colors, so does the plane. If it can be done in three, you have learned something about your graph and nothing about the plane. And if a solver gives up, you have learned nothing at all.</Prose>
      </Part>

      <Closing
        points={[
          <>If k colors fail for the plane, they fail for a finite set of points.</>,
          <>An uncolorable finite graph is a proof. A colorable one is not.</>,
          <>For the whole plane, putting the finite colorings together takes a form of the axiom of choice.</>,
        ]}
      >
        <ModuleLink href="/set-theory/axiom-of-choice">The Axiom of Choice</ModuleLink>, <ModuleLink href="/ramsey-theory">Ramsey Theory</ModuleLink> for other finite versions of infinite statements, and <ModuleLink href="/graph-theory/coloring">Graph Coloring</ModuleLink>.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
