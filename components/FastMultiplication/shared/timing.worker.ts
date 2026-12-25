import { runJob, type Job } from './timing';

self.onmessage = ({ data }: MessageEvent<{ id: number; job: Job }>) => {
  (self as unknown as Worker).postMessage({ id: data.id, timing: runJob(data.job) });
};
