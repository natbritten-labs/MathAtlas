import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { KapitzaDemo } from '@/components/DiffEquations/Balance/KapitzaDemo';
import { FitGrowthDemo } from '@/components/DiffEquations/Growth/FitGrowthDemo';
import { HarvestDemo } from '@/components/DiffEquations/Growth/HarvestDemo';
import { FoldThePlaneDemo } from '@/components/DiffEquations/Linear/FoldThePlaneDemo';
import { StiffnessDemo } from '@/components/DiffEquations/Solvers/StiffnessDemo';
import { CannonDemo } from '@/components/DiffEquations/Targets/CannonDemo';
import { OrbitMechanicsDemo } from '@/components/DiffEquations/Uses/OrbitMechanicsDemo';
import { PursuitDemo } from '@/components/DiffEquations/Uses/PursuitDemo';
import { SIRModelDemo } from '@/components/DiffEquations/Uses/SIRModelDemo';

class Watcher {
  observe() {}
  unobserve() {}
  disconnect() {}
}
beforeAll(() => {
  vi.stubGlobal('ResizeObserver', Watcher);
  vi.stubGlobal('IntersectionObserver', Watcher);
  // The words are tested here, not the pictures.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterAll(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
afterEach(cleanup);
const slide = (name: RegExp, value: number) => fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(value) } });
const press = (name: RegExp | string) => fireEvent.click(screen.getByText(name));
const said = () => document.body.textContent ?? '';

describe('what the demos say agrees with their numbers', () => {
  it('fishing exactly at the limit is not called safe', () => {
    render(<HarvestDemo />);
    slide(/Catch in tonnes/, 12.5);
    expect(said()).toContain('Exactly at the limit');
    slide(/Catch in tonnes/, 18);
    expect(said()).not.toContain('so slow for a while');
  });
  it('a best fit without a limit says so, and luck is called luck', () => {
    render(<FitGrowthDemo />);
    slide(/data up to hour/, 6);
    expect(said()).toContain('by luck');
    slide(/data up to hour/, 12);
    expect(said()).toContain('begun to slow down');
    press(/United States, 1790/);
    slide(/census up to/, 1850);
    expect(said()).toContain('none in sight');
    expect(said()).not.toMatch(/\d{12}/);
  });
  it('a pendulum below the green region is told to go faster, one above it to go slower', () => {
    render(<KapitzaDemo />);
    slide(/Height of the shaking/, 8);
    slide(/Shakes per second/, 4);
    expect(said()).toContain('Too slow or too small');
    slide(/Height of the shaking/, 0);
    expect(said()).toContain('no speed on the map');
  });
  it('a shear is not promised to become a saddle or a node only', () => {
    render(<FoldThePlaneDemo />);
    press('Shear');
    expect(said()).toContain('where all regions meet');
  });
  it('Runge–Kutta beyond its limit grows without flipping', () => {
    render(<StiffnessDemo />);
    press('Runge–Kutta 4');
    slide(/Steps from 0 to 6/, 12);
    expect(said()).toContain('grow from step to step');
    press('Euler');
    expect(said()).toContain('flip from side to side');
  });
  it('a near miss of a target out of reach is not called unreachable and a hit at once', () => {
    render(<CannonDemo />);
    slide(/^Target/, 75);
    slide(/^Speed/, 15);
    expect(said()).toContain('No angle reaches this target');
    expect(said()).not.toContain('within half a metre of it');
  });
  it('an epidemic without measures is not praised for its measures', () => {
    render(<SIRModelDemo />);
    press('Nothing');
    expect(said()).toContain('No measures');
    expect(said()).not.toContain('Your measures lowered');
  });
  it('the planning dog meets the hare before the chasing one', () => {
    render(<PursuitDemo />);
    expect(said()).toContain('has the hare after 3.43');
    expect(said()).toContain('4.80');
    slide(/Speed of the hare/, 1);
    expect(said()).toContain('There is no place to meet');
  });
  it('the search for a launch day runs in pieces and ends', async () => {
    render(<OrbitMechanicsDemo />);
    press('Find a good day');
    expect(said()).toContain('Trying days');
    await waitFor(() => expect(said()).toContain('Find a good day'), { timeout: 20000 });
    expect(said()).toContain('leaves the solar system');
  }, 25000);
});
