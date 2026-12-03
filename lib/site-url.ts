export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (configured || 'https://mathatlas.app').replace(/\/+$/, '');
}

/** The public source repository, linked from the homepage and the feedback links. */
export const SOURCE_URL = 'https://github.com/natbritten-labs/MathAtlas';
