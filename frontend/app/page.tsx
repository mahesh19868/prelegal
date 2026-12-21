import { readFileSync } from "node:fs";
import path from "node:path";
import type { DocumentDef, LibraryEntry } from "@/lib/documents";
import { prepareStandardTerms } from "@/lib/nda";
import { AppShell } from "./components/AppShell";
import { DocumentCreator } from "./components/DocumentCreator";

// The document registry and Standard Terms come straight from the repo's templates/ directory so it
// stays the single source of truth. Read at module scope, they are resolved at build time.
const templatesDir = path.join(process.cwd(), "..", "templates");
const read = (file: string) => readFileSync(path.join(templatesDir, file), "utf-8");
const defs: DocumentDef[] = JSON.parse(read("documents.json"));
const library: Record<string, LibraryEntry> = Object.fromEntries(
  defs.map((def) => [def.id, { def, standardTerms: prepareStandardTerms(read(def.template)) }]),
);

export default function Home() {
  return (
    <AppShell>
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-10 print:p-0">
        <header className="mb-8 print:hidden">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Prelegal</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-navy">Legal Document Creator</h1>
          <p className="mt-2 max-w-2xl text-zinc-600">
            Tell the AI assistant which agreement you need and it will guide you through it. Your Common Paper
            document fills in as you go. Download it when you&apos;re done.
          </p>
        </header>
        <DocumentCreator library={library} />
      </main>
    </AppShell>
  );
}
