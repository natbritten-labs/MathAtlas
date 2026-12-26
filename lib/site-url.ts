export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (configured || 'https://mathatlas.app').replace(/\/+$/, '');
}

/** The public source repository, linked from the homepage and the feedback links. */
export const SOURCE_URL = 'https://github.com/natbritten-labs/MathAtlas';

/** The YouTube channel, linked from the homepage and the About page. */
export const YOUTUBE_URL = 'https://www.youtube.com/@mathatlasapp';

/** Only pass a public lesson URL or a validated demo link, never form contents. */
export function problemReportUrl(url: string) {
  const params = new URLSearchParams({
    title: `Problem on ${new URL(url).pathname}`,
    body: `Page or demo: ${url}\n\nWhat happened?\n\nWhat did you expect instead?\n`,
  });
  return `${SOURCE_URL}/issues/new?${params}`;
}
