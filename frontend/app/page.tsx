import { readFileSync } from "node:fs";
import path from "node:path";
import { prepareStandardTerms } from "@/lib/nda";
import { AppShell } from "./components/AppShell";
import { NdaCreator } from "./components/NdaCreator";

// The Standard Terms come straight from the repo's templates/ directory so it stays
// the single source of truth. Read at module scope, it is resolved at build time.
const standardTerms = prepareStandardTerms(
  readFileSync(path.join(process.cwd(), "..", "templates", "Mutual-NDA.md"), "utf-8"),
);

export default function Home() {
  return (
    <AppShell>
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-10 print:p-0">
        <header className="mb-8 print:hidden">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Prelegal</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-navy">Mutual NDA Creator</h1>
          <p className="mt-2 max-w-2xl text-zinc-600">
            Chat with the AI assistant and your Common Paper Mutual Non-Disclosure Agreement fills in as you go. Download it
            when you&apos;re done.
          </p>
        </header>
        <NdaCreator standardTerms={standardTerms} />
      </main>
    </AppShell>
  );
}
