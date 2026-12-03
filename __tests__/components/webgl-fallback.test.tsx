import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { useThreeScene as useCalculusScene } from '@/components/Calculus/shared/three';
import { useThreeScene as useFrontierScene } from '@/components/FrontierGeometry/shared/useThreeScene';

// jsdom has no WebGL, so creating a renderer throws, as it does in a browser
// with WebGL turned off or blocklisted.

afterEach(cleanup);

function CalculusDemo({ setup }: { setup: () => void }) {
  const ref = useCalculusScene({ height: 300 }, setup);
  return <div ref={ref} data-testid="scene" />;
}

function FrontierDemo({ setup }: { setup: () => void }) {
  const ref = useFrontierScene({ height: 300, cameraPosition: [0, 0, 5] }, setup);
  return <div ref={ref} data-testid="scene" />;
}

describe.each([
  ['the calculus scene hook', CalculusDemo],
  ['the frontier geometry scene hook', FrontierDemo],
])('%s without WebGL', (_, Demo) => {
  it('shows a message in place of the scene and skips setup', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const setup = vi.fn();
    render(<Demo setup={setup} />);
    expect(setup).not.toHaveBeenCalled();
    expect(screen.getByRole('note').textContent).toContain('This 3D view needs WebGL');
    expect(screen.getByTestId('scene').querySelector('canvas')).toBeNull();
    vi.restoreAllMocks();
  });

  it('removes the message on unmount and shows only one after a remount', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = render(
      <React.StrictMode>
        <Demo setup={() => {}} />
      </React.StrictMode>
    );
    expect(screen.getAllByRole('note')).toHaveLength(1);
    unmount();
    expect(screen.queryByRole('note')).toBeNull();
    vi.restoreAllMocks();
  });
});
