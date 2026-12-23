import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { ESLint } from 'eslint';
import { select } from './pr-suites.mjs';

function run(...args) {
  execFileSync('npm', ['run', ...args], { stdio: 'inherit' });
}

// Actions checks out the synthetic merge. Its first parent is the exact base.
// Treat renames as removal + addition so both affected modules are covered.
const files = execFileSync('git', ['diff', '--no-renames', '--name-only', '-z',
  process.argv[3] ?? 'HEAD^1', 'HEAD', '--'], { encoding: 'utf8', maxBuffer: 16 << 20 })
  .split('\0').filter(Boolean);

if (process.argv[2] === 'lint') {
  const paths = files.filter(file => /\.[cm]?[jt]sx?$/.test(file) && existsSync(file));
  if (paths.length) {
    const eslint = new ESLint({ globInputPaths: false });
    const results = await eslint.lintFiles(paths);
    console.log((await eslint.loadFormatter()).format(results));
    if (results.some(result => result.errorCount)) process.exitCode = 1;
  } else console.log('No code to lint.');
} else if (process.argv[2] === 'test') {
  const { folders, related } = select(files);
  const filters = [...folders].map(dir => `__tests__/${dir}/`);
  if (related.length) {
    // Include the selected suites as explicit test inputs to avoid running overlaps twice.
    const tests = filters.flatMap(dir => readdirSync(dir, { recursive: true })
      .filter(name => /\.test\.tsx?$/.test(name)).map(name => dir + name));
    run('generate-search');
    execFileSync('node_modules/.bin/vitest', ['related', '--run', '--passWithNoTests', ...related, ...tests], { stdio: 'inherit' });
  } else if (filters.length) run('test:run', '--', ...filters);
  else console.log('No affected tests.');
} else throw new Error('Expected test or lint');
