/**
 * purpose: Fetch and normalize URL source bodies for worker ingestion.
 * callers: worker/jobs/process-source.
 * deps: Global fetch.
 * API: parseUrlSource(url) returns trimmed source text.
 * side effects: Performs one HTTP fetch.
 */
export const parseUrlSource = async (url: string): Promise<string> => {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to fetch URL source: ${url}`);
  }

  return (await response.text()).trim();
};
