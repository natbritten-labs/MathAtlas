'use client';
import { DeepDive } from '@/components/shared/DeepDive';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { PoyntingVectorDemo } from '@/components/Electromagnetism/PoyntingVectorDemo';
import { LCCircuitDemo } from '@/components/Electromagnetism/LCCircuitDemo';
import { StandingWavesDemo } from '@/components/Electromagnetism/StandingWavesDemo';

export default function ApplicationsPage() {
  return (
    <ElectromagnetismPageLayout slug="applications">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Energy and Applications</h2>
        <p className="text-foreground/80 mb-4">Electromagnetic fields carry energy. Follow where it flows, watch it slosh back and forth in a circuit, and see it pile up in a standing wave.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Poynting Vector</h2>
        <p className="text-foreground/80 mb-4">Switch between Radiating Source and Current in Wire. For the antenna, energy flows outward; for the wire, it flows in from the surrounding fields.</p>
        <PoyntingVectorDemo />
        <DeepDive title="Poynting Vector" accentColor="purple">
          <p>Electromagnetic fields carry energy. The <strong>Poynting vector</strong> S = (1/&mu;&#x2080;)(E &times; B) describes the direction and rate of energy flow. LC circuits oscillate energy between electric and magnetic forms. Standing waves create fixed patterns used in lasers and microwave ovens.</p>
          <p>The Poynting vector shows how energy flows through electromagnetic fields. For a radiating source, energy flows outward. For a current-carrying wire, energy flows inward from the fields into the wire.</p>
          <p><strong>Key insight:</strong> Energy does not flow through wires — it flows through the electromagnetic fields surrounding them. The wire guides the fields; the fields carry the energy.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">LC Circuit Oscillation</h2>
        <p className="text-foreground/80 mb-4">Adjust the inductance L and capacitance C. Watch energy swap between the capacitor&apos;s electric field and the inductor&apos;s magnetic field, and how the frequency changes.</p>
        <LCCircuitDemo />
        <DeepDive title="LC Circuit Oscillation" accentColor="purple">
          <p>An <strong>LC circuit</strong> oscillates energy between the electric field of the capacitor and the magnetic field of the inductor at frequency f = 1/(2&pi;&radic;LC). It is the electromagnetic analogue of a mass on a spring.</p>
          <p><strong>Key insight:</strong> LC circuits are the basis of radio tuning. By adjusting L or C, you change the resonant frequency, selecting which radio station you receive.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Standing Waves</h2>
        <p className="text-foreground/80 mb-4">Slide the wavelength and watch two opposing waves add up to a standing wave. The nodes stay put, half a wavelength apart.</p>
        <StandingWavesDemo />
        <DeepDive title="Standing Waves" accentColor="purple">
          <p>Two counter-propagating waves create a <strong>standing wave</strong> with fixed nodes and antinodes. Nodes are spaced &lambda;/2 apart. Standing waves are essential in laser cavities, microwave ovens, and musical instruments.</p>
          <p><strong>Key insight:</strong> In a microwave oven, standing waves create hot spots (antinodes) and cold spots (nodes). The rotating turntable moves food through both to heat it evenly.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The Poynting vector S = (1/&mu;&#x2080;)(E &times; B) describes electromagnetic energy flow.</li>
          <li>LC circuits oscillate energy between E and B fields at a natural frequency.</li>
          <li>Standing waves have fixed nodes and antinodes, used in lasers and microwave ovens.</li>
        </ul>
      </section>
    </ElectromagnetismPageLayout>
  );
}
