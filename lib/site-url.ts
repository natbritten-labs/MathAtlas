export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (configured || 'https://mathatlas.app').replace(/\/+$/, '');
}
