import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ElectromagnetismIcon } from '@/components/shared/ModuleIcons';
import { ElectromagnetismRoom } from '@/components/Electromagnetism/Room/ElectromagnetismRoom';
import { ELECTROMAGNETISM_PAGES } from '@/lib/electromagnetism-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('electromagnetism'),
  description:
    'Push charges about and watch their field, wire up circuits, drop a magnet down a copper pipe, crank a generator, and shake an electron until it gives off light.',
  keywords: [
    'electromagnetism',
    'electric field',
    'Coulomb’s law',
    'Gauss’s law',
    'electric potential',
    'capacitor',
    'Ohm’s law',
    'circuit simulator',
    'magnetic field',
    'Biot–Savart law',
    'Lorentz force',
    'Van Allen belts',
    'cyclotron',
    'magnetic domains',
    'hysteresis',
    'Ampère’s law',
    'Faraday’s law',
    'Lenz’s law',
    'electric motor',
    'transformer',
    'eddy currents',
    'Maxwell’s equations',
    'electromagnetic waves',
    'polarisation',
    'antenna',
    'phased array',
    'Poynting vector',
    'magnetism and relativity',
  ],
  ...moduleShareMetadata('electromagnetism'),
};

export default function ElectromagnetismOverview() {
  return (
    <ModuleOverviewLayout
      name="Electromagnetism"
      route="/electromagnetism"
      accentColor="purple"
      icon={<ElectromagnetismIcon size={64} />}
      pages={ELECTROMAGNETISM_PAGES}
      room={<ElectromagnetismRoom />}
    >
      <p className="text-lg text-foreground/80">
        How do charges that never touch push one another? The answer is a field that fills the space between them, and it has a life of its own: it carries energy, it takes time to change, and shaken hard enough it breaks away and travels off as light. This module follows that field from rubbed amber to radio, through{' '}
        <strong>{demoCount(getModule('electromagnetism'))} interactive demonstrations</strong>.
      </p>
      <p className="mt-3 text-lg text-foreground/80">
        Lay charge on a table with your finger. Bend a wire in space and see its magnetism bend with it. Build a circuit, drop a magnet down a copper pipe, crank a generator until the lamps glow. Then fill a tank with waves, paint mirrors in it, and steer a beam from aerials that never move. Every field on these pages is worked out as you watch.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        See also: <ModuleLink href="/vector-calculus">Vector Calculus</ModuleLink> for flux, circulation, div and curl, <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for forces and motion,{' '}
        <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for what light does as a wave, <ModuleLink href="/relativity">Relativity</ModuleLink> for the theory that grew out of these equations,{' '}
        <ModuleLink href="/quantum-mechanics">Quantum Mechanics</ModuleLink> for charges inside atoms, <ModuleLink href="/yang-mills">Yang–Mills and the Mass Gap</ModuleLink> for the fields that were modelled on this one, and <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> for taking signals and waves apart.
      </p>
    </ModuleOverviewLayout>
  );
}
