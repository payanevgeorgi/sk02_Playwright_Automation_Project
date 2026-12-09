// TESTING: Creates and logs in the users one test needs, and cleans up after it.
//
// - admin()        the shared demo admin, logged in with a NEW token for this test only.
//                  Nobody logs it out, so parallel tests never invalidate each other's token.
// - customer()     THE customer of this test: registered with unique data on first use.
//                  The browser of a UI test logs in as this same user (see ui.fixture.ts).
// - newCustomer()  any extra customer (two-customer cases such as C5 and E4).
//
// Calls are memoized as promises, so two fixtures asking for customer() get the same user.
// Accounts and orders cannot be deleted through the API: each test uses its own customers,
// cancels their placed orders in cleanUp() and leaves the records to the server reset.
import type { APIRequest } from '@playwright/test';
import { AuthApi } from '../../api/clients/AuthApi';
import { parseResponse } from '../../api/parseResponse';
import type { Credentials, Order, RegisterInput, User } from '../../api/types';
import { UserSession } from '../../api/UserSession';
import { accounts } from '../../config/env';
import { buildCustomer } from '../../test-data/factories';

export class Accounts {
	private adminSession?: Promise<UserSession>;
	private mainCustomer?: Promise<UserSession>;
	private readonly sessions: UserSession[] = [];

	constructor(
		private readonly requests: APIRequest,
		private readonly baseURL: string,
	) {}

	admin(): Promise<UserSession> {
		this.adminSession ??= this.login(accounts.admin);
		return this.adminSession;
	}

	customer(): Promise<UserSession> {
		this.mainCustomer ??= this.newCustomer();
		return this.mainCustomer;
	}

	async newCustomer(overrides: Partial<RegisterInput> = {}): Promise<UserSession> {
		const input = buildCustomer(overrides);
		await this.register(input);
		return this.login(input);
	}

	// Registers an account WITHOUT logging in (for tests about the login itself).
	async register(input: RegisterInput = buildCustomer()): Promise<RegisterInput> {
		const anonymous = await this.requests.newContext({ baseURL: this.baseURL });
		await parseResponse<User>(await new AuthApi(anonymous).register(input), 201, `register ${input.email}`);
		await anonymous.dispose();
		return input;
	}

	// Teardown, runs after every test (also a failed one).
	async cleanUp(): Promise<void> {
		for (const session of this.sessions) {
			if (session.user.role === 'customer') await this.cancelPlacedOrders(session);
			await session.dispose();
		}
	}

	// Logs in an existing account (for example one a test registered itself).
	async login(credentials: Credentials): Promise<UserSession> {
		const session = await UserSession.login(this.requests, this.baseURL, credentials);
		this.sessions.push(session);
		return session;
	}

	// Gives the books of still-placed test orders back to stock. A 401 means the test logged
	// this user out on purpose (A5): there is nothing to clean up with that token.
	private async cancelPlacedOrders(session: UserSession): Promise<void> {
		const response = await session.orders.list();
		if (!response.ok()) return;
		const orders = (await response.json()) as Order[];
		for (const order of orders.filter((o) => o.status === 'placed')) {
			await session.orders.cancel(order.id);
		}
	}
}
