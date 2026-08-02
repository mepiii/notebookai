/**
 * purpose: Verify worker text parsing and ordered fixed-size chunk splitting.
 * callers: Vitest unit suite.
 * deps: vitest, @/worker/chunking, and @/worker/parsers/text.
 * API: Exercises chunkText and parseTextSource for Task 7 worker pipeline behavior.
 * side effects: None.
 */
import { describe, expect, it } from "vitest";
import { chunkText } from "@/worker/chunking";
import { parseTextSource } from "@/worker/parsers/text";

describe("chunkText", () => {
  it("splits text into ordered chunks of the requested size", () => {
    expect(chunkText("abcdefghij", 4)).toEqual(["abcd", "efgh", "ij"]);
  });

  it("returns an empty array for blank text", () => {
    expect(chunkText("", 4)).toEqual([]);
  });
});

describe("parseTextSource", () => {
  it("trims surrounding whitespace", () => {
    expect(parseTextSource("  hello notebook  ")).toBe("hello notebook");
  });
});
