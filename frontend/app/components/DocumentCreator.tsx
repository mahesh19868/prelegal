"use client";

import { useState, useSyncExternalStore } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { buildDocument, emptyDoc, type DocState, type LibraryEntry } from "@/lib/documents";
import { DocumentChat } from "./DocumentChat";

const noopSubscribe = () => () => {};

/** Local ISO date (yyyy-mm-dd). */
function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Today's date in the user's timezone. Empty during prerendering, so the
 * build date is never baked into the page and hydration stays consistent.
 */
function useToday(): string {
  return useSyncExternalStore(noopSubscribe, todayIso, () => "");
}

function downloadMarkdown(filename: string, markdown: string) {
  const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  // Deferred so every browser has started the download before the URL is released.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function DocumentCreator({ library }: { library: Record<string, LibraryEntry> }) {
  const [doc, setDoc] = useState<DocState>(emptyDoc);
  const today = useToday();
  const built = buildDocument(doc, library, today);

  const buttonClass =
    "rounded-md px-4 py-2 text-sm font-semibold shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] print:block">
      <section className="space-y-4 print:hidden">
        <h2 className="text-lg font-semibold text-zinc-900">Chat with the assistant</h2>
        <DocumentChat doc={doc} onChange={setDoc} />
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <h2 className="text-lg font-semibold text-zinc-900">Preview</h2>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!built}
              onClick={() => window.print()}
              className={`${buttonClass} border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100`}
            >
              Print / Save as PDF
            </button>
            <button
              type="button"
              disabled={!built}
              onClick={() => built && downloadMarkdown(built.filename, built.markdown)}
              className={`${buttonClass} bg-indigo-600 text-white hover:bg-indigo-500`}
            >
              Download (.md)
            </button>
          </div>
        </div>

        <article className="nda-document rounded-lg border border-zinc-200 bg-white p-8 shadow-sm lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto print:static print:max-h-none print:overflow-visible print:border-0 print:p-0 print:shadow-none">
          {built ? (
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{built.markdown}</ReactMarkdown>
          ) : (
            <p className="text-center text-muted">Tell the assistant which document you need and it will appear here.</p>
          )}
        </article>
      </section>
    </div>
  );
}
