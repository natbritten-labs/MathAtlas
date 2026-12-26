import { perform, type Given, type TaskName } from '@/lib/chaos/tasks';

self.onmessage = (e: MessageEvent<{ kind: TaskName; given: Given<TaskName> }>) => {
  for (const result of perform(e.data.kind, e.data.given)) self.postMessage({ result, done: false });
  self.postMessage({ result: null, done: true });
};
