import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PuncturedLoops } from '@/components/Topology/FundamentalGroup/PuncturedLoops';
import { SpacesAndGroups } from '@/components/Topology/FundamentalGroup/SpacesAndGroups';
import { CoveringSpaces } from '@/components/Topology/FundamentalGroup/CoveringSpaces';
import { exerciseComponent } from './driveDemo';

afterEach(cleanup);

describe('Fundamental Group demos', () => {
  it('every control of each demo leaves finite numbers on screen', () => {
    for (const Demo of [PuncturedLoops, SpacesAndGroups, CoveringSpaces]) exerciseComponent(Demo);
  });

  it('ab and ba are reported as not homotopic, though they wind the same', () => {
    render(<PuncturedLoops />);
    fireEvent.click(screen.getByRole('button', { name: 'ab and ba' }));
    expect(screen.getByText('not homotopic')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'abb⁻¹a⁻¹ and nothing' }));
    expect(screen.getByText('homotopic')).toBeTruthy();
  });

  it('the word buttons stop at their caps', () => {
    render(<CoveringSpaces />);
    fireEvent.click(screen.getByRole('radio', { name: 'Figure eight and tree' }));
    const a = screen.getByRole('button', { name: 'a' }) as HTMLButtonElement;
    for (let i = 0; i < 40; i++) fireEvent.click(a);
    expect(a.disabled).toBe(true);
  });
});
