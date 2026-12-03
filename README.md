# Anička’s Agency Hub

A front-end demo prototype for a small marketing agency. It brings together an agency admin workspace and read-only client portals, with sample data and simulated workflows.

## What’s included

- **Today dashboard:** daily tasks, overdue invoices, automation activity, monthly metrics, and client summaries.
- **Clients:** create demo client records, inspect client details, review approved ideal client profiles, and open a client portal preview.
- **Meetings and sales calls:** view records and run the simulated meeting-from-recording flow.
- **Ads and script drafts:** review demo ad performance and generate five simulated script drafts from a client’s sample data.
- **Invoices:** create monthly demo invoices, advance the demo date, and mark invoices as sent or paid.
- **Automations:** inspect and run simulated invoice and ad-sync workflows, including their run history.
- **Tables and agency playbook:** browse and edit the demo records, their linked data, and internal lessons.
- **Plan & Stack:** view the prototype’s planning and cost estimates.
- **Client portal:** view shared tasks, meetings, ads, invoices, and monthly metrics for a sample client.
- **Language selector:** switch the client portal between Czech and English. The selection is saved in the browser. The main admin workspace is already presented in English.

## Technology

- React 18 and TypeScript
- Vite
- Tailwind CSS
- React Router
- Radix UI primitives
- Recharts

There is no backend, authentication, external AI service, email service, upload service, or API integration. Actions described as simulated are local demo behavior.

## Requirements

- Node.js and npm

## Run locally

From the project directory:

```sh
npm ci
npm run dev
```

Vite prints a local development URL in the terminal.

## Build and preview

Create a production build:

```sh
npm run build
```

The build output is written to `dist/`. To serve that build locally:

```sh
npm run preview
```

## Demo behavior and data

The app seeds its data in `src/data.ts` and keeps changes in browser memory. Refreshing the page restores the seed data. The **Reset demo data** button also restores the sample records. The selected language is stored separately in browser local storage and remains selected after refresh.

The upload, meeting analysis, AI script generation, email, invoicing, and advertising integrations are simulations. For example, the recording flow only reads a selected file name; it does not upload the audio or perform real transcription. No external account or API key is required.

## Client portal limitation

Portal data is filtered in the browser using the sample sharing flags. This is for demonstration only and is **not access control**. Do not use this prototype with real client data. A production version must authenticate users and enforce client-specific access and sharing permissions on a server.

## Project layout

- `src/main.tsx` — app shell, navigation, theme and language controls, and route definitions
- `src/store.tsx` — shared demo state, reset behavior, toasts, and persisted language choice
- `src/data.ts` — table types and seeded sample data
- `src/schema.ts` — table definitions, calculations, record helpers, and simulated workflow logic
- `src/ai.ts` — simulated meeting output and script draft generation
- `src/ui.tsx` — shared UI components
- `src/pages/admin.tsx` — dashboard and client pages
- `src/pages/flows.tsx` — meetings, sales calls, ads, and scripts
- `src/pages/ops.tsx` — invoices, automations, and plan
- `src/pages/records.tsx` — data tables and agency playbook
- `src/pages/portal.tsx` — client portal and Czech/English text
- `src/index.css` — theme tokens, component styles, and motion preferences
- `index.html` — HTML entry point
- `vite.config.ts` — Vite configuration