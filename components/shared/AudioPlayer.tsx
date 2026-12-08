'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Play, Pause, SkipBack, SkipForward, Loader2 } from 'lucide-react';
import type { AccentColor } from './ModulePageLayout';
import { Button } from '@/components/ui/button';
import { RangeInput } from './DemoControls';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2] as const;

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

interface AudioPlayerProps {
  src: string;
  title: string;
  storageKey: string;
  accentColor: AccentColor;
  /** Called the first time playback starts after mounting. */
  onFirstPlay?: () => void;
  /** Called when the narration plays to the end. */
  onComplete?: () => void;
}

export function AudioPlayer({ src, title, storageKey, accentColor, onFirstPlay, onComplete }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(1); // default 1x
  const hasPlayed = useRef(false);

  const positionKey = `audio-pos:${storageKey}`;
  const speedKey = 'audio-speed';

  // Restore saved position and speed on mount
  useEffect(() => {
    const savedPos = localStorage.getItem(positionKey);
    if (savedPos && audioRef.current) {
      audioRef.current.currentTime = parseFloat(savedPos);
    }
    const savedSpeed = localStorage.getItem(speedKey);
    if (savedSpeed) {
      const idx = SPEED_OPTIONS.indexOf(parseFloat(savedSpeed) as typeof SPEED_OPTIONS[number]);
      if (idx !== -1) {
        setSpeedIndex(idx);
        if (audioRef.current) audioRef.current.playbackRate = SPEED_OPTIONS[idx];
      }
    }
  }, [positionKey, speedKey]);

  // Save position periodically
  useEffect(() => {
    const interval = setInterval(() => {
      if (audioRef.current && isPlaying) {
        localStorage.setItem(positionKey, String(audioRef.current.currentTime));
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [isPlaying, positionKey]);

  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
      // Restore saved position after metadata loads
      const savedPos = localStorage.getItem(positionKey);
      if (savedPos) {
        audioRef.current.currentTime = parseFloat(savedPos);
      }
    }
  }, [positionKey]);

  // The media element's play event also covers media keys and lock screens.
  const handlePlay = useCallback(() => {
    if (hasPlayed.current) return;
    hasPlayed.current = true;
    onFirstPlay?.();
  }, [onFirstPlay]);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    localStorage.removeItem(positionKey);
    onComplete?.();
  }, [positionKey, onComplete]);

  const togglePlay = useCallback(async () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      setIsLoading(true);
      try {
        await audioRef.current.play();
        setIsPlaying(true);
      } catch {
        // Play was prevented (e.g., user interaction required)
      } finally {
        setIsLoading(false);
      }
    }
  }, [isPlaying]);

  const skip = useCallback((seconds: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = Math.max(
      0,
      Math.min(audioRef.current.duration || 0, audioRef.current.currentTime + seconds)
    );
  }, []);

  const handleScrub = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (!audioRef.current) return;
    const time = parseFloat(e.target.value);
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  }, []);

  const cycleSpeed = useCallback(() => {
    const nextIndex = (speedIndex + 1) % SPEED_OPTIONS.length;
    setSpeedIndex(nextIndex);
    if (audioRef.current) {
      audioRef.current.playbackRate = SPEED_OPTIONS[nextIndex];
    }
    localStorage.setItem(speedKey, String(SPEED_OPTIONS[nextIndex]));
  }, [speedIndex, speedKey]);

  const speedLabel = `Playback speed: ${SPEED_OPTIONS[speedIndex]}x`;

  return (
    <div
      data-accent={accentColor}
      className="fixed bottom-0 left-0 right-0 z-50 border-t bg-card/90 backdrop-blur supports-[backdrop-filter]:bg-card/75 shadow-lg animate-slide-up"
    >
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onPlay={handlePlay}
        onEnded={handleEnded}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
      />

      <div className="container mx-auto px-4 max-w-4xl py-3">
        {/* Title */}
        <div className="text-xs text-muted-foreground mb-2 truncate">
          {title}
        </div>

        {/* Controls row */}
        <div className="flex items-center gap-2 sm:gap-3">
          <IconTip label="Skip back 15 seconds">
            <Button variant="ghost" size="icon-sm" onClick={() => skip(-15)} aria-label="Skip back 15 seconds" className="text-muted-foreground">
              <SkipBack />
            </Button>
          </IconTip>

          <Button
            size="icon-lg"
            onClick={togglePlay}
            className="rounded-full"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isLoading ? (
              <Loader2 className="size-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="size-5" />
            ) : (
              <Play className="size-5 ml-0.5" />
            )}
          </Button>

          <IconTip label="Skip forward 15 seconds">
            <Button variant="ghost" size="icon-sm" onClick={() => skip(15)} aria-label="Skip forward 15 seconds" className="text-muted-foreground">
              <SkipForward />
            </Button>
          </IconTip>

          {/* Time elapsed */}
          <span className="text-xs text-muted-foreground tabular-nums w-10 text-right">
            {formatTime(currentTime)}
          </span>

          {/* Progress scrubber */}
          <RangeInput
            min={0}
            max={duration || 0}
            step="any"
            value={currentTime}
            onChange={handleScrub}
            className="flex-1 min-w-0"
            aria-label="Seek"
          />

          {/* Total duration */}
          <span className="text-xs text-muted-foreground tabular-nums w-10">
            {formatTime(duration)}
          </span>

          <IconTip label="Change playback speed">
            <Button
              variant="secondary"
              size="sm"
              onClick={cycleSpeed}
              className="tabular-nums min-w-12"
              aria-label={speedLabel}
            >
              {SPEED_OPTIONS[speedIndex]}x
            </Button>
          </IconTip>
        </div>
      </div>
    </div>
  );
}

function IconTip({ label, children }: { label: string; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}
