# Prelegal frontend

Next.js app, statically exported (`npm run build` writes `out/`) and served by the FastAPI backend. Users sign in on `/login` (placeholder, any credentials) and then use the Mutual NDA Creator: they enter the key details of a Mutual NDA in a form, sees the completed Common Paper Mutual Non-Disclosure Agreement update live, and can download it.

## Getting started

```bash
cd frontend
npm install
npm run dev     # http://localhost:3000 (UI only; sign-in needs the backend)
```

| Script          | Purpose                                 |
| --------------- | --------------------------------------- |
| `npm run dev`   | Start the dev server                    |
| `npm run build` | Static export to `out/`                 |
| `npm run lint`  | ESLint                                  |
| `npm test`      | Vitest unit tests                       |

## How it works

- **Session:** `lib/session.ts` calls `POST /api/auth/signin` and keeps the returned user in localStorage. `app/components/AppShell.tsx` redirects signed-out users to `/login` and shows the header with Sign out.

- **Template source:** `app/page.tsx` reads the Standard Terms from the repo's `../templates/Mutual-NDA.md` at build time, so `templates/` stays the single source of truth. The app must be run from `frontend/` with the repo checked out around it.
- **Document generation:** `lib/nda.ts` is a pure module that builds the whole agreement (filled-in Cover Page + Standard Terms) as Markdown. User input is escaped, and blank fields show visible `[Placeholders]`.
- **UI:** `app/components/NdaCreator.tsx` holds the form state and renders that Markdown with `react-markdown`. The same Markdown is what gets downloaded.
- **Download:** *Download (.md)* saves the Markdown file. *Print / Save as PDF* opens the browser's print dialog with a print stylesheet that shows only the document.
