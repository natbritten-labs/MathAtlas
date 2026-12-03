'use client';
import { DeepDive } from '@/components/shared/DeepDive';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { FluxCalculatorDemo } from '@/components/Electromagnetism/FluxCalculatorDemo';
import { SymmetricFieldDemo } from '@/components/Electromagnetism/SymmetricFieldDemo';
import { ConductorShieldingDemo } from '@/components/Electromagnetism/ConductorShieldingDemo';

export default function GaussLawPage() {
  return (
    <ElectromagnetismPageLayout slug="gauss-law">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Gauss&apos;s Law</h2>
        <p className="text-foreground/80 mb-4">Wrap any closed surface around a charge and count the field passing through it. The total depends only on the charge inside, never on the surface&apos;s shape.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Flux Calculator</h2>
        <p className="text-foreground/80 mb-4">Switch between a sphere, a cylinder, and a cube, and change Q. The flux stays Q/&epsilon;&#x2080; whichever surface you choose.</p>
        <FluxCalculatorDemo />
        <DeepDive title="Flux Calculator" accentColor="purple">
          <p><strong>Gauss&apos;s law</strong> relates the electric flux through a closed surface to the enclosed charge: &Phi; = ∮ E &middot; dA = Q/&epsilon;&#x2080;. The flux depends only on the enclosed charge, not on the surface shape. When combined with symmetry, Gauss&apos;s law determines the field from highly symmetric charge distributions in a single step.</p>
          <p>Choose a Gaussian surface -- sphere, cylinder, or cube -- and verify that the flux equals Q/&epsilon;&#x2080; regardless of shape. The surface only needs to enclose the charge.</p>
          <p><strong>Key insight:</strong> Gauss&apos;s law is a consequence of the inverse-square law. The 1/r&sup2; dependence of E exactly cancels the r&sup2; growth of the surface area, making the flux independent of radius.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Symmetric Field Computation</h2>
        <p className="text-foreground/80 mb-4">Pick a sphere, a line, or a plane, then step through the derivation with Back and Next. Compare how fast each field falls off: 1/r&sup2;, 1/r, or not at all.</p>
        <SymmetricFieldDemo />
        <DeepDive title="Symmetric Field Computation" accentColor="purple">
          <p>For a sphere of charge, an infinite line, or an infinite plane, symmetry forces E to be constant on the Gaussian surface. This reduces the flux integral to E &times; Area = Q/&epsilon;&#x2080;, giving E directly.</p>
          <p><strong>Key insight:</strong> Sphere &rarr; E &prop; 1/r&sup2;. Line &rarr; E &prop; 1/r. Plane &rarr; E = constant. The geometry determines how fast the field falls off.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Conductor Shielding</h2>
        <p className="text-foreground/80 mb-4">Switch between an internal charge, an external charge, and both. Watch charge gather on the conductor&apos;s surfaces so that no field survives inside the metal.</p>
        <ConductorShieldingDemo />
        <DeepDive title="Conductor Shielding" accentColor="purple">
          <p>Inside a conductor, E = 0 in electrostatic equilibrium. Charges redistribute on the surfaces to cancel any internal field. A hollow conductor shields its interior from external fields -- the <strong>Faraday cage</strong> effect.</p>
          <p><strong>Key insight:</strong> The Faraday cage works because charges on the conductor rearrange to exactly cancel the external field inside. This is why your car protects you from lightning.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Gauss&apos;s law: flux through any closed surface = Q<sub>enclosed</sub>/&epsilon;&#x2080;.</li>
          <li>Symmetry + Gauss&apos;s law determines E for spheres, lines, and planes.</li>
          <li>Conductors have E=0 inside and shield their interiors (Faraday cage).</li>
        </ul>
      </section>
    </ElectromagnetismPageLayout>
  );
}
