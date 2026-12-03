/**
 * Plain-text maths notation for labels held as strings.
 *
 * Demo data often carries short formulas such as "η_A : A → G(F(A))" or
 * "X^E". Printed as they are, the underscore and caret show up on screen.
 * parseMathText splits such a string into runs of normal, subscript and
 * superscript text, so the caller can render real subscripts in HTML or SVG.
 *
 * A script is one of:
 *  - braced, as in id_{F(A)};
 *  - bracketed, as in e^(−x²) or lim_(r→0), where the brackets are dropped
 *    unless they hold a single letter or digit, so that the derivative
 *    f^(n) keeps them;
 *  - a single run of letters, digits and primes, optionally signed, as in
 *    Hom_Grp or x^−1. A subscript stops at a Unicode superscript, so ℓ_P²
 *    keeps its square at full height; an exponent keeps Unicode subscripts
 *    of its own, as in X^m₂. A number keeps its thousands separators, as
 *    in 10^1,551.
 * An exponent that is asymptotic notation takes its argument with it, so
 * 2^o(n) raises all of o(n).
 *
 * Anything else is left exactly as written, including a caret or underscore
 * that has nothing to attach to, and an underscore inside a snake_case word
 * such as user_id.
 */

export type MathScript = 'sub' | 'sup';

export interface MathSegment {
  text: string;
  script: MathScript | null;
}

// Letters and decimal digits only: \p{L} and \p{N} would also take ² and ₙ,
// which are scripts in their own right.
const SCRIPT_ATOM = /^[-−+]?[\p{Lu}\p{Ll}\p{Lo}\p{Nd}′″∞]+(?:\.\p{Nd}+)?/u;

/** A number written with thousands separators, as in 10^1,551. */
const GROUPED_NUMBER = /^[-−+]?\p{Nd}{1,3}(?:,\p{Nd}{3})+(?:\.\p{Nd}+)?/u;

const UNICODE_SUBSCRIPTS = /^[₀-₉ₐ-ₜᵢ-ᵪⱼ]+/u;

/** Exponents that are asymptotic notation when an argument follows: o(n), Θ(k). */
const ASYMPTOTIC = new Set(['o', 'O', 'Θ', 'Ω', 'ω']);

/** An underscore joining two lowercase words is an identifier, not a subscript. */
function isSnakeCase(source: string, underscore: number): boolean {
  const before = /(?<![\p{L}\p{N}])[a-z]{2,}$/u.test(source.slice(0, underscore));
  const after = /^[a-z]{2,}/.test(source.slice(underscore + 1));
  return before && after;
}

/** The group starting at the bracket at `open`, or null if it never closes. */
function group(source: string, open: number): { text: string; end: number } | null {
  const opener = source[open];
  const closer = opener === '{' ? '}' : ')';
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === opener) depth++;
    else if (source[i] === closer) {
      depth--;
      if (depth === 0) return { text: source.slice(open + 1, i), end: i + 1 };
    }
  }
  return null;
}

/** The script starting just after a marker at `start`, with where it ends. */
function scriptAt(source: string, start: number, script: MathScript): { text: string; end: number } | null {
  const next = source[start];
  if (next === '{') return group(source, start);
  if (next === '(') {
    const found = group(source, start);
    if (!found) return null;
    // A lone letter or digit in brackets is a derivative order: keep them.
    const keepBrackets = /^[\p{L}\p{N}]$/u.test(found.text);
    return keepBrackets ? { text: `(${found.text})`, end: found.end } : found;
  }
  const grouped = GROUPED_NUMBER.exec(source.slice(start));
  if (grouped) return { text: grouped[0], end: start + grouped[0].length };
  const atom = SCRIPT_ATOM.exec(source.slice(start));
  if (!atom) return null;
  let end = start + atom[0].length;
  if (script === 'sup') {
    // An exponent keeps its own Unicode subscripts: X^m₂, 2^ℵ₀.
    const own = UNICODE_SUBSCRIPTS.exec(source.slice(end));
    if (own) {
      end += own[0].length;
      return { text: source.slice(start, end), end };
    }
  }
  if (script === 'sup' && ASYMPTOTIC.has(atom[0]) && source[end] === '(') {
    const argument = group(source, end);
    if (argument) return { text: `${atom[0]}(${argument.text})`, end: argument.end };
  }
  return { text: atom[0], end };
}

export function parseMathText(source: string): MathSegment[] {
  const segments: MathSegment[] = [];
  let plain = '';
  const flushPlain = () => {
    if (plain) segments.push({ text: plain, script: null });
    plain = '';
  };

  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    const attaches = i > 0 && !/\s/.test(source[i - 1]);
    if ((ch === '_' || ch === '^') && attaches && !(ch === '_' && isSnakeCase(source, i))) {
      const script: MathScript = ch === '_' ? 'sub' : 'sup';
      const found = scriptAt(source, i + 1, script);
      if (found?.text) {
        flushPlain();
        segments.push({ text: found.text, script });
        i = found.end;
        continue;
      }
    }
    plain += ch;
    i++;
  }
  flushPlain();
  return segments;
}

const CANVAS_SCRIPT_SCALE = 0.75;
/** Baseline shift for each kind of text, in ems of the label's font size. */
const CANVAS_SHIFT = { sub: 0.28, sup: -0.42 } as const;

/** The canvas calls the drawing helpers need; CanvasRenderingContext2D satisfies it. */
export interface MathTextCanvas {
  font: string;
  textAlign: CanvasTextAlign;
  fillText(text: string, x: number, y: number): void;
  strokeText(text: string, x: number, y: number): void;
  measureText(text: string): { width: number };
}

function drawMathText(ctx: MathTextCanvas, method: 'fillText' | 'strokeText', text: string, x: number, y: number): void {
  const segments = text.includes('_') || text.includes('^') ? parseMathText(text) : [];
  const size = /(\d+(?:\.\d+)?)px/.exec(ctx.font);
  if (!size || segments.every((s) => s.script === null)) {
    ctx[method](text, x, y);
    return;
  }
  const px = Number(size[1]);
  const baseFont = ctx.font;
  const scriptFont = baseFont.replace(size[0], `${px * CANVAS_SCRIPT_SCALE}px`);
  const align = ctx.textAlign;

  const widths = segments.map((s) => {
    ctx.font = s.script ? scriptFont : baseFont;
    return ctx.measureText(s.text).width;
  });
  const total = widths.reduce((a, b) => a + b, 0);
  let cursor = x;
  if (align === 'center') cursor = x - total / 2;
  else if (align === 'right' || align === 'end') cursor = x - total;

  ctx.textAlign = 'left';
  segments.forEach((s, i) => {
    ctx.font = s.script ? scriptFont : baseFont;
    ctx[method](s.text, cursor, y + (s.script ? CANVAS_SHIFT[s.script] * px : 0));
    cursor += widths[i];
  });
  ctx.font = baseFont;
  ctx.textAlign = align;
}

/**
 * Like ctx.fillText, but draws "f_x" and "e^(−x²)" with real subscripts and
 * superscripts. Honours the context's textAlign; text without scripts goes
 * straight to fillText.
 */
export function fillMathText(ctx: MathTextCanvas, text: string, x: number, y: number): void {
  drawMathText(ctx, 'fillText', text, x, y);
}

/** The same for ctx.strokeText, for the halo drawn behind a label. */
export function strokeMathText(ctx: MathTextCanvas, text: string, x: number, y: number): void {
  drawMathText(ctx, 'strokeText', text, x, y);
}
