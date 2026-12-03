'use client';

import { SymmetryPageLayout } from '@/components/Symmetry/SymmetryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FriezeGroupExplorerDemo } from '@/components/Symmetry/FriezePatterns/FriezeGroupExplorerDemo';
import { FriezeBuilderDemo } from '@/components/Symmetry/FriezePatterns/FriezeBuilderDemo';
import { FriezeSymmetryDetectorDemo } from '@/components/Symmetry/FriezePatterns/FriezeSymmetryDetectorDemo';

export default function FrizePatternsPage() {
  return (
    <SymmetryPageLayout slug="frieze-patterns">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Frieze Patterns
        </h2>
        <p className="text-foreground/80">
          Borders on buildings, fences, and ribbons repeat in one direction. However wild the motif,
          every such pattern has one of just seven kinds of symmetry.
        </p>
      </section>

      {/* Demo 1 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Seven Frieze Groups
        </h2>
        <p className="text-foreground/80 mb-4">
          Compare the seven rows. Each starts from the same lopsided motif, so every difference you
          see comes from the symmetries applied.
        </p>
        <FriezeGroupExplorerDemo />
        <DeepDive title="Frieze Patterns" accentColor="cyan">
          <p>
            A <strong>frieze pattern</strong> is a pattern that repeats in one direction -- think of
            decorative borders on buildings, fences, or ribbons. Despite the infinite variety of
            possible motifs, there are exactly <strong>7 distinct frieze groups</strong>, classified
            by which combinations of translation, rotation, reflection, and glide reflection they possess.
          </p>
          <p>
            This result is a beautiful theorem in crystallography: no matter how complex the repeating
            border pattern, its symmetry must fall into one of precisely seven categories.
          </p>
        </DeepDive>
        <DeepDive title="The Seven Frieze Groups" accentColor="cyan">
          <p>
            All seven frieze groups displayed simultaneously using the same asymmetric motif. Each row
            shows how a different combination of symmetries transforms the motif. Notice how the same
            base shape produces dramatically different patterns depending on which symmetries are applied.
          </p>
          <p>
            <strong>Key insight:</strong> The 7 groups form a hierarchy. Every frieze pattern has
            translation symmetry (p1). Adding horizontal reflection gives p11m, adding a 180° rotation
            gives p2, and so on. The most symmetric group, p2mm, has all four types of symmetry.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Frieze Pattern Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Draw a motif in the dashed box, then pick a frieze group. The overlaid mirror lines, glide
          axes, and rotation centers show how each copy relates to the original.
        </p>
        <FriezeBuilderDemo />
        <DeepDive title="Frieze Pattern Builder" accentColor="cyan">
          <p>
            Draw your own motif and select a frieze group to see your design tiled along a strip.
            The symmetry elements -- mirror lines, glide axes, and rotation centers -- are overlaid
            so you can see exactly how each copy relates to the original.
          </p>
          <p>
            <strong>Key insight:</strong> A glide reflection is a reflection followed by a translation
            along the reflection axis. Like a translation it has no fixed points, yet it is not
            equal to any single translation, rotation, or reflection — it is a genuinely new,
            fourth kind of plane isometry. Glide reflections are responsible for
            the &quot;footprint&quot; pattern: left, right, left, right...
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Identify the Frieze Group
        </h2>
        <p className="text-foreground/80 mb-4">
          Name the group for each pattern, then press Next Pattern. Ask in turn: vertical mirrors?
          Horizontal mirror? 180° rotation? Glide reflection?
        </p>
        <FriezeSymmetryDetectorDemo />
        <DeepDive title="Identify the Frieze Group" accentColor="cyan">
          <p>
            Test your understanding by identifying which of the 7 frieze groups each pattern belongs to.
            Use the decision tree: Does it have vertical reflection? Horizontal reflection? 180° rotation?
            Glide reflection? These yes/no questions uniquely determine the group.
          </p>
          <p>
            <strong>Key insight:</strong> The classification algorithm is a binary decision tree.
            First check for vertical mirrors, then horizontal mirrors, then 180° rotations, then
            glide reflections. At most 3 questions suffice to identify any frieze group uniquely.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-cyan-50 to-teal-50 dark:from-cyan-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Exactly 7 frieze groups</strong> -- every repeating border pattern belongs to one of them
          </li>
          <li>
            <strong>Four types of isometry</strong> -- translation, 180° rotation, reflection, and glide reflection
          </li>
          <li>
            <strong>Glide reflections</strong> -- reflect then slide, giving the left-right footprint pattern
          </li>
          <li>
            <strong>Decision tree classification</strong> -- at most 3 yes/no questions identify the group
          </li>
        </ul>
      </section>
    </SymmetryPageLayout>
  );
}
