"use client";

import type { ReactNode } from "react";
import { MAX_YEARS, type NdaData, type Party } from "@/lib/nda";

type Props = {
  data: NdaData;
  onChange: (data: NdaData) => void;
};

const baseInputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200";
const inputClass = `${baseInputClass} w-full`;
const yearsInputClass = `${baseInputClass} w-20 shrink-0`;

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-zinc-800">{label}</span>
      {hint && <span className="block text-xs text-zinc-500">{hint}</span>}
      {children}
    </label>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <legend className="px-1 text-sm font-semibold uppercase tracking-wide text-zinc-500">{title}</legend>
      {children}
    </fieldset>
  );
}

/**
 * Parses a years input. 0 means "blank" so the field can be cleared while typing;
 * the document itself always shows a valid term (see normalizeYears).
 */
function toYears(value: string): number {
  return Math.min(MAX_YEARS, Math.max(0, Math.floor(Number(value)) || 0));
}

export function NdaForm({ data, onChange }: Props) {
  const set = <K extends keyof NdaData>(key: K, value: NdaData[K]) => onChange({ ...data, [key]: value });

  const setParty = (key: "party1" | "party2", field: keyof Party, value: string) =>
    set(key, { ...data[key], [field]: value });

  const partyFields = (key: "party1" | "party2") => (
    <div className="space-y-3">
      <Field label="Company">
        <input className={inputClass} value={data[key].company} onChange={(e) => setParty(key, "company", e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Signatory name">
          <input className={inputClass} value={data[key].name} onChange={(e) => setParty(key, "name", e.target.value)} />
        </Field>
        <Field label="Title">
          <input className={inputClass} value={data[key].title} onChange={(e) => setParty(key, "title", e.target.value)} />
        </Field>
      </div>
      <Field label="Notice address" hint="Email or postal address">
        <textarea
          className={inputClass}
          rows={2}
          value={data[key].noticeAddress}
          onChange={(e) => setParty(key, "noticeAddress", e.target.value)}
        />
      </Field>
    </div>
  );

  return (
    <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
      <Section title="Agreement">
        <Field label="Purpose" hint="How Confidential Information may be used">
          <textarea className={inputClass} rows={3} value={data.purpose} onChange={(e) => set("purpose", e.target.value)} />
        </Field>

        <Field label="Effective date" hint="Leave blank to use today's date">
          <input
            type="date"
            className={inputClass}
            value={data.effectiveDate}
            onChange={(e) => set("effectiveDate", e.target.value)}
          />
        </Field>

        <div className="space-y-2">
          <span className="text-sm font-medium text-zinc-800">MNDA term</span>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input type="radio" checked={data.mndaTerm === "expires"} onChange={() => set("mndaTerm", "expires")} />
            Expires
            <input
              type="number"
              min={1}
              max={MAX_YEARS}
              aria-label="MNDA term in years"
              className={yearsInputClass}
              value={data.mndaTermYears || ""}
              onChange={(e) => onChange({ ...data, mndaTerm: "expires", mndaTermYears: toYears(e.target.value) })}
            />
            year(s) from the effective date
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="radio"
              checked={data.mndaTerm === "untilTerminated"}
              onChange={() => set("mndaTerm", "untilTerminated")}
            />
            Continues until terminated
          </label>
        </div>

        <div className="space-y-2">
          <span className="text-sm font-medium text-zinc-800">Term of confidentiality</span>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="radio"
              checked={data.confidentialityTerm === "years"}
              onChange={() => set("confidentialityTerm", "years")}
            />
            <input
              type="number"
              min={1}
              max={MAX_YEARS}
              aria-label="Confidentiality term in years"
              className={yearsInputClass}
              value={data.confidentialityYears || ""}
              onChange={(e) =>
                onChange({ ...data, confidentialityTerm: "years", confidentialityYears: toYears(e.target.value) })
              }
            />
            year(s) from the effective date
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="radio"
              checked={data.confidentialityTerm === "perpetual"}
              onChange={() => set("confidentialityTerm", "perpetual")}
            />
            In perpetuity
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Governing law" hint="State, e.g. Delaware">
            <input className={inputClass} value={data.governingLaw} onChange={(e) => set("governingLaw", e.target.value)} />
          </Field>
          <Field label="Jurisdiction" hint="e.g. New Castle, DE">
            <input className={inputClass} value={data.jurisdiction} onChange={(e) => set("jurisdiction", e.target.value)} />
          </Field>
        </div>

        <Field label="MNDA modifications" hint="Optional changes to the Standard Terms">
          <textarea
            className={inputClass}
            rows={2}
            value={data.modifications}
            onChange={(e) => set("modifications", e.target.value)}
          />
        </Field>
      </Section>

      <Section title="Party 1">{partyFields("party1")}</Section>
      <Section title="Party 2">{partyFields("party2")}</Section>
    </form>
  );
}
