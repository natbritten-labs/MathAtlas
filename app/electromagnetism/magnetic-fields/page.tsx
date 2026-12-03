'use client';
import { DeepDive } from '@/components/shared/DeepDive';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { WireMagneticFieldDemo } from '@/components/Electromagnetism/WireMagneticFieldDemo';
import { CurrentLoopFieldDemo } from '@/components/Electromagnetism/CurrentLoopFieldDemo';
import { LorentzForceDemo } from '@/components/Electromagnetism/LorentzForceDemo';

export default function MagneticFieldsPage() {
  return (
    <ElectromagnetismPageLayout slug="magnetic-fields">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Magnetic Fields</h2>
        <p className="text-foreground/80 mb-4">Moving charges make magnetic fields, and magnetic fields steer moving charges. Unlike electric field lines, magnetic field lines always close into loops.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Wire Magnetic Field</h2>
        <p className="text-foreground/80 mb-4">Slide the current from into the page to out of it. The field circles the wire, strongest close in, and flips direction when the current reverses.</p>
        <WireMagneticFieldDemo />
        <DeepDive title="Wire Magnetic Field" accentColor="purple">
          <p>Moving charges and currents create <strong>magnetic fields</strong>. Unlike electric fields, magnetic field lines always form closed loops -- there are no magnetic monopoles. The force on a moving charge in a magnetic field is perpendicular to both the velocity and the field: F = qv &times; B, the <strong>Lorentz force</strong>.</p>
          <p>A current-carrying wire creates a B-field that circles around it, following the right-hand rule. The strength falls off as B = &mu;&#x2080;I/(2&pi;r).</p>
          <p><strong>Key insight:</strong> The circular field pattern around a wire is a direct consequence of Ampere&apos;s law. Reversing the current reverses the field direction.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Current Loop Field</h2>
        <p className="text-foreground/80 mb-4">Adjust the current and the loop radius, and watch the on-axis field graph. Far from the loop the field falls off as 1/z&sup3;, just like a bar magnet.</p>
        <CurrentLoopFieldDemo />
        <DeepDive title="Current Loop Field" accentColor="purple">
          <p>A circular current loop creates a field pattern identical to a <strong>magnetic dipole</strong> -- just like a bar magnet. The field on the axis has a clean formula, and far away it falls off as 1/r&sup3;.</p>
          <p><strong>Key insight:</strong> All magnetism in matter comes from current loops at the atomic scale (orbiting electrons, spin). There are no fundamental magnetic charges.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Lorentz Force</h2>
        <p className="text-foreground/80 mb-4">Launch a + or &minus; charge, then change its speed and the field strength B. The orbit grows or shrinks but the speed never changes; tick E-field to see the particle drift.</p>
        <LorentzForceDemo />
        <DeepDive title="Lorentz Force" accentColor="purple">
          <p>A charged particle in a uniform magnetic field follows a circular orbit. The Lorentz force F = qv &times; B is always perpendicular to the velocity, so it changes direction but not speed. The cyclotron radius r = mv/(qB) depends on mass, speed, charge, and field strength.</p>
          <p><strong>Key insight:</strong> The magnetic force does no work (it is always perpendicular to velocity). It steers particles without changing their energy. This is the principle behind cyclotrons, mass spectrometers, and the aurora.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Currents create B-fields; the right-hand rule determines the direction.</li>
          <li>A current loop is a magnetic dipole; all magnetism in matter comes from atomic current loops.</li>
          <li>The Lorentz force (F = qv &times; B) curves particle paths without changing speed.</li>
        </ul>
      </section>
    </ElectromagnetismPageLayout>
  );
}
