import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { PartialDifferentialEquationsRoom } from '@/components/PartialDifferentialEquations/Room/PartialDifferentialEquationsRoom';
import { PartialDifferentialEquationsIcon } from '@/components/shared/ModuleIcons';
import { PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES } from '@/lib/partial-differential-equations-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('partial-differential-equations'),
  description:
    'Paint heat, strike a drum of any shape, grow leopard spots, collide solitons and type your own equation. Partial differential equations to try for yourself.',
  keywords: [
    'partial differential equations',
    'PDE',
    'heat equation',
    'wave equation',
    'Laplace equation',
    'reaction-diffusion',
    'Turing patterns',
    'Gray-Scott',
    'hearing the shape of a drum',
    'isospectral drums',
    'Huygens principle',
    'maximum principle',
    'Green function',
    'method of characteristics',
    'shock waves',
    'traffic flow',
    'Korteweg-de Vries',
    'solitons',
    'Fisher-KPP',
    'spiral waves',
    'Hodgkin-Huxley',
    'finite element method',
    'CFL condition',
    'obstacle problem',
    'homogenization',
    'weak solutions',
    'elliptic parabolic hyperbolic',
    'well-posed problems',
    'separation of variables',
    'walk on spheres',
  ],
  ...moduleShareMetadata('partial-differential-equations'),
};

export default function PartialDifferentialEquationsOverview() {
  return (
    <ModuleOverviewLayout name="Partial Differential Equations" route="/partial-differential-equations" accentColor="indigo" icon={<PartialDifferentialEquationsIcon size={64} />} pages={PARTIAL_DIFFERENTIAL_EQUATIONS_PAGES} room={<PartialDifferentialEquationsRoom />}>
      <p className="text-lg text-foreground/80">
        How can a rule about a point and its closest neighbours decide the weather, a drumbeat, a traffic jam and a leopard’s
        coat? Nothing in nature sees farther than the place next to it. Heat, sound, water and skin all follow laws of this
        kind, and here you can take hold of them: paint, bend, strike, light and break things, and watch the law answer at
        once. The equations are the real ones, and where a picture is only an approximation it says so.
        <strong className="mt-2 block text-base text-module">{demoCount(getModule('partial-differential-equations'))} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for laws with time alone,{' '}
        <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> for heat and strings as sums of waves,{' '}
        <ModuleLink href="/waves-and-optics">Waves and Optics</ModuleLink> for light and sound,{' '}
        <ModuleLink href="/navier-stokes">Navier–Stokes</ModuleLink> for the equations of fluids,{' '}
        <ModuleLink href="/geometric-flows">Geometric Flows</ModuleLink> for shapes that smooth themselves,{' '}
        <ModuleLink href="/quantum-mechanics">Quantum Mechanics</ModuleLink> for Schrödinger’s equation,{' '}
        <ModuleLink href="/functional-analysis">Functional Analysis</ModuleLink> for the spaces in which solutions live, and{' '}
        <ModuleLink href="/cellular-automata">Cellular Automata</ModuleLink> for neighbours that count instead of measure.
      </p>
    </ModuleOverviewLayout>
  );
}
