/**
 * purpose: Split parsed source text into ordered fixed-size worker chunks.
 * callers: worker/jobs/process-source.
 * deps: None.
 * API: chunkText(text, size) returns ordered string chunks.
 * side effects: None.
 */
export const chunkText = (text: string, size: number): string[] => {
  if (!text) {
    return [];
  }

  const chunkSize = Math.max(1, Math.floor(size));
  const chunks: string[] = [];

  for (let start = 0; start < text.length; start += chunkSize) {
    chunks.push(text.slice(start, start + chunkSize));
  }

  return chunks;
};
