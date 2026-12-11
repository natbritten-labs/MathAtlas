import { afterEach, describe, it } from 'vitest';
import { cleanup } from '@testing-library/react';
import { ChartsOnCircle } from '@/components/Topology/Manifolds/ChartsOnCircle';
import { LocalTest } from '@/components/Topology/Manifolds/LocalTest';
import { RobotArmTorus } from '@/components/Topology/Manifolds/RobotArmTorus';
import { exerciseComponent } from './driveDemo';

afterEach(cleanup);

describe('Manifolds demos', () => {
  it('every control of each demo leaves finite numbers on screen', () => {
    for (const Demo of [ChartsOnCircle, LocalTest, RobotArmTorus]) exerciseComponent(Demo);
  });
});
