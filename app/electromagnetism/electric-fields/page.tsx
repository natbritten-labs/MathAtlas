'use client';
import { DeepDive } from '@/components/shared/DeepDive';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { PointChargeFieldDemo } from '@/components/Electromagnetism/PointChargeFieldDemo';
import { ElectricFieldVectorDemo } from '@/components/Electromagnetism/ElectricFieldVectorDemo';
import { DipoleFieldDemo } from '@/components/Electromagnetism/DipoleFieldDemo';

export default function ElectricFieldsPage() {
  return (
    <ElectromagnetismPageLayout slug="electric-fields">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Electric Fields</h2>
        <p className="text-foreground/80 mb-4">Every charge reaches into the space around it. The electric field maps that reach: at each point it shows which way a test charge would be pushed, and how hard.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Point Charge Field Lines</h2>
        <p className="text-foreground/80 mb-4">Click the canvas to place charges (the Placing button flips the sign), or start from a preset. Notice that lines run from + to &minus; and never cross.</p>
        <PointChargeFieldDemo />
        <DeepDive title="Point Charge Field Lines" accentColor="purple">
          <p>The <strong>electric field</strong> E describes the force per unit charge at every point in space. A positive charge creates a field that points radially outward; a negative charge pulls the field inward. Multiple charges superpose: the total field is the vector sum of individual contributions. This is Coulomb&apos;s law in its field form.</p>
          <p>Field lines emanate from positive charges and terminate at negative charges. Their density indicates field strength. Place charges and watch the field pattern emerge from superposition.</p>
          <p><strong>Key insight:</strong> Field lines never cross. At any point, the field has a unique direction. The density of lines encodes the inverse-square law: twice the distance means one-quarter the field strength.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Electric Field Vector Plot</h2>
        <p className="text-foreground/80 mb-4">Pick a preset or click to add charges. Longer, brighter arrows mean a stronger field; try Two Positives and find the spot between them where the field cancels.</p>
        <ElectricFieldVectorDemo />
        <DeepDive title="Electric Field Vector Plot" accentColor="purple">
          <p>A vector plot shows the field as arrows at grid points. Each arrow&apos;s length and color encode the field magnitude. Add charges to see superposition in action.</p>
          <p><strong>Key insight:</strong> Superposition is linear: the field from multiple charges is the vector sum of individual fields. This makes electrostatics fundamentally tractable.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Dipole Field Explorer</h2>
        <p className="text-foreground/80 mb-4">Slide the separation d and watch two separate charges merge into one dipole pattern. Far away, the field fades as 1/r&sup3;, faster than a single charge.</p>
        <DipoleFieldDemo />
        <DeepDive title="Dipole Field Explorer" accentColor="purple">
          <p>An electric <strong>dipole</strong> is a pair of equal and opposite charges. Far from the dipole, the field falls off as 1/r&sup3; and depends on the dipole moment p = qd. Adjust the separation to see the transition from two distinct charges to a unified dipole pattern.</p>
          <p><strong>Key insight:</strong> Most neutral objects (molecules, antennas) have dipole moments. The 1/r&sup3; far-field pattern is universal for dipoles and dominates at large distances.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Electric fields point away from positive charges and toward negative charges.</li>
          <li>Superposition: the total field is the vector sum of individual contributions.</li>
          <li>Dipoles produce fields that fall off as 1/r&sup3; at large distances.</li>
        </ul>
      </section>
    </ElectromagnetismPageLayout>
  );
}
