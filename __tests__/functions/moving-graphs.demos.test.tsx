import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TransformStudio } from '@/components/Functions/MovingGraphs/TransformStudio';
import { InsideOut } from '@/components/Functions/MovingGraphs/InsideOut';
import { MatchTheGraph } from '@/components/Functions/MovingGraphs/MatchTheGraph';
import { FLAG, largestGap, TARGETS } from '@/lib/functions/targets';
import { applySteps, IDENTITY, type Step } from '@/lib/functions/transforms';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('Moving Graphs Around demos', () => {
  it('survive every control', () => {
    for (const Demo of [TransformStudio, InsideOut, MatchTheGraph]) exerciseComponent(Demo);
  });

  it('studio: describes the move and follows the point', () => {
    const { container } = render(<TransformStudio />);
    expect(container.textContent).toMatch(/move 2 right, then move 3 down/);
    expect(container.textContent).toMatch(/\(1, 1\) goes to \(3, −2\)/);
    press('Put it back');
    expect(container.textContent).toMatch(/sits exactly on the original/);
    fireEvent.change(screen.getByLabelText('a, height factor (outside)'), { target: { value: '0' } });
    expect(container.textContent).toMatch(/flip upside down/);
  });

  it('inside out: f(x − 3) puts the old 0 at 3', () => {
    const { container } = render(<InsideOut />);
    expect(container.textContent).toMatch(/at x = 3\. Taking away inside makes everything happen later/);
    fireEvent.click(screen.getByRole('radio', { name: 'Multiply inside: f(bx)' }));
    expect(container.textContent).toMatch(/f is handed 2 when 2x = 2, at x = 1/);
  });

  it('match: the first target takes four moves, and every target can be reached', () => {
    const { container } = render(<MatchTheGraph />);
    press('Right 1');
    press('Twice as wide');
    expect(container.textContent).toMatch(/do not swap: doing them the other way round would give y = f\(0\.5\(x − 1\)\)/);
    press('Start over');
    for (const m of ['Right 1', 'Right 1', 'Right 1', 'Down 1']) press(m);
    expect(container.textContent).toMatch(/Matched: the target is y = f\(x − 3\) − 1, reached with 4 moves/);
    const size = (kind: 'wide' | 'tall', by: number): Step[] => (by === 1 ? [] : [{ kind, by }]);
    for (const t of TARGETS) {
      const steps: Step[] = [
        ...(t.b < 0 ? [{ kind: 'flipX', by: 0 } as Step] : []),
        ...(t.a < 0 ? [{ kind: 'flipY', by: 0 } as Step] : []),
        ...size('wide', 1 / Math.abs(t.b)),
        ...size('tall', Math.abs(t.a)),
        { kind: 'right', by: t.h },
        { kind: 'up', by: t.k },
      ];
      expect(largestGap(FLAG, applySteps(steps), t)).toBeLessThan(1e-12);
      expect(largestGap(FLAG, IDENTITY, t)).toBeGreaterThan(0.5);
    }
  });
});
