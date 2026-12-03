// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toIssue, validateFeedback } from '@/lib/feedback';

const valid = {
  kind: 'correction' as const,
  message: 'The second formula has the exponent the wrong way round.',
  page: '/random-matrix/repulsion',
  context: 'Random Matrices › Repulsion',
};

describe('validateFeedback', () => {
  it('accepts a well-formed report and trims it', () => {
    const result = validateFeedback({ ...valid, message: `  ${valid.message}  `, email: '' });
    expect(result).toEqual({
      ok: true,
      spam: false,
      value: { ...valid, email: undefined },
    });
  });

  it('rejects unknown kinds, short or long messages, bad emails and odd pages', () => {
    expect(validateFeedback({ ...valid, kind: 'praise' }).ok).toBe(false);
    expect(validateFeedback({ ...valid, message: 'too short' }).ok).toBe(false);
    expect(validateFeedback({ ...valid, message: 'x'.repeat(4001) }).ok).toBe(false);
    expect(validateFeedback({ ...valid, email: 'not-an-email' }).ok).toBe(false);
    expect(validateFeedback({ ...valid, page: 'https://evil.example' }).ok).toBe(false);
    expect(validateFeedback(null).ok).toBe(false);
  });

  it('flags submissions that fill in the honeypot', () => {
    const result = validateFeedback({ ...valid, website: 'http://spam.example' });
    expect(result.ok && result.spam).toBe(true);
  });
});

describe('toIssue', () => {
  const now = new Date('2026-10-09T12:00:00Z');

  it('labels and titles mistake reports with their location', () => {
    const issue = toIssue({ ...valid, kind: 'correction' }, 'https://mathatlas.app', now);
    expect(issue.labels).toEqual(['correction']);
    expect(issue.title).toMatch(/^Mistake \(Random Matrices › Repulsion\): The second formula/);
    expect(issue.body).toContain('> The second formula has the exponent the wrong way round.');
    expect(issue.body).toContain('https://mathatlas.app/random-matrix/repulsion');
    expect(issue.body).toContain('2026-10-09T12:00:00.000Z');
  });

  it('labels suggestions and keeps titles short', () => {
    const issue = toIssue(
      { kind: 'suggestion', message: 'A module on knot theory. '.repeat(10) },
      'https://mathatlas.app',
      now,
    );
    expect(issue.labels).toEqual(['suggestion']);
    expect(issue.title.length).toBeLessThan(100);
    expect(issue.body).toContain('_not given_');
  });

  it('defuses @-mentions but leaves email addresses intact', () => {
    const issue = toIssue(
      { ...valid, message: 'cc @octocat please', email: 'me@example.com' },
      'https://mathatlas.app',
      now,
    );
    expect(issue.body).not.toMatch(/(^|\s)@octocat/);
    expect(issue.body).toContain('@​octocat');
    expect(issue.body).toContain('me@example.com');
  });
});

describe('POST /api/feedback', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('GITHUB_FEEDBACK_TOKEN', 'test-token');
    vi.stubEnv('GITHUB_FEEDBACK_REPO', 'owner/repo');
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.unstubAllEnvs();
  });

  const post = async (body: unknown, ip = '1.2.3.4') => {
    const { POST } = await import('@/app/api/feedback/route');
    return POST(
      new Request('https://mathatlas.app/api/feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
        body: JSON.stringify(body),
      }),
    );
  };

  it('files a GitHub issue for a valid submission', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 201 }));
    global.fetch = fetchMock;

    const response = await post(valid);

    expect(response.status).toBe(201);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.github.com/repos/owner/repo/issues');
    expect(init.headers.Authorization).toBe('Bearer test-token');
    expect(JSON.parse(init.body).labels).toEqual(['correction']);
  });

  it('rejects invalid input without calling GitHub', async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;
    const response = await post({ ...valid, message: 'short' });
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('silently drops honeypot submissions', async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;
    const response = await post({ ...valid, website: 'spam' });
    expect(response.status).toBe(201);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports 503 when no token is configured', async () => {
    vi.stubEnv('GITHUB_FEEDBACK_TOKEN', '');
    global.fetch = vi.fn();
    const response = await post(valid);
    expect(response.status).toBe(503);
  });

  it('reports 502 when GitHub refuses the issue', async () => {
    global.fetch = vi.fn().mockResolvedValue(new Response('nope', { status: 403 }));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = await post(valid);
    expect(response.status).toBe(502);
  });

  it('rate limits a client after five submissions', async () => {
    global.fetch = vi.fn().mockImplementation(async () => new Response('{}', { status: 201 }));
    const { POST } = await import('@/app/api/feedback/route');
    const send = () =>
      POST(
        new Request('https://mathatlas.app/api/feedback', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': '9.9.9.9' },
          body: JSON.stringify(valid),
        }),
      );
    for (let i = 0; i < 5; i++) expect((await send()).status).toBe(201);
    expect((await send()).status).toBe(429);
  });
});
