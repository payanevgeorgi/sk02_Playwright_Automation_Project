// TESTING: Areas C, D and G - the cart API: quantities, stock, prices, promo codes.
//
// Each test has its own customer (so its own cart) and its own books with exact prices.
import { test, expect } from '../../fixtures/api.fixture';
import type { Cart } from '../../api/types';
import { MAX_QUANTITY_PER_BOOK, PROMO_CODES } from '../../test-data/constants';
import { messages } from '../../test-data/messages';

test.describe('Cart API', () => {
	test('C1/G1: adding the same book again increases its quantity and the prices are exact', async ({ customer, testBooks }) => {
		const book = await testBooks.create({ price: 12.5 });

		const first = await customer.cart.addItem({ bookId: book.id, quantity: 1 });
		expect(first.status()).toBe(201);

		const second = await customer.cart.addItem({ bookId: book.id, quantity: 2 });
		expect(second.status()).toBe(201);
		expect(await second.json()).toEqual({
			items: [{ bookId: book.id, title: book.title, price: 12.5, quantity: 3, lineTotal: 37.5 }],
			itemCount: 3,
			subtotal: 37.5,
			discountPercent: 0,
			discount: 0,
			shipping: 4.99,
			total: 42.49, // 37.50 + 4.99
		} satisfies Cart);
	});

	test('D2: an empty cart has no shipping and a zero total', async ({ customer }) => {
		const response = await customer.cart.get();

		expect(response.status()).toBe(200);
		expect(await response.json()).toEqual({ items: [], itemCount: 0, subtotal: 0, discountPercent: 0, discount: 0, shipping: 0, total: 0 });
	});

	test('C4/G3: more copies than in stock returns 409 and the cart stays unchanged', async ({ customer, testBooks }) => {
		const book = await testBooks.create({ stock: 3 });
		await customer.addToCart(book.id, 2);

		const response = await customer.cart.addItem({ bookId: book.id, quantity: 2 }); // 2 + 2 > 3

		expect(response.status()).toBe(409);
		expect(await response.json()).toEqual({ error: messages.cart.onlyLeftInStock(3, book.title) });
		const cart = (await (await customer.cart.get()).json()) as Cart;
		expect(cart.items).toEqual([expect.objectContaining({ bookId: book.id, quantity: 2 })]);
	});

	test('B6/G3: an out-of-stock book cannot be added -> 409', async ({ customer, testBooks }) => {
		const book = await testBooks.create({ stock: 0 });

		const response = await customer.cart.addItem({ bookId: book.id, quantity: 1 });

		expect(response.status()).toBe(409);
		expect(await response.json()).toEqual({ error: messages.cart.outOfStock(book.title) });
	});

	// Data-driven: quantities outside 1..10 (or not whole numbers) are rejected.
	for (const quantity of [0, MAX_QUANTITY_PER_BOOK + 1, 1.5]) {
		test(`C4/G3: a quantity of ${quantity} returns 400`, async ({ customer, testBooks }) => {
			const book = await testBooks.create({ stock: 50 });

			const response = await customer.cart.addItem({ bookId: book.id, quantity });

			expect(response.status()).toBe(400);
			expect(await response.json()).toEqual({ error: messages.cart.quantityLimit });
		});
	}

	test('D3: a promo discount is rounded to the cent', async ({ customer, testBooks }) => {
		const book = await testBooks.create({ price: 9.99 });
		await customer.addToCart(book.id, 1);
		const { code, percent } = PROMO_CODES.welcome10;

		const response = await customer.cart.get(code.toLowerCase());

		expect(response.status()).toBe(200);
		expect(await response.json()).toMatchObject({
			subtotal: 9.99,
			discountPercent: percent,
			discount: 1, // 10% of 9.99 = 0.999 -> 1.00
			shipping: 4.99,
			total: 13.98, // 9.99 - 1.00 + 4.99
		});
	});

	test('D3/G3: an unknown promo code on the cart returns 400', async ({ customer, testBooks }) => {
		const book = await testBooks.create();
		await customer.addToCart(book.id, 1);

		const response = await customer.cart.get('NOT-A-CODE');

		expect(response.status()).toBe(400);
		expect(await response.json()).toEqual({ error: messages.checkout.promoInvalid });
	});

	test('C3/G4: removing a book that is not in the cart returns 404', async ({ customer, testBooks }) => {
		const book = await testBooks.create();

		const response = await customer.cart.removeItem(book.id);

		expect(response.status()).toBe(404);
		expect(await response.json()).toEqual({ error: `Book ${book.id} is not in the cart` });
	});

	test('G2: the cart needs a logged-in user -> 401', async ({ guestApi, testBooks }) => {
		const book = await testBooks.create();

		for (const response of [await guestApi.cart.get(), await guestApi.cart.addItem({ bookId: book.id, quantity: 1 })]) {
			expect(response.status()).toBe(401);
			expect(await response.json()).toEqual({ error: messages.auth.authenticationRequired });
		}
	});
});
