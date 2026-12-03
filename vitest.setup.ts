import '@testing-library/jest-dom/vitest';

import { afterEach } from 'vitest';
import { setImmediate } from 'node:timers/promises';

// The numerical suites can run synchronous calculations for more than a minute
// across consecutive tests. Let worker IPC/reporting callbacks run between tests
// so Vitest's onTaskUpdate RPC does not time out on slower CI runners. This uses
// Node's real event loop even when a component test enables fake timers.
afterEach(async () => {
  await setImmediate();
});
