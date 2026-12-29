import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ChaosRoom } from '@/components/Chaos/Room/ChaosRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ChaosIcon } from '@/components/shared/ModuleIcons';
import { CHAOS_PAGES } from '@/lib/chaos-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('chaos'),
  description:
    'Release a million pendulums, forecast fifty tomorrows, steer a chaotic orbit with a nudge and rebuild a real circuit from one wire. Chaos theory to try for yourself.',
  keywords: [
    'chaos theory',
    'butterfly effect',
    'double pendulum',
    'Lyapunov exponent',
    'strange attractor',
    'Lorenz system',
    'Hénon map',
    'Smale horseshoe',
    'homoclinic tangle',
    'Poincaré',
    'three-body problem',
    'standard map',
    'KAM theorem',
    'stability of the solar system',
    'period doubling',
    'Arnold tongues',
    'tipping points',
    'ensemble forecast',
    'Kalman filter',
    'Takens theorem',
    'control of chaos',
    'chaos synchronization',
    'Kuramoto model',
    'chimera states',
    'chaotic mixing',
    'reservoir computing',
    'SINDy',
    'shadowing',
    'climate and weather',
  ],
  ...moduleShareMetadata('chaos'),
};

export default function ChaosOverview() {
  return (
    <ModuleOverviewLayout name="Chaos" route="/chaos" accentColor="fuchsia" icon={<ChaosIcon size={64} />} pages={CHAOS_PAGES} room={<ChaosRoom />}>
      <p className="text-lg text-foreground/80">
        If the rules are exact, why can’t we say what will happen? A pendulum with one more joint, a few planets, a pan of
        water or a day’s weather all follow known laws, and all of them get away from us. Here you can see how that comes
        about, measure it, find the order inside it, and even put it to use. Real recordings, real forecasts and 62,758 real
        asteroids are part of it. Where the answer is still open, the lessons say so.
        <strong className="mt-2 block text-base text-module">{demoCount(getModule('chaos'))} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/fractals">Fractals</ModuleLink> for the shapes that chaos leaves behind,{' '}
        <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for the equations and how they are solved,{' '}
        <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for pendulums and orbits,{' '}
        <ModuleLink href="/billiards">Mathematical Billiards</ModuleLink> for chaos on a table,{' '}
        <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for averages over enormous crowds,{' '}
        <ModuleLink href="/fluids">Fluid Dynamics</ModuleLink> for flows and turbulence,{' '}
        <ModuleLink href="/topology">Topology</ModuleLink> for what survives stretching, and{' '}
        <ModuleLink href="/cycles-and-chaos">Cycles and Chaos</ModuleLink> for the same ideas in economics.
      </p>
    </ModuleOverviewLayout>
  );
}
