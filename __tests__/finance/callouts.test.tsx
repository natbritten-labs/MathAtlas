import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { ProjectDemo } from '@/components/Finance/PresentValue/ProjectDemo';
import { PurchasingPowerDemo } from '@/components/Finance/Inflation/PurchasingPowerDemo';
import { FisherDemo } from '@/components/Finance/Inflation/FisherDemo';
import { SpreadDemo } from '@/components/Finance/Risk/SpreadDemo';
import { MeansDemo } from '@/components/Finance/Risk/MeansDemo';
import { HorizonDemo } from '@/components/Finance/Bonds/HorizonDemo';
import { FrontierDemo } from '@/components/Finance/Diversification/FrontierDemo';
import { ParityDemo } from '@/components/Finance/Options/ParityDemo';
import { OneStepDemo } from '@/components/Finance/Pricing/OneStepDemo';
import { KellyCurveDemo } from '@/components/Finance/Kelly/KellyCurveDemo';

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

function mount(Demo: React.ComponentType) {
  const { container } = render(<Demo />);
  return {
    text: () => container.textContent ?? '',
    slide: (k: number, value: number) => fireEvent.change(container.querySelectorAll('input[type="range"]')[k], { target: { value: String(value) } }),
    type: (k: number, value: string) => {
      const box = container.querySelectorAll('input:not([type="range"]):not([type="radio"])')[k];
      fireEvent.change(box, { target: { value } });
      fireEvent.blur(box);
    },
    button: (name: RegExp) => Array.from(container.querySelectorAll('button')).find((b) => name.test(b.textContent ?? ''))!,
    svg: () => container.innerHTML,
  };
}

/** Sentences that once contradicted the numbers beside them. */
describe('callouts agree with their numbers', () => {
  it('a project with no cash flows', () => {
    const d = mount(ProjectDemo);
    for (let i = 0; i < 6; i++) d.type(i, '0');
    expect(d.text()).toContain('no cash flows');
  });
  it('going back through a deflation', () => {
    const d = mount(PurchasingPowerDemo);
    d.slide(0, 1933);
    d.slide(1, 1929);
    expect(d.text()).toContain('Prices fell');
    expect(d.text()).not.toContain('Prices rose');
  });
  it('an account that earns nothing shows no gain', () => {
    const d = mount(FisherDemo);
    d.slide(0, 0);
    expect(d.text()).toContain('shows no loss');
    d.slide(1, 0);
    expect(d.text()).toContain('the same dollars buy the same things');
  });
  it('waiting only makes a loss less likely when growth is positive', () => {
    const d = mount(SpreadDemo);
    expect(d.text()).toContain('less likely with time');
    d.slide(0, 0);
    expect(d.text()).toContain('more likely with time');
  });
  it('two good years need no recovery', () => {
    const d = mount(MeansDemo);
    d.slide(1, 0.1);
    expect(d.text()).not.toContain('After a loss');
  });
  it('a bond is described as ahead exactly when it is', () => {
    const d = mount(HorizonDemo);
    for (const jump of [-0.04, 0.02, 0.06])
      for (let t = 0.5; t <= 10; t += 0.5) {
        d.slide(0, jump);
        d.slide(3, t);
        const gain = /([+−])[\d.]+%against no change/.exec(d.text())![1] === '+';
        expect(/ ahead/.test(d.text())).toBe(gain);
      }
  });
  it('equal expected returns still have a better mix', () => {
    const d = mount(FrontierDemo);
    for (let i = 4; i < 8; i++) d.slide(i, 0.05);
    expect(d.text()).toContain('points less risk');
  });
  it('parity cannot be restored with a negative put', () => {
    const d = mount(ParityDemo);
    d.slide(0, 0);
    d.slide(2, 70);
    expect(d.text()).toContain('No price of the put');
    expect((d.button(/Move the put/) as HTMLButtonElement).disabled).toBe(true);
  });
  it('no price is drawn when the rate allows a sure profit', () => {
    const d = mount(OneStepDemo);
    d.slide(0, 0.05);
    d.slide(2, 0.1);
    expect(d.text()).toContain('call ?');
  });
  it('a stake beyond the hill is drawn at its own place', () => {
    const d = mount(KellyCurveDemo);
    const at = () => +/<circle cx="([\d.]+)"/.exec(d.svg())![1];
    d.slide(0, 0.7);
    const a = at();
    d.slide(0, 0.9);
    expect(at()).toBeGreaterThan(a);
  });
});
