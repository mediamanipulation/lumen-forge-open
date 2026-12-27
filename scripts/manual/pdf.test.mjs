import { describe, expect, it } from "vitest";
import { chapterStarts, countPdfPages, pageCountProblem } from "./pdf.mjs";

describe("countPdfPages", () => {
  it("counts page leaves, not the page tree", () => {
    const pdf =
      "%PDF-1.4\n1 0 obj\n<< /Type /Pages /Kids [3 0 R 4 0 R 5 0 R] /Count 3 >>\nendobj\n" +
      "3 0 obj\n<< /Type /Page /Parent 1 0 R >>\nendobj\n" +
      "4 0 obj\n<< /Type /Page /Parent 1 0 R >>\nendobj\n" +
      "5 0 obj\n<< /Type /Page /Parent 1 0 R >>\nendobj\n";
    expect(countPdfPages(new TextEncoder().encode(pdf))).toBe(3);
  });
});

describe("chapterStarts", () => {
  it("numbers each chapter's first page after the front matter", () => {
    expect(chapterStarts(2, [3, 1, 4])).toEqual([3, 6, 7]);
  });
});

describe("pageCountProblem", () => {
  it("is null when every part has pages", () => {
    expect(pageCountProblem(2, ["a", "b"], [3, 1])).toBeNull();
  });
  it("names the front matter and every chapter that counted 0 pages", () => {
    const msg = pageCountProblem(0, ["install", "tour", "ring"], [3, 0, 0]);
    expect(msg).toContain("the front matter");
    expect(msg).toContain('chapter "tour"');
    expect(msg).toContain('chapter "ring"');
    expect(msg).not.toContain("install");
  });
  it("catches a count that found no pages anywhere, which the total check would pass", () => {
    expect(pageCountProblem(0, ["a"], [0])).not.toBeNull();
  });
});
