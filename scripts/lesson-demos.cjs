// eslint-disable-next-line @typescript-eslint/no-require-imports -- shared with the CommonJS build loader
const ts = require('typescript');

// Lesson pages render their interactive components as self-closing JSX,
// including inside ClientOnly and the demo prop of DemoSection.
const prose = new Set([
  'SectionHeader',
  'LessonLink',
  'Lesson',
  'Knot',
  'Section',
  'Part',
  'Takeaways',
  'DemoSection',
  'HemisphereDiagram',
]);

function lessonDemos(file, source) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const imports = new Map();
  for (const node of tree.statements) {
    if (ts.isImportDeclaration(node)) {
      const clause = node.importClause;
      const from = node.moduleSpecifier.text;
      if (clause?.name) imports.set(clause.name.text, { from, member: 'default' });
      const bindings = clause?.namedBindings;
      if (bindings && ts.isNamedImports(bindings))
        for (const e of bindings.elements)
          imports.set(e.name.text, { from, member: (e.propertyName ?? e.name).text });
    }
    if (ts.isVariableStatement(node))
      for (const declaration of node.declarationList.declarations) {
        const code = declaration.initializer?.getText() ?? '';
        const match = code.match(/import\(['"]([^'"]+)['"]\)/);
        if (match)
          imports.set(declaration.name.getText(), {
            from: match[1],
            member: code.match(/=>\s*\w+\.(\w+)/)?.[1] ?? 'default',
          });
      }
  }
  const demos = [];
  function visit(node) {
    if (ts.isJsxSelfClosingElement(node)) {
      const name = node.tagName.getText();
      if (/^[A-Z]/.test(name) && !prose.has(name)) {
        const slug = name
          .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
          .replace(/([a-z])([A-Z0-9])/g, '$1-$2')
          .toLowerCase();
        demos.push({
          name,
          slug,
          ...imports.get(name),
          start: node.getStart(),
          end: node.end,
          jsx: node.getText(),
        });
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return demos;
}

function identify(file, source) {
  const [, subject, lesson] = file.replaceAll('\\', '/').match(/app\/([a-z0-9-]+)\/([a-z0-9-]+)\/page.tsx$/) ?? [];
  if (!subject) return [];
  return lessonDemos(file, source).map((d) => ({
    ...d,
    subject,
    lesson,
    id: [subject, lesson, d.slug].join('--'),
  }));
}
module.exports = { identify };
