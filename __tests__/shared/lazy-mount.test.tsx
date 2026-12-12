import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { LazyMount } from '@/components/shared/LazyMount';

type Callback = (entries: Pick<IntersectionObserverEntry, 'isIntersecting'>[]) => void;

/** A stand-in IntersectionObserver that the test drives by hand. */
class FakeObserver {
  static instances: FakeObserver[] = [];
  readonly targets: Element[] = [];
  disconnected = false;

  constructor(
    private readonly callback: Callback,
    readonly options?: IntersectionObserverInit,
  ) {
    FakeObserver.instances.push(this);
  }

  observe(target: Element) {
    this.targets.push(target);
  }

  disconnect() {
    this.disconnected = true;
  }

  report(isIntersecting: boolean) {
    act(() => this.callback([{ isIntersecting }]));
  }
}

describe('LazyMount', () => {
  beforeEach(() => {
    FakeObserver.instances = [];
    vi.stubGlobal('IntersectionObserver', FakeObserver);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('holds the space with a placeholder until the demo is near the viewport', () => {
    const { container } = render(
      <LazyMount minHeight={560}>
        <p>Demo</p>
      </LazyMount>,
    );

    expect(screen.queryByText('Demo')).not.toBeInTheDocument();
    const placeholder = container.firstElementChild as HTMLElement;
    expect(placeholder).toHaveStyle({ minHeight: '560px' });
    expect(placeholder).toHaveAttribute('aria-hidden', 'true');

    const [observer] = FakeObserver.instances;
    expect(observer.targets).toEqual([placeholder]);
    expect(observer.options?.rootMargin).toBe('600px 0px');
  });

  it('mounts the demo once it comes near the viewport and stops watching', () => {
    render(
      <LazyMount minHeight={400}>
        <p>Demo</p>
      </LazyMount>,
    );
    const [observer] = FakeObserver.instances;

    observer.report(false);
    expect(screen.queryByText('Demo')).not.toBeInTheDocument();

    observer.report(true);
    expect(screen.getByText('Demo')).toBeInTheDocument();
    expect(observer.disconnected).toBe(true);
  });

  it('keeps the placeholder while a lazily loaded demo fetches its code', async () => {
    let load!: (module: { default: React.ComponentType }) => void;
    const LazyDemo = React.lazy(() => new Promise<{ default: React.ComponentType }>((resolve) => (load = resolve)));
    const { container } = render(
      <LazyMount minHeight={560}>
        <LazyDemo />
      </LazyMount>,
    );
    FakeObserver.instances[0].report(true);

    expect(container.firstElementChild).toHaveStyle({ minHeight: '560px' });
    expect(load).toBeTypeOf('function');

    await act(async () => load({ default: () => <p>Demo</p> }));
    expect(screen.getByText('Demo')).toBeInTheDocument();
  });

  it('stops watching when it unmounts first', () => {
    const { unmount } = render(
      <LazyMount minHeight={400}>
        <p>Demo</p>
      </LazyMount>,
    );
    unmount();
    expect(FakeObserver.instances[0].disconnected).toBe(true);
  });

  it('mounts straight away where IntersectionObserver is missing', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    render(
      <LazyMount minHeight={400}>
        <p>Demo</p>
      </LazyMount>,
    );
    expect(screen.getByText('Demo')).toBeInTheDocument();
  });
});
