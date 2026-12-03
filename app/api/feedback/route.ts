import { NextResponse } from 'next/server';
import { toIssue, validateFeedback } from '@/lib/feedback';

/**
 * Files visitor feedback as a GitHub issue.
 *
 * Needs GITHUB_FEEDBACK_REPO (owner/name) and GITHUB_FEEDBACK_TOKEN, a
 * fine-grained token with Issues read/write on that repo. Point it at a
 * private repo: issues include the visitor's reply-to email when given.
 */

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;

// Best effort: per server instance, which is enough to blunt a single noisy client.
const recent = new Map<string, number[]>();

function rateLimited(key: string, now: number) {
  const hits = (recent.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= MAX_PER_WINDOW) {
    recent.set(key, hits);
    return true;
  }
  hits.push(now);
  recent.set(key, hits);
  return false;
}

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const result = validateFeedback(raw);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  // Honeypot filled in: pretend it worked so bots learn nothing.
  if (result.spam) return NextResponse.json({ ok: true }, { status: 201 });

  const client = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (rateLimited(client, Date.now())) {
    return NextResponse.json(
      { error: 'Thanks — that is a lot of feedback at once. Try again in a few minutes.' },
      { status: 429 },
    );
  }

  const token = process.env.GITHUB_FEEDBACK_TOKEN;
  const repo = process.env.GITHUB_FEEDBACK_REPO;
  if (!token || !repo) {
    return NextResponse.json(
      { error: 'Feedback is not switched on yet. Please try again later.' },
      { status: 503 },
    );
  }

  const siteUrl = new URL(request.url).origin;
  const issue = toIssue(result.value, siteUrl, new Date());

  const response = await fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'MathAtlas-feedback',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify(issue),
  });

  if (!response.ok) {
    console.error('Feedback issue creation failed', response.status, await response.text());
    return NextResponse.json(
      { error: 'Something went wrong sending that. Please try again.' },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
