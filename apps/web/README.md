# EquipLedger web app

Construction companies use it to reserve machines, approve requests, and see what each machine earns and costs. It is built with Vite, React, TypeScript, React Router and Tailwind CSS, from the mockups in [docs/designs](../../docs/designs).

There is no server behind it yet. All data lives in the browser's sessionStorage, sign-in is simulated, and no email is sent. It does not call `apps/api`.

## Run it

You need Node 24 or newer and pnpm. Both commands work in the repository root and in `apps/web`:

```sh
pnpm install
npm run dev
```

Then open http://localhost:5173 and sign in. The form is already filled in.

In `apps/web` there are also:

| Command | What it does |
| --- | --- |
| `npm run build` | Checks the types and builds the app into `dist/` |
| `npm run preview` | Serves that build at http://localhost:4173 |
| `npm test` | Runs the unit tests |
| `npm run typecheck` | Checks the types only |
| `npm run lint` | Runs oxlint |

## Demo accounts

Every account has the password `Nordbau-2026`.

| Email | Role |
| --- | --- |
| lukas.weber@nordbau.de | Admin at Nordbau Tiefbau, PM at Rhein-Main Hochbau, Foreman at Alpen Kran & Logistik |
| m.hoffmann@nordbau.de | PM at Nordbau Tiefbau |
| a.schulz@nordbau.de | Equipment Manager at Nordbau Tiefbau |
| s.krueger@nordbau.de | Foreman at Nordbau Tiefbau |
| j.neumann@rm-hochbau.de | Admin at Rhein-Main Hochbau |
| m.gruber@alpenkran.at | Admin at Alpen Kran & Logistik |

Two invitations are waiting: `/login?invite=k-bauer` can still be used, and `/login?invite=t-lang` has expired. Anyone who signs up with an invited email address joins that company.

## The data

- The first visit fills sessionStorage from `src/data/seed.ts`, under the key `equipment-platform`. Every change is saved there.
- Each browser tab has its own data and loses it when it is closed. To start over in an open tab, run `sessionStorage.clear()` in the browser console and reload the page.
- The sample dates move with the calendar, so some machines are always on site and some requests are always pending.
- Time passes by itself. Every 30 seconds the app starts and ends reservations, issues invoices for the ones that have ended, and posts monthly payments that are due.
- When you change the shape of the data, raise `DATA_VERSION` in `src/data/seed.ts`. Open tabs then start again with the new sample data instead of breaking.

## Where things are

| In `src/` | What is there |
| --- | --- |
| `domain/` | The rules: prices, availability, bookings, ledger, permissions. Plain functions without React. |
| `data/` | The sample data |
| `context/` | `AppContext` holds all data. `workspace.ts` reduces it to what the signed-in user may see. |
| `components/` | Parts that every page shares. `shell/` has the sidebar, the headers and the phone menu. |
| `pages/` | One folder for each section |
| `styles/`, `fonts/` | The design tokens and fonts from the mockups |

Good to know before you change something:

- Most pages have a desktop and a phone component. Only one is rendered, and it switches at 768 px.
- Amounts are whole cents. Times are stored in UTC and shown in the company's time zone.
- `domain/permissions.ts` lists what each role may do. Pages use it to hide actions, and the rules refuse those actions as well.
- Filters, sorting, pages and the selected row are in the address, so a link opens the same view.

## Add an icon

The icon font contains only the icons that the app uses.

1. Add the name to the list in `src/components/Icon.tsx`.
2. Open this address in a current browser. Replace the dots with all names from that list, in alphabetical order and separated by commas:
   `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&icon_names=...&display=block`
3. Download the font file that the answer points to and save it as `src/fonts/material-symbols-outlined.woff2`.

## Font licenses

Inter is under the SIL Open Font License 1.1, Material Symbols under the Apache License 2.0.
