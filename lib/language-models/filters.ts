/**
 * Rule-of-thumb filters of the kind used to clean web text for language models, after the rules published for the
 * C4 corpus (Raffel and others, 2020) and for Gopher's MassiveText (Rae and others, 2021). Each returns a number;
 * a page is kept when every number passes its threshold.
 */

export function words(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

export function lines(text: string): string[] {
  return text.split('\n').map((l) => l.trim()).filter(Boolean);
}

/** Share of lines that end like a sentence: a full stop, question mark, exclamation mark or closing quote. */
export function sentenceLineShare(text: string): number {
  const ls = lines(text);
  return ls.length ? ls.filter((l) => /[.!?]["”’']?$/.test(l)).length / ls.length : 0;
}

/** Share of words containing at least one letter. */
export function alphabeticShare(text: string): number {
  const ws = words(text);
  return ws.length ? ws.filter((w) => /[A-Za-z]/.test(w)).length / ws.length : 0;
}

/** Share of words that repeat an earlier three-word sequence: high for spam and boilerplate. */
export function repeatedTrigramShare(text: string): number {
  const ws = words(text.toLowerCase().replace(/[^a-z0-9\s]/g, ''));
  if (ws.length < 4) return 0;
  const seen = new Set<string>();
  const covered = new Uint8Array(ws.length);
  for (let i = 0; i + 2 < ws.length; i++) {
    const g = `${ws[i]} ${ws[i + 1]} ${ws[i + 2]}`;
    if (seen.has(g)) covered[i] = covered[i + 1] = covered[i + 2] = 1;
    seen.add(g);
  }
  return covered.reduce((s, x) => s + x, 0) / ws.length;
}

/** Indices of pages that exactly repeat an earlier page (after normalising spaces and case). */
export function exactDuplicates(texts: readonly string[]): Set<number> {
  const seen = new Set<string>();
  const out = new Set<number>();
  texts.forEach((t, i) => {
    const k = t.toLowerCase().replace(/\s+/g, ' ').trim();
    if (seen.has(k)) out.add(i);
    seen.add(k);
  });
  return out;
}
