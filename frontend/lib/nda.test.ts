import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildCoverPage,
  buildNdaMarkdown,
  defaultNdaData,
  escapeMarkdown,
  formatDate,
  ndaFilename,
  prepareStandardTerms,
  type NdaData,
} from "./nda";

const filled: NdaData = {
  ...defaultNdaData,
  purpose: "Exploring a joint venture.",
  effectiveDate: "2026-12-18",
  mndaTermYears: 2,
  confidentialityYears: 3,
  governingLaw: "Delaware",
  jurisdiction: "courts located in New Castle, DE",
  party1: { name: "Ada Lovelace", title: "CEO", company: "Acme Inc.", noticeAddress: "ada@acme.com" },
  party2: { name: "Alan Turing", title: "CTO", company: "Globex", noticeAddress: "1 Main St\nSpringfield" },
};

describe("formatDate", () => {
  it("formats ISO dates in long US form without timezone drift", () => {
    expect(formatDate("2026-01-01")).toBe("January 1, 2026");
  });

  it("shows a placeholder for a missing date", () => {
    expect(formatDate("")).toBe("[Effective Date]");
  });

  it("shows a placeholder while a year is still being typed", () => {
    expect(formatDate("0002-12-18")).toBe("[Effective Date]");
  });
});

describe("buildCoverPage", () => {
  it("fills in all key details", () => {
    const md = buildCoverPage(filled);
    expect(md).toContain("Exploring a joint venture.");
    expect(md).toContain("December 18, 2026");
    expect(md).toContain("Expires 2 years from Effective Date.");
    expect(md).toContain("3 years from Effective Date, but in the case of trade secrets");
    expect(md).toContain("Governing Law: Delaware");
    expect(md).toContain("Jurisdiction: courts located in New Castle, DE");
    expect(md).toContain("| Print Name | Ada Lovelace | Alan Turing |");
    expect(md).toContain("| Company | Acme Inc. | Globex |");
  });

  it("collapses multi-line notice addresses into one table cell", () => {
    expect(buildCoverPage(filled)).toContain("| ada@acme.com | 1 Main St, Springfield |");
  });

  it("uses singular 'year' for a one-year term", () => {
    expect(buildCoverPage({ ...filled, mndaTermYears: 1 })).toContain("Expires 1 year from Effective Date.");
  });

  it("supports open-ended and perpetual terms", () => {
    const md = buildCoverPage({ ...filled, mndaTerm: "untilTerminated", confidentialityTerm: "perpetual" });
    expect(md).toContain("Continues until terminated in accordance with the terms of the MNDA.");
    expect(md).toContain("In perpetuity.");
    expect(md).not.toContain("Expires");
  });

  it("shows placeholders for blank fields and 'None.' for no modifications", () => {
    const md = buildCoverPage(defaultNdaData);
    expect(md).toContain("Governing Law: [Governing Law]");
    expect(md).toContain("| Company | [Party 1 Company] | [Party 2 Company] |");
    expect(md).toMatch(/### MNDA Modifications\n\nNone\./);
  });

  it("escapes user input so it cannot break the table or inject Markdown", () => {
    const md = buildCoverPage({ ...filled, party1: { ...filled.party1, company: "A|B *Co*" } });
    expect(md).toContain("| Company | A\\|B \\*Co\\* | Globex |");
  });
});

describe("free-text paragraphs", () => {
  it.each([
    ["1. Evaluate the deal", "1\\. Evaluate the deal"],
    ["- Evaluate", "\\- Evaluate"],
    ["+ Evaluate", "\\+ Evaluate"],
    ["Evaluate\n---", "Evaluate  \n\\---"],
    ["Evaluate\n===", "Evaluate  \n\\==="],
    ["R&D &amp; more", "R\\&D \\&amp; more"],
  ])("keeps %j as plain text", (purpose, expected) => {
    expect(buildCoverPage({ ...filled, purpose })).toContain(`### Purpose\n\n${expected}\n`);
  });
});

describe("term lengths", () => {
  it("never shows a blank, zero or oversized term", () => {
    expect(buildCoverPage({ ...filled, mndaTermYears: 0 })).toContain("Expires 1 year from Effective Date.");
    expect(buildCoverPage({ ...filled, confidentialityYears: 1e21 })).toContain("99 years from Effective Date");
  });
});

describe("escapeMarkdown", () => {
  it("leaves plain text unchanged", () => {
    expect(escapeMarkdown("Acme, Inc. (Delaware)")).toBe("Acme, Inc. (Delaware)");
  });
});

describe("prepareStandardTerms", () => {
  const raw = readFileSync(path.join(__dirname, "../../templates/Mutual-NDA.md"), "utf-8");

  it("unwraps every cover page link in the real template", () => {
    const terms = prepareStandardTerms(raw);
    expect(terms).not.toContain("<span");
    expect(terms).toContain("solely for the Purpose;");
    expect(terms.startsWith("# Standard Terms")).toBe(true);
  });

  it("is appended after the cover page in the full document", () => {
    const md = buildNdaMarkdown(filled, prepareStandardTerms(raw));
    expect(md.indexOf("## Cover Page")).toBeLessThan(md.indexOf("# Standard Terms"));
  });
});

describe("ndaFilename", () => {
  it("names the file after both companies", () => {
    expect(ndaFilename(filled)).toBe("Mutual-NDA-Acme-Inc-Globex.md");
  });

  it("falls back to a generic name", () => {
    expect(ndaFilename(defaultNdaData)).toBe("Mutual-NDA.md");
  });
});
