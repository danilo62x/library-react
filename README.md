# Library / React

[Leia em português](./README.pt-BR.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Free](https://img.shields.io/badge/price-free-brightgreen)

A public library with both of its sides, built with React 19, TypeScript, Vite 6 and Tailwind CSS v4: the catalogue where readers search and reserve, and the desk where the librarian lends, takes returns and settles fines. Availability is never a stored flag — it is the count of copies not currently on loan, so a return changes the catalogue on the spot. Loan terms come from the reader's profile, renewal is refused while someone is waiting in the hold queue, the fine is worked out at the moment you look at it with its arithmetic shown line by line, and a returned copy promotes the next reader in the queue automatically. Sixty works, a hundred and forty-four copies, forty-five readers and two hundred and twenty loans ship as seed data, persisted to `localStorage`, so nothing needs a backend.

Live preview: https://template.dev.br/preview/library-react/

## Pages included

17 screens, covering the public catalogue and the authenticated area:

- Home: search, new arrivals, most borrowed, featured collections, opening hours and branches
- Catalogue: search by title, author or ISBN with filters for subject, language, year and available-only
- Work: the record, synopsis, subjects, **every copy with its accession number and state**, a reserve button and related works
- My shelf: active loans with due dates and lateness, queued holds with your position, history and outstanding fines
- How it works: terms per profile, renewal rules, the fine table and an FAQ accordion
- Login and Register: standalone auth screens
- Dashboard: loans today, returns, overdue, outstanding fines, a circulation-per-day chart, most borrowed works and critical overdues
- Circulation: three tabs — **Lend** (reader → copy, applying the profile's term), **Return** (works out the fine and promotes the queue) and **Renew** (refuses when a hold is waiting)
- Collection: CRUD for works — ISBN, title, authors, publisher, year, subjects, language, replacement value
- Work admin: tabs for the record, the copies (accession number, state, write-off) and the circulation history
- Readers: CRUD with profile, standing, items on hand and debt
- Holds: the queue per work, position, pick-up deadline and expiry
- Fines: open, paid and waived, each with the arithmetic behind it and a settle action
- Reports: circulation by month, subject and profile; average lateness; shelf-sitters
- Settings: profile, library, rules (terms, fine per day, hold validity), theme and language
- 404

## Tech stack

- React 19 with React Router 7 and lazy-loaded routes
- TypeScript in strict mode
- Vite 6 with `vite-plugin-pwa` (installable, offline shell)
- Tailwind CSS v4, configured in CSS rather than a JavaScript config file
- Zustand with `persist` for auth, UI preferences and the library data
- ApexCharts for the dashboard and reports
- TanStack Table for the sortable, paginated tables
- Formik and Yup for the forms
- i18next with browser language detection

## Requirements

- Node.js 20 or newer
- npm 10 or newer

## Getting started

```bash
npm install
npm run dev
```

The dev server prints a local URL. The demo account is:

```
bibliotecario@acervo.com
demo123
```

The fields come pre-filled on the login screen. All data lives in `localStorage`, so changes you make survive a reload — and "Reset data" in Settings puts the seed back.

## Build for production

```bash
npm run build
```

Runs the TypeScript check and writes the production bundle to `dist/`. Preview it locally with `npm run preview`.

## Project structure

```
src/
├── components/{app,layout,lb,ui}/
├── data/              types.ts, mock.ts, query.ts
├── i18n/locales/      en.json, es.json, pt-BR.json
├── pages/{public,app}/
└── stores/            auth.ts, ui.ts, library.ts (Zustand + persist)
```

`query.ts` is where the library actually lives: `availableCopies`, `dueDateFor`, `canRenew`, `fineFor`, `holdQueue` and `promoteHold`. The pages read from it and render — no screen computes a number of its own.

## Theming and customization

Tailwind CSS v4 is configured in CSS, not in a JavaScript config file. The stylesheet imports Tailwind, declares the dark variant and defines the design tokens inside `@theme`: the Outfit font family, extra breakpoints and the brand color ramp (`--color-brand-25` through `--color-brand-950`). Semantic surface tokens use the `--tx-` prefix. Dark mode is a class on the root element, toggled at runtime and persisted. Subject colours and icons are data, so adding a subject is a data change rather than a template change. Loan terms, the fine per day and the hold validity are a `Rules` object, editable in Settings.

## Internationalization

Three locales ship with the template: English, Spanish and Brazilian Portuguese. The browser language is detected on first load and the header switcher persists the choice. Plurals use the CLDR rules of the active language, so counts read correctly in all three. Dates, currency and durations are formatted per locale.

## The same system in other stacks

The same system exists in five stacks, all sharing the screens and the visual identity, and all of them are free:

- Vue 3.5: https://github.com/danilo62x/library-vue3
- Angular 19: https://github.com/danilo62x/library-angular
- Laravel 11 + Blade: https://github.com/danilo62x/library-laravel
- Static HTML: https://github.com/danilo62x/library-html

The full catalog of free and paid templates is at https://template.dev.br

## Support this project

This template is free and MIT licensed. If it saves you time, you can support the work with a donation at https://template.dev.br/doar?template=library-react

## License

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
