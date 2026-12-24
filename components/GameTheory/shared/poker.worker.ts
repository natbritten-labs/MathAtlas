import { train, type TrainingJob } from '@/lib/game-theory/training';

/** Runs one training job and posts each checkpoint. The page stops it by ending the worker. */
addEventListener('message', (e: MessageEvent<TrainingJob>) => {
  for (const progress of train(e.data)) postMessage(progress);
});
