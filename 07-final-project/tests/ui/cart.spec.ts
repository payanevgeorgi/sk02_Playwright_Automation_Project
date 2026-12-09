// TESTING: Area C - the cart, in the browser.
//
// The browser is logged in as the test's own `customer` (default role). Books come from
// `testBooks` with known prices and stock; carts that are not under test are seeded through
// the API (customer.addToCart) instead of clicking.
import { test, expect } from '../../fixtures/ui.fixture';
import type { Cart } from '../../api/types';
import { messages } from '../../test-data/messages';

test.describe('Cart', () => {
	test('C1: books added from the catalog are in the cart and the badge counts every copy', async ({ testBooks, catalogPage, cartPage, header }) => {
		const novel = await testBooks.create({ price: 12.5 });
		const comic = await testBooks.create({ price: 8.75 });

		await catalogPage.open();
		await expect(header.cartCount).toHaveText('0');

		await catalogPage.addToCart(novel.title);
		await expect(catalogPage.message).toHaveText(messages.catalog.addedToCart(novel.title));
		await expect(header.cartCount).toHaveText('1');

		await catalogPage.addToCart(comic.title);
		await expect(header.cartCount).toHaveText('2');

		// The same book again increases its quantity instead of adding a second line.
		await catalogPage.addToCart(novel.title);
		await expect(header.cartCount).toHaveText('3');

		await cartPage.open();
		await expect(cartPage.rows).toHaveCount(2);
		await expect(cartPage.quantityInput(novel.title)).toHaveValue('2');
		await expect(cartPage.lineTotal(novel.title)).toHaveText('€25.00');
		await expect(cartPage.quantityInput(comic.title)).toHaveValue('1');
		await expect(cartPage.subtotal).toHaveText('€33.75');
	});

	test('C2: changing a quantity updates the line total, the subtotal and the total', async ({ customer, testBooks, cartPage, header }) => {
		const novel = await testBooks.create({ price: 12.5 });
		const comic = await testBooks.create({ price: 8.75 });
		await customer.addToCart(novel.id, 1);
		await customer.addToCart(comic.id, 1);

		await cartPage.open();
		await expect(cartPage.subtotal).toHaveText('€21.25');

		await cartPage.setQuantity(novel.title, 3);

		await expect(cartPage.message).toHaveText(messages.cart.updated);
		await expect(cartPage.lineTotal(novel.title)).toHaveText('€37.50'); // 3 x 12.50
		await expect(cartPage.lineTotal(comic.title)).toHaveText('€8.75');
		await expect(cartPage.subtotal).toHaveText('€46.25'); // 37.50 + 8.75
		await expect(cartPage.shipping).toHaveText('€4.99'); // below €50.00
		await expect(cartPage.total).toHaveText('€51.24'); // 46.25 + 4.99
		await expect(header.cartCount).toHaveText('4');
	});

	test('C3: removing books updates the cart, and an empty cart says it is empty', async ({ customer, testBooks, cartPage, header }) => {
		const novel = await testBooks.create({ price: 12.5 });
		const comic = await testBooks.create({ price: 8.75 });
		await customer.addToCart(novel.id, 2);
		await customer.addToCart(comic.id, 1);

		await cartPage.open();
		await cartPage.remove(novel.title);

		await expect(cartPage.message).toHaveText(messages.cart.removed(novel.title));
		await expect(cartPage.row(novel.title)).toHaveCount(0);
		await expect(cartPage.rows).toHaveCount(1);
		await expect(cartPage.subtotal).toHaveText('€8.75');
		await expect(header.cartCount).toHaveText('1');

		await cartPage.remove(comic.title);

		await expect(cartPage.emptyCart).toContainText(messages.cart.empty);
		await expect(cartPage.rows).toHaveCount(0);
		await expect(header.cartCount).toHaveText('0');
	});

	test('C4: a customer cannot add more copies than are in stock', async ({ customer, testBooks, bookPage, header }) => {
		const rareBook = await testBooks.create({ stock: 3 });

		await bookPage.open(rareBook.id);
		await expect(bookPage.stock).toHaveText(messages.catalog.inStock(3));

		await bookPage.addToCart(4);

		await expect(bookPage.message).toHaveText(messages.cart.onlyLeftInStock(3, rareBook.title));
		await expect(header.cartCount).toHaveText('0');
		const cart = (await (await customer.cart.get()).json()) as Cart;
		expect(cart.items).toEqual([]);
	});

	test('C4: a customer cannot raise a quantity above the per-book limit of 10', async ({ customer, testBooks, cartPage, header }) => {
		const book = await testBooks.create({ stock: 50 });
		await customer.addToCart(book.id, 1);

		await cartPage.open();
		await cartPage.setQuantity(book.title, 11);

		await expect(cartPage.message).toHaveText(messages.cart.quantityLimit);
		await expect(cartPage.quantityInput(book.title)).toHaveValue('1');
		await expect(cartPage.lineTotal(book.title)).toHaveText('€12.50');
		await expect(header.cartCount).toHaveText('1');
	});

	test("C5: each customer has their own cart, and one customer's actions do not change another's", async ({ accounts, testBooks, catalogPage, cartPage, header }) => {
		const book = await testBooks.create({ price: 12.5 });
		const otherCustomer = await accounts.newCustomer();
		await otherCustomer.addToCart(book.id, 2);

		// The browser's customer does not see the other customer's books.
		await cartPage.open();
		await expect(cartPage.emptyCart).toContainText(messages.cart.empty);
		await expect(header.cartCount).toHaveText('0');

		// And adding a book in the browser does not touch the other customer's cart.
		await catalogPage.open({ search: book.title });
		await catalogPage.addToCart(book.title);
		await expect(header.cartCount).toHaveText('1');

		const otherCart = (await (await otherCustomer.cart.get()).json()) as Cart;
		expect(otherCart.itemCount).toBe(2);
		expect(otherCart.items).toEqual([expect.objectContaining({ bookId: book.id, quantity: 2 })]);
	});
});
