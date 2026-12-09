// TESTING: Area F - administration, in the browser.
//
// The browser is the admin (role: 'admin'), logged in through the API with a token for this
// test only. Every book the admin creates in the UI is tracked by title, so the testBooks
// fixture deletes it after the test even when the test fails halfway.
import { test, expect } from '../../fixtures/ui.fixture';
import type { Book } from '../../api/types';
import { invalidBookForms } from '../../test-data/cases/admin.cases';
import { buildBookForm, buildShipping } from '../../test-data/factories';
import { messages } from '../../test-data/messages';

test.describe('Administration', () => {
	test.describe('as an admin', () => {
		test.use({ role: 'admin' });

		test('F1: an admin adds a new book, and customers can then find and buy it', async ({ accounts, testBooks, adminPage }) => {
			const form = buildBookForm({ price: '19.90', stock: '4' });
			testBooks.trackTitle(form.title);

			await adminPage.open();
			await adminPage.addBook(form);

			await expect(adminPage.message).toHaveText(messages.admin.bookAdded(form.title));
			await expect(adminPage.bookRow(form.title)).toContainText('€19.90');
			await expect(adminPage.bookStock(form.title)).toHaveValue('4');

			// A customer finds it in the catalog and buys it.
			const shopper = await accounts.newCustomer();
			const found = (await (await shopper.books.list({ search: form.title })).json()) as Book[];
			expect(found).toEqual([expect.objectContaining({ title: form.title, author: form.author, price: 19.9, stock: 4, inStock: true })]);
			const bookId = found[0]!.id;
			await shopper.addToCart(bookId, 1);
			const order = await shopper.placeOrder({ shipping: buildShipping() });
			expect(order.items).toEqual([expect.objectContaining({ bookId, quantity: 1, lineTotal: 19.9 })]);
		});

		// Data-driven: invalid book forms (admin.cases.ts).
		for (const invalid of invalidBookForms) {
			test(`F2: adding a book with ${invalid.name} is rejected with a clear message`, async ({ admin, testBooks, adminPage }) => {
				const form = buildBookForm(invalid.form);
				testBooks.trackTitle(form.title);

				await adminPage.open();
				await adminPage.addBook(form);

				await expect(adminPage.message).toHaveText(invalid.error);
				// Nothing was saved.
				if (form.title) {
					await expect(adminPage.bookRow(form.title)).toHaveCount(0);
					const found = (await (await admin.books.list({ search: form.title })).json()) as Book[];
					expect(found).toEqual([]);
				}
			});
		}

		test('F3: an admin sets the stock to 0 and the catalog then shows the book as out of stock', async ({ testBooks, adminPage, catalogPage }) => {
			const book = await testBooks.create({ stock: 7 });

			await adminPage.open();
			await adminPage.setStock(book.title, 0);
			await expect(adminPage.message).toHaveText(messages.admin.stockChanged(book.title, 0));

			await catalogPage.open({ search: book.title });
			await expect(catalogPage.outOfStockBadge(book.title)).toBeVisible();
			await expect(catalogPage.addToCartButton(book.title)).toBeDisabled();
		});

		test('F4: an admin deletes a book after confirming, and it disappears from the catalog', async ({ guestApi, testBooks, adminPage, catalogPage }) => {
			const book = await testBooks.create();

			await adminPage.open();

			await test.step('answering "Cancel" in the confirm dialog keeps the book', async () => {
				await adminPage.deleteBook(book.title, { confirm: false });
				await expect(adminPage.bookRow(book.title)).toBeVisible();
			});

			await test.step('answering "OK" deletes it', async () => {
				await adminPage.deleteBook(book.title);
				await expect(adminPage.message).toHaveText(messages.admin.bookDeleted(book.title));
				await expect(adminPage.bookRow(book.title)).toHaveCount(0);
			});

			await catalogPage.open({ search: book.title });
			await expect(catalogPage.bookList).toHaveText(messages.catalog.noResults);
			expect((await guestApi.books.get(book.id)).status()).toBe(404);
		});
	});

	test.describe('as a customer', () => {
		test('F5: a customer cannot manage books in the UI', async ({ adminPage, header }) => {
			await adminPage.open();

			await expect(adminPage.accessDenied).toHaveText(messages.admin.accessDenied);
			await expect(adminPage.addBookButton).toBeHidden();
			await expect(header.adminLink).toBeHidden();
		});
	});
});
