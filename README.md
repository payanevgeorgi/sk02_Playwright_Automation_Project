# BookNest test automation framework

Final project of the Playwright + TypeScript course: a test framework for **BookNest**, the
online bookstore in [`07-final-project/app/`](07-final-project/app/). The assignment is in
[`07-final-project/README.md`](07-final-project/README.md) and the grading in
[`07-final-project/GRADING.md`](07-final-project/GRADING.md).

| | |
| --- | --- |
| Tests | **126** test runs: 44 UI tests × 2 browsers (Chrome, Firefox) + 38 API tests (run once) |
| Business areas | all 7 areas (A-G), all 37 business cases |
| Stability | passes with `--workers=4 --repeat-each=3` (378/378) and in both shards (63 + 63) |
| App changes | none, `app/` is untouched |

---

## 1. Install

Requires Node.js 20+ (tested with Node 24) and Google Chrome.

```bash
npm install                     # Playwright, TypeScript, @types/node
npx playwright install firefox  # once, if Playwright's Firefox is not installed yet
npx playwright install chrome   # only if Google Chrome is not installed
```

## 2. Run

Everything runs from the **repository root**. Nobody has to start the app: Playwright's
`webServer` runs `node app/server.mjs`, waits for `GET /api/health`, and stops it at the end.

| What | Command |
| --- | --- |
| Everything (api + chrome + firefox) | `npm run test:final` |
| Only Chrome (UI) | `npm run test:final -- --project=chrome` or `npm run test:final:chrome` |
| Only Firefox (UI) | `npm run test:final -- --project=firefox` or `npm run test:final:firefox` |
| Only the API tests | `npm run test:final -- --project=api` or `npm run test:final:api` |
| Shard 1 of 2 / shard 2 of 2 | `npm run test:final -- --shard=1/2` and `npm run test:final -- --shard=2/2` (or `test:final:shard1` / `test:final:shard2`) |
| Stability check | `npm run test:final -- --workers=4 --repeat-each=3` |
| Headed (watch the browser) | `npm run test:final:headed` |
| Debug (Playwright Inspector) | `npm run test:final:debug` or add `-- --debug` to any command |
| One file or one test | `npm run test:final -- tests/ui/cart.spec.ts` / `npm run test:final -- -g "C2"` |
| List the tests per project | `npm run test:final -- --list` |
| Open the HTML report | `npm run report:final` |
| Type check | `npx tsc --noEmit -p .` (or `npm run typecheck`) |

**Another server.** `BASE_URL=http://host:port npm run test:final` runs the suite against a
server that is already running (then `webServer` is skipped). `PORT=4000 npm run test:final`
starts the local app on another port. Admin credentials can be overridden with
`ADMIN_EMAIL` / `ADMIN_PASSWORD`. All of this is read in one file:
[`config/env.ts`](07-final-project/config/env.ts).

Failed tests keep a **trace**, a **screenshot** and a **video** in `07-final-project/test-results/`.
`test-results/`, `playwright-report/` and `.auth/` are git-ignored.

---

## 3. Project structure

```
package.json                 scripts: test:final, start:final, shards, headed, debug, report
tsconfig.json                strict TypeScript for everything in 07-final-project
07-final-project/
├── app/                     the system under test (NOT changed)
├── playwright.config.ts     baseURL, webServer, reporters, projects api / chrome / firefox
├── config/
│   └── env.ts               BASE_URL, PORT, admin account, localStorage keys (one place)
├── api/                     the API layer
│   ├── types.ts             typed request / response models (Book, Cart, Order, ...)
│   ├── clients/             AuthApi, BooksApi, CartApi, OrdersApi (one per endpoint group)
│   ├── UserSession.ts       a logged-in user: token + typed clients + seeding helpers + storageState
│   └── parseResponse.ts     reads a typed body during setup, with a clear error on a wrong status
├── pages/                   the Page Object Model
│   ├── components/Header.ts the header on every page (cart badge, user name, Log out)
│   ├── BasePage.ts          header + status message + "wait for the API call an action triggers"
│   └── CatalogPage, BookPage, LoginPage, RegisterPage, CartPage,
│       CheckoutPage, OrderPage, OrdersPage, AdminPage
├── fixtures/
│   ├── api.fixture.ts       guestApi, accounts, admin, customer, testBooks (with cleanup)
│   ├── ui.fixture.ts        role option, API login through storageState, page-object fixtures
│   └── managers/            Accounts (users + order cleanup), TestBooks (books + deletion)
├── test-data/
│   ├── factories.ts         buildCustomer / buildBook / buildBookForm / buildShipping (randomUUID)
│   ├── constants.ts         promo codes, limits, test genre, read-only seeded reference books
│   ├── messages.ts          every user-facing / API message in one place
│   └── cases/               data-driven tables: registration, pricing (shipping, checkout), admin
└── tests/
    ├── api/                 *.api.spec.ts: auth, books, cart, orders   -> project "api"
    └── ui/                  *.spec.ts: accounts, catalog, cart, checkout,
                             orders, admin                              -> projects "chrome", "firefox"
```

---

## 4. Design decisions

**Layers.** Tests describe the business case; everything else lives in one layer that can
change on its own:

| Layer | Knows | Example |
| --- | --- | --- |
| Test | the business case and its expected outcome | `await cartPage.setQuantity(title, 3)` then `expect(cartPage.total).toHaveText('€51.24')` |
| Page object | locators and user actions of one page | `CartPage.setQuantity()` fills the input and waits for the `PATCH` |
| API client | URLs, methods, body shapes | `CartApi.addItem({ bookId, quantity })` |
| Fixture | what a test starts with, and the cleanup | `customer`, `testBooks`, a logged-in browser |
| Test data | unique values and case tables | `buildBook({ price: 49.99 })`, `shippingBoundaries` |

**Page Object Model** (Lectures 3-4). Tests contain no selectors. Locators prefer roles,
labels and the app's `data-testid`s (`getByRole`, `getByLabel`, `getByTestId`); there is no XPath
and no long CSS chain. Page objects expose locators as assertion targets and business-level
actions (`addToCart(title)`, `placeOrder(shipping)`, `cancelOrder()`), but **never assert business
results**: the tests own those checks. Actions that trigger an API call wait for that response
(`BasePage.waitForApi`) instead of sleeping. There is no `waitForTimeout` anywhere.

**Typed API clients** (Lecture 5). One client per endpoint group, returning the raw
`APIResponse`, so negative tests can check the status code and the error body. A
`UserSession` binds the clients to a user's Bearer token. The same clients serve the API tests
**and** the setup of the UI tests.

**Fixtures and login without the login form** (Lectures 4-5). BookNest keeps its session in
`localStorage`. `ui.fixture.ts` overrides Playwright's `storageState` option: before the browser
context is created, the test's user logs in **through the API** and the token is written into
the context. Every UI test therefore starts already logged in, as its **own** user:

```ts
test.use({ role: 'guest' });   // or 'customer' (default) or 'admin'

test('C2: ...', async ({ customer, testBooks, cartPage }) => {
	const book = await testBooks.create({ price: 12.5 });   // API, as admin, deleted afterwards
	await customer.addToCart(book.id, 1);                    // API, same user as the browser
	await cartPage.open();                                   // UI: what is under test
```

Only the tests that are **about** registration and login (A1, A4, A6) use the forms.

**Test data isolation** (Lecture 6). All tests run in parallel against one in-memory server,
so no test depends on shared data:

- Every test gets its **own customer** (unique email from `randomUUID`), so carts and orders never mix.
- Every test that buys, counts stock or checks prices **creates its own books** with exact prices
  and stock (`testBooks.create(...)`). No test buys a seeded book or counts "all books".
- Catalog filter and sort checks read seeded books in a genre no test writes to (`READ_ONLY_GENRE`)
  and compare against the API data, never against hardcoded counts.
- The admin logs in with a **new token per test** and is never logged out, so tests never
  invalidate each other's session.

**Cleanup.** Fixture teardown runs after every test, also a failed one: `testBooks` deletes
every book the test created (books created in the admin UI are tracked by their unique title),
and `accounts` cancels the customers' placed orders and disposes all API contexts. There is no API
to delete accounts or orders; those records are unique per test and are left to the server reset.

**Data-driven tests.** Case tables live in `test-data/cases/` and generate one test per row:
registration rules (UI **and** API from the same table), the free-shipping boundary (49.99 / 50.00 /
50.01), invalid shipping details, invalid admin forms, catalog sort orders, permission checks per
call and role, and invalid cart quantities.

**Money.** Prices are checked exactly, as the text the page shows (`'€54.98'`) or as API numbers.
Expected values are computed by hand from the business rules, and the math is in a comment next
to the assertion (e.g. `// 49.99 + 4.99`).

**Dialogs.** "Cancel order" and "Delete" use a native `confirm()`. The page objects answer it
on purpose (`page.once('dialog', ...)`); E2 and F4 check both answers: "Cancel" keeps the order /
book, "OK" removes it.

**Projects** (Lecture 6). `api` runs `tests/api` once without a browser. `chrome` (installed
Google Chrome) and `firefox` run the same `tests/ui`. `fullyParallel: true`; `retries` and
`forbidOnly` only on CI.

**Firefox runs with at most 2 parallel workers** (`workers: 2` on the firefox project). On
Windows, several headless Firefox processes that use `localStorage` at the same time sometimes
never send a page's `fetch()` request, so a test hangs until its timeout. This was reproduced
with a standalone Playwright script, without the BookNest code, and only with Firefox. The server
never received those requests. With the limit, the Firefox project still runs in parallel and
passes reliably, also under `--workers=4 --repeat-each=3`. Chrome and API tests keep the full
worker count.

---

## 5. Covered business cases

Test titles start with the case ID, so `npm run test:final -- -g "D2"` runs one case.
DD = data-driven (one test per row).

| ID | Business case | UI test (Chrome + Firefox) | API test |
| --- | --- | --- | --- |
| **A1** | Register, then log in | `accounts.spec.ts` | `auth.api.spec.ts` |
| **A2** | Registration rejects invalid input | `accounts.spec.ts` (DD, 4 rules) | `auth.api.spec.ts` (DD, same table) |
| **A3** | An email can be registered only once (any letter case) | | `auth.api.spec.ts` |
| **A4** | Wrong credentials are rejected with a message | `accounts.spec.ts` | `auth.api.spec.ts` |
| **A5** | After logout cart/orders are out of reach and the token stops working | `accounts.spec.ts` | `auth.api.spec.ts` |
| **A6** | A guest on a protected page logs in and lands on that page | `accounts.spec.ts` | |
| **B1** | Search by part of title or author | `catalog.spec.ts` | `books.api.spec.ts` |
| **B2** | Filter by genre | `catalog.spec.ts` | |
| **B3** | Sort by price and rating | `catalog.spec.ts` (DD, 3 sorts) | |
| **B4** | No matches says nothing was found | `catalog.spec.ts` | |
| **B5** | Filters in the URL are applied | `catalog.spec.ts` | |
| **B6** | Out of stock is marked and cannot be bought | `catalog.spec.ts` | `cart.api.spec.ts` |
| **C1** | Add books, badge counts every copy, same book adds up | `cart.spec.ts` | `cart.api.spec.ts` |
| **C2** | Quantity change updates line total, subtotal, total | `cart.spec.ts` | |
| **C3** | Removing books, empty cart message | `cart.spec.ts` | `cart.api.spec.ts` (404) |
| **C4** | Not more than in stock, not more than 10 per book | `cart.spec.ts` (2 tests) | `cart.api.spec.ts` (stock + DD quantities) |
| **C5** | Each customer has their own cart | `cart.spec.ts` | |
| **D1** | End-to-end purchase with correct confirmation | `checkout.spec.ts` | `orders.api.spec.ts` |
| **D2** | Shipping on both sides of the €50.00 threshold | `checkout.spec.ts` (DD, 49.99 / 50.00 / 50.01) | `cart.api.spec.ts` (empty cart) |
| **D3** | Valid promo reduces the price, invalid is rejected | `checkout.spec.ts` (2 tests) | `cart.api.spec.ts`, `books.api.spec.ts` (rounding, 400, 404) |
| **D4** | A promo moves the order back to paid shipping | `checkout.spec.ts` | `orders.api.spec.ts` |
| **D5** | Missing or invalid shipping details are refused | `checkout.spec.ts` (DD, 4 cases) | `orders.api.spec.ts` |
| **D6** | After an order the cart is empty and stock goes down | `checkout.spec.ts` | `orders.api.spec.ts` (+ stock re-check at checkout, 409) |
| **E1** | Orders appear in "My orders" with status and total | `orders.spec.ts` | |
| **E2** | Cancel an order: status changes, stock comes back | `orders.spec.ts` (with confirm dialog) | `orders.api.spec.ts` |
| **E3** | A cancelled order cannot be cancelled again | `orders.spec.ts` | `orders.api.spec.ts` (409) |
| **E4** | Another customer's order is not visible | `orders.spec.ts` | `orders.api.spec.ts` (404) |
| **F1** | Admin adds a book, customers find and buy it | `admin.spec.ts` | `books.api.spec.ts` |
| **F2** | Invalid book data is rejected with clear messages | `admin.spec.ts` (DD, 3 forms) | `books.api.spec.ts` |
| **F3** | Stock 0 shows the book as out of stock | `admin.spec.ts` | `books.api.spec.ts` |
| **F4** | Admin deletes a book, it leaves the catalog | `admin.spec.ts` (with confirm dialog) | `books.api.spec.ts` |
| **F5** | Customers and guests cannot manage books | `admin.spec.ts` | `books.api.spec.ts` (DD, 401 / 403 per call) |
| **G1** | Documented status codes and shapes; fetch after create | | `books.api.spec.ts`, `orders.api.spec.ts`, `auth.api.spec.ts` |
| **G2** | 401 without a token, 403 for the wrong role | | all four API specs |
| **G3** | 400 with a helpful message, 409 for conflicts | | all four API specs |
| **G4** | Unknown resources return 404 | | `books.api.spec.ts`, `orders.api.spec.ts`, `cart.api.spec.ts` |
| **G5** | Passwords are never returned | | `auth.api.spec.ts` |

---

## 6. Using this folder inside the course repository

The config only uses paths relative to itself, so `07-final-project/` can also be copied to
`lectures/07-final-project/` of the course repository. There, the course's own scripts
(`npm run test:final`, `npm run start:final`) work unchanged.
