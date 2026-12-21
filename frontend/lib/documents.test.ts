import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildDocument, buildGenericMarkdown, emptyDoc, NDA_ID, type DocState, type DocumentDef, type LibraryEntry } from "./documents";
import { buildNdaMarkdown, prepareStandardTerms } from "./nda";

const templates = path.join(__dirname, "../../templates");
const defs: DocumentDef[] = JSON.parse(readFileSync(path.join(templates, "documents.json"), "utf-8"));
const library: Record<string, LibraryEntry> = Object.fromEntries(
  defs.map((def) => [
    def.id,
    { def, standardTerms: prepareStandardTerms(readFileSync(path.join(templates, def.template), "utf-8")) },
  ]),
);

const acme = { name: "Ada Lovelace", title: "CEO", company: "Acme Inc.", noticeAddress: "ada@acme.com" };
const globex = { name: "Alan Turing", title: "CTO", company: "Globex", noticeAddress: "1 Main St" };
const sla: DocState = {
  ...emptyDoc,
  documentId: "sla",
  other: { party1: acme, party2: globex, terms: [{ key: "Target Uptime", value: "99.9%" }] },
};

describe("buildDocument", () => {
  it("returns null before a document is chosen", () => {
    expect(buildDocument(emptyDoc, library, "2026-12-21")).toBeNull();
  });

  it("builds the bespoke Mutual NDA, defaulting the effective date to today", () => {
    const doc = buildDocument({ ...emptyDoc, documentId: NDA_ID }, library, "2026-12-21")!;
    expect(doc.markdown).toBe(
      buildNdaMarkdown({ ...emptyDoc.nda, effectiveDate: "2026-12-21" }, library[NDA_ID].standardTerms),
    );
    expect(doc.filename).toBe("Mutual-NDA.md");
  });

  it("builds a generic document named after the document and parties", () => {
    const doc = buildDocument(sla, library, "2026-12-21")!;
    expect(doc.markdown.startsWith("# Service Level Agreement\n\n## Cover Page")).toBe(true);
    expect(doc.filename).toBe("Service-Level-Agreement-Acme-Inc-Globex.md");
  });

  it.each(defs.map((d) => d.id))("renders %s with no leftover template markup", (id) => {
    const { markdown } = buildDocument({ ...emptyDoc, documentId: id }, library, "2026-12-21")!;
    expect(markdown).not.toContain("<span");
  });
});

describe("buildGenericMarkdown", () => {
  const def = library.sla.def;

  it("fills key terms and parties", () => {
    const md = buildGenericMarkdown(def, sla.other, "");
    expect(md).toContain("| Target Uptime | 99.9% |");
    expect(md).toContain("| | PROVIDER | CUSTOMER |");
    expect(md).toContain("| Company | Acme Inc. | Globex |");
    expect(md).toContain("| Print Name | Ada Lovelace | Alan Turing |");
  });

  it("shows placeholders for blank values and ignores unknown keys", () => {
    const md = buildGenericMarkdown(def, { ...emptyDoc.other, terms: [{ key: "Bogus", value: "x" }] }, "");
    expect(md).toContain("| Support Channel | [Support Channel] |");
    expect(md).toContain("| Company | [Provider Company] | [Customer Company] |");
    expect(md).not.toContain("Bogus");
  });

  it("escapes values so they cannot break the table", () => {
    const md = buildGenericMarkdown(def, { ...sla.other, terms: [{ key: "Target Uptime", value: "99|9 *%*" }] }, "");
    expect(md).toContain("| Target Uptime | 99\\|9 \\*%\\* |");
  });
});
