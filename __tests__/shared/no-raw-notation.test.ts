import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import ts from 'typescript';

/**
 * Prose must not show raw maths markers such as "α_A" or "2^n". In JSX text,
 * write <sub> and <sup>; for a label held as a string, render it through
 * MathText (or SvgMathText inside SVG text, fillMathText on a canvas).
 *
 * This checks JSX children only. Strings held elsewhere are not checked,
 * because some are in the syntax a visitor types into a formula box.
 */

const ROOT = path.resolve(__dirname, '../..');
const SCAN_DIRS = ['app', 'components'];

/** Tags whose text is shown as written, or already rendered as notation. */
const EXEMPT_TAGS = new Set(['pre', 'code', 'FormalSyntax', 'MathText', 'SvgMathText']);

/** A subscript marker after a short symbol: f_x, Hom_Grp, lim_(h → 0). */
const RAW_SUBSCRIPT = /(?<![\p{L}\p{N}_])([\p{L}∑∏∫∮∬∭∂∇]{1,4}|[)\]′])_(\{|\(|[\p{L}\p{N}])/u;
/** A superscript marker: x^2, e^(−x²), 2^{n}. */
const RAW_SUPERSCRIPT = /[\p{L}\p{N})\]]\^(\{|\(|[-−+]?[\p{L}\p{N}])/u;

/**
 * The entity names JSX decodes: the HTML 4 set. Any other name, including
 * valid HTML5 ones such as &Zopf; or &oint;, is printed as written.
 */
const JSX_ENTITIES = new Set(
  `quot amp apos lt gt nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg
  macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34
  iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute
  Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml
  Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml
  igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute
  ucirc uuml yacute thorn yuml OElig oelig Scaron scaron Yuml fnof circ tilde Alpha Beta Gamma
  Delta Epsilon Zeta Eta Theta Iota Kappa Lambda Mu Nu Xi Omicron Pi Rho Sigma Tau Upsilon Phi Chi
  Psi Omega alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho
  sigmaf sigma tau upsilon phi chi psi omega thetasym upsih piv ensp emsp thinsp zwnj zwj lrm rlm
  ndash mdash lsquo rsquo sbquo ldquo rdquo bdquo dagger Dagger bull hellip permil prime Prime
  lsaquo rsaquo oline frasl euro image weierp real trade alefsym larr uarr rarr darr harr crarr
  lArr uArr rArr dArr hArr forall part exist empty nabla isin notin ni prod sum minus lowast radic
  prop infin ang and or cap cup int there4 sim cong asymp ne equiv le ge sub sup nsub sube supe
  oplus otimes perp sdot lceil rceil lfloor rfloor lang rang loz spades clubs hearts diams`.split(/\s+/),
);
const NAMED_ENTITY = /&([A-Za-z][A-Za-z0-9]*);/g;

/** Stands for a child element when an element's children are read as one string. */
const ELEMENT = '\u0000';
/** Punctuation that sits against the script before it, so a dropped space is harmless. */
const CLOSING = /^[.,;:!?)\]}’”'"…]/u;

type Tree = ts.SourceFile;
type JsxParent = ts.JsxElement | ts.JsxFragment;

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) sourceFiles(full, out);
    else if (entry.name.endsWith('.tsx') && !entry.name.includes('.test.')) out.push(full);
  }
  return out;
}

const trees = new Map<string, Tree>();
function parse(file: string): Tree {
  let tree = trees.get(file);
  if (!tree) {
    tree = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    trees.set(file, tree);
  }
  return tree;
}

function tagName(node: ts.Node): string | null {
  if (ts.isJsxElement(node)) return node.openingElement.tagName.getText();
  if (ts.isJsxSelfClosingElement(node)) return node.tagName.getText();
  return null;
}

function isExempt(node: ts.Node): boolean {
  for (let at: ts.Node | undefined = node; at; at = at.parent) {
    if (ts.isJsxElement(at) && EXEMPT_TAGS.has(at.openingElement.tagName.getText())) return true;
  }
  return false;
}

function where(tree: Tree, position: number, snippet: string): string {
  const { line } = tree.getLineAndCharacterOfPosition(position);
  return `${path.relative(ROOT, tree.fileName)}:${line + 1}  …${snippet.replace(/\s+/g, ' ').trim()}…`;
}

/** Calls `visit` for every element or fragment that has children. */
function eachJsxParent(tree: Tree, visit: (parent: JsxParent) => void) {
  const walk = (node: ts.Node) => {
    if (ts.isJsxElement(node) || ts.isJsxFragment(node)) visit(node);
    ts.forEachChild(node, walk);
  };
  walk(tree);
}

/**
 * The children of one element as the string a visitor reads, with the source
 * position of each piece. A marker can be split across pieces: in
 * `y_{'{n+1}'}` the text ends at the underscore and the rest is an expression.
 * An expression that is not a plain string reads as "{", so `d^{value}` is
 * seen as a marker too.
 */
function childText(parent: JsxParent): { text: string; positionAt: (index: number) => number } {
  const pieces: { start: number; length: number; position: number }[] = [];
  let text = '';
  for (const child of parent.children) {
    let piece = ELEMENT;
    if (ts.isJsxText(child)) piece = child.text;
    else if (ts.isJsxExpression(child)) {
      const inner = child.expression;
      if (!inner) piece = '';
      else if (ts.isStringLiteral(inner) || ts.isNoSubstitutionTemplateLiteral(inner)) piece = inner.text;
      else piece = '{';
    }
    // A text node's own start skips its leading whitespace; its full start does not.
    pieces.push({ start: text.length, length: piece.length, position: child.getFullStart() });
    text += piece;
  }
  const positionAt = (index: number) => {
    const piece = pieces.findLast((p) => p.start <= index) ?? pieces[0];
    return piece.position + Math.min(index - piece.start, piece.length);
  };
  return { text, positionAt };
}

function rawNotation(file: string): string[] {
  const tree = parse(file);
  if (!tree.text.includes('_') && !tree.text.includes('^')) return [];
  const found: string[] = [];
  eachJsxParent(tree, (parent) => {
    const { text, positionAt } = childText(parent);
    const match = RAW_SUBSCRIPT.exec(text) ?? RAW_SUPERSCRIPT.exec(text);
    if (!match || isExempt(parent)) return;
    const snippet = text.slice(Math.max(0, match.index - 12), match.index + 24).replaceAll(ELEMENT, ' ');
    found.push(where(tree, positionAt(match.index), snippet));
  });
  return found;
}

function unknownEntities(file: string): string[] {
  const tree = parse(file);
  if (!tree.text.includes('&')) return [];
  const found: string[] = [];
  const check = (text: string, start: number) => {
    for (const match of text.matchAll(NAMED_ENTITY)) {
      if (!JSX_ENTITIES.has(match[1])) found.push(where(tree, start + match.index, match[0]));
    }
  };
  const walk = (node: ts.Node) => {
    if (ts.isJsxText(node)) check(node.text, node.getFullStart());
    else if (ts.isJsxAttribute(node) && node.initializer && ts.isStringLiteral(node.initializer)) {
      check(node.initializer.getText(), node.initializer.getStart());
    }
    ts.forEachChild(node, walk);
  };
  walk(tree);
  return found;
}

/** Whether the last thing this node renders is a subscript or superscript. */
function endsWithScript(node: ts.Node): boolean {
  const tag = tagName(node);
  if (tag === 'sub' || tag === 'sup' || tag === 'MathText') return true;
  if (!ts.isJsxElement(node) && !ts.isJsxFragment(node)) return false;
  const last = node.children.findLast((child) => !ts.isJsxText(child) || child.text.trim() !== '');
  return last !== undefined && !ts.isJsxText(last) && endsWithScript(last);
}

/**
 * JSX drops the line break between an element that ends a line and the text
 * that starts the next, so "C<sub>r</sub>⏎of radius" reads "Cᵣof radius".
 */
function lostSpaces(file: string): string[] {
  const tree = parse(file);
  if (!tree.text.includes('</su') && !tree.text.includes('MathText')) return [];
  const found: string[] = [];
  eachJsxParent(tree, (parent) => {
    parent.children.forEach((child, index) => {
      const next = parent.children[index + 1];
      if (!next || !ts.isJsxText(next) || !endsWithScript(child)) return;
      const lead = /^[ \t]*\r?\n\s*(\S.*)/u.exec(next.text);
      if (!lead || CLOSING.test(lead[1]) || isExempt(parent)) return;
      found.push(where(tree, child.getEnd(), `${child.getText().slice(-18)} ⏎ ${lead[1].slice(0, 18)}`));
    });
  });
  return found;
}

function scan(check: (file: string) => string[]): string[] {
  return SCAN_DIRS.flatMap((dir) => sourceFiles(path.join(ROOT, dir))).flatMap(check);
}

describe('maths notation in prose', () => {
  it('has no raw subscript or superscript markers in JSX text', () => {
    expect(scan(rawNotation), 'Use <sub>/<sup>, or MathText for a string label').toEqual([]);
  }, 60_000);

  it('uses only the entities JSX decodes', () => {
    expect(scan(unknownEntities), 'JSX prints this entity as written; type the character itself').toEqual([]);
  }, 60_000);

  it("keeps the space after a script that ends a source line", () => {
    expect(scan(lostSpaces), "Add {' '} after the script, or keep the next word on its line").toEqual([]);
  }, 60_000);
});
