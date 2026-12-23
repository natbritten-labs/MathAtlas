import Link from 'next/link';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { OrbitMark } from '@/components/FourthDimension/OrbitMark';
import { FOURTH_DIMENSION_PAGES } from '@/lib/fourth-dimension-config';
import { moduleShareMetadata, moduleSearchTitle } from '@/lib/share/metadata';

export const metadata = {
  title: moduleSearchTitle('fourth-dimension'),
  description:
    'Rotate a tesseract in six planes, slice a hypersphere and navigate a 4D maze. Explore the fourth dimension with interactive models you can share.',
  ...moduleShareMetadata('fourth-dimension'),
};

export default function Overview() {
  return (
    <ModuleOverviewLayout
      name="The Fourth Dimension"
      route="/fourth-dimension"
      accentColor="cyan"
      icon={<OrbitMark />}
      pages={FOURTH_DIMENSION_PAGES}
    >
      <p className="text-lg text-foreground/80">{metadata.description}</p>
      <Link
        className="mt-5 inline-flex rounded-full bg-cyan-300 px-6 py-3 font-semibold text-slate-950 hover:bg-cyan-200"
        href="/fourth-dimension/tesseract"
      >
        Open the tesseract explorer →
      </Link>
      <p className="text-sm text-muted-foreground mt-5">
        See also: <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for transformations,{' '}
        <ModuleLink href="/lie-groups">Lie Groups</ModuleLink> for rotations and{' '}
        <ModuleLink href="/knot-theory">Knot Theory</ModuleLink> for crossings.
      </p>
    </ModuleOverviewLayout>
  );
}
