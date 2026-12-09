// TESTING: Fixtures for the API layer. API tests import `test` from here; ui.fixture.ts extends it.
//
// Dependency chain (Playwright builds only what a test asks for, in this order):
//
//   accounts ─┬─> admin ──> testBooks     books created through the API, DELETED after the test
//             └─> customer                a unique, logged-in customer for this test
//   guestApi                              typed clients without a token (anonymous visitor)
//
// Teardown runs in reverse order, also when the test failed: test books are deleted, then the
// customers' placed orders are cancelled and every API context is disposed.
import { test as base, expect } from '@playwright/test';
import { AuthApi } from '../api/clients/AuthApi';
import { BooksApi } from '../api/clients/BooksApi';
import { CartApi } from '../api/clients/CartApi';
import { OrdersApi } from '../api/clients/OrdersApi';
import type { UserSession } from '../api/UserSession';
import { Accounts } from './managers/Accounts';
import { TestBooks } from './managers/TestBooks';

// The same clients a logged-in session has, bound to the anonymous built-in `request`.
export interface GuestApi {
	auth: AuthApi;
	books: BooksApi;
	cart: CartApi;
	orders: OrdersApi;
}

export type ApiFixtures = {
	guestApi: GuestApi;
	accounts: Accounts;
	admin: UserSession;
	customer: UserSession;
	testBooks: TestBooks;
};

export const test = base.extend<ApiFixtures>({
	guestApi: async ({ request }, use) => {
		await use({
			auth: new AuthApi(request),
			books: new BooksApi(request),
			cart: new CartApi(request),
			orders: new OrdersApi(request),
		});
	},

	accounts: async ({ playwright, baseURL }, use) => {
		if (!baseURL) throw new Error('baseURL is not set: check playwright.config.ts');
		const accounts = new Accounts(playwright.request, baseURL);
		await use(accounts);
		await accounts.cleanUp();
	},

	admin: async ({ accounts }, use) => {
		await use(await accounts.admin());
	},

	customer: async ({ accounts }, use) => {
		await use(await accounts.customer());
	},

	testBooks: async ({ admin }, use) => {
		const books = new TestBooks(admin);
		await use(books);
		await books.cleanUp();
	},
});

export { expect };
