/**
 * Visitor feedback: mistake reports and module/topic suggestions. Shared by the
 * feedback dialog and the /api/feedback route, which files each one as a
 * GitHub issue.
 */

export type FeedbackKind = 'correction' | 'suggestion';

export interface Feedback {
  kind: FeedbackKind;
  message: string;
  /** Optional reply address. */
  email?: string;
  /** Path the visitor was on, e.g. /random-matrix/repulsion. */
  page?: string;
  /** Human-readable location, e.g. "Random Matrices › Repulsion". */
  context?: string;
}

export const MESSAGE_MIN = 10;
export const MESSAGE_MAX = 4000;

const FEEDBACK_LABELS: Record<FeedbackKind, string> = {
  correction: 'correction',
  suggestion: 'suggestion',
};

type Validation =
  | { ok: true; value: Feedback; spam: boolean }
  | { ok: false; error: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function optionalString(value: unknown, max: number): string | undefined | null {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' || value.length > max) return null;
  return value.trim() || undefined;
}

/** Checks a submission. `spam` is set when the hidden honeypot field was filled in. */
export function validateFeedback(raw: unknown): Validation {
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'Invalid request.' };
  const input = raw as Record<string, unknown>;

  if (input.kind !== 'correction' && input.kind !== 'suggestion') {
    return { ok: false, error: 'Choose what kind of feedback this is.' };
  }
  if (typeof input.message !== 'string') return { ok: false, error: 'Write a message.' };
  const message = input.message.trim();
  if (message.length < MESSAGE_MIN) {
    return { ok: false, error: `Write at least ${MESSAGE_MIN} characters.` };
  }
  if (message.length > MESSAGE_MAX) {
    return { ok: false, error: `Keep it under ${MESSAGE_MAX} characters.` };
  }

  const email = optionalString(input.email, 200);
  if (email === null || (email && !EMAIL.test(email))) {
    return { ok: false, error: 'That email address does not look right.' };
  }
  const page = optionalString(input.page, 300);
  if (page === null || (page && !page.startsWith('/'))) return { ok: false, error: 'Invalid page.' };
  const context = optionalString(input.context, 200);
  if (context === null) return { ok: false, error: 'Invalid context.' };

  const spam = typeof input.website === 'string' && input.website.length > 0;
  return { ok: true, spam, value: { kind: input.kind, message, email, page, context } };
}

/** Stops visitor text from @-mentioning people or teams on GitHub. */
function defuseMentions(text: string) {
  // Only a word-initial @ is a mention, so email addresses are left intact.
  return text.replace(/(^|[^A-Za-z0-9_.+-])@(?=[A-Za-z0-9])/g, '$1@​');
}

function truncate(text: string, max: number) {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  return oneLine.length > max ? `${oneLine.slice(0, max - 1)}…` : oneLine;
}

/** Builds the GitHub issue for a submission. */
export function toIssue(feedback: Feedback, siteUrl: string, now: Date) {
  const message = defuseMentions(feedback.message);
  const where = feedback.context ?? feedback.page;
  const prefix = feedback.kind === 'correction' ? 'Mistake' : 'Suggestion';
  const title = `${prefix}${where ? ` (${truncate(defuseMentions(where), 60)})` : ''}: ${truncate(message, 80)}`;

  const lines = [
    `**${feedback.kind === 'correction' ? 'Mistake report' : 'Module or topic suggestion'}** from the site.`,
    '',
    ...message.split('\n').map((line) => `> ${line}`),
    '',
    '| | |',
    '|---|---|',
  ];
  if (feedback.page) lines.push(`| Page | ${siteUrl}${feedback.page} |`);
  if (feedback.context) lines.push(`| Where | ${defuseMentions(feedback.context)} |`);
  lines.push(`| Reply to | ${feedback.email ? defuseMentions(feedback.email) : '_not given_'} |`);
  lines.push(`| Received | ${now.toISOString()} |`);

  return { title, body: lines.join('\n'), labels: [FEEDBACK_LABELS[feedback.kind]] };
}
