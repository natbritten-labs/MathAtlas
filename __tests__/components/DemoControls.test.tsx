import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import {
  ActionButton,
  LabeledSlider,
  OptionGroup,
  RangeInput,
  ToggleButton,
} from '@/components/shared/DemoControls';

afterEach(cleanup);

describe('the shared demo controls', () => {
  it('forwards change events and extra props through RangeInput', () => {
    const onChange = vi.fn();
    render(<RangeInput min={0} max={10} value={3} onChange={onChange} aria-label="Speed" />);
    const slider = screen.getByRole('slider', { name: 'Speed' });
    fireEvent.change(slider, { target: { value: '7' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect((slider as HTMLElement).style.getPropertyValue('--range-fill')).toBe('30%');
  });

  it('reports LabeledSlider values as numbers and names the slider after its label', () => {
    const onValueChange = vi.fn();
    render(<LabeledSlider label="Matrix size" value={2} min={0} max={4} step={0.5} onValueChange={onValueChange} />);
    fireEvent.change(screen.getByRole('slider', { name: 'Matrix size' }), { target: { value: '2.5' } });
    expect(onValueChange).toHaveBeenCalledWith(2.5);
  });

  it('marks ToggleButton as pressed and calls back on click', () => {
    const onPressedChange = vi.fn();
    render(<ToggleButton pressed onPressedChange={onPressedChange}>Show curve</ToggleButton>);
    const button = screen.getByRole('button', { name: 'Show curve' });
    expect(button.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(button);
    expect(onPressedChange).toHaveBeenCalledTimes(1);
  });

  it('runs ActionButton clicks and respects disabled', () => {
    const onClick = vi.fn();
    const { rerender } = render(<ActionButton onClick={onClick}>Reset</ActionButton>);
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    rerender(<ActionButton onClick={onClick} disabled>Reset</ActionButton>);
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('keeps one OptionGroup option selected, even when the active one is clicked again', () => {
    const onValueChange = vi.fn();
    render(
      <OptionGroup
        options={[
          { value: 1, label: 'β = 1' },
          { value: 2, label: 'β = 2', tone: 'violet' },
        ]}
        value={1}
        onValueChange={onValueChange}
      />,
    );
    fireEvent.click(screen.getByText('β = 1'));
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('β = 2'));
    expect(onValueChange).toHaveBeenCalledWith(2);
  });
});
