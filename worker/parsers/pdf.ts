/**
 * purpose: Normalize PDF source buffers for worker ingestion.
 * callers: worker/jobs/process-source.
 * deps: None.
 * API: parsePdfSource(buffer) returns trimmed source text.
 * side effects: None.
 */
export const parsePdfSource = (buffer: Buffer): string => buffer.toString("utf8").trim();
