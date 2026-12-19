import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SkipGramDemo } from '@/components/MachineLearning/Embeddings/SkipGramDemo';
import { CountingDemo } from '@/components/MachineLearning/Embeddings/CountingDemo';
import { AnalogyDemo } from '@/components/MachineLearning/Embeddings/AnalogyDemo';
import { exerciseDemo, installStubs, settle } from './demoHelpers';

beforeAll(installStubs);

describe('Embeddings demos', () => {
  it('SkipGramDemo trains', async () => {
    const { container, unmount } = render(<SkipGramDemo />);
    await settle(600);
    expect(container.textContent).toMatch(/passes over the text/);
    fireEvent.click(screen.getByRole('radio', { name: 'cat' }));
    exerciseDemo(container);
    unmount();
  });

  it('CountingDemo contrasts raw counts with PPMI', () => {
    const { container, unmount } = render(<CountingDemo />);
    expect(container.textContent).toMatch(/blocks appear along the diagonal/);
    fireEvent.click(screen.getByText('Raw counts'));
    expect(container.textContent).toMatch(/dominated by “the”/);
    exerciseDemo(container);
    unmount();
  });

  it('AnalogyDemo answers queen and shows the honest nearest word', () => {
    const { container, unmount } = render(<AnalogyDemo />);
    expect(container.textContent).toMatch(/the answer is “queen”/);
    fireEvent.click(screen.getByText(/Forbid the answer/));
    expect(container.textContent).toMatch(/With nothing ruled out/);
    fireEvent.click(screen.getByText('prince : princess :: boy : ?'));
    expect(container.textContent).toMatch(/which is input c itself/);
    exerciseDemo(container);
    unmount();
  });
});
