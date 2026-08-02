/**
 * purpose: Format inline chunk citations for grounded chat responses.
 * callers: Prompt builders, future chat routes, and citation-focused tests.
 * deps: None.
 * API: formatCitation(chunkId) -> bracketed chunk reference string.
 * side effects: None.
 */
export const formatCitation = (chunkId: string): string => `[${chunkId}]`;
