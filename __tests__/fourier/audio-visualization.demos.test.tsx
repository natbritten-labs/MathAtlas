import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LiveSpectrogram } from '@/components/Fourier/SeeingSound/LiveSpectrogram';
import { ChordPeaks } from '@/components/Fourier/SeeingSound/ChordPeaks';
import { VowelsAndPitch } from '@/components/Fourier/SeeingSound/VowelsAndPitch';
import { exerciseComponent, expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(cleanup);

describe('Seeing sound demos', () => {
  it('survives every control', () => {
    for (const Demo of [LiveSpectrogram, ChordPeaks, VowelsAndPitch]) exerciseComponent(Demo);
  });

  it('spectrogram: works without a microphone and says so when there is none', async () => {
    const { container } = render(<LiveSpectrogram />);
    expect(container.textContent).toMatch(/Press Play/);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(container.textContent).toMatch(/comb of evenly spaced harmonics/);
    fireEvent.click(screen.getByRole('radio', { name: 'Whistled glide' }));
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(container.textContent).toMatch(/single bright line/);
    // jsdom has no microphone
    fireEvent.click(screen.getByRole('button', { name: /Use my microphone/ }));
    await screen.findByText(/does not offer microphone access/);
    expect(container.textContent).toMatch(/Nothing is recorded, stored or sent/);
    expectFinite(container);
  });

  it('spectrogram: a refused microphone is reported, and the built-in sounds still work', async () => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: () => Promise.reject(new Error('NotAllowedError')) } });
    render(<LiveSpectrogram />);
    fireEvent.click(screen.getByRole('button', { name: /Use my microphone/ }));
    await screen.findByText(/was not made available/);
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined });
  });

  it('chords: reads the played notes back from the spectrum', () => {
    const { container } = render(<ChordPeaks />);
    expect(container.textContent).toMatch(/Read back from the peaks: C4 E4 G4, exactly what was played/);
    fireEvent.click(screen.getByRole('button', { name: 'E4' }));
    fireEvent.click(screen.getByRole('button', { name: 'C5' }));
    expect(container.textContent).toMatch(/played: an octave above a note is hidden/);
    fireEvent.click(screen.getByRole('radio', { name: 'Pure tones' }));
    expect(container.textContent).toMatch(/C4 G4/);
    for (const name of ['C4', 'G4', 'C5']) fireEvent.click(screen.getByRole('button', { name }));
    expect(container.textContent).toMatch(/Press some keys/);
  });

  it('vowels: both detectors find the pitch, and only autocorrelation survives a missing fundamental', () => {
    const { container } = render(<VowelsAndPitch />);
    expect(container.textContent).toMatch(/120\.0 Hzautocorrelation/);
    expect(container.textContent).toMatch(/120\.0 Hzharmonic product/);
    fireEvent.click(screen.getByRole('button', { name: 'Remove the fundamental' }));
    expect(container.textContent).toMatch(/Autocorrelation still finds 120\.0 Hz/);
    expect(container.textContent).toMatch(/jumps an octave to 240 Hz/);
    fireEvent.click(screen.getByRole('button', { name: 'Remove the fundamental' }));
    fireEvent.click(screen.getByRole('radio', { name: 'i heed' }));
    fireEvent.change(screen.getByLabelText('pitch (Hz)'), { target: { value: '300' } });
    expect(container.textContent).toMatch(/samples the envelope too coarsely/);
  });

  it('vowels: when autocorrelation locks on to the second harmonic, the callout says so', () => {
    const { container } = render(<VowelsAndPitch />);
    fireEvent.click(screen.getByRole('radio', { name: 'i heed' }));
    fireEvent.change(screen.getByLabelText('pitch (Hz)'), { target: { value: '150' } });
    fireEvent.click(screen.getByRole('button', { name: 'Remove the fundamental' }));
    expect(container.textContent).toMatch(/Autocorrelation reports 300\.\d Hz, an octave up/);
    expect(container.textContent).not.toMatch(/still finds/);
    expectFinite(container);
  });

  it('spectrogram: a microphone granted after the demo has gone is released at once', async () => {
    const stop = vi.fn();
    let grant: (s: MediaStream) => void = () => undefined;
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: () => new Promise<MediaStream>((resolve) => (grant = resolve)) },
    });
    const { unmount } = render(<LiveSpectrogram />);
    fireEvent.click(screen.getByRole('button', { name: /Use my microphone/ }));
    unmount();
    grant({ getTracks: () => [{ stop }] } as unknown as MediaStream);
    await new Promise((r) => setTimeout(r, 0));
    expect(stop).toHaveBeenCalled();
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined });
  });
});
