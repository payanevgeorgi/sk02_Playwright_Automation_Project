// TESTING: Areas D, E and G - the orders API: placing, reading, cancelling, ownership.
import { test, expect } from '../../fixtures/api.fixture';
import type { Cart, Order } from '../../api/types';
import { PROMO_CODES } from '../../test-data/constants';
import { buildShipping } from '../../test-data/factories';
import { messages } from '../../test-data/messages';

test.describe('Orders API', () => {
	test('D1/D6/G1: placing an order returns 201 + Location, empties the cart and reduces the stock', async ({ customer, testBooks }) => {
		const book = await testBooks.create({ price: 12.5, stock: 5 });
		await customer.addToCart(book.id, 2);
		const shipping = buildShipping();

		const response = await customer.orders.place({ shipping });

		expect(response.status()).toBe(201);
		const order = (await response.json()) as Order;
		expect(order).toEqual({
			id: expect.any(Number),
			userId: customer.user.id,
			status: 'placed',
			createdAt: expect.any(String),
			shippingAddress: shipping,
			promoCode: null,
			items: [{ bookId: book.id, title: book.title, price: 12.5, quantity: 2, lineTotal: 25 }],
			subtotal: 25,
			discountPercent: 0,
			discount: 0,
			shipping: 4.99,
			total: 29.99,
		});
		expect(response.headers()['location']).toBe(`/api/orders/${order.id}`);

		const fetched = await customer.orders.get(order.id);
		expect(fetched.status()).toBe(200);
		expect(await fetched.json()).toEqual(order);

		const cart = (await (await customer.cart.get()).json()) as Cart;
		expect(cart.items).toEqual([]);
		expect((await customer.getBook(book.id)).stock).toBe(3);
	});

	test('D4: a promo code that drops the order below €50.00 brings shipping back', async ({ customer, testBooks }) => {
		const book = await testBooks.create({ price: 55 });
		await customer.addToCart(book.id, 1);

		const response = await customer.orders.place({ shipping: buildShipping(), promoCode: PROMO_CODES.bookworm20.code.toLowerCase() });

		expect(response.status()).toBe(201);
		expect(await response.json()).toMatchObject({
			promoCode: PROMO_CODES.bookworm20.code,
			subtotal: 55,
			discount: 11, // 20% of 55.00
			shipping: 4.99, // 44.00 < 50.00
			total: 48.99,
		});
	});

	test('E2/E3: cancelling returns the books to stock, and a second cancel returns 409', async ({ customer, testBooks }) => {
		const book = await testBooks.create({ stock: 5 });
		await customer.addToCart(book.id, 2);
		const order = await customer.placeOrder({ shipping: buildShipping() });

		const cancel = await customer.orders.cancel(order.id);
		expect(cancel.status()).toBe(200);
		expect(await cancel.json()).toMatchObject({ id: order.id, status: 'cancelled' });
		expect((await customer.getBook(book.id)).stock).toBe(5);

		const again = await customer.orders.cancel(order.id);
		expect(again.status()).toBe(409);
		expect(await again.json()).toEqual({ error: messages.orders.alreadyCancelled(order.id) });
		expect((await customer.getBook(book.id)).stock).toBe(5);
	});

	test("E4/G4: another customer's order returns 404 and cannot be cancelled", async ({ customer, accounts, testBooks }) => {
		const book = await testBooks.create();
		await customer.addToCart(book.id, 1);
		const order = await customer.placeOrder({ shipping: buildShipping() });
		const stranger = await accounts.newCustomer();

		for (const response of [await stranger.orders.get(order.id), await stranger.orders.cancel(order.id)]) {
			expect(response.status()).toBe(404);
			expect(await response.json()).toEqual({ error: messages.orders.notFound(order.id) });
		}
		expect(await (await stranger.orders.list()).json()).toEqual([]);
		expect(await (await customer.orders.get(order.id)).json()).toMatchObject({ status: 'placed' });
	});

	test('D5/G3: an empty cart and invalid shipping details return 400', async ({ customer, testBooks }) => {
		const empty = await customer.orders.place({ shipping: buildShipping() });
		expect(empty.status()).toBe(400);
		expect(await empty.json()).toEqual({ error: messages.checkout.emptyCart });

		const book = await testBooks.create();
		await customer.addToCart(book.id, 1);
		const invalid = await customer.orders.place({ shipping: buildShipping({ fullName: ' ', postcode: '12345' }) });
		expect(invalid.status()).toBe(400);
		expect(await invalid.json()).toEqual({ error: [messages.validation.fullName, messages.validation.postcode].join('; ') });
		expect(await (await customer.orders.list()).json()).toEqual([]);
	});

	test('D6/G3: stock is checked again at checkout -> 409 when copies ran out meanwhile', async ({ customer, admin, testBooks }) => {
		const book = await testBooks.create({ stock: 3 });
		await customer.addToCart(book.id, 3);
		expect((await admin.books.update(book.id, { stock: 2 })).status()).toBe(200); // someone else bought one copy

		const response = await customer.orders.place({ shipping: buildShipping() });

		expect(response.status()).toBe(409);
		expect(await response.json()).toEqual({ error: messages.cart.onlyLeftInStock(2, book.title) });
		expect((await customer.getBook(book.id)).stock).toBe(2);
	});

	test('G2: orders need a logged-in user -> 401', async ({ guestApi }) => {
		for (const response of [await guestApi.orders.list(), await guestApi.orders.place({ shipping: buildShipping() })]) {
			expect(response.status()).toBe(401);
			expect(await response.json()).toEqual({ error: messages.auth.authenticationRequired });
		}
	});
});
