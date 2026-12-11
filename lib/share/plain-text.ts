import { parseMathText } from '@/lib/math-text';

const SUPERSCRIPT: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '−': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ',
};
const SUBSCRIPT: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '−': '₋', '=': '₌', '(': '₍', ')': '₎',
  a: 'ₐ', e: 'ₑ', o: 'ₒ', x: 'ₓ', h: 'ₕ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', p: 'ₚ', s: 'ₛ', t: 'ₜ',
};

/**
 * A registry string as plain text: "S_4" becomes "S₄" where Unicode has the
 * characters, and otherwise just loses its underscore or caret, since link
 * previews and search results can't show real subscripts.
 */
export function plainText(source: string): string {
  return parseMathText(source)
    .map(({ text, script }) => {
      if (!script) return text;
      const table = script === 'sub' ? SUBSCRIPT : SUPERSCRIPT;
      const chars = [...text];
      return chars.every((c) => c in table) ? chars.map((c) => table[c]).join('') : text;
    })
    .join('');
}
