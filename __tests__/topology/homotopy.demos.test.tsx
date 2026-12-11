import { afterEach, describe, it } from 'vitest';
import { cleanup } from '@testing-library/react';
import { StraightLineHomotopy } from '@/components/Topology/Homotopy/StraightLineHomotopy';
import { ContractibleSpaces } from '@/components/Topology/Homotopy/ContractibleSpaces';
import { SameHoles } from '@/components/Topology/Homotopy/SameHoles';
import { exerciseComponent } from './driveDemo';

afterEach(cleanup);

describe('Homotopy demos', () => {
  it('every control of each demo leaves finite numbers on screen', () => {
    for (const Demo of [StraightLineHomotopy, ContractibleSpaces, SameHoles]) exerciseComponent(Demo);
  });
});
