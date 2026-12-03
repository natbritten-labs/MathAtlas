'use client';
import { DeepDive } from '@/components/shared/DeepDive';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { EquipotentialMapDemo } from '@/components/Electromagnetism/EquipotentialMapDemo';
import { GradientRelationDemo } from '@/components/Electromagnetism/GradientRelationDemo';
import { ParallelPlateDemo } from '@/components/Electromagnetism/ParallelPlateDemo';

export default function ElectricPotentialPage() {
  return (
    <ElectromagnetismPageLayout slug="electric-potential">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Electric Potential</h2>
        <p className="text-foreground/80 mb-4">Voltage turns the electric field into a landscape of hills and valleys. Charges roll downhill, and the field arrows point the way down.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Equipotential Map</h2>
        <p className="text-foreground/80 mb-4">Choose a preset, or pick + or &minus; and click to place charges; hover to read the voltage. Notice that contour lines always cross field lines at right angles.</p>
        <EquipotentialMapDemo />
        <DeepDive title="Equipotential Map" accentColor="purple">
          <p>The <strong>electric potential</strong> V is a scalar field whose negative gradient gives the electric field: E = -&nabla;V. Equipotential surfaces are perpendicular to field lines everywhere. Working with V rather than E simplifies many problems because scalars are easier to add than vectors.</p>
          <p>Contour lines of constant voltage are always perpendicular to electric field lines. Place charges and see both simultaneously.</p>
          <p><strong>Key insight:</strong> No work is done moving a charge along an equipotential. Work is only done moving across equipotentials, which is why E is perpendicular to them.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">The Gradient Relationship</h2>
        <p className="text-foreground/80 mb-4">Switch between the 2D Contour View and the 3D Surface View. The field arrows always point downhill, along the steepest drop in voltage.</p>
        <GradientRelationDemo />
        <DeepDive title="The Gradient Relationship" accentColor="purple">
          <p>E = -&nabla;V means the electric field points in the direction of steepest voltage decrease. On a 3D potential surface, the field arrows point &quot;downhill.&quot;</p>
          <p><strong>Key insight:</strong> The gradient relationship turns a vector problem (find E) into a scalar problem (find V, then differentiate). This is a massive simplification for complex charge distributions.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Parallel Plate Capacitor</h2>
        <p className="text-foreground/80 mb-4">Adjust the plate separation d and the charge Q. Between the plates the field stays nearly uniform, and the voltage falls steadily from one plate to the other.</p>
        <ParallelPlateDemo />
        <DeepDive title="Parallel Plate Capacitor" accentColor="purple">
          <p>Two parallel plates with opposite charges create a nearly uniform electric field between them. The voltage drops linearly from one plate to the other. Capacitance C = &epsilon;A/d stores energy U = &frac12;CV&sup2;.</p>
          <p><strong>Key insight:</strong> Capacitors store energy in the electric field itself. Doubling the voltage quadruples the stored energy. This is why capacitors are essential in electronics.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>E = -&nabla;V: the field is the negative gradient of the potential.</li>
          <li>Equipotentials are perpendicular to field lines; no work is done along them.</li>
          <li>Capacitors store energy in the electric field: U = &frac12;CV&sup2;.</li>
        </ul>
      </section>
    </ElectromagnetismPageLayout>
  );
}
