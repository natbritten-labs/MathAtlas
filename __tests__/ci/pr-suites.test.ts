// @vitest-environment node
import { expect, it } from 'vitest';
import { select } from '../../scripts/pr-suites.mjs';

it('combines routes, components, configs and library names without duplicate suites', () => {
  expect(select([
    'app/abc-conjecture/a-plus-b-equals-c/page.tsx', 'components/AbcConjecture/Demo.tsx',
    'lib/abc/bounds.ts', 'lib/integral-calculus-config.ts', '__tests__/topology/example.test.ts',
  ])).toEqual({ folders: new Set(['abc', 'registry', 'calculus', 'topology']), related: [] });
});

it('uses dependency tracing for shared code and modules without their own suite', () => {
  const files = ['components/shared/DemoShare.tsx', 'hooks/useTimer.ts', 'lib/a-module-without-tests/example.ts'];
  expect(select([...files, 'lib/linear-algebra/math.ts'])).toEqual({
    folders: new Set(['linear-algebra']), related: files,
  });
});

it('skips docs but checks narration files read from disk', () => {
  expect(select(['README.md', 'public/icon.svg'])).toEqual({ folders: new Set(), related: [] });
  expect(select(['narrations/topology/basics.txt']).folders).toEqual(new Set(['audio', 'registry']));
});

it('checks the selector when the workflow changes', () => {
  expect(select(['.github/workflows/test.yml']).folders).toEqual(new Set(['ci']));
});
