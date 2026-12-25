import { perform, type Given, type TaskName } from '@/lib/group-theory/tasks';

self.onmessage = (e: MessageEvent<{ id: number; kind: TaskName; given: Given<TaskName> }>) => {
  const { id, kind, given } = e.data;
  self.postMessage({ id, result: perform(kind, given) });
};
