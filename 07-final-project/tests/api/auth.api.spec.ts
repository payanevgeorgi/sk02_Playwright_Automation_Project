// TESTING: Areas A and G - the auth API: registration, login, logout, session token.
//
// Runs in the `api` project only (no browser). Every test registers its own unique account.
import { test, expect } from '../../fixtures/api.fixture';
import type { LoginResponse, User } from '../../api/types';
import { invalidRegistrations } from '../../test-data/cases/registration.cases';
import { buildCustomer } from '../../test-data/factories';
import { messages } from '../../test-data/messages';

test.describe('Auth API', () => {
	test('A1/G1/G5: registration returns 201 with the new user, login and /me return it, never the password', async ({ guestApi, accounts }) => {
		const input = buildCustomer();
		let userId = 0;

		await test.step('POST /api/auth/register -> 201 + user without password', async () => {
			const response = await guestApi.auth.register(input);
			expect(response.status()).toBe(201);
			const user = (await response.json()) as User;
			expect(user).toEqual({ id: expect.any(Number), name: input.name, email: input.email, role: 'customer' });
			expect(user).not.toHaveProperty('password');
			userId = user.id;
		});

		await test.step('POST /api/auth/login -> 200 + token and user without password', async () => {
			const response = await guestApi.auth.login(input);
			expect(response.status()).toBe(200);
			const body = (await response.json()) as LoginResponse;
			expect(body.token).toEqual(expect.any(String));
			expect(body.user).toEqual({ id: userId, name: input.name, email: input.email, role: 'customer' });
			expect(JSON.stringify(body)).not.toContain(input.password);
		});

		await test.step('GET /api/auth/me with the token -> 200 + the same profile', async () => {
			const session = await accounts.login(input);
			const response = await session.auth.me();
			expect(response.status()).toBe(200);
			expect(await response.json()).toEqual({ id: userId, name: input.name, email: input.email, role: 'customer' });
		});
	});

	// Data-driven: the same table as the UI registration test.
	for (const { rule, input, error } of invalidRegistrations) {
		test(`A2/G3: registration with ${rule} returns 400 and says why`, async ({ guestApi }) => {
			const response = await guestApi.auth.register(buildCustomer(input));

			expect(response.status()).toBe(400);
			expect(await response.json()).toEqual({ error: error });
		});
	}

	test('A3/G3: an email that is already registered returns 409, in any letter case', async ({ guestApi, accounts }) => {
		const existing = await accounts.register();

		const response = await guestApi.auth.register(buildCustomer({ email: existing.email.toUpperCase() }));

		expect(response.status()).toBe(409);
		expect(await response.json()).toEqual({ error: messages.auth.emailTaken });
	});

	test('A4: a wrong password returns 401 with "Invalid email or password" and no token', async ({ guestApi, accounts }) => {
		const existing = await accounts.register();

		const response = await guestApi.auth.login({ email: existing.email, password: 'WrongPassword1' });

		expect(response.status()).toBe(401);
		expect(await response.json()).toEqual({ error: messages.auth.invalidCredentials });
	});

	test('A5/G2: after logout the old token returns 401 on protected endpoints', async ({ customer }) => {
		expect((await customer.auth.me()).status()).toBe(200);

		const logout = await customer.auth.logout();
		expect(logout.status()).toBe(204);
		expect(await logout.text()).toBe('');

		for (const response of [await customer.auth.me(), await customer.cart.get(), await customer.orders.list()]) {
			expect(response.status()).toBe(401);
			expect(await response.json()).toEqual({ error: messages.auth.authenticationRequired });
		}
	});
});
