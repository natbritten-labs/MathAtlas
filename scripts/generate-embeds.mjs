import fs from 'node:fs';
import path from 'node:path';
import { identify } from './lesson-demos.cjs';

const output = 'lib/generated-embeds';
fs.mkdirSync(output, { recursive: true });
const ids = new Set();
const loaders = [];
const stale = new Set(fs.readdirSync(output).filter((name) => name.endsWith('.tsx')));
function write(file, body) {
  stale.delete(file);
  const target = path.join(output, file);
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== body) fs.writeFileSync(target, body);
}
for (const dir of fs.readdirSync('app', { withFileTypes: true })) {
  if (!dir.isDirectory() || dir.name === 'embed') continue;
  const rows = [];
  for (const lesson of fs.readdirSync('app/' + dir.name)) {
    const file = ['app', dir.name, lesson, 'page.tsx'].join('/');
    if (!fs.existsSync(file)) continue;
    for (const { id, from, member, jsx, name } of identify(file, fs.readFileSync(file, 'utf8'))) {
      if (!from?.startsWith('@/components/') || !member || ids.has(id))
        throw Error('Check demo import or duplicate ID: ' + id);
      ids.add(id);
      if (name === 'RankTheAtlas') continue; // receives server-only graph data in the route
      rows.push(`  '${id}': async () => {
    const { ${member === name ? name : member + ': ' + name} } = await import('${from}');
    return { default: () => ${jsx} };
  },`);
    }
  }
  if (!rows.length) continue;
  // Split by subject, then by component. Only the selected subject's import
  // table and the selected demo need to reach the browser.
  write(dir.name + '.tsx', `export const models = {\n${rows.join('\n')}\n};\n`);
  loaders.push(`  '${dir.name}': () => import('./${dir.name}'),`);
}
for (const file of stale) fs.unlinkSync(path.join(output, file));
write(
  'loaders.ts',
  `import type { ComponentType } from 'react';
export const loaders: Record<string, () => Promise<{models:Record<string,()=>Promise<{default:ComponentType}>>}>> = {
${loaders.join('\n')}
};\n`,
);
write('ids.json', JSON.stringify([...ids]));
console.log('Indexed ' + ids.size + ' lesson demos.');
