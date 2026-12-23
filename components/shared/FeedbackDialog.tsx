'use client';

import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { OptionGroup } from '@/components/shared/DemoControls';
import { MESSAGE_MAX, MESSAGE_MIN, type FeedbackKind } from '@/lib/feedback';
import { getSiteUrl, problemReportUrl, SOURCE_URL } from '@/lib/site-url';

const COPY: Record<FeedbackKind, { title: string; description: string; placeholder: string }> = {
  correction: {
    title: 'Report a mistake',
    description: 'Spotted an error in a demo, a formula or the text? Tell us what is wrong and, if you can, what it should say.',
    placeholder: 'e.g. The second formula under “Repulsion” has the exponent the wrong way round…',
  },
  suggestion: {
    title: 'Suggest a module or topic',
    description: 'What would you like to explore next? A whole new module, or a topic missing from an existing one.',
    placeholder: 'e.g. A module on knot theory, or a lesson on the Riemann hypothesis in Number Theory…',
  },
};

type Status = { state: 'idle' | 'sending' | 'sent' } | { state: 'error'; message: string };

export function SuggestionButton() {
  const [kind, setKind] = useState<FeedbackKind | null>(null);

  return (
    <>
      <button
        type="button"
        className="cursor-pointer text-foreground underline underline-offset-4"
        onClick={() => setKind('suggestion')}
      >
        suggest a module or topic
      </button>
      {kind && (
        <FeedbackDialog open kind={kind} onKindChange={setKind} onOpenChange={(open) => !open && setKind(null)} />
      )}
    </>
  );
}
function FeedbackDialog({
  open,
  onOpenChange,
  kind,
  onKindChange,
  context,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: FeedbackKind;
  onKindChange: (kind: FeedbackKind) => void;
  context?: string;
}) {
  const page = usePathname();
  const ids = useId();
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<Status>({ state: 'idle' });

  const copy = COPY[kind];
  const length = message.trim().length;
  const tooShort = length < MESSAGE_MIN;

  const reset = () => {
    setMessage('');
    setEmail('');
    setWebsite('');
    setStatus({ state: 'idle' });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (tooShort) {
      setStatus({ state: 'error', message: `Add a little more detail (at least ${MESSAGE_MIN} characters).` });
      return;
    }
    setStatus({ state: 'sending' });
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, message, email, page, context, website }),
      });
      if (response.ok) {
        setStatus({ state: 'sent' });
        return;
      }
      const body = await response.json().catch(() => ({}));
      setStatus({ state: 'error', message: body.error ?? 'Something went wrong. Please try again.' });
    } catch {
      setStatus({ state: 'error', message: 'Could not reach the server. Check your connection and try again.' });
    }
  };


  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next && status.state === 'sent') reset();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        {status.state === 'sent' ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <CheckCircle2 className="size-10 text-emerald-400" aria-hidden />
            <DialogTitle>Thank you</DialogTitle>
            <DialogDescription>
              {kind === 'correction'
                ? 'We will look into it and fix it if it is wrong.'
                : 'Every suggestion gets read, and the best ones become modules.'}
            </DialogDescription>
            <Button variant="secondary" className="mt-2" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{copy.title}</DialogTitle>
              <DialogDescription>{copy.description}</DialogDescription>
            </DialogHeader>

            {kind === 'correction' && (
              <a className="text-xs underline underline-offset-4" target="_blank" rel="noreferrer"
                href={problemReportUrl(getSiteUrl() + page)}>
                Report publicly on GitHub
              </a>
            )}

            <OptionGroup
              aria-label="Kind of feedback"
              value={kind}
              onValueChange={onKindChange}
              options={[
                { value: 'correction', label: 'Report a mistake' },
                { value: 'suggestion', label: 'Suggest a module or topic' },
              ]}
            />

            {context && kind === 'correction' && (
              <p className="text-xs text-muted-foreground">
                About: <span className="text-foreground">{context}</span>
              </p>
            )}

            <div className="space-y-1.5">
              <Label htmlFor={`${ids}-message`}>
                {kind === 'correction' ? 'What is wrong?' : 'Your idea'}
              </Label>
              <Textarea
                id={`${ids}-message`}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (status.state === 'error') setStatus({ state: 'idle' });
                }}
                placeholder={copy.placeholder}
                maxLength={MESSAGE_MAX}
                rows={5}
                required
                autoFocus
              />
              {length > 0 && tooShort && (
                <p className="text-xs text-muted-foreground">
                  {MESSAGE_MIN - length} more character{MESSAGE_MIN - length === 1 ? '' : 's'} to go
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${ids}-email`}>
                Email <span className="font-normal text-muted-foreground">(optional, if you would like a reply)</span>
              </Label>
              <Input
                id={`${ids}-email`}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>

            {/* Honeypot: hidden from people, irresistible to bots. */}
            <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Website
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </label>
            </div>

            {status.state === 'error' && (
              <p role="alert" className="text-sm text-destructive">
                {status.message}
              </p>
            )}

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={length === 0 || status.state === 'sending'}>
                {status.state === 'sending' && <Loader2 className="animate-spin" />}
                Send
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

/**
 * A quiet line of links that opens the feedback dialog, plus a link to the source. `context` names the
 * page in human terms (e.g. "Random Matrices › Repulsion") for mistake reports.
 */
export function FeedbackLinks({
  context,
  lead,
  className,
}: {
  context?: string;
  /** Text before the links, e.g. "Spot a mistake or have an idea?" */
  lead?: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<FeedbackKind>('correction');
  const openAs = (next: FeedbackKind) => {
    setKind(next);
    setOpen(true);
  };
  const link =
    'underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:text-foreground focus-visible:underline focus-visible:outline-none';

  return (
    <div className={className}>
      <p className="text-center text-xs text-muted-foreground">
        {lead && <span>{lead} </span>}
        <button type="button" className={link} onClick={() => openAs('suggestion')}>
          Suggest a module or topic
        </button>
        <span aria-hidden className="mx-2 opacity-50">·</span>
        <button type="button" className={link} onClick={() => openAs('correction')}>
          Report a mistake
        </button>
        <span aria-hidden className="mx-2 opacity-50">·</span>
        <a href={SOURCE_URL} className={link}>
          Source on GitHub
        </a>
      </p>
      <FeedbackDialog open={open} onOpenChange={setOpen} kind={kind} onKindChange={setKind} context={context} />
    </div>
  );
}
