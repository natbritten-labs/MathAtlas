import { perform, type Given, type TaskName } from '@/lib/cosmology/tasks';

self.onmessage = (e: MessageEvent<{ kind: TaskName; given: Given<TaskName> }>) => {
  self.postMessage(perform(e.data.kind, e.data.given));
};
