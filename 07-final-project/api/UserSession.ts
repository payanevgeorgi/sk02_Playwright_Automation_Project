// TESTING: One logged-in BookNest user on the API side.
//
// A session owns an APIRequestContext that sends `Authorization: Bearer <token>`, and exposes
// the typed clients bound to it. The same object can also hand its login to a browser
// (`storageState`), so a UI test starts logged in without touching the login form.
//
//   const maria = await UserSession.login(playwright.request, baseURL, credentials);
//   await maria.addToCart(book.id, 2);          // business-level seeding helper
//   const response = await maria.cart.get();    // raw client, for API assertions
import type { APIRequest, APIRequestContext, BrowserContextOptions } from '@playwright/test';
import { SESSION_STORAGE_KEYS } from '../config/env';
import { AuthApi } from './clients/AuthApi';
import { BooksApi } from './clients/BooksApi';
import { CartApi } from './clients/CartApi';
import { OrdersApi } from './clients/OrdersApi';
import { parseResponse } from './parseResponse';
import type { Book, Cart, Credentials, LoginResponse, Order, PlaceOrderInput, User } from './types';

// The object form of storageState (cookies + localStorage per origin).
export type StorageState = Exclude<BrowserContextOptions['storageState'], string | undefined>;

export class UserSession {
	readonly auth: AuthApi;
	readonly books: BooksApi;
	readonly cart: CartApi;
	readonly orders: OrdersApi;

	private constructor(
		readonly user: User,
		readonly token: string,
		readonly credentials: Credentials,
		private readonly context: APIRequestContext,
		private readonly baseURL: string,
	) {
		this.auth = new AuthApi(context);
		this.books = new BooksApi(context);
		this.cart = new CartApi(context);
		this.orders = new OrdersApi(context);
	}

	// Logs in through POST /api/auth/login and returns a session that sends the token.
	static async login(requests: APIRequest, baseURL: string, credentials: Credentials): Promise<UserSession> {
		// A short-lived anonymous context only for the login call.
		const anonymous = await requests.newContext({ baseURL });
		const { token, user } = await parseResponse<LoginResponse>(
			await new AuthApi(anonymous).login(credentials),
			200,
			`log in as ${credentials.email}`,
		);
		await anonymous.dispose();

		const context = await requests.newContext({ baseURL, extraHTTPHeaders: { Authorization: `Bearer ${token}` } });
		return new UserSession(user, token, credentials, context, baseURL);
	}

	// ----- Seeding helpers: prepare state that is NOT under test, fast and without the UI -----

	async addToCart(bookId: number, quantity = 1): Promise<Cart> {
		return parseResponse<Cart>(await this.cart.addItem({ bookId, quantity }), 201, `seed: add book ${bookId} x${quantity} to the cart`);
	}

	async placeOrder(input: PlaceOrderInput): Promise<Order> {
		return parseResponse<Order>(await this.orders.place(input), 201, 'seed: place an order');
	}

	async getBook(id: number): Promise<Book> {
		return parseResponse<Book>(await this.books.get(id), 200, `read book ${id}`);
	}

	// ----- Browser login -----

	// The browser state the BookNest frontend expects after a login: token and user in
	// localStorage (see app/public/app.js). Pass it to a browser context as `storageState`.
	storageState(): StorageState {
		return {
			cookies: [],
			origins: [
				{
					origin: new URL(this.baseURL).origin,
					localStorage: [
						{ name: SESSION_STORAGE_KEYS.token, value: this.token },
						{ name: SESSION_STORAGE_KEYS.user, value: JSON.stringify(this.user) },
					],
				},
			],
		};
	}

	async dispose(): Promise<void> {
		await this.context.dispose();
	}
}
