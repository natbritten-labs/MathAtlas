import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { typeIntoInputs } from '../proofs/driveDemo';
import { DEMOS, loadDemo } from './demos';

afterEach(cleanup);

const HARD = [
  'exp(exp(exp(5)))', 'e^(e^(e^e))', 'exp(exp(-1000))', 'log(0)', 'log(log(1))', '1/(pi-pi)', '1/(x-x)', '10^1000', '10^100000', '2^(2^(2^(2^2)))',
  'sqrt(-2)^(sqrt(3))', '(-1)^(sqrt(2))', 'exp(i*pi*sqrt(2))', 'i^i', 'log(-1)', 'sqrt(2)+sqrt(3)+sqrt(5)+sqrt(7)+sqrt(11)', 'sqrt(sqrt(sqrt(2)))', '0.1+0.2',
  'pi^pi^pi', '3/0', '((((', 'x^x', 'sin(1)', 'exp(pi*sqrt(163))-262537412640768744', '1e400', 'log(123456789012345678901234567891)',
];

describe('demos with a text box', () => {
  it.each(DEMOS)('%s/%s reads or refuses hard input, and quickly', async (folder, name) => {
    const Demo = await loadDemo(folder, name);
    const { container } = render(<Demo />);
    if (!container.querySelector('input[type="text"]')) return;
    for (const text of HARD) {
      const before = performance.now();
      typeIntoInputs(container, [text]);
      expect(performance.now() - before, text).toBeLessThan(6000);
    }
  }, 60_000);
});
