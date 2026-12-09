// TESTING: Fixtures for browser tests: a logged-in browser and ready page objects.
//
// LOGIN WITHOUT THE LOGIN FORM. BookNest keeps its session in localStorage, which is part of
// Playwright's `storageState`. This file overrides the built-in `storageState` option: before the
// browser context is created, the user is logged in through the API (accounts fixture) and the
// token is written into the new context. So every test starts already logged in, as its OWN user.
//
//   role = 'customer' (default)   the browser is the test's `customer` (same user as the fixture)
//   role = 'admin'                the browser is the admin, with a token for this test only
//   role = 'guest'                an empty browser: nobody is logged in
//
// Change it for a file or a describe block: test.use({ role: 'guest' }).
import { test as apiTest, expect } from './api.fixture';
import { AdminPage } from '../pages/AdminPage';
import { BookPage } from '../pages/BookPage';
import { CartPage } from '../pages/CartPage';
import { CatalogPage } from '../pages/CatalogPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { Header } from '../pages/components/Header';
import { LoginPage } from '../pages/LoginPage';
import { OrderPage } from '../pages/OrderPage';
import { OrdersPage } from '../pages/OrdersPage';
import { RegisterPage } from '../pages/RegisterPage';

export type BrowserRole = 'guest' | 'customer' | 'admin';

export type UiFixtures = {
	role: BrowserRole;
	header: Header;
	catalogPage: CatalogPage;
	bookPage: BookPage;
	loginPage: LoginPage;
	registerPage: RegisterPage;
	cartPage: CartPage;
	checkoutPage: CheckoutPage;
	orderPage: OrderPage;
	ordersPage: OrdersPage;
	adminPage: AdminPage;
};

export const test = apiTest.extend<UiFixtures>({
	role: ['customer', { option: true }],

	storageState: async ({ role, accounts }, use) => {
		if (role === 'guest') {
			await use({ cookies: [], origins: [] });
			return;
		}
		const session = role === 'admin' ? await accounts.admin() : await accounts.customer();
		await use(session.storageState());
	},

	header: async ({ page }, use) => use(new Header(page)),
	catalogPage: async ({ page }, use) => use(new CatalogPage(page)),
	bookPage: async ({ page }, use) => use(new BookPage(page)),
	loginPage: async ({ page }, use) => use(new LoginPage(page)),
	registerPage: async ({ page }, use) => use(new RegisterPage(page)),
	cartPage: async ({ page }, use) => use(new CartPage(page)),
	checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
	orderPage: async ({ page }, use) => use(new OrderPage(page)),
	ordersPage: async ({ page }, use) => use(new OrdersPage(page)),
	adminPage: async ({ page }, use) => use(new AdminPage(page)),
});

export { expect };
