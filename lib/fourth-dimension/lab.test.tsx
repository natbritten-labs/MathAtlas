import { expect, it, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Lab } from '@/components/FourthDimension/Lab';
import { FOURTH_DIMENSION_PAGES as chapters } from '../fourth-dimension-config';
import { initial, view, maze, mazeKinds, moves } from './lab';
vi.mock('@/components/FourthDimension/Scene', () => ({ Scene: () => null }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  history.replaceState(null, '', '/');
});
it('provides a finite, connected drawing for every listed experiment', () => {
  for (const chapter of chapters) {
    expect(chapter.demoCount).toBe(chapter.experiments.length);
    for (const { kind } of chapter.experiments) {
      const model = view(kind, initial(kind));
      expect(model.edges.length, kind).toBeGreaterThan(0);
      expect(
        model.points.every((p) => p.every(Number.isFinite)),
        kind,
      ).toBe(true);
      expect(
        model.edges.every(([a, b]) => model.points[a] && model.points[b]),
        kind,
      ).toBe(true);
    }
  }
});
it('can reach every room by legal single-coordinate moves', () => {
  for (const kind of mazeKinds) {
    const shape = maze(kind),
      seen = new Set([0]);
    for (const v of seen)
      for (const u of moves(shape, v)) {
        expect([1, 2, 4, 8]).toContain(v ^ u);
        seen.add(u);
      }
    expect(seen.size).toBe(16);
  }
});
it('shares the selected cell, rotation and camera together', async () => {
  const writeText = vi.fn();
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  history.replaceState(null, '', '/fourth-dimension/tesseract');
  const lesson = (
    <div data-lesson-content>
      <Lab chapter={chapters[3]} />
    </div>
  );
  render(lesson);
  fireEvent.click(screen.getByText('Cells'));
  fireEvent.click(screen.getByText('−Y'));
  for (const [name, value] of [
    ['XW °', '93'],
    ['Pitch', '40'],
  ])
    fireEvent.change(screen.getByLabelText(name), { target: { value } });
  fireEvent.click(screen.getByText('Share settings'));
  await screen.findByText('Link copied');
  cleanup();
  history.replaceState(null, '', new URL(writeText.mock.calls[0][0]).hash);
  render(lesson);
  await screen.findByText('Shared settings loaded');
  expect(screen.getByText('−Y')).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByLabelText('XW °')).toHaveValue('93');
  expect(screen.getByLabelText('Pitch')).toHaveValue('40');
});
