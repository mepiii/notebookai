/**
 * purpose: Define BullMQ source queue and worker creation helpers.
 * callers: worker/index and future enqueue paths.
 * deps: bullmq, ioredis, and @/lib/env.
 * API: sourceQueueName, createSourceQueue(), and createSourceWorker(processor).
 * side effects: Opens Redis-backed BullMQ connections when called.
 */
import { Queue, Worker, type Job } from "bullmq";
import IORedis from "ioredis";
import { env } from "@/lib/env";
import type { ProcessSourceJobPayload, ProcessSourceJobResult } from "@/worker/jobs/process-source";

export const sourceQueueName = "source-processing";

const createRedisConnection = () => new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });

export type SourceJob = Job<ProcessSourceJobPayload, ProcessSourceJobResult, typeof sourceQueueName>;
export type SourceProcessor = (job: SourceJob) => Promise<ProcessSourceJobResult>;

export const createSourceQueue = (): Queue<ProcessSourceJobPayload, ProcessSourceJobResult, typeof sourceQueueName> =>
  new Queue(sourceQueueName, { connection: createRedisConnection() });

export const createSourceWorker = (processor: SourceProcessor): Worker<ProcessSourceJobPayload, ProcessSourceJobResult, typeof sourceQueueName> =>
  new Worker(sourceQueueName, processor, { connection: createRedisConnection() });
