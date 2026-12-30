import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RelativityRoom } from '@/components/Relativity/Room/RelativityRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { RelativityIcon } from '@/components/shared/ModuleIcons';
import { demoCount, getModule } from '@/lib/modules';
import { RELATIVITY_PAGES } from '@/lib/relativity-config';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('relativity'),
  description:
    'Special and general relativity to try for yourself: fly near the speed of light, age less than your twin, bend starlight and find a gravitational wave.',
  keywords: [
    'special relativity',
    'general relativity',
    'spacetime',
    'time dilation',
    'length contraction',
    'Lorentz transformation',
    'Minkowski diagram',
    'light cone',
    'twin paradox',
    'ladder paradox',
    'Terrell rotation',
    'relativistic aberration',
    'E = mc²',
    'invariant mass',
    'Rindler horizon',
    'Bell’s spaceship paradox',
    'Sagnac effect',
    'equivalence principle',
    'gravitational redshift',
    'metric tensor',
    'geodesics',
    'perihelion of Mercury',
    'gravitational lensing',
    '1919 eclipse',
    'GPS relativity',
    'Shapiro delay',
    'Einstein field equations',
    'gravitational waves',
    'LIGO',
    'cosmology',
    'dark energy',
    'Hubble tension',
  ],
  ...moduleShareMetadata('relativity'),
};

export default function RelativityOverview() {
  return (
    <ModuleOverviewLayout
      name="Relativity"
      route="/relativity"
      accentColor="amber"
      icon={<RelativityIcon size={64} />}
      pages={RELATIVITY_PAGES}
      room={<RelativityRoom />}
    >
      <p className="text-lg text-foreground/80">
        Light passes everyone at the same speed, however fast they chase it. Take that seriously and
        clocks disagree, lengths change and mass turns into energy. Add one more fact, that a falling
        person feels no weight, and gravity becomes the shape of space and time. Here you can try all
        of it, and check the answers against real clocks, real stars and real gravitational waves.
        <strong className="mt-2 block text-base text-module">
          {demoCount(getModule('relativity'))} interactive demos
        </strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/black-holes">Black Holes</ModuleLink> for horizons, shadows and
        the first images, <ModuleLink href="/cosmology">Cosmology</ModuleLink> for the history of the
        whole universe, <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink>{' '}
        for the mathematics of curved surfaces,{' '}
        <ModuleLink href="/electromagnetism">Electromagnetism</ModuleLink> for the theory of light that
        started it all, <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for
        motion at everyday speeds,{' '}
        <ModuleLink href="/hyperbolic-geometry">Hyperbolic Geometry</ModuleLink> for the space that
        velocities live in, and <ModuleLink href="/lie-groups">Lie Groups</ModuleLink> for the group of
        spacetime symmetries.
      </p>
    </ModuleOverviewLayout>
  );
}
