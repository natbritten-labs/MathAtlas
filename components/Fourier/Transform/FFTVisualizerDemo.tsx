'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { fftReal, getFrequencyBins } from '@/lib/fourier/transform';
import { sineWave, squareWave, sawtoothWave, triangleWave } from '@/lib/fourier/waveforms';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

type WaveformType = 'sine' | 'square' | 'sawtooth' | 'triangle' | 'custom';

export function FFTVisualizerDemo() {
  const timeCanvasRef = useRef<HTMLCanvasElement>(null);
  const freqCanvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [waveform, setWaveform] = useState<WaveformType>('sine');
  const [frequency, setFrequency] = useState(3);
  const [frequency2, setFrequency2] = useState(7);
  const [showSecondFreq, setShowSecondFreq] = useState(false);
  const [isAnimating, setIsAnimating] = useState(true);

  const width = 340;
  const height = 250;
  const sampleCount = 256;
  const sampleRate = 100;

  const generateSignal = useCallback((): number[] => {
    let signal: number[];

    switch (waveform) {
      case 'square':
        signal = squareWave(frequency, 1, sampleCount);
        break;
      case 'sawtooth':
        signal = sawtoothWave(frequency, 1, sampleCount);
        break;
      case 'triangle':
        signal = triangleWave(frequency, 1, sampleCount);
        break;
      case 'custom':
        signal = sineWave(frequency, 1, 0, sampleCount);
        if (showSecondFreq) {
          const second = sineWave(frequency2, 0.5, 0, sampleCount);
          signal = signal.map((v, i) => v + second[i]);
        }
        break;
      default:
        signal = sineWave(frequency, 1, 0, sampleCount);
    }

    return signal;
  }, [waveform, frequency, frequency2, showSecondFreq]);

  useEffect(() => {
    const timeCanvas = timeCanvasRef.current;
    const freqCanvas = freqCanvasRef.current;
    const timeCtx = timeCanvas?.getContext('2d');
    const freqCtx = freqCanvas?.getContext('2d');

    if (!timeCtx || !freqCtx) return;

    const draw = () => {
      const time = timeRef.current;

      // Generate signal with time shift for animation
      const baseSignal = generateSignal();
      const shiftedSignal = baseSignal.map((_, i) => {
        const shiftedIdx = (i + Math.floor(time * 10)) % sampleCount;
        return baseSignal[shiftedIdx];
      });

      // Compute FFT
      const fftResult = fftReal(shiftedSignal);
      const bins = getFrequencyBins(fftResult, sampleRate);

      // Draw time domain
      timeCtx.fillStyle = '#0a0a1a';
      timeCtx.fillRect(0, 0, width, height);

      // Grid
      timeCtx.strokeStyle = '#1a1a3a';
      timeCtx.lineWidth = 1;
      for (let x = 0; x <= width; x += 50) {
        timeCtx.beginPath();
        timeCtx.moveTo(x, 0);
        timeCtx.lineTo(x, height);
        timeCtx.stroke();
      }

      // Center line
      timeCtx.strokeStyle = '#3a3a5a';
      timeCtx.lineWidth = 1;
      timeCtx.beginPath();
      timeCtx.moveTo(0, height / 2);
      timeCtx.lineTo(width, height / 2);
      timeCtx.stroke();

      // Signal
      timeCtx.beginPath();
      timeCtx.strokeStyle = '#a855f7';
      timeCtx.lineWidth = 2;

      for (let i = 0; i < sampleCount; i++) {
        const x = (i / sampleCount) * width;
        const y = height / 2 - shiftedSignal[i] * (height / 3);

        if (i === 0) {
          timeCtx.moveTo(x, y);
        } else {
          timeCtx.lineTo(x, y);
        }
      }
      timeCtx.stroke();

      // Label
      timeCtx.fillStyle = '#9ca3af';
      timeCtx.font = '12px sans-serif';
      timeCtx.fillText('Time Domain', 10, 20);

      // Draw frequency domain
      freqCtx.fillStyle = '#0a0a1a';
      freqCtx.fillRect(0, 0, width, height);

      // Grid
      freqCtx.strokeStyle = '#1a1a3a';
      freqCtx.lineWidth = 1;
      for (let x = 0; x <= width; x += 50) {
        freqCtx.beginPath();
        freqCtx.moveTo(x, 0);
        freqCtx.lineTo(x, height);
        freqCtx.stroke();
      }

      // Find max magnitude for scaling
      const maxMag = Math.max(...bins.map((b) => b.magnitude), 0.01);

      // Draw bars
      const numBars = Math.min(bins.length, 50);
      const barWidth = width / numBars - 2;

      for (let i = 0; i < numBars; i++) {
        const bin = bins[i];
        const barHeight = (bin.magnitude / maxMag) * (height - 40);
        const x = i * (barWidth + 2);
        const y = height - barHeight - 20;

        // Gradient for bars
        const gradient = freqCtx.createLinearGradient(x, y, x, height - 20);
        gradient.addColorStop(0, '#a855f7');
        gradient.addColorStop(1, '#6366f1');

        freqCtx.fillStyle = gradient;
        freqCtx.fillRect(x, y, barWidth, barHeight);

        // Glow effect for significant peaks
        if (bin.magnitude > maxMag * 0.3) {
          freqCtx.shadowColor = '#a855f7';
          freqCtx.shadowBlur = 10;
          freqCtx.fillRect(x, y, barWidth, barHeight);
          freqCtx.shadowBlur = 0;
        }
      }

      // Labels
      freqCtx.fillStyle = '#9ca3af';
      freqCtx.font = '12px sans-serif';
      freqCtx.fillText('Frequency Domain', 10, 20);
      freqCtx.fillText('0 Hz', 5, height - 5);
      freqCtx.fillText(`${(sampleRate / 2).toFixed(0)} Hz`, width - 40, height - 5);

      // Time update
      if (isAnimating) {
        timeRef.current += 0.05;
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(animationRef.current);
  }, [generateSignal, isAnimating]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="grid md:grid-cols-2 gap-2 p-2 bg-muted/50">
        <canvas
          ref={timeCanvasRef}
          width={width}
          height={height}
          className="w-full rounded"
          style={{ maxWidth: width }}
        />
        <canvas
          ref={freqCanvasRef}
          width={width}
          height={height}
          className="w-full rounded"
          style={{ maxWidth: width }}
        />
      </div>

      <div className="p-4 border-t border-border space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {(['sine', 'square', 'sawtooth', 'triangle', 'custom'] as const).map(
            (type) => (
              <ToggleButton
                pressed={waveform === type}
                onPressedChange={() => setWaveform(type)}
                size="default"
                key={type}
              >
                {type}
              </ToggleButton>
            )
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Frequency: {frequency} Hz
            </label>
            <RangeInput
              min={1}
              max={15}
              value={frequency}
              onChange={(e) => setFrequency(Number(e.target.value))}
              className="w-full"
            />
          </div>

          {waveform === 'custom' && (
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-foreground/80 mb-1">
                <input
                  type="checkbox"
                  checked={showSecondFreq}
                  onChange={(e) => setShowSecondFreq(e.target.checked)}
                  className="rounded"
                />
                Second Frequency: {frequency2} Hz
              </label>
              <RangeInput
                min={1}
                max={20}
                value={frequency2}
                onChange={(e) => setFrequency2(Number(e.target.value))}
                disabled={!showSecondFreq}
                className="w-full"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          <ActionButton onClick={() => setIsAnimating(!isAnimating)} size="default">
            {isAnimating ? 'Pause' : 'Play'}
          </ActionButton>
        </div>

        <p className="text-sm text-muted-foreground">
          The <strong>FFT (Fast Fourier Transform)</strong> converts the time-domain
          signal into its frequency components. Each bar shows the amplitude of a
          specific frequency present in the signal.
        </p>
      </div>
    </div>
  );
}
