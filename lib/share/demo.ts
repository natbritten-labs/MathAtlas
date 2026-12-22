import { getSiteUrl } from '@/lib/site-url';

// A fragment keeps settings out of HTTP requests. Never serialize text inputs,
// arbitrary component state, or callbacks. Only bounded numeric fields travel.
const LIMIT = 32;
export type DemoField = {
  key: string;
  value: number;
  accepts: (value: number) => boolean;
  apply: (value: number) => void;
};

export function numeric(key: string, value: number, min: number, max: number, apply: DemoField['apply']): DemoField {
  return { key, value, accepts: n => Number.isFinite(n) && n >= min && n <= max, apply };
}

export function choice<T>(key: string, value: T, options: readonly T[], apply: (next: T) => void): DemoField {
  return {
    key, value: options.indexOf(value),
    accepts: n => Number.isInteger(n) && n >= 0 && n < options.length,
    apply: n => apply(options[n]),
  };
}

// A mismatch after a lesson edit should do nothing, not apply settings to a
// different demo. This fingerprint is for compatibility, not input validation.
export function signature(keys: string[]) {
  let hash = 0;
  for (const char of JSON.stringify(keys)) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) | 0;
  return (hash >>> 0).toString(36);
}

export function demoLink(section: number, id: string, fields: DemoField[]) {
  if (!fields.length || fields.length > LIMIT || fields.some(f => !f.accepts(f.value))) return null;
  return `${getSiteUrl()}${window.location.pathname}#demo=1.${section}.${id}:${fields.map(f => f.value).join(',')}`;
}

export function readDemo(hash: string) {
  if (hash.length > 1024) return null;
  const match = /^#demo=1\.(\d{1,4})\.([a-z0-9-]+):([0-9eE+.,-]+)$/.exec(hash);
  if (!match) return null;
  const parts = match[3].split(',');
  if (parts.length > LIMIT || parts.some(p => !p || !Number.isFinite(Number(p)))) return null;
  return { section: Number(match[1]), id: match[2], values: parts.map(Number) };
}
