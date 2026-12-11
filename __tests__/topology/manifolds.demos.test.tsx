import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ChartsOnCircle } from '@/components/Topology/Manifolds/ChartsOnCircle';
import { LocalTest } from '@/components/Topology/Manifolds/LocalTest';
import { RobotArmTorus } from '@/components/Topology/Manifolds/RobotArmTorus';
import { exerciseComponent } from './driveDemo';

afterEach(cleanup);

describe('Manifolds demos', () => {
  it('every control of each demo leaves finite numbers on screen', () => {
    for (const Demo of [ChartsOnCircle, LocalTest, RobotArmTorus]) exerciseComponent(Demo);
  });

  it('a click in the pose square selects the pose under the pointer, allowing for the label margin', () => {
    render(<RobotArmTorus />);
    const square = screen.getByRole('img', { name: /square of poses/i });
    // 112 px wide for a viewBox 1.12 wide: 100 px per unit, with the square's corner at (8, 2).
    square.getBoundingClientRect = () => ({ left: 0, top: 0, width: 112, height: 112, right: 112, bottom: 112, x: 0, y: 0, toJSON: () => ({}) });
    // The centre of the square, (0.5, 0.5), is at (58, 52) on screen: θ₁ = θ₂ = 180°.
    fireEvent.pointerDown(square, { clientX: 58, clientY: 52, buttons: 1 });
    expect(screen.getByText('180°, 180°')).toBeTruthy();
  });
});
