/**
 * purpose: Normalize raw text source bodies for worker ingestion.
 * callers: worker/jobs/process-source.
 * deps: None.
 * API: parseTextSource(input) returns trimmed source text.
 * side effects: None.
 */
export const parseTextSource = (input: string): string => input.trim();
