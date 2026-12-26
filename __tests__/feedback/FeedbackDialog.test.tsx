import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import AboutPage from '@/app/about/page';
import { FeedbackLinks } from '@/components/shared/FeedbackDialog';

vi.mock('next/navigation', () => ({ usePathname: () => '/random-matrix/repulsion' }));

describe('FeedbackLinks', () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    cleanup();
    global.fetch = originalFetch;
  });

  it('opens suggestions and links to the contribution guide from the About page', () => {
    render(<AboutPage />);
    expect(screen.getByRole('link', { name: 'CONTRIBUTING.md' }).getAttribute('href')).toBe(
      'https://github.com/natbritten-labs/MathAtlas/blob/main/CONTRIBUTING.md',
    );
    fireEvent.click(screen.getByRole('button', { name: 'suggest a module or topic' }));
    expect(screen.getByRole('dialog', { name: 'Suggest a module or topic' })).toBeTruthy();
  });

  it('links to the YouTube channel from the About page', () => {
    render(<AboutPage />);
    expect(screen.getByRole('link', { name: 'YouTube' }).getAttribute('href')).toBe(
      'https://www.youtube.com/@mathatlasapp',
    );
  });

  it('links to the source repository', () => {
    render(<FeedbackLinks />);
    expect(screen.getByRole('link', { name: 'Source on GitHub' }).getAttribute('href')).toBe(
      'https://github.com/natbritten-labs/MathAtlas',
    );
  });

  it('offers a public report with only the lesson URL prefilled', () => {
    render(<FeedbackLinks />);
    fireEvent.click(screen.getByRole('button', { name: 'Report a mistake' }));
    const link = screen.getByRole<HTMLAnchorElement>('link', { name: 'Report publicly on GitHub' });
    const url = new URL(link.href);
    expect(url.pathname).toBe('/natbritten-labs/MathAtlas/issues/new');
    expect(url.searchParams.get('body')).toContain('https://mathatlas.app/random-matrix/repulsion');
  });

  it('sends a mistake report with the page and context, then thanks the visitor', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"ok":true}', { status: 201 }));
    global.fetch = fetchMock;
    render(<FeedbackLinks context="Random Matrices › Repulsion" />);

    fireEvent.click(screen.getByRole('button', { name: 'Report a mistake' }));
    expect(screen.getByText('About:')).toBeTruthy();

    const send = screen.getByRole('button', { name: 'Send' });
    expect((send as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(screen.getByLabelText('What is wrong?'), {
      target: { value: 'The exponent in the second formula is flipped.' },
    });
    await act(async () => {
      fireEvent.click(send);
    });

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toMatchObject({
      kind: 'correction',
      page: '/random-matrix/repulsion',
      context: 'Random Matrices › Repulsion',
    });
    expect(screen.getByText('Thank you')).toBeTruthy();
  });

  it('keeps Send clickable for short messages and explains the minimum', async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;
    render(<FeedbackLinks />);

    fireEvent.click(screen.getByRole('button', { name: 'Report a mistake' }));
    fireEvent.change(screen.getByLabelText('What is wrong?'), { target: { value: 'typo here' } });

    const send = screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement;
    expect(send.disabled).toBe(false);
    expect(screen.getByText('1 more character to go')).toBeTruthy();

    await act(async () => {
      fireEvent.click(send);
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('at least 10 characters');
  });

  it('shows the server error when sending fails', async () => {
    global.fetch = vi
      .fn()
      .mockResolvedValue(new Response('{"error":"Feedback is not switched on yet."}', { status: 503 }));
    render(<FeedbackLinks />);

    fireEvent.click(screen.getByRole('button', { name: 'Suggest a module or topic' }));
    fireEvent.change(screen.getByLabelText('Your idea'), {
      target: { value: 'A module on knot theory, please.' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    });

    expect(screen.getByRole('alert').textContent).toContain('not switched on yet');
  });
});
