# Embarance – Web Client

Embarance is a multi-tenant B2B SaaS platform for insurers' claim operations. A claim file collects documents such as the accident report, vehicle registration, policy and invoices. Embarance reads them, extracts fields such as plate, dates and amounts, and shows each value with the page and the exact text it was read from. It flags missing documents and values that differ between documents. A person always makes the final call: every field is approved, corrected or rejected, and every inconsistency is confirmed or closed as a false alarm.

This repository contains the **React web client**. The API and the local document processing service live in [embarance-api](https://github.com/emirlls/embarance-api).

![Welcome page](.github/assets/welcome.png)

## Screens

The screenshots use demo data.

| Dashboard | Claims |
|---|---|
| ![Dashboard of open claims, reviews and SLA](.github/assets/dashboard.png) | ![Claim list with SLA, missing documents and review need](.github/assets/claims.png) |
| **Claim overview** | **Inconsistencies between documents** |
| ![Claim overview with sourced incident summary](.github/assets/claim-overview.png) | ![Values that differ between documents, with source quotes](.github/assets/inconsistencies.png) |
| **Document review** | **Review queue** |
| ![Document viewer with read fields and their confidence](.github/assets/document-review.png) | ![Review queue ordered by severity and SLA](.github/assets/review-queue.png) |
| **Organization picker** | **Dark theme** |
| ![Picking one of the account's organizations](.github/assets/organization-picker.png) | ![Document review in dark theme](.github/assets/document-review-dark.png) |

![Dashboard in dark theme](.github/assets/dashboard-dark.png)

## What the client covers

- **Welcome page:** a public introduction with a marked sample document, the path of a claim file from upload to decision, real screens and a short user guide. Visitors can open their own organization from here.
- **Sign-in and organizations:** sign in with a user name or e-mail and a password, no organization code. An account in several organizations picks one after signing in and can switch from the menu.
- **Dashboard:** open claims by status, reviews waiting, missing and failed documents, and SLA.
- **Claims:** a filterable list, claim details, documents, analysis, missing documents, inconsistencies, tasks and notes, a timeline and the change history.
- **Document review:** a PDF and image viewer next to the read fields; selecting a field highlights where it was read. Fields are approved, corrected or rejected.
- **Review queue and my tasks:** open inconsistencies and documents to review, most severe first.
- **Organization admin:** members and roles, required documents and fields, the pilot report and the audit log.
- **Platform admin:** organizations and the setting that lets visitors open their own organization.
- **Light, dark and system themes; Turkish and English.**

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (React 19 SPA)"]
        PAGES["Pages and components<br/>src/features/*"]
        QUERY["TanStack Query<br/>cache, mutations, invalidation"]
        HTTP["axios client<br/>token refresh, __tenant header"]
        SESSION["Session store (zustand)<br/>tokens, selected organization"]
    end
    API["Embarance API"]
    PAGES --> QUERY --> HTTP -->|REST| API
    HTTP --> SESSION
    SESSION -->|/connect/token| API
```

- **Organizations are ABP tenants.** The selected organization is kept in the session store and sent as the `__tenant` header; account-level calls (sign-in, organization list, sign-up) are sent without it.
- **Feature folders:** each feature (`claims`, `documents`, `analysis`, `members` …) keeps its API calls, queries, components and pages together.
- **Server state only in TanStack Query:** mutations invalidate the queries they affect.
- **Permissions:** routes and actions are hidden by the member's permissions in the selected organization. This is for convenience only; the API checks every request.

## Tech stack

React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, React Router, React Hook Form + Zod, Radix UI, i18next, PDF.js, Vitest and Testing Library.

## Getting started

Start the API first (see [embarance-api](https://github.com/emirlls/embarance-api)), then:

```powershell
Copy-Item .env.example .env.local   # VITE_API_URL points to the API
npm install
npm run dev
```

Open http://localhost:5173.

| Command | What it does |
|---|---|
| `npm run dev` | development server |
| `npm run build` | type check and production build into `dist/` |
| `npm run lint` | type check |
| `npm test` | unit and component tests |

## License

[Apache License 2.0](LICENSE)
