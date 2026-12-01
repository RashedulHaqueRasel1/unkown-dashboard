# Folder structure

The layout follows the maktab client. Each folder has one job, and every
feature uses the same name across `actions/`, `components/`, `lib/` and
`types/`.

```
src/
  app/                  Routes only: pages, layouts, metadata, sitemap.
    (site)/             Public pages with the marketing header and footer.
      (auth)/           Sign-in and registration (route group, so the URL has no prefix).
    (app)/app/          The signed-in investor app (/app), with its own shell.
  actions/              Server actions, one folder per area (auth, public), and
                        universal-api.ts: the one place that calls the backend.
                        Every action returns ActionResult and re-checks its input.
  components/
    ui/                 Design-system pieces. Import from "@/components/ui" only.
    layout/             Site chrome: header, footer, motion observer.
    shared/             Blocks used by several pages (PageHero, CtaBand, FaqList…).
    landing/            Homepage-only sections.
    <feature>/          Components for one area: auth, companies, opportunities,
                        fees, how-it-works, security.
  hooks/                Client hooks, one folder per feature. Every API call
                        from a component goes through one of these.
    auth/               useSignIn, useRegisterInvestor, usePhoneVerification.
    companies/          useCompanyApplication.
    landing/            useLiveFeed (homepage live panel).
    shared/             useServerAction (the base for every API hook), useNow.
    ui/                 State for design-system pieces: sheets, copy buttons, counters.
  lib/
    api/                Backend helpers: config, errors, cookies,
                        client-ip, mappers, cached public-data reads.
    utils/              Small pure helpers: cn, format, validation, countries.
    <feature>/          Logic for one area: auth, fees, navigation, opportunities.
  types/<feature>/      Types per area in index.ts (shared, auth, opportunity,
                        live, platform, company).
  data/                 Static copy and sample content (site, deals, faqs, legal).
  test/                 Test helpers: apiMock, renderHook, factories, cookie doubles.
```

## Rules

- **API calls live in hooks.** A component never imports from `@/actions`.
  It calls a hook from `src/hooks/<feature>`, and the hook calls the server
  action. ESLint enforces this for everything in `src/components`.
- **State lives in hooks.** A component never calls `useState`,
  `useReducer`, `useEffect`, `useLayoutEffect`, `useSyncExternalStore`,
  `useTransition`, `useOptimistic` or `useActionState` itself. Each piece of
  state, effect, timer, subscription and the handlers that change them goes in
  a hook in `src/hooks/<feature>` (design-system pieces use `src/hooks/ui`),
  and the component only renders what the hook returns and calls its
  functions. `useRef` for a DOM element, `useId` and `useContext` are fine in a
  component. ESLint enforces this for everything in `src/components` and
  `src/app`.
- **One hooks folder per feature.** A new feature gets `src/hooks/<feature>/`.
  Build API hooks on `useServerAction`, which gives the call function and a
  `pending` flag. Name the hook after what it does (`useSignIn`), and return
  `{ <verb>, pending }`.
- **Server pages are the exception.** Pages in `src/app` are server
  components: React hooks can't run there. They read data through the cached
  functions in `@/actions/public` (backed by `lib/api/public-data`), which
  keeps the pages server-rendered and cached.
- Use the `@/` alias for anything outside the current folder. Relative
  imports are only for files in the same folder.
- Inside `components/ui`, files import each other by relative path, never
  through the `index.ts` barrel.
- Types go in `types/<feature>`, not in hooks or data files, so server code
  never imports types from a `"use client"` module.
- Join class names with `cn` from `@/lib/utils/cn`.
- **Check every API response.** A response is decoded with its decoder from
  `src/lib/api/schemas` (wrapped by `checked` from `@/lib/api/contract`)
  before anything uses it. A mismatch becomes a `contract_mismatch` error, so
  the screen shows its error state instead of crashing. The shapes are in
  `docs/backend-docs/` (one file per feature).
- **No sample data in the app.** Screens under `/app` show only what the API
  sent. Without an API they show the "not connected" error state.
- **Signed-in screens** live in `src/app/(app)/app`. Each wraps its content in
  `SignedIn` (from `components/app-shell`) inside a `Suspense`, which checks the
  session with `requireViewer`. `src/proxy.ts` turns away visitors with no
  session cookie first.

## Tests

Functional tests only, with Jest: server actions, `universalApi`, hooks and
the helpers in `lib/`. Components and pages are not tested. A test sits in a
`__tests__/` folder next to the code it covers, e.g.
`src/actions/auth/__tests__/login.test.ts`.

| Command | What it does |
| --- | --- |
| `pnpm test` | Run every test once |
| `pnpm test:watch` | Re-run tests as files change |
| `pnpm test:coverage` | Run with a coverage report in `coverage/` |
| `pnpm test:ci` | What CI should run: coverage plus the floors below |

- **Server actions**: add `jest.mock("@/actions/universal-api")`, then drive
  responses with `apiMock` from `@/test/api-mock` (`succeedsWith`,
  `failsWith`, `lastCall`).
- **Cookies and headers**: mock `next/headers` with `createCookieStore()`
  from `@/test/next-mocks`.
- **Environment**: tests run in node. A test that needs browser APIs such as
  `sessionStorage` adds `/** @jest-environment jsdom */` as its first line.
- **Hooks**: mock the server action the hook calls with `jest.mock`, then
  use `renderHook` and `act` from `@/test/render-hook` (jsdom environment).
  `rerender()` renders again after changing a value the hook callback reads.
  Hooks that use the router mock `next/navigation`.
- **Test data**: the builders in `@/test/factories` (`makeUser`,
  `makeOpportunitySummary`…) give a valid default you override per test.
- **Coverage** is measured on `actions/`, `hooks/` and `lib/` only. The floors in
  `jest.config.mjs` are a ratchet: every part must stay at 90% or more.
  Raise the numbers as coverage grows, never lower them.
