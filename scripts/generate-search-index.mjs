import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';

// Extract static reader-facing copy and follow each page's local demo/data imports.
// Run before dev/build/tests; keep the resulting corpus on the server only.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cache = new Map();
function source(file) {
  if (!cache.has(file)) cache.set(file, ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
  return cache.get(file);
}
function visit(node, fn) { fn(node); ts.forEachChild(node, child => visit(child, fn)); }
function literal(node) {
  if (!node) return '';
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) return literal(node.left) + literal(node.right);
  return '';
}
function fields(node) {
  return Object.fromEntries(node.properties.filter(ts.isPropertyAssignment).map(p => [p.name.getText().replace(/['"]/g, ''), literal(p.initializer)]));
}
const clean = text => text.replace(/&(?:rsquo|apos);/g, "'").replace(/&(?:ldquo|rdquo|quot);/g, '"').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/\s+/g, ' ').trim();
function prose(file) {
  const chunks = [];
  visit(source(file), node => {
    if (!node.parent) return;
    if (ts.isJsxText(node)) chunks.push(node.text);
    // Include descriptions, labels, and data-driven demo copy, but never CSS or imports.
    const isCopyField = ts.isPropertyAssignment(node.parent) && /^(title|shortTitle|name|label|description|explanation|text|caption|note|summary|author|concept|theorem)$/.test(node.parent.name.getText().replace(/['\"]/g, ''));
    const isVisibleValue = ts.isJsxExpression(node.parent) || ts.isJsxAttribute(node.parent) || isCopyField;
    const isText = ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node);
    if (isText && !ts.isImportDeclaration(node.parent) && !ts.isExpressionStatement(node.parent) &&
      !(ts.isJsxAttribute(node.parent) && !['title', 'description', 'label', 'aria-label'].includes(node.parent.name.getText())) &&
      /[\p{L}]/u.test(node.text) && (/\s/.test(node.text) || isVisibleValue) && !/(?:^[@./]|(?:text|bg|border|flex|grid|px|py|dark|hover)-)/.test(node.text)) chunks.push(node.text);
  });
  return clean(chunks.join(' '));
}
function resolveImport(file, name) {
  const base = name.startsWith('@/') ? path.join(root, name.slice(2)) : name.startsWith('.') ? path.resolve(path.dirname(file), name) : null;
  if (!base || !/\/(components|lib)\//.test(base) || /\/shared\/|PageLayout|feature-flags|audio-config|\/lib\/modules$/.test(base)) return null;
  return [base, `${base}.tsx`, `${base}.ts`, `${base}/index.tsx`, `${base}/index.ts`].find(p => fs.existsSync(p) && fs.statSync(p).isFile());
}
function content(file, seen = new Set()) {
  if (seen.has(file)) return '';
  seen.add(file);
  const chunks = [prose(file)];
  visit(source(file), node => {
    const name = ts.isImportDeclaration(node) ? literal(node.moduleSpecifier) : ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword ? literal(node.arguments[0]) : '';
    const dependency = name && resolveImport(file, name);
    if (dependency && !dependency.endsWith('-config.ts')) chunks.push(content(dependency, seen));
  });
  return clean(chunks.join(' '));
}
// Math modules come from the registry; each is gated by its own feature flag.
const registry = source(path.join(root, 'lib/modules.ts'));
const modules = [];
visit(registry, node => {
  if (ts.isObjectLiteralExpression(node)) {
    const data = fields(node);
    if (data.id && data.longDescription) {
      const features = node.properties.find(p => ts.isPropertyAssignment(p) && p.name.getText() === 'features');
      data.features = features && ts.isArrayLiteralExpression(features.initializer) ? features.initializer.elements.map(literal).join(' ') : '';
      modules.push({ ...data, href: `/${data.id}`, flag: data.id });
    }
  }
});
// Include public learning pages outside the module registry (such as the original
// cube lessons and solver). The homepage/search page are navigation, not results,
// and unlisted sections (the Economics Atlas while it is being built) stay out.
const UNLISTED = new Set(['search', 'economics']);
for (const entry of fs.readdirSync(path.join(root, 'app'), { withFileTypes: true })) {
  const file = path.join(root, 'app', entry.name, 'page.tsx');
  if (!entry.isDirectory() || UNLISTED.has(entry.name) || modules.some(m => m.id === entry.name) || !fs.existsSync(file)) continue;
  let metadata = {};
  let heading = '';
  visit(source(file), node => {
    if (ts.isVariableDeclaration(node) && node.name.getText() === 'metadata' && node.initializer && ts.isObjectLiteralExpression(node.initializer)) metadata = fields(node.initializer);
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText() === 'h1') heading = clean(node.children.filter(ts.isJsxText).map(child => child.text).join(' '));
  });
  modules.push({ id: entry.name, href: `/${entry.name}`, title: metadata.title?.split('|')[0].trim() || heading || entry.name, description: metadata.description || '', longDescription: '', features: '', standalone: true });
}
const documents = [];
for (const topic of modules) {
  const directory = path.join(root, 'app', topic.href);
  if (!fs.existsSync(directory)) throw new Error(`Missing module route: ${topic.href}`);
  const config = path.join(root, 'lib', `${topic.id}-config.ts`);
  const lessons = new Map();
  if (fs.existsSync(config)) visit(source(config), node => {
    if (ts.isObjectLiteralExpression(node)) {
      const info = fields(node);
      if (info.slug && info.title) lessons.set(info.slug, info);
    }
  });
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory() && !entry.name.startsWith('[')) walk(path.join(dir, entry.name));
      if (entry.name !== 'page.tsx') continue;
      const file = path.join(dir, entry.name);
      const slug = path.relative(directory, dir).split(path.sep).join('/');
      const info = lessons.get(slug);
      const title = slug ? info?.title || slug.split('/').pop().split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ') : topic.title;
      const description = slug ? info?.description || '' : topic.description;
      const narration = path.join(root, 'narrations', topic.id, `${slug || 'overview'}.txt`);
      documents.push({ href: `${topic.href}${slug ? `/${slug}` : ''}`, moduleId: topic.id, moduleTitle: topic.title, flag: topic.flag || '', kind: slug ? 'lesson' : topic.standalone ? 'page' : 'module', title, description, text: clean([slug ? '' : `${topic.longDescription} ${topic.features}`, content(file), fs.existsSync(narration) ? fs.readFileSync(narration, 'utf8') : '', info?.shortTitle || ''].join(' ')) });
    }
  }
  walk(directory);
}
fs.mkdirSync(path.join(root, 'lib/search'), { recursive: true });
fs.writeFileSync(path.join(root, 'lib/search/generated-index.json'), JSON.stringify(documents));
console.log(`Indexed ${documents.length} pages across ${modules.length} sections.`);
