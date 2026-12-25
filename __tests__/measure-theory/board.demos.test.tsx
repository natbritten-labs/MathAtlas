import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Board } from '@/components/MeasureTheory/shared/Board';

describe('the board', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('moves a handle by arrow keys, along its own axis and inside the view', () => {
    const onMove = vi.fn();
    render(<Board view={[0, 1, 0, 1]} height={400} draw={() => {}} label="board" handles={[{ id: 'p', label: 'point', x: 0.98, y: 0.5, axis: 'x', step: 0.1, onMove }]} />);
    const handle = screen.getByRole('button', { name: /point/ });
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(onMove).toHaveBeenLastCalledWith(1, 0.5);
    fireEvent.keyDown(handle, { key: 'ArrowUp' });
    expect(onMove).toHaveBeenLastCalledWith(0.98, 0.5);
    fireEvent.keyDown(handle, { key: 'ArrowLeft' });
    expect(onMove.mock.lastCall![0]).toBeCloseTo(0.88, 12);
  });

  it('paints from the keyboard: the space bar puts the brush down and lifts it', () => {
    const onPaint = vi.fn();
    render(<Board view={[0, 1, 0, 1]} height={400} draw={() => {}} label="sheet" onPaint={onPaint} cursorStep={0.1} />);
    const sheet = screen.getByRole('group', { name: /sheet/ });
    fireEvent.keyDown(sheet, { key: 'ArrowRight' });
    expect(onPaint).not.toHaveBeenCalled();
    fireEvent.keyDown(sheet, { key: ' ' });
    expect(onPaint).toHaveBeenLastCalledWith(0.6, 0.5, true);
    fireEvent.keyDown(sheet, { key: 'ArrowUp' });
    expect(onPaint).toHaveBeenLastCalledWith(0.6, 0.6, false);
    fireEvent.keyDown(sheet, { key: ' ' });
    fireEvent.keyDown(sheet, { key: 'ArrowUp' });
    expect(onPaint).toHaveBeenCalledTimes(2);
  });
});
