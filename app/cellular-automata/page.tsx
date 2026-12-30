import type { Metadata } from 'next';
import { AutomataRoom } from '@/components/CellularAutomata/Room/AutomataRoom';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { CellularAutomataIcon } from '@/components/shared/ModuleIcons';
import { demoCount, getModule } from '@/lib/modules';
import { CELLULAR_AUTOMATA_PAGES } from '@/lib/cellular-automata-config';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('cellular-automata'),
  description:
    'Cellular automata, hands on: an unlimited Game of Life, a computer made of gliders, Rule 30, sandpiles, self-copying loops, lattice gases, Lenia and neural automata.',
  keywords: [
    'cellular automata',
    'Conway’s Game of Life',
    'Hashlife',
    'glider gun',
    'Life logic gates',
    'Rule 30',
    'Rule 110',
    'abelian sandpile',
    'self-organised criticality',
    'Langton’s loops',
    'von Neumann self-replication',
    'Langton’s ant',
    'Garden of Eden',
    'Margolus neighbourhood',
    'billiard-ball computer',
    'lattice gas',
    'FHP model',
    'Nagel–Schreckenberg model',
    'excitable media',
    'forest fire model',
    'Lenia',
    'neural cellular automata',
    'edge of chaos',
  ],
  ...moduleShareMetadata('cellular-automata'),
};

export default function CellularAutomataOverview() {
  return (
    <ModuleOverviewLayout
      name="Cellular Automata"
      route="/cellular-automata"
      accentColor="amber"
      icon={<CellularAutomataIcon size={64} />}
      pages={CELLULAR_AUTOMATA_PAGES}
      room={<AutomataRoom />}
    >
      <p className="text-lg text-foreground/80">
        How much can come out of a rule that fits on a postcard? Take a grid of cells, let each one look only at its neighbours, and update them all together, over and over. Some of these worlds freeze. Others grow, compute, copy themselves, jam like traffic or crackle like sand. Across <strong>{demoCount(getModule('cellular-automata'))} interactive demonstrations</strong> you can fly over an endless Game of Life, wire a computer out of gliders, blow a wind made of single bits past a shape you drew, run a world backwards, and tear up a picture that knows how to heal. Everything here is computed on your own device as you watch.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        See also:{' '}
        <ModuleLink href="/theory-of-computation">Theory of Computation</ModuleLink> for what machines can and cannot decide,{' '}
        <ModuleLink href="/fractals">Fractals</ModuleLink> for the patterns that repeat at every scale,{' '}
        <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for gates made of transistors instead of gliders,{' '}
        <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for the arrow of time and critical points,{' '}
        <ModuleLink href="/fluids">Fluid Dynamics</ModuleLink> for the equations behind the wind tunnel,{' '}
        <ModuleLink href="/emergent-economies">Emergent Economies</ModuleLink> for people on a grid,{' '}
        <ModuleLink href="/machine-learning">Machine Learning</ModuleLink> for how a network is trained, and{' '}
        <ModuleLink href="/information-theory">Information Theory</ModuleLink> for measures of randomness.
      </p>
    </ModuleOverviewLayout>
  );
}
