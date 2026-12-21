/**
 * Supported documents (templates/documents.json) and the Markdown for the chosen one.
 * The Mutual NDA has its own cover page (nda.ts); every other document gets a generic
 * cover page with its key terms and parties, followed by its Standard Terms.
 */

import {
  buildNdaMarkdown,
  cell,
  defaultNdaData,
  documentFilename,
  emptyParty,
  ndaFilename,
  type NdaData,
  type Party,
} from "./nda";

export const NDA_ID = "mutual-nda";

export type DocumentDef = {
  id: string;
  name: string;
  summary: string;
  template: string;
  roles: string[];
  terms: { key: string; description: string }[];
};

/** A document definition with its prepared Standard Terms Markdown. */
export type LibraryEntry = { def: DocumentDef; standardTerms: string };

export type GenericData = {
  party1: Party;
  party2: Party;
  terms: { key: string; value: string }[];
};

/** The chosen document ("none" until chosen) and its fields. Mirrors DocState in backend/app/ai.py. */
export type DocState = {
  documentId: string;
  nda: NdaData;
  other: GenericData;
};

export const emptyDoc: DocState = {
  documentId: "none",
  nda: defaultNdaData,
  other: { party1: emptyParty, party2: emptyParty, terms: [] },
};

/** Cover Page (key terms + signature table) and Standard Terms for any non-NDA document. */
export function buildGenericMarkdown(def: DocumentDef, data: GenericData, standardTerms: string): string {
  const values = new Map(data.terms.map((t) => [t.key, t.value]));
  const keyTerms = def.terms.map((t) => `| ${t.key} | ${cell(values.get(t.key) ?? "", t.key)} |`).join("\n");
  const [role1, role2] = def.roles;
  const partyRow = (label: string, attr: keyof Party) =>
    `| ${label} | ${cell(data.party1[attr], `${role1} ${label}`)} | ${cell(data.party2[attr], `${role2} ${label}`)} |`;

  return `# ${def.name}

## Cover Page

This ${def.name} consists of this Cover Page and the Common Paper ${def.name} Standard Terms below. Any modifications of the Standard Terms should be made on the Cover Page, which will control over conflicts with the Standard Terms.

### Key Terms

| Term | Value |
| :--- | :--- |
${keyTerms}

By signing this Cover Page, each party agrees to enter into this agreement.

| | ${role1.toUpperCase()} | ${role2.toUpperCase()} |
| :--- | :----: | :----: |
| Signature | | |
${partyRow("Print Name", "name")}
${partyRow("Title", "title")}
${partyRow("Company", "company")}
${partyRow("Notice Address", "noticeAddress")}
| Date | | |

Based on the Common Paper ${def.name}, free to use under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

---

${standardTerms}
`;
}

/** Markdown and download name for the chosen document, or null before one is chosen. */
export function buildDocument(
  doc: DocState,
  library: Record<string, LibraryEntry>,
  today: string,
): { markdown: string; filename: string } | null {
  const entry = library[doc.documentId];
  if (!entry) return null;
  if (doc.documentId === NDA_ID) {
    const nda = { ...doc.nda, effectiveDate: doc.nda.effectiveDate || today };
    return { markdown: buildNdaMarkdown(nda, entry.standardTerms), filename: ndaFilename(nda) };
  }
  return {
    markdown: buildGenericMarkdown(entry.def, doc.other, entry.standardTerms),
    filename: documentFilename(entry.def.name, doc.other.party1, doc.other.party2),
  };
}
