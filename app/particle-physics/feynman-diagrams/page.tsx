'use client';

import { ParticlePhysicsPageLayout } from '@/components/ParticlePhysics/ParticlePhysicsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FeynmanDiagramBuilder } from '@/components/ParticlePhysics/FeynmanDiagrams/FeynmanDiagramBuilder';
import { CommonProcessGallery } from '@/components/ParticlePhysics/FeynmanDiagrams/CommonProcessGallery';
import { VertexRuleExplorer } from '@/components/ParticlePhysics/FeynmanDiagrams/VertexRuleExplorer';
import { DiagramAnimator } from '@/components/ParticlePhysics/FeynmanDiagrams/DiagramAnimator';

export default function FeynmanDiagramsPage() {
  return (
    <ParticlePhysicsPageLayout slug="feynman-diagrams">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Language of Particle Physics
        </h2>
        <p className="text-foreground/80 mb-4">
          Every particle interaction can be drawn as a picture. Learn to read the lines and vertices
          of a Feynman diagram, then draw your own.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Feynman Diagram Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Click to place vertices, then click two vertices to connect them. Pick the propagator type
          first: fermion (solid), photon (wavy), gluon (coiled), W/Z (wavy), or Higgs (dashed).
        </p>
        <FeynmanDiagramBuilder />
        <DeepDive title="Feynman Diagram Builder" accentColor="rose">
          <p>
            Feynman diagrams are the visual language of quantum field theory. Invented by
            Richard Feynman in the 1940s, they represent particle interactions as pictures
            where each line and vertex encodes precise mathematical content. Straight lines
            are fermions, wavy lines are photons, coiled lines are gluons, and dashed lines
            are the Higgs.
          </p>
          <p>
            Build your own Feynman diagrams! Place vertices, then connect them with
            propagators. Choose from fermion (solid), photon (wavy), gluon (coiled),
            W/Z (wavy), or Higgs (dashed) line types.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Famous Processes
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the gallery with Prev and Next, from simple QED scattering to the Higgs
          discovery channel.
        </p>
        <CommonProcessGallery />
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Vertex Rules
        </h2>
        <p className="text-foreground/80 mb-4">
          Click any vertex to see which interaction it represents. Notice that every one is a fermion
          emitting or absorbing a boson.
        </p>
        <VertexRuleExplorer />
        <DeepDive title="Vertex Rules" accentColor="rose">
          <p>
            The Standard Model has a finite set of allowed vertices. Each vertex represents
            a fundamental interaction: a fermion emitting or absorbing a boson. Click any
            vertex to learn what it represents.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Diagram Animator
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a diagram and watch glowing dots travel along the lines. Slow it down with the speed
          slider to follow each particle through the vertex.
        </p>
        <DiagramAnimator />
        <DeepDive title="Diagram Animator" accentColor="rose">
          <p>
            Watch particles propagate through a Feynman diagram in real time. Glowing dots
            travel along propagator lines, showing the flow of particles through the interaction.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Line types encode particles</strong> — solid (fermion), wavy (photon/W/Z), coiled (gluon), dashed (Higgs)</li>
          <li><strong>Vertices are interactions</strong> — each vertex conserves charge, momentum, and quantum numbers</li>
          <li><strong>Internal lines are virtual</strong> — they represent quantum fluctuations, not real particles</li>
          <li><strong>Each diagram = a term in a sum</strong> — the full amplitude sums over all possible diagrams</li>
        </ul>
      </section>
    </ParticlePhysicsPageLayout>
  );
}
