import { startJob, type JobInput, type JobName } from './jobs';

/** Runs one job off the main thread and posts each partial answer. The page stops it by ending the worker. */
self.onmessage = (e: MessageEvent<{ name: JobName; input: JobInput<JobName> }>) => {
  for (const value of startJob(e.data.name, e.data.input)) self.postMessage({ value });
  self.postMessage({ done: true });
};
