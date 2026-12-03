'use client';
import { DeepDive } from '@/components/shared/DeepDive';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { AmperesLawDemo } from '@/components/Electromagnetism/AmperesLawDemo';
import { FaradayInductionDemo } from '@/components/Electromagnetism/FaradayInductionDemo';
import { LenzsLawDemo } from '@/components/Electromagnetism/LenzsLawDemo';

export default function AmpereFaradayPage() {
  return (
    <ElectromagnetismPageLayout slug="ampere-faraday">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Ampere&apos;s and Faraday&apos;s Laws</h2>
        <p className="text-foreground/80 mb-4">Currents make magnetic fields, and changing magnetic fields make electric ones. These two laws are how electricity and magnetism feed each other.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Ampere&apos;s Law</h2>
        <p className="text-foreground/80 mb-4">Pick a loop position to enclose different wires. Only the wires inside the loop count toward the line integral of B; the ones outside drop out.</p>
        <AmperesLawDemo />
        <DeepDive title="Ampere&apos;s Law" accentColor="purple">
          <p><strong>Ampere&apos;s law</strong> says that the circulation of B around a closed loop equals &mu;&#x2080; times the enclosed current. <strong>Faraday&apos;s law</strong> says that a changing magnetic flux induces an electric field: EMF = -d&Phi;/dt. Together, they describe how electric and magnetic fields create each other.</p>
          <p>Draw an Amperian loop around current-carrying wires. Only the enclosed current contributes to the line integral of B. Wires outside the loop are irrelevant.</p>
          <p><strong>Key insight:</strong> Ampere&apos;s law is the magnetic analogue of Gauss&apos;s law. Just as enclosed charge determines electric flux, enclosed current determines magnetic circulation.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Faraday&apos;s Induction</h2>
        <p className="text-foreground/80 mb-4">Change the magnet speed and watch the induced current in the coil. Faster motion means a faster change in flux, and a larger EMF.</p>
        <FaradayInductionDemo />
        <DeepDive title="Faraday&apos;s Induction" accentColor="purple">
          <p>A changing magnetic flux through a loop induces an EMF. Move a bar magnet toward a coil and watch the induced current flow. Faster motion means larger EMF.</p>
          <p><strong>Key insight:</strong> Faraday&apos;s law is the basis of electric generators, transformers, and wireless charging. It converts mechanical motion into electrical energy.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Lenz&apos;s Law</h2>
        <p className="text-foreground/80 mb-4">Switch between Magnet Approaching and Magnet Retreating. The induced current always pushes back: it repels an approaching magnet and pulls on a retreating one.</p>
        <LenzsLawDemo />
        <DeepDive title="Lenz&apos;s Law" accentColor="purple">
          <p><strong>Lenz&apos;s law</strong> determines the direction of the induced current: it always opposes the change in flux. An approaching magnet is repelled; a retreating magnet is attracted. Nature resists changes in magnetic flux.</p>
          <p><strong>Key insight:</strong> Lenz&apos;s law is a consequence of energy conservation. If the induced current aided the change instead of opposing it, you could create energy from nothing.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Ampere: ∮ B &middot; dl = &mu;&#x2080; I<sub>enclosed</sub> — currents create circulating B.</li>
          <li>Faraday: EMF = -d&Phi;/dt — changing flux induces an electric field.</li>
          <li>Lenz: induced currents oppose the change — a consequence of energy conservation.</li>
        </ul>
      </section>
    </ElectromagnetismPageLayout>
  );
}
