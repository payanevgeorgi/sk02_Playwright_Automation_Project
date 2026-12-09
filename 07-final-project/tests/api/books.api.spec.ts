// TESTING: Areas B, F and G - the catalog API: books, permissions, validation, promo codes.
import { test, expect } from '../../fixtures/api.fixture';
import type { APIResponse } from '@playwright/test';
import type { Book } from '../../api/types';
import type { BooksApi } from '../../api/clients/BooksApi';
import { PROMO_CODES } from '../../test-data/constants';
import { buildBook, uniqueId } from '../../test-data/factories';
import { messages } from '../../test-data/messages';

test.describe('Books API', () => {
	test('F1/F4/G1: an admin creates, reads, updates and deletes a book', async ({ admin, guestApi, testBooks }) => {
		const input = buildBook({ price: 15.49, stock: 6 });
		let id = 0;

		await test.step('POST /api/books -> 201 + Location + the book', async () => {
			const response = await admin.books.create(input);
			expect(response.status()).toBe(201);
			const created = (await response.json()) as Book;
			id = created.id;
			testBooks.track(id); // cleanup even if a later step fails
			expect(created).toEqual({ id: expect.any(Number), ...input, rating: 0, inStock: true });
			expect(response.headers()['location']).toBe(`/api/books/${id}`);
		});

		await test.step('GET /api/books/:id (anyone) -> 200 + the saved book', async () => {
			const response = await guestApi.books.get(id);
			expect(response.status()).toBe(200);
			expect(await response.json()).toMatchObject({ id, ...input, inStock: true });
		});

		await test.step('PATCH stock 0 -> 200, only that field changes and the book is out of stock', async () => {
			const response = await admin.books.update(id, { stock: 0 });
			expect(response.status()).toBe(200);
			expect(await response.json()).toMatchObject({ id, title: input.title, price: input.price, stock: 0, inStock: false });
		});

		await test.step('DELETE -> 204, then GET -> 404', async () => {
			const response = await admin.books.delete(id);
			expect(response.status()).toBe(204);
			const gone = await guestApi.books.get(id);
			expect(gone.status()).toBe(404);
			expect(await gone.json()).toEqual({ error: messages.admin.bookNotFound(id) });
		});
	});

	// Data-driven: every book-management call, by a guest (401) and by a customer (403).
	const managementCalls: { action: string; call: (books: BooksApi, existing: Book) => Promise<APIResponse> }[] = [
		{ action: 'create a book', call: (books) => books.create(buildBook()) },
		{ action: 'update a book', call: (books, existing) => books.update(existing.id, { price: 0.01 }) },
		{ action: 'delete a book', call: (books, existing) => books.delete(existing.id) },
	];

	for (const { action, call } of managementCalls) {
		test(`F5/G2: a guest cannot ${action} -> 401`, async ({ guestApi, testBooks }) => {
			const existing = await testBooks.create();

			const response = await call(guestApi.books, existing);

			expect(response.status()).toBe(401);
			expect(await response.json()).toEqual({ error: messages.auth.authenticationRequired });
			expect(await (await guestApi.books.get(existing.id)).json()).toEqual(existing);
		});

		test(`F5/G2: a customer cannot ${action} -> 403`, async ({ customer, guestApi, testBooks }) => {
			const existing = await testBooks.create();

			const response = await call(customer.books, existing);

			expect(response.status()).toBe(403);
			expect(await response.json()).toEqual({ error: messages.auth.adminRequired });
			expect(await (await guestApi.books.get(existing.id)).json()).toEqual(existing);
		});
	}

	test('F2/G3: an invalid book returns 400 listing every problem', async ({ admin }) => {
		const response = await admin.books.create({ title: ' ', author: '', genre: 'Poetry', price: -5, stock: 1.5 } as never);

		expect(response.status()).toBe(400);
		expect(await response.json()).toEqual({
			error: [messages.validation.title, messages.validation.author, messages.validation.genre, messages.validation.price, messages.validation.stock].join('; '),
		});
	});

	test('G4: an unknown book returns 404 for read, update and delete', async ({ admin, guestApi }) => {
		const unknownId = 999_999;

		for (const response of [await guestApi.books.get(unknownId), await admin.books.update(unknownId, { stock: 1 }), await admin.books.delete(unknownId)]) {
			expect(response.status()).toBe(404);
			expect(await response.json()).toEqual({ error: messages.admin.bookNotFound(unknownId) });
		}
	});

	test('B1: search matches part of the title or author, ignoring letter case', async ({ guestApi, testBooks }) => {
		const token = uniqueId();
		const byTitle = await testBooks.create({ title: `Ocean Songs ${token}` });
		const byAuthor = await testBooks.create({ author: `Ocean Writer ${token}` });

		const response = await guestApi.books.list({ search: `OCEAN SONGS ${token.toUpperCase()}` });
		expect(response.status()).toBe(200);
		expect(await response.json()).toEqual([byTitle]);

		const both = (await (await guestApi.books.list({ search: token })).json()) as Book[];
		expect(both.map((book) => book.id).sort()).toEqual([byTitle.id, byAuthor.id].sort());
	});

	test('G3: an unsupported sort value returns 400 with the allowed values', async ({ guestApi }) => {
		const response = await guestApi.books.list({ sort: 'cheapest' as never });

		expect(response.status()).toBe(400);
		expect(await response.json()).toEqual({ error: 'sort must be one of: title, price-asc, price-desc, rating' });
	});

	test('D3/G1/G4: a known promo code returns its percent in any letter case, an unknown one 404', async ({ guestApi }) => {
		const { code, percent } = PROMO_CODES.bookworm20;

		const known = await guestApi.books.promo(code.toLowerCase());
		expect(known.status()).toBe(200);
		expect(await known.json()).toEqual({ code, percent });

		const unknown = await guestApi.books.promo('HALFPRICE');
		expect(unknown.status()).toBe(404);
		expect(await unknown.json()).toEqual({ error: messages.checkout.promoInvalid });
	});
});
