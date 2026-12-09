// TESTING: Area A - accounts and access, in the browser.
//
// Most tests here are ABOUT logging in, so the browser starts as a guest (role: 'guest').
// Accounts a test only needs to exist are registered through the API (accounts fixture).
import { test, expect } from '../../fixtures/ui.fixture';
import { buildCustomer } from '../../test-data/factories';
import { invalidRegistrations } from '../../test-data/cases/registration.cases';
import { messages } from '../../test-data/messages';

test.describe('Accounts and access', () => {
	test.describe('as a guest', () => {
		test.use({ role: 'guest' });

		test('A1: a new visitor can create an account and then log in with it', async ({ page, registerPage, loginPage, header }) => {
			const newCustomer = buildCustomer();

			await registerPage.open();
			await registerPage.register(newCustomer);

			await expect(page).toHaveURL('/login?registered=1');
			await expect(loginPage.message).toHaveText(messages.auth.accountCreated);

			await loginPage.login(newCustomer);

			// Back on the catalog (it adds its filters to the URL: /?search=&genre=&sort=title).
			await expect(page).toHaveURL((url) => url.pathname === '/');
			await expect(header.currentUser).toHaveText(`Hello, ${newCustomer.name}`);
			await expect(header.logoutButton).toBeVisible();
		});

		// Data-driven: one test per row of test-data/cases/registration.cases.ts.
		for (const { rule, input, error } of invalidRegistrations) {
			test(`A2: registration with ${rule} is rejected and the user sees why`, async ({ page, registerPage, header }) => {
				await registerPage.open();
				await registerPage.register(buildCustomer(input));

				await expect(registerPage.message).toHaveText(error);
				await expect(page).toHaveURL('/register');
				await expect(header.loginLink).toBeVisible();
			});
		}

		test('A4: wrong credentials do not log the user in and the user is told so', async ({ page, accounts, loginPage, header }) => {
			const existing = await accounts.register();

			await loginPage.open();
			await loginPage.login({ email: existing.email, password: `${existing.password}-wrong` });

			await expect(loginPage.message).toHaveText(messages.auth.invalidCredentials);
			await expect(page).toHaveURL('/login');
			await expect(header.currentUser).toBeHidden();
			await expect(header.loginLink).toBeVisible();
		});

		test('A6: a guest opening a protected page logs in and lands on the page they wanted', async ({ page, accounts, loginPage, ordersPage, header }) => {
			const existing = await accounts.register();

			await ordersPage.open();
			await expect(page).toHaveURL(`/login?returnTo=${encodeURIComponent('/orders')}`);

			await loginPage.login(existing);

			await expect(page).toHaveURL('/orders');
			await expect(ordersPage.heading).toBeVisible();
			await expect(ordersPage.noOrders).toHaveText(messages.orders.noOrders);
			await expect(header.currentUser).toHaveText(`Hello, ${existing.name}`);
		});
	});

	test.describe('as a logged-in customer', () => {
		test('A5: after logging out the cart is out of reach and the old session token stops working', async ({ page, customer, catalogPage, loginPage, cartPage, header }) => {
			await catalogPage.open();
			await expect(header.currentUser).toHaveText(`Hello, ${customer.user.name}`);

			await header.logout();

			await expect(page).toHaveURL('/login?loggedOut=1');
			await expect(loginPage.message).toHaveText(messages.auth.loggedOut);
			await expect(header.loginLink).toBeVisible();

			await cartPage.open();
			await expect(page).toHaveURL(`/login?returnTo=${encodeURIComponent('/cart')}`);

			// The token the browser used is the customer fixture's token: the server must reject it now.
			const me = await customer.auth.me();
			expect(me.status()).toBe(401);
			expect(await me.json()).toEqual({ error: messages.auth.authenticationRequired });
		});
	});
});
