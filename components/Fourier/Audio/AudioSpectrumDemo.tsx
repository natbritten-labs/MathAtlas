'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

export function AudioSpectrumDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [frequency, setFrequency] = useState(440);
  const [waveType, setWaveType] = useState<OscillatorType>('sine');
  const [visualMode, setVisualMode] = useState<'bars' | 'waveform' | 'circular'>(
    'bars'
  );

  const width = 700;
  const height = 300;

  const startAudio = useCallback(async () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }

    const ctx = audioContextRef.current;

    // Create analyser
    analyserRef.current = ctx.createAnalyser();
    analyserRef.current.fftSize = 256;
    analyserRef.current.smoothingTimeConstant = 0.8;

    // Create oscillator
    oscillatorRef.current = ctx.createOscillator();
    oscillatorRef.current.type = waveType;
    oscillatorRef.current.frequency.value = frequency;

    // Create gain
    gainRef.current = ctx.createGain();
    gainRef.current.gain.value = 0.3;

    // Connect nodes
    oscillatorRef.current.connect(gainRef.current);
    gainRef.current.connect(analyserRef.current);
    analyserRef.current.connect(ctx.destination);

    oscillatorRef.current.start();
    setIsPlaying(true);
  }, [frequency, waveType]);

  const stopAudio = useCallback(() => {
    if (oscillatorRef.current) {
      oscillatorRef.current.stop();
      oscillatorRef.current.disconnect();
      oscillatorRef.current = null;
    }
    if (gainRef.current) {
      gainRef.current.disconnect();
      gainRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  // Update frequency while playing
  useEffect(() => {
    if (oscillatorRef.current && isPlaying) {
      oscillatorRef.current.frequency.value = frequency;
    }
  }, [frequency, isPlaying]);

  // Update wave type
  useEffect(() => {
    if (oscillatorRef.current && isPlaying) {
      oscillatorRef.current.type = waveType;
    }
  }, [waveType, isPlaying]);

  // Visualization loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      // Clear
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, width, height);

      if (analyserRef.current && isPlaying) {
        const bufferLength = analyserRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        if (visualMode === 'waveform') {
          analyserRef.current.getByteTimeDomainData(dataArray);

          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 2;
          ctx.beginPath();

          const sliceWidth = width / bufferLength;
          let x = 0;

          for (let i = 0; i < bufferLength; i++) {
            const v = dataArray[i] / 128.0;
            const y = (v * height) / 2;

            if (i === 0) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }

            x += sliceWidth;
          }

          ctx.stroke();
        } else if (visualMode === 'bars') {
          analyserRef.current.getByteFrequencyData(dataArray);

          const barCount = 64;
          const barWidth = width / barCount - 2;

          for (let i = 0; i < barCount; i++) {
            const barHeight = (dataArray[i] / 255) * height * 0.9;
            const x = i * (barWidth + 2);
            const y = height - barHeight;

            // Gradient
            const gradient = ctx.createLinearGradient(x, y, x, height);
            gradient.addColorStop(0, '#a855f7');
            gradient.addColorStop(0.5, '#6366f1');
            gradient.addColorStop(1, '#3b82f6');

            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, barWidth, barHeight);
          }
        } else if (visualMode === 'circular') {
          analyserRef.current.getByteFrequencyData(dataArray);

          const centerX = width / 2;
          const centerY = height / 2;
          const radius = 80;

          // Draw bars in a circle
          const barCount = 64;
          for (let i = 0; i < barCount; i++) {
            const angle = (i / barCount) * Math.PI * 2 - Math.PI / 2;
            const barLength = (dataArray[i] / 255) * 60 + 20;

            const x1 = centerX + Math.cos(angle) * radius;
            const y1 = centerY + Math.sin(angle) * radius;
            const x2 = centerX + Math.cos(angle) * (radius + barLength);
            const y2 = centerY + Math.sin(angle) * (radius + barLength);

            const hue = (i / barCount) * 60 + 260;
            ctx.strokeStyle = `hsl(${hue}, 80%, 60%)`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }

          // Center circle
          ctx.beginPath();
          ctx.strokeStyle = '#4a4a6a';
          ctx.lineWidth = 2;
          ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        // Idle state - draw placeholder
        ctx.fillStyle = '#3a3a5a';
        ctx.font = '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Click Play to hear audio', width / 2, height / 2);
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(animationRef.current);
  }, [isPlaying, visualMode]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAudio();
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, [stopAudio]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full"
        style={{ maxWidth: width }}
      />

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <ActionButton
            primary
            tone={isPlaying ? 'rose' : undefined}
            size="default"
            onClick={() => (isPlaying ? stopAudio() : startAudio())}
          >
            {isPlaying ? 'Stop' : 'Play'}
          </ActionButton>

          <div className="flex gap-2">
            {(['bars', 'waveform', 'circular'] as const).map((mode) => (
              <ToggleButton
                pressed={visualMode === mode}
                onPressedChange={() => setVisualMode(mode)}
                size="default"
                key={mode}
              >
                {mode}
              </ToggleButton>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Frequency: {frequency} Hz
              {frequency === 440 && (
                <span className="text-gray-500 ml-2">(A4)</span>
              )}
            </label>
            <RangeInput
              min={100}
              max={2000}
              value={frequency}
              onChange={(e) => setFrequency(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Wave Type
            </label>
            <div className="flex gap-2">
              {(['sine', 'square', 'sawtooth', 'triangle'] as const).map(
                (type) => (
                  <ToggleButton
                    pressed={waveType === type}
                    onPressedChange={() => setWaveType(type)}
                    key={type}
                  >
                    {type}
                  </ToggleButton>
                )
              )}
            </div>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          <strong>Note:</strong> This demo uses the Web Audio API to generate and
          analyze audio in real-time. The visualization shows the frequency
          spectrum of the sound being played.
        </p>
      </div>
    </div>
  );
}
