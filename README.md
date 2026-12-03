# Anička's Agency Hub – front-end demo prototype
React + TypeScript + Tailwind + shadcn-style components (Radix) + react-router + recharts.
No backend, auth, AI, email, upload or API keys. All data is in memory and resets on refresh.

    npm install
    npm run dev      # local development
    npm run build    # type-check and build to dist/

- src/data.ts – demo data · src/store.tsx – shared mock store
- src/schema.ts – table definitions, formulas, simulated workflows · src/ai.ts – simulated AI outputs
- src/pages/ – admin screens and the Czech client portal

Note: portal filtering here happens in the browser and is NOT security. A real build must enforce it on the server.
