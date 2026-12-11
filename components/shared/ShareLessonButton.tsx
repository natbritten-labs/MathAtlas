'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { trackLessonEvent, type LessonRef } from '@/lib/analytics';
import { getSiteUrl } from '@/lib/site-url';

const MESSAGE_MS = 2500;

type Status = 'idle' | 'copied' | 'failed';

const MESSAGES: Record<Status, string> = {
  idle: '',
  copied: 'Link copied',
  failed: 'Couldn’t copy link',
};

/** The lesson's canonical address, without any query string or hash. */
function lessonUrl({ module, lesson }: LessonRef): string {
  return `${getSiteUrl()}/${module}/${lesson}`;
}

/**
 * Shares the lesson through the system share sheet where there is one
 * (mostly phones), and otherwise copies its link to the clipboard.
 */
export function ShareLessonButton({ lesson, title }: { lesson: LessonRef; title: string }) {
  const [status, setStatus] = useState<Status>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const show = (next: Status) => {
    clearTimeout(timer.current);
    setStatus(next);
    timer.current = setTimeout(() => setStatus('idle'), MESSAGE_MS);
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      show('failed');
      return;
    }
    show('copied');
    trackLessonEvent('Lesson Share', lesson);
  };

  const share = async () => {
    const url = lessonUrl(lesson);
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
        trackLessonEvent('Lesson Share', lesson);
        return;
      } catch (error) {
        // Cancelling the share sheet is not a share.
        if ((error as { name?: string } | null)?.name === 'AbortError') return;
        // The share sheet failed to open; fall back to copying the link.
      }
    }
    await copy(url);
  };

  return (
    <div className="flex items-center">
      <span role="status" aria-live="polite" className="mr-1 text-xs text-muted-foreground empty:mr-0">
        {MESSAGES[status]}
      </span>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-module"
            aria-label="Share this lesson"
            onClick={share}
          >
            {status === 'copied' ? <Check /> : <Share2 />}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">Share this lesson</TooltipContent>
      </Tooltip>
    </div>
  );
}
