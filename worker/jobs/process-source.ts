/**
 * purpose: Parse and chunk typed source bodies inside the background worker pipeline.
 * callers: worker/index and tests/integration/worker-process-source.test.
 * deps: @/worker/parsers/text, @/worker/parsers/pdf, @/worker/parsers/url, and @/worker/chunking.
 * API: processSourceJob(payload) returns normalized text plus ordered chunks.
 * side effects: May fetch remote content for URL sources.
 */
import { chunkText } from "@/worker/chunking";
import { parsePdfSource } from "@/worker/parsers/pdf";
import { parseTextSource } from "@/worker/parsers/text";
import { parseUrlSource } from "@/worker/parsers/url";

export type ProcessSourceJobPayload =
  | {
      type: "pdf";
      body: Buffer;
    }
  | {
      type: "text";
      body: string;
    }
  | {
      type: "url";
      body: string;
    };

export type ProcessSourceJobResult = {
  text: string;
  chunks: string[];
};

const parseSourceBody = async (payload: ProcessSourceJobPayload): Promise<string> => {
  switch (payload.type) {
    case "pdf":
      return parsePdfSource(payload.body);
    case "text":
      return parseTextSource(payload.body);
    case "url":
      return parseUrlSource(payload.body);
  }
};

export const processSourceJob = async (payload: ProcessSourceJobPayload): Promise<ProcessSourceJobResult> => {
  const text = await parseSourceBody(payload);

  return {
    text,
    chunks: chunkText(text, 300)
  };
};
