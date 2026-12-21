/**
 * Builds a completed Common Paper Mutual NDA (Cover Page + Standard Terms)
 * as Markdown from the details a user enters in the form.
 *
 * The Markdown produced here is the single representation of the document:
 * it is rendered for the on-screen preview and is also what gets downloaded.
 */

export type Party = {
  name: string;
  title: string;
  company: string;
  noticeAddress: string;
};

export type NdaData = {
  purpose: string;
  /** ISO date (yyyy-mm-dd). */
  effectiveDate: string;
  mndaTerm: "expires" | "untilTerminated";
  mndaTermYears: number;
  confidentialityTerm: "years" | "perpetual";
  confidentialityYears: number;
  governingLaw: string;
  jurisdiction: string;
  modifications: string;
  party1: Party;
  party2: Party;
};

export const emptyParty: Party = { name: "", title: "", company: "", noticeAddress: "" };

/** Defaults mirror the suggestions in templates/Mutual-NDA-coverpage.md. */
export const defaultNdaData: NdaData = {
  purpose: "Evaluating whether to enter into a business relationship with the other party.",
  effectiveDate: "",
  mndaTerm: "expires",
  mndaTermYears: 1,
  confidentialityTerm: "years",
  confidentialityYears: 1,
  governingLaw: "",
  jurisdiction: "",
  modifications: "",
  party1: { ...emptyParty },
  party2: { ...emptyParty },
};

/** Backslash-escapes characters that would otherwise be read as Markdown syntax. */
export function escapeMarkdown(text: string): string {
  return text.replace(/[\\`*_[\]<>|#~&]/g, "\\$&");
}

/**
 * Escapes a line that starts its own Markdown block, so leading list markers
 * ("1.", "2)", "-", "+") and setext underlines ("---", "===") stay plain text.
 */
function escapeBlockLine(line: string): string {
  return escapeMarkdown(line)
    .replace(/^(\s*)(\d+)([.)])/, "$1$2\\$3")
    .replace(/^(\s*)([-+=])/, "$1\\$2");
}

/** Escaped user value, or a visible "[Placeholder]" when the field is blank. */
export function field(value: string, placeholder: string): string {
  const trimmed = value.trim();
  return trimmed ? escapeMarkdown(trimmed) : `[${placeholder}]`;
}

/** Like `field`, but collapses line breaks so the value fits in a table cell. */
export function cell(value: string, placeholder: string): string {
  const singleLine = value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join(", ");
  return field(singleLine, placeholder);
}

/** A free-text paragraph that keeps the user's line breaks. */
function multiline(value: string, placeholder: string): string {
  const trimmed = value.trim();
  if (!trimmed) return `[${placeholder}]`;
  return trimmed.split(/\r?\n/).map(escapeBlockLine).join("  \n");
}

export const MAX_YEARS = 99;

/** Coerces a term length to a whole number of years between 1 and MAX_YEARS. */
export function normalizeYears(years: number): number {
  return Math.min(MAX_YEARS, Math.max(1, Math.floor(years) || 1));
}

export function pluralizeYears(years: number): string {
  const n = normalizeYears(years);
  return `${n} year${n === 1 ? "" : "s"}`;
}

/** Formats an ISO date (yyyy-mm-dd) as e.g. "December 18, 2026". */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  // Years below 1000 only appear while a year is still being typed.
  if (!year || year < 1000 || !month || !day) return "[Effective Date]";
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function buildCoverPage(data: NdaData): string {
  const { party1: p1, party2: p2 } = data;

  const mndaTerm =
    data.mndaTerm === "expires"
      ? `Expires ${pluralizeYears(data.mndaTermYears)} from Effective Date.`
      : "Continues until terminated in accordance with the terms of the MNDA.";

  const confidentialityTerm =
    data.confidentialityTerm === "years"
      ? `${pluralizeYears(data.confidentialityYears)} from Effective Date, but in the case of trade secrets until Confidential Information is no longer considered a trade secret under applicable laws.`
      : "In perpetuity.";

  return `# Mutual Non-Disclosure Agreement

## Cover Page

This Mutual Non-Disclosure Agreement (the “MNDA”) consists of: (1) this Cover Page (“**Cover Page**”) and (2) the Common Paper Mutual NDA Standard Terms Version 1.0 (“**Standard Terms**”) identical to those posted at [commonpaper.com/standards/mutual-nda/1.0](https://commonpaper.com/standards/mutual-nda/1.0). Any modifications of the Standard Terms should be made on the Cover Page, which will control over conflicts with the Standard Terms.

### Purpose

${multiline(data.purpose, "Purpose")}

### Effective Date

${formatDate(data.effectiveDate)}

### MNDA Term

${mndaTerm}

### Term of Confidentiality

${confidentialityTerm}

### Governing Law & Jurisdiction

Governing Law: ${field(data.governingLaw, "Governing Law")}

Jurisdiction: ${field(data.jurisdiction, "Jurisdiction")}

### MNDA Modifications

${data.modifications.trim() ? multiline(data.modifications, "Modifications") : "None."}

By signing this Cover Page, each party agrees to enter into this MNDA as of the Effective Date.

| | PARTY 1 | PARTY 2 |
| :--- | :----: | :----: |
| Signature | | |
| Print Name | ${cell(p1.name, "Party 1 Name")} | ${cell(p2.name, "Party 2 Name")} |
| Title | ${cell(p1.title, "Party 1 Title")} | ${cell(p2.title, "Party 2 Title")} |
| Company | ${cell(p1.company, "Party 1 Company")} | ${cell(p2.company, "Party 2 Company")} |
| Notice Address | ${cell(p1.noticeAddress, "Party 1 Notice Address")} | ${cell(p2.noticeAddress, "Party 2 Notice Address")} |
| Date | | |

Common Paper Mutual Non-Disclosure Agreement (Version 1.0) free to use under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
`;
}

/**
 * Converts a raw Standard Terms template into plain Markdown by unwrapping its `<span …>…</span>`
 * markers: variables that reference Cover Page terms, section headers and anchors.
 */
export function prepareStandardTerms(rawTemplate: string): string {
  return rawTemplate.replace(/<span[^>]*>(.*?)<\/span>/g, "$1").trim();
}

/** The complete MNDA: filled-in Cover Page followed by the Standard Terms. */
export function buildNdaMarkdown(data: NdaData, standardTerms: string): string {
  return `${buildCoverPage(data)}\n---\n\n${standardTerms}\n`;
}

/** A filesystem-friendly download name from a title and the parties, e.g. "Mutual-NDA-Acme-Globex.md". */
export function documentFilename(title: string, party1: Party, party2: Party): string {
  const slug = (s: string) => s.trim().replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const parts = [slug(title), slug(party1.company), slug(party2.company)].filter(Boolean);
  return `${parts.join("-")}.md`;
}

export function ndaFilename(data: NdaData): string {
  return documentFilename("Mutual NDA", data.party1, data.party2);
}
