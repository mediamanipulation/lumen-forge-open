// Pure helpers for the manual PDF (scripts/manual-pdf.mjs); Vitest covers them.

// Counts page objects (/Type /Page, not /Pages) in a PDF's bytes. Chromium writes page dictionaries uncompressed.
export function countPdfPages(bytes) {
  const text = Buffer.from(bytes).toString("latin1");
  return (text.match(/\/Type\s*\/Page(?![A-Za-z])/g) || []).length;
}

// The 1-based page each chapter starts on, given the front matter's page count and each chapter's.
export function chapterStarts(frontPages, chapterPages) {
  const out = [];
  let next = frontPages + 1;
  for (const n of chapterPages) {
    out.push(next);
    next += n;
  }
  return out;
}

// What's wrong when the front matter or a chapter counted 0 pages, or null when every part has at
// least one. A 0 means the count failed (if Chromium's PDF output changed, countPdfPages could find
// no pages at all): the book's total would still match the sum, and every page number in the
// contents would be wrong.
export function pageCountProblem(frontPages, ids, chapterPages) {
  const empty = [];
  if (!(frontPages > 0)) empty.push("the front matter");
  ids.forEach((id, i) => {
    if (!(chapterPages[i] > 0)) empty.push(`chapter "${id}"`);
  });
  if (!empty.length) return null;
  return (
    `No pages counted for ${empty.join(", ")}, so the contents' page numbers would be wrong. ` +
    "Has Chromium's PDF output changed? See countPdfPages in scripts/manual/pdf.mjs. No PDF was written."
  );
}
