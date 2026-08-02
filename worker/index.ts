/**
 * purpose: Bootstrap the background source-processing worker.
 * callers: npm run worker.
 * deps: @/worker/queues and @/worker/jobs/process-source.
 * API: Boots source worker process on module execution.
 * side effects: Connects to Redis and starts a BullMQ worker listener.
 */
import { processSourceJob } from "@/worker/jobs/process-source";
import { createSourceWorker } from "@/worker/queues";

createSourceWorker(async (job) => processSourceJob(job.data));
